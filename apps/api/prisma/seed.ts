import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
const db = new PrismaClient();
const groups = [
  [
    "burgers",
    "برجر",
    "برجر كلاسيك|تشيز برجر|برجر مشروم",
    "لحم مشوي مع خس مقرمش وصوص البيت",
    145,
    "photo-1568901346375-23c9450c58cd",
  ],
  [
    "sandwich",
    "ساندوتشات",
    "دجاج مشوي|كلوب ساندوتش|جبنة مشوية",
    "خبز محمص وحشوة دافئة مع خضار طازج",
    110,
    "photo-1528735602780-2552fd46c7af",
  ],
  [
    "pizza",
    "بيتزا",
    "مارجريتا|بيتزا خضار|بيتزا بيبروني",
    "عجينة رقيقة وصلصة طماطم وموزاريلا",
    155,
    "photo-1574071318508-1cdbab80d002",
  ],
  [
    "sides",
    "مقبلات",
    "بطاطس مقلية|بطاطس بالجبنة",
    "بطاطس ذهبية مع رشة ملح وصوص جانبي",
    55,
    "photo-1573080496219-bb080dd4f877",
  ],
  [
    "coffee",
    "قهوة ساخنة",
    "كابتشينو|لاتيه|إسبريسو",
    "بن محمص وطحنة طازجة لكل كوب",
    65,
    "photo-1509042239860-f550ce710b93",
  ],
  [
    "cold",
    "مشروبات باردة",
    "آيس لاتيه|قهوة مثلجة",
    "قهوة باردة تقدم مع مكعبات الثلج",
    80,
    "photo-1461023058943-07fcbe16d735",
  ],
  [
    "sweets",
    "حلويات",
    "براوني شوكولاتة|كوكيز",
    "حلوى مخبوزة بطعم الشوكولاتة الغني",
    75,
    "photo-1606313564200-e75d5e30476c",
  ],
];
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
  ] as const)
    await db.zone.upsert({
      where: { id },
      update: {},
      create: { id, name, fee },
    });
  for (const [position, group] of groups.entries()) {
    const [id, category, names, description, base] = group.map(String);
    await db.category.upsert({
      where: { id },
      update: {},
      create: { id, name: category, position },
    });
    for (const [i, name] of names.split("|").entries()) {
      const slug = id + "-" + (i + 1),
        price = (Number(base) + i * 10) * 100;
      await db.product.upsert({
        where: { slug },
        update: {},
        create: {
          slug,
          name,
          description,
          image: "/food/" + id + ".jpg",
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
