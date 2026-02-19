// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/* ------------ helpers ------------- */

async function ensureRole(values: string, description: string) {
  return prisma.role.upsert({
    where: { values },
    update: { description },
    create: { values, description },
  });
}

async function hashPassword(raw: string) {
  const salt = await bcrypt.genSalt(3);
  return bcrypt.hash(raw, salt);
}

async function ensureUser(params: {
  email: string;
  phone: string;
  username?: string;
  password: string;
  roleId: number;
}) {
  const { email, phone, username, password, roleId } = params;
  const hashed = await hashPassword(password);

  // upsert по email (phone/username не трогаем, чтобы не словить P2002)
  await prisma.user.upsert({
    where: { email },
    update: {
      password: hashed,
      roleId,
    },
    create: {
      email,
      phone,
      ...(username ? { username } : {}),
      password: hashed,
      roleId,
    },
  });
}

// Категория без slug: ищем по name, обновляем image, при отсутствии создаём
async function ensureCategoryByName(name: string, icon: string | null) {
  const existing = await prisma.category.findFirst({ where: { name } });
  if (existing) {
    await prisma.category.update({
      where: { id: existing.id },
      data: { icon: icon ?? existing.icon },
    });
    return existing.id;
  }
  const created = await prisma.category.create({
    data: { name, icon },
  });
  return created.id;
}

/* ------------ seeds ------------- */

async function seedRolesAndUsers() {
  await ensureRole('user', 'Пользователь');
  await ensureRole('admin', 'Администратор');
  await ensureRole('god', 'Бог');

  const roles = await prisma.role.findMany({
    where: { values: { in: ['user', 'admin', 'god'] } },
    select: { id: true, values: true },
  });
  const roleId = Object.fromEntries(roles.map((r) => [r.values, r.id]));

  await ensureUser({
    username: 'Мухамет',
    email: 'admin@mail.kz',
    phone: '7056775652',
    password: '123456',
    roleId: roleId['admin'],
  });

  await ensureUser({
    username: 'Ajin',
    email: 'good@ew.kz',
    phone: '999999',
    password: 'Aboba',
    roleId: roleId['god'],
  });
}

async function seedCategories() {
  const categories = [
    {
      name: 'Аксессуары для салона',
      image: '/uploads/Aksessuarydlyasalona.svg',
    },
    { name: 'Свет и оптика', image: '/uploads/Svetioptika.svg' },
    {
      name: 'Инструменты и оборудование',
      image: '/uploads/Instrumentyioborudovanie.svg',
    },
    { name: 'Электроника для авто', image: '/uploads/Elektronikadlyaavto.svg' },
  ];

  for (const c of categories) {
    await ensureCategoryByName(c.name, c.image);
  }

  const total = await prisma.category.count();
  console.log(`✓ Categories seeded (total: ${total})`);
}

type ProductSeed = {
  images: string[];
  title: string;
  description?: string;
  categoryId: string; // тут приходит НАЗВАНИЕ категории
  price: number;
};

