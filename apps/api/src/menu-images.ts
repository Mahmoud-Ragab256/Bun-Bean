import groups from "../prisma/menu.json";

export const menuImages = [
  ...groups.flatMap((group) =>
    group.items.map((item, i) => ({
      path: "/food/menu/" + group.id + "-" + (i + 1) + ".webp",
      name: item.name,
    })),
  ),
  ...groups
    .slice(0, 7)
    .map((group) => ({ path: "/food/" + group.id + ".jpg", name: group.name })),
];
