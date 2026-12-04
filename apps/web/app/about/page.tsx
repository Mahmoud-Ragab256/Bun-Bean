import Link from "next/link";
export const metadata = { title: "حكايتنا | Bun & Bean" };
export default function Page() {
  return (
    <article className="story">
      <section className="story-lead">
        <div>
          <small>OUR STORY</small>
          <h1>
            حكايتنا بدأت
            <br />
            بين الخبز والبن.
          </h1>
          <p>
            في مصر الجديدة، قعدة القهوة ممكن تبدأ بفنجان وتنتهي بغدا مع الصحاب.
            من هنا جات فكرة Bun & Bean: مطبخ وكافيه على سفرة واحدة.
          </p>
        </div>
        <img
          src="/food/menu/bakery-1.webp"
          alt="كرواسون مورّق من منيو المخبوزات"
        />
      </section>
      <section className="story-kitchen">
        <img src="/food/menu/coffee-1.webp" alt="كوب كابتشينو بطبقة رغوة" />
        <div>
          <h2>من أول فنجان لآخر لقمة</h2>
          <p>
            لو يومك لسه بيبدأ، اختار كرواسون مع كابتشينو أو اطلب شكشوكة للفطار.
            ولما ييجي وقت الغدا، هتلاقي على نفس المنيو برجر ومكرونة وأطباق أرز،
            ومعاهم سلطات ومقبلات للمشاركة.
          </p>
          <p>
            ده مطعم تجريبي تقدر تعيش فيه تجربة الطلب كاملة، من اختيار الحجم
            والإضافات لحد متابعة طلبك.
          </p>
          <Link href="/menu" className="btn">
            اكتشف المنيو ←
          </Link>
        </div>
      </section>
    </article>
  );
}
