import { Injectable, BadRequestException } from '@nestjs/common';
import { Prisma, OrderStatus } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { TelegramService } from 'src/telegram/telegram.service';
import { CreateOrderDto } from './dto/create-order.dto';

type ProductPick = {
  id: number;
  title: string;
  price: Prisma.Decimal;
  images: string[];
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly telegram: TelegramService,
  ) {}

  /**
   * Создать заказ из списка {productId, qty} + контактов клиента.
   */
  async create(dto: CreateOrderDto) {
    // 1) Подтянуть продукты и подготовить справочники
    const productIds = [...new Set(dto.items.map((i) => i.productId))];
    const products = (await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, title: true, price: true, images: true },
    })) as unknown as ProductPick[];

    if (products.length !== productIds.length) {
      const found = new Set(products.map((p) => p.id));
      const missing = productIds.filter((id) => !found.has(id));
      throw new BadRequestException(`Товары не найдены: ${missing.join(', ')}`);
    }
    const productById = new Map(products.map((p) => [p.id, p]));

    // 2) Подтянуть варианты по id, если переданы
    const variantIds = dto.items
      .map((i) => i.variantId)
      .filter((v): v is number => Number.isFinite(v as number));
    const variants = variantIds.length
      ? await this.prisma.productVariant.findMany({
          where: { id: { in: variantIds } },
          select: { id: true, variantName: true, price: true, productId: true },
        })
      : [];
    const variantById = new Map(variants.map((v) => [v.id, v]));

    // 3) Позиции заказа — по каждому элементу запроса (не аггрегируем),
    // чтобы разные варианты одного товара были отдельными строками
    const itemsData: Prisma.OrderItemCreateWithoutOrderInput[] = dto.items.map(
      (it) => {
        const p = productById.get(it.productId)!;
        const v = it.variantId ? variantById.get(it.variantId) : undefined;
        const title = v?.variantName
          ? `${p.title} — ${v.variantName}`
          : p.title;
        const price = (v?.price ?? p.price) as unknown as Prisma.Decimal;
        const image = Array.isArray(p.images) ? (p.images[0] ?? null) : null;
        return {
          productId: p.id,
          title,
          qty: it.qty,
          price,
          image,
        };
      },
    );

    // 5) Суммы (Decimal)
    const zero = new Prisma.Decimal(0);
    const subtotal = itemsData.reduce((acc, it) => {
      const price = it.price as unknown as Prisma.Decimal; // гарантируем Decimal
      return acc.add(price.mul(it.qty));
    }, zero);
    const shipping = zero; // добавишь свою логику позже
    const total = subtotal.add(shipping);

    // 6) Номер заказа
    const orderNo = await this.generateOrderNo();

    // 7) Создаём заказ с позициями
    const order = await this.prisma.order.create({
      data: {
        orderNo,
        status: OrderStatus.NEW,
        customerName: dto.customerName,
        phone: dto.phone,
        email: dto.email ?? null,
        comment: dto.comment ?? null,
        address: dto.address ?? null,
        subtotal,
        shipping,
        total,
        items: { create: itemsData },
      },
      include: { items: true },
    });

    // 8) Отправляем в Telegram и сохраняем messageId (ошибки TG не валят заказ)
    try {
      const sent = await this.telegram.sendOrderCreated(order);
      await this.prisma.order.update({
        where: { id: order.id },
        data: { tgMessageId: String(sent.messageId) },
      });
    } catch (e) {
      console.error('Telegram send failed:', e);
    }

    return { ok: true, order };
  }

  async findOne(id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!order) throw new BadRequestException('Order not found');
    return order;
  }

  async list(params?: {
    status?: OrderStatus;
    take?: number;
    cursor?: number;
  }) {
    const { status, take = 50, cursor } = params ?? {};
    return this.prisma.order.findMany({
      where: { status },
      take,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
  }

  // === helpers ===
  private async generateOrderNo(): Promise<string> {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const y = String(now.getFullYear()).slice(-2);
    const m = pad(now.getMonth() + 1);
    const d = pad(now.getDate());
    const hh = pad(now.getHours());
    const mm = pad(now.getMinutes());
    const ss = pad(now.getSeconds());
    const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
    const candidate = `ORD-${y}${m}${d}-${hh}${mm}${ss}-${rand}`;

    const exists = await this.prisma.order.findUnique({
      where: { orderNo: candidate },
    });
    if (exists) return this.generateOrderNo();
    return candidate;
  }
}
