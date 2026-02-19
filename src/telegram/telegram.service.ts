import { Inject, Injectable } from '@nestjs/common';
import { TELEGRAM_BOT } from './tokens';
import type { Prisma, Order, OrderItem } from '@prisma/client';

@Injectable()
export class TelegramService {
  constructor(@Inject(TELEGRAM_BOT) private readonly bot: any) {}

  private esc(s: string) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  private money(d: Prisma.Decimal | string | number) {
    const s =
      d instanceof Object && 'toString' in d
        ? (d as any).toString()
        : String(d);
    return `${s} ₸`;
  }

  private keyboard(
    order: Order & { items: OrderItem[] },
    username?: string,
    takenByMe = false,
  ) {
    const hasProto = (u?: string | null): u is string =>
      !!u && /^https?:\/\//i.test(u);
    const trimSlash = (s: string) => s.replace(/\/+$/, '');

    // Собираем публичный URL (orders/:id)
    const publicBaseExplicit =
      process.env.ORDER_PAGE_URL_BASE ??
      process.env.FRONT_ORDER_URL_BASE ??
      process.env.PUBLIC_ORDER_URL_BASE ??
      null; // ожидается уже что-то вроде https://site.kz/orders

    const siteBase = process.env.SITE_URL ?? process.env.FRONT_SITE_URL ?? null; // https://site.kz
    const publicBaseFromSite = hasProto(siteBase)
      ? `${trimSlash(siteBase)}/orders`
      : null;

    const publicBase = hasProto(publicBaseExplicit)
      ? trimSlash(publicBaseExplicit)
      : publicBaseFromSite;

    const publicUrl = publicBase ? `${publicBase}/${order.id}` : null;

    // Собираем админский URL (orders/:id)
    const adminBaseExplicit = process.env.ADMIN_ORDER_URL_BASE ?? null; // https://admin.site.kz/orders
    const adminRoot = process.env.ADMIN_URL ?? null; // https://admin.site.kz
    const adminBaseFromRoot = hasProto(adminRoot)
      ? `${trimSlash(adminRoot)}/orders`
      : null;

    const adminBase = hasProto(adminBaseExplicit)
      ? trimSlash(adminBaseExplicit)
      : adminBaseFromRoot;

    const adminUrl = adminBase ? `${adminBase}/${order.id}` : null;

    type Btn = { text: string; url?: string; callback_data?: string };
    const rows: Btn[][] = [];

    const canAct =
      !order.closedByTgId &&
      order.status !== 'DONE' &&
      order.status !== 'CANCELED';

    if (canAct) {
      const takeLabel = order.takenByTgId
        ? takenByMe
          ? 'Снять с себя'
          : `Занято ${username ? '@' + username : ''}`
        : 'Взять в работу';

      const actionsRow: Btn[] = [
        {
          text: takeLabel,
          callback_data: `ord:${order.id}:${
            takenByMe ? 'untake' : order.takenByTgId ? 'noop' : 'take'
          }`,
        },
        { text: 'Закрыть заказ', callback_data: `ord:${order.id}:close` },
      ];

      // третья кнопка в том же ряду
      if (publicUrl) actionsRow.push({ text: 'Открыть заказ', url: publicUrl });

      rows.push(actionsRow);
    } else {
      // нет ряда действий — всё равно покажем ссылку
      if (publicUrl) rows.push([{ text: 'Открыть заказ', url: publicUrl }]);
    }

    if (adminUrl) rows.push([{ text: 'Открыть в админке', url: adminUrl }]);

    const safe = rows
      .map((row) =>
        row.filter(
          (b) =>
            (typeof b.url === 'string' && b.url.length > 0) ||
            (typeof b.callback_data === 'string' && b.callback_data.length > 0),
        ),
      )
      .filter((row) => row.length > 0);

    // временный лог
    console.log('[TG] publicUrl:', publicUrl, 'adminUrl:', adminUrl);

    return { inline_keyboard: safe };
  }

  private buildText(order: Order & { items: OrderItem[] }) {
    const h = (s: string) => this.esc(s);
    const lines: string[] = [];
    lines.push(`<b>${h(order.orderNo)}</b> • <i>${order.status}</i>`);
    lines.push(
      `${h(order.customerName)} • ${h(order.phone)}${order.email ? ' • ' + h(order.email) : ''}`,
    );
    if (order.address) lines.push(h(order.address));
    if (order.comment) lines.push(`<i>${h(order.comment)}</i>`);
    lines.push('', '<b>Товары:</b>');
    for (const it of order.items)
      lines.push(`• ${h(it.title)} × ${it.qty} — ${this.money(it.price)}`);
    lines.push('', `Итого: <b>${this.money(order.total)}</b>`);
    return lines.join('\n');
  }

  async sendOrderCreated(order: Order & { items: OrderItem[] }) {
    const chatId = process.env.TELEGRAM_CHAT_ID!;
    const res = await this.bot.telegram.sendMessage(
      chatId,
      this.buildText(order),
      {
        parse_mode: 'HTML',
        reply_markup: this.keyboard(order),
        disable_web_page_preview: true,
      },
    );
    return { chatId, messageId: res.message_id as number };
  }

  async editOrderMessage(
    order: Order & { items: OrderItem[] },
    username?: string,
    takenByMe = false,
  ) {
    await this.bot.telegram.editMessageText(
      process.env.TELEGRAM_CHAT_ID!,
      Number(order.tgMessageId),
      undefined,
      this.buildText(order),
      {
        parse_mode: 'HTML',
        reply_markup: this.keyboard(order, username, takenByMe),
        disable_web_page_preview: true,
      },
    );
  }
}
