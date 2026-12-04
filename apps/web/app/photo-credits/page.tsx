import photos from "./credits.json";
export const metadata = { title: "مصادر صور المنيو | Bun & Bean" };
export default function Credits() {
  return (
    <section>
      <h1>مصادر صور المنيو</h1>
      <p>
        صور توضيحية للأطباق من ويكيميديا كومنز. صغّرنا الصور وحوّلناها إلى WebP
        للعرض. تسري رخصة كل صورة على نسختها المعروضة.
      </p>
      <ul>
        {photos.map((p) => (
          <li key={p.slug}>
            <strong>{p.name}</strong> · <a href={p.source}>{p.title}</a> ·{" "}
            <bdi>{p.author}</bdi> ·{" "}
            <a href={p.terms || p.source}>{p.license}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
