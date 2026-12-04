import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { chromium } from "@playwright/test";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
dotenv.config({ path: "apps/api/.env" });
const base = process.env.WEB_ORIGIN;
if (
  !["localhost", "127.0.0.1"].includes(new URL(base).hostname) ||
  !["localhost", "127.0.0.1"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw Error("Local preview required");
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
});
const db = new PrismaClient(),
  ids = [],
  errors = [];
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  baseURL: base,
});
const page = await context.newPage();
page.setDefaultNavigationTimeout(60000);
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text() + " " + e.location().url);
});
await mkdir(".local/screens", { recursive: true });
async function checkCategoryLayout(selector) {
  const group = page.locator(selector);
  const layout = await group.evaluate((el) => ({
    wrap: getComputedStyle(el).flexWrap,
    overflow: el.scrollWidth - el.clientWidth,
    rows: new Set(
      Array.from(el.children, (child) => child.getBoundingClientRect().top),
    ).size,
  }));
  assert.equal(layout.wrap, "wrap");
  assert.ok(layout.overflow <= 1);
  assert.ok(layout.rows > 1);
}
try {
  await page.goto("/");
  await page.locator(".categories a").first().waitFor();
  await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement.className),
    "skip",
  );
  await page.locator(".skip").blur();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await checkCategoryLayout(".categories");
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.ok(
      await page
        .locator("main img")
        .evaluateAll((imgs) =>
          imgs.every((i) => i.complete && i.naturalWidth > 0),
        ),
    );
    await page.screenshot({ path: ".local/screens/home-" + width + ".png" });
  }
  await page.getByRole("button", { name: "قائمة التنقل" }).click();
  await page.locator("header nav").getByText("المنيو").click();
  await page.getByRole("button", { name: "برجر", exact: true }).click();
  await checkCategoryLayout(".menu-categories");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const geometry = await page.locator(".cards").evaluate((grid) => {
      const rows = new Map();
      for (const card of grid.children) {
        const { top, bottom } = card.getBoundingClientRect();
        const price = card
          .querySelector(".card-price")
          .getBoundingClientRect().bottom;
        const previous = rows.get(top);
        if (
          previous &&
          (Math.abs(previous.bottom - bottom) > 1 ||
            Math.abs(previous.price - price) > 1)
        )
          return false;
        rows.set(top, { bottom, price });
      }
      return document.documentElement.scrollWidth <= innerWidth;
    });
    assert.ok(geometry, "Cards and prices align at " + width + "px");
    await checkCategoryLayout(".menu-categories");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
    "auto",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByPlaceholder("ابحث باسم الصنف").fill("مشروم");
  await page.waitForFunction(
    () => document.querySelectorAll(".card").length === 1,
  );
  await page.getByRole("button", { name: "مسح", exact: true }).click();
  await page.locator('a[href="/menu/burgers-1"]').click();
  await page.getByRole("button", { name: /أضف للسلة/ }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /أضف للسلة/ }).click();
  await page.getByText("عرض السلة").click();
  await page.locator(".cartline").nth(1).waitFor();
  await page.getByRole("button", { name: "زيادة الكمية" }).first().click();
  await page.reload();
  await page.waitForFunction(
    () => document.querySelector(".step b")?.textContent === "2",
  );
  for (const method of ["pickup", "delivery"]) {
    if (method === "delivery") {
      await page.goto("/menu/coffee-1");
      assert.ok(
        await page.getByRole("button", { name: /أضف للسلة/ }).isDisabled(),
      );
      await page.getByRole("radio").first().check();
      await page.getByRole("button", { name: /أضف للسلة/ }).click();
    }
    await page.goto("/checkout");
    await page.getByLabel("الاسم", { exact: true }).fill("اختبار المتصفح");
    await page.getByLabel("رقم الهاتف").fill("01000000000");
    await page.getByLabel("طريقة الاستلام").selectOption(method);
    if (method === "delivery") {
      await page.getByLabel("منطقة التوصيل").selectOption({ index: 1 });
      await page.getByLabel("العنوان بالتفصيل").fill("عنوان تجريبي");
    }
    await page.getByRole("button", { name: "تأكيد الطلب" }).click();
    await page.waitForURL("**/orders/*");
    await page.locator('li[aria-current="step"]').waitFor();
    const token = page.url().split("/").pop();
    const order = await db.order.findUniqueOrThrow({ where: { token } });
    ids.push(order.id);
    if (method === "pickup") {
      const admin = await page.context().newPage();
      await admin.goto(base + "/admin");
      await admin.getByLabel("البريد الإلكتروني").fill(process.env.ADMIN_EMAIL);
      await admin.getByLabel("كلمة المرور").fill(process.env.ADMIN_PASSWORD);
      await admin.getByRole("button", { name: "دخول", exact: true }).click();
      await admin.waitForURL("**/admin");
      await admin.goto(base + "/admin/orders/" + order.id);
      await admin
        .getByRole("button", { name: "تم التأكيد", exact: true })
        .click();
      await admin.getByRole("heading", { name: "تم التأكيد" }).waitFor();
      await page.bringToFront();
      await page.waitForFunction(
        () =>
          document.querySelector('li[aria-current="step"]')?.textContent ===
          "تم التأكيد",
        null,
        { timeout: 20000 },
      );
      await admin.goto(base + "/admin/settings");
      const qr = admin.getByAltText("رمز المنيو");
      await qr.waitFor();
      const png = PNG.sync.read(
        Buffer.from((await qr.getAttribute("src")).split(",")[1], "base64"),
      );
      const settings = await db.restaurant.findUniqueOrThrow({
        where: { id: 1 },
      });
      assert.equal(
        jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data,
        settings.publicUrl + "/menu",
      );
      await admin.close();
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Desktop/mobile, keyboard, menu, cart, both checkouts, admin, tracking and QR passed.",
  );
} finally {
  await browser.close();
  await db.orderItem.deleteMany({ where: { orderId: { in: ids } } });
  await db.order.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
}
