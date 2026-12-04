"use client";
export default function PageError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <section role="alert">
      <h1>تعذر تحميل الصفحة</h1>
      <button onClick={reset}>أعد المحاولة</button>
    </section>
  );
}
