"use client";
import { useState } from "react";
import { api } from "../../data";
export default function Login() {
  const [err, set] = useState("");
  return (
    <section className="narrow">
      <small>BUN & BEAN</small>
      <h1>دخول الإدارة</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api(
              "auth/login",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
            location.assign("/admin");
          } catch {
            set("تعذر تسجيل الدخول");
          }
        }}
      >
        <label>
          البريد الإلكتروني
          <input
            dir="ltr"
            type="email"
            required
            name="email"
            autoComplete="username"
          />
        </label>
        <label>
          كلمة المرور
          <input
            dir="ltr"
            type="password"
            required
            name="password"
            autoComplete="current-password"
          />
        </label>
        <p role="alert">{err}</p>
        <button className="btn">دخول</button>
      </form>
    </section>
  );
}
