import groups from "../prisma/menu.json";
import { deliveryZones } from "../prisma/zones";
import { menuImages } from "./menu-images";

export const catalogOnly =
  process.env.VERCEL === "1" &&
  !process.env.DATABASE_URL &&
  !process.env.POSTGRES_PRISMA_URL &&
  !process.env.POSTGRES_URL;
export function previewMenu() {
  return {
    categories: groups.map(({ id, name }, position) => ({
      id,
      name,
      position,
    })),
    products: groups.flatMap((group) =>
      group.items.map((item, i) => {
        const slug = group.id + "-" + (i + 1),
          price = item.price * 100;
        return {
          id: slug,
          slug,
          name: item.name,
          description: item.description,
          price,
          image: "/food/menu/" + slug + ".webp",
          categoryId: group.id,
          available: slug !== "sweets-2",
          featured: i === 0,
          archived: false,
          variants: ["coffee", "pizza"].includes(group.id)
            ? [
                { id: slug + "-regular", name: "عادي", price },
                { id: slug + "-large", name: "كبير", price: price + 3000 },
              ]
            : [],
          addons:
            group.id === "burgers"
              ? [{ id: "cheese", name: "جبنة إضافية", price: 1500 }]
              : [],
        };
      }),
    ),
    images: menuImages,
  };
}
export function previewRestaurant() {
  return {
    id: 1,
    address: "مصر الجديدة، القاهرة",
    phone: "01000000000",
    map: "",
    timezone: "Africa/Cairo",
    publicUrl: process.env.WEB_ORIGIN,
    paused: true,
    open: false,
    hours: Array.from({ length: 7 }, (_, day) => ({
      day,
      start: 0,
      end: 1440,
    })),
    zones: deliveryZones.map(([id, name, fee]) => ({
      id,
      name,
      fee,
      active: true,
    })),
  };
}
