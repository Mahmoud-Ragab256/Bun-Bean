import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
const db = new PrismaClient();
import groups from "./menu.json";
async function seed() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12)
    throw Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters)");
  await db.admin.upsert({
    where: { email: ADMIN_EMAIL },
    create: { email: ADMIN_EMAIL, hash: await hash(ADMIN_PASSWORD, 12) },
    update: { hash: await hash(ADMIN_PASSWORD, 12) },
  });
  await db.restaurant.upsert({
    where: { id: 1 },
    update: {},
    create: {
      phone: "01000000000",
      address: "مصر الجديدة، القاهرة",
      publicUrl: process.env.WEB_ORIGIN || "http://localhost:3000",
    },
  });
  for (let day = 0; day < 7; day++)
    await db.hours.upsert({
      where: { day },
      update: {},
      create: { day, start: 0, end: 1440 },
    });
  for (const [id, name, fee] of [
    ["heliopolis", "مصر الجديدة", 2500],
    ["nasr", "مدينة نصر", 3500],
    ["almaza", "ألماظة", 2000],
    ["ard-el-golf", "أرض الجولف", 2500],
    ["sheraton", "مساكن شيراتون", 3000],
    ["nozha", "النزهة الجديدة", 3500],
    ["abbassia", "العباسية", 4000],
    ["hadayek-el-kobba", "حدائق القبة", 4000],
    ["ain-shams", "عين شمس", 4500],
    ["tagamoa", "التجمع الأول", 6000],
  ] as const)
    await db.zone.upsert({
      where: { id },
      update: {},
      create: { id, name, fee },
    });
  for (const [position, group] of groups.entries()) {
    const { id, name: category, items } = group;
    await db.category.upsert({
      where: { id },
      update: {},
      create: { id, name: category, position },
    });
    for (const [i, item] of items.entries()) {
      const { name, description } = item;
      const slug = id + "-" + (i + 1),
        price = item.price * 100;
      const image = "/food/menu/" + slug + ".webp";
      await db.product.updateMany({
        where: { slug, image: "/food/" + id + ".jpg" },
        data: { image },
      });
      await db.product.upsert({
        where: { slug },
        update: {},
        create: {
          slug,
          name,
          description,
          image,
          price,
          categoryId: id,
          featured: i === 0,
          available: slug !== "sweets-2",
          variants:
            id === "pizza" || id === "coffee"
              ? {
                  create: [
                    { name: "عادي", price },
                    { name: "كبير", price: price + 3000 },
                  ],
                }
              : undefined,
          addons:
            id === "burgers"
              ? {
                  connectOrCreate: {
                    where: { id: "cheese" },
                    create: { id: "cheese", name: "جبنة إضافية", price: 1500 },
                  },
                }
              : undefined,
        },
      });
    }
  }
}
seed()
  .finally(() => db.$disconnect())
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