async function seedProducts() {
  const products: ProductSeed[] = [
    // Аксессуары для салона
    {
      images: ['/uploads/air_freshener1.jpg'],
      title: 'Ароматизатор воздуха для авто',
      description:
        'Ароматизатор с длительным эффектом. Крепится к дефлектору, не мешает обзору.',
      categoryId: 'Аксессуары для салона',
      price: 1990,
    },
    {
      images: ['/uploads/sun_shade1.jpg'],
      title: 'Солнцезащитный экран на лобовое стекло',
      description:
        'Складной экран защищает салон от перегрева и ультрафиолета.',
      categoryId: 'Аксессуары для салона',
      price: 2990,
    },
    {
      images: ['/uploads/car_vacuum1.jpg'],
      title: 'Автомобильный пылесос',
      description:
        'Компактный пылесос для уборки салона, работает от прикуривателя 12В. В комплекте насадки для труднодоступных мест.',
      categoryId: 'Аксессуары для салона',
      price: 9990,
    },

    // Свет и оптика
    {
      images: ['/uploads/fog_lights1.jpg'],
      title: 'Противотуманные фары',
      description:
        'Комплект противотуманных фар с белым светом, корпус влагозащищённый.',
      categoryId: 'Свет и оптика',
      price: 22990,
    },
    {
      images: ['/uploads/led_strip1.jpg'],
      title: 'Светодиодная подсветка салона',
      description: 'RGB-подсветка салона с управлением через пульт и смартфон.',
      categoryId: 'Свет и оптика',
      price: 7990,
    },
    {
      images: ['/uploads/led_daylights1.jpg'],
      title: 'Дневные ходовые огни LED',
      description:
        'Энергосберегающие светодиодные ДХО с влагозащитой IP65 и простым подключением.',
      categoryId: 'Свет и оптика',
      price: 6990,
    },

    // Инструменты и оборудование
    {
      images: ['/uploads/tool_kit1.jpg'],
      title: 'Набор инструментов для авто',
      description:
        '65 предметов: ключи, отвёртки, головки. Удобный кейс для хранения.',
      categoryId: 'Инструменты и оборудование',
      price: 27990,
    },
    {
      images: ['/uploads/tow_rope1.jpg'],
      title: 'Трос буксировочный 5 тонн',
      description:
        'Прочный буксировочный трос с металлическими крюками. Длина 5 метров.',
      categoryId: 'Инструменты и оборудование',
      price: 5990,
    },
    {
      images: ['/uploads/jack1.jpg'],
      title: 'Домкрат гидравлический 2т',
      description:
        'Компактный бутылочный домкрат с максимальной нагрузкой до 2 тонн. Подходит для легковых авто.',
      categoryId: 'Инструменты и оборудование',
      price: 15990,
    },

    // Электроника для авто
    {
      images: ['/uploads/rear_camera1.jpg'],
      title: 'Камера заднего вида',
      description:
        'Компактная камера с углом обзора 170°, влагозащита IP67, ночная съёмка.',
      categoryId: 'Электроника для авто',
      price: 11990,
    },
    {
      images: ['/uploads/car_radio1.jpg'],
      title: 'Автомагнитола с Bluetooth',
      description:
        '1DIN автомагнитола с поддержкой USB, AUX и Bluetooth для звонков и музыки.',
      categoryId: 'Электроника для авто',
      price: 16990,
    },
    {
      images: ['/uploads/tpms1.jpg'],
      title: 'Система контроля давления в шинах (TPMS)',
      description:
        'Беспроводные датчики давления и температуры шин, вывод данных на дисплей в салоне.',
      categoryId: 'Электроника для авто',
      price: 34990,
    },
  ];

  let created = 0,
    updated = 0;

  for (const p of products) {
    // получаем id категории по имени
    const cat = await prisma.category.findFirst({
      where: { name: p.categoryId },
    });
    if (!cat) {
      console.warn(
        `⚠ Категория "${p.categoryId}" не найдена — товар "${p.title}" пропущен`,
      );
      continue;
    }

    // ищем продукт по title (если у тебя есть уникальное поле — лучше использовать его)
    const existing = await prisma.product.findFirst({
      where: { title: p.title },
    });

    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          images: p.images,
          description: p.description ?? existing.description,
          price: Number(p.price),
          // режим с ОДНОЙ категорией:
          categoryId: cat.id,
          // --- если у вас M2M, см. комментарий ниже ---
        },
      });
      updated++;
    } else {
      await prisma.product.create({
        data: {
          title: p.title,
          images: p.images,
          description: p.description ?? null,
          price: Number(p.price),
          // режим с ОДНОЙ категорией:
          categoryId: cat.id,
          // --- если у вас M2M, см. комментарий ниже ---
        },
      });
      created++;
    }
  }

  console.log(`✓ Products seeded (created: ${created}, updated: ${updated})`);
}

async function seedProductVariants() {
  // Родительский товар "Дворники"
  let parentProduct = await prisma.product.findFirst({
    where: { title: 'Дворники автомобильные' },
  });

  if (!parentProduct) {
    // Найдем любую категорию
    const firstCategory = await prisma.category.findFirst();
    parentProduct = await prisma.product.create({
      data: {
        title: 'Дворники автомобильные',
        description: 'Качественные дворники для всех сезонов',
        price: 0,
        images: ['/uploads/wipers_main.jpg'],
        categoryId: firstCategory?.id ?? 1,
      },
    });
  }

  const variants = [
    { variantName: 'Зимний', price: 3500 },
    { variantName: 'Летний', price: 2800 },
    { variantName: 'Всесезонный', price: 4200 },
  ];

  let variantsCreated = 0;
  for (const v of variants) {
    const exists = await prisma.productVariant.findFirst({
      where: { productId: parentProduct.id, variantName: v.variantName },
    });
    if (!exists) {
      await prisma.productVariant.create({
        data: {
          productId: parentProduct.id,
          variantName: v.variantName,
          price: v.price,
        },
      });
      variantsCreated++;
    }
  }

  console.log(`✓ Product variants seeded (created: ${variantsCreated})`);
}

async function seedSlider() {
  const count = await prisma.slider.count();
  if (count === 0) {
    await prisma.slider.create({
      data: {
        image: '/uploads/slider.png',
        link: '/catalog',
        alt: 'ISL AUTO SHOP',
      },
    });
  }
  console.log('✓ Slider seeded (if empty)');
}

/* ------------ run ------------- */

async function main() {
  console.time('seed');
  await seedRolesAndUsers();
  await seedCategories();
  await seedProducts();
  await seedProductVariants();
  await seedSlider();
  console.timeEnd('seed');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

/*
Если у вас M2M с категориями (Product.categories Category[]):
— замените при UPDATE/CREATE блоки categoryId на:

update: {
  ...
  categories: { set: [{ id: cat.id }] }, // ровно одна категория
}

create: {
  ...
  categories: { connect: [{ id: cat.id }] },
}

И удалите поле categoryId из модели Product в этом файле.
*/
