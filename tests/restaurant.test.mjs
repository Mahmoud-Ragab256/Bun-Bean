import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
dotenv.config({ path: "apps/api/.env" });
const origin = process.env.WEB_ORIGIN;
if (
  !["localhost", "127.0.0.1"].includes(new URL(origin).hostname) ||
  !["localhost", "127.0.0.1"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw Error("Use a local development database and preview for this suite");
const db = new PrismaClient();
const keys = [];
after(async () => {
  const orders = await db.order.findMany({
    where: { key: { in: keys } },
    select: { id: true },
  });
  await db.orderItem.deleteMany({
    where: { orderId: { in: orders.map((o) => o.id) } },
  });
  await db.order.deleteMany({ where: { key: { in: keys } } });
  await db.$disconnect();
});
const request = (path, body, method = "POST", cookie = "") =>
  fetch(origin + "/api/" + path, {
    method: body === undefined ? "GET" : method,
    headers: { origin, cookie, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
test("guest ordering, server pricing, admin permissions and tracking", async (t) => {
  const { products } = await (await request("menu")).json(),
    p = products.find((p) => p.available && p.addons.length),
    a = p.addons[0];
  const r = await (await request("restaurant")).json(),
    zone = r.zones.find((z) => z.active);
  const payload = {
    key: randomUUID(),
    name: "اختبار آلي",
    phone: "01000000000",
    method: "pickup",
    fee: 0,
    lines: [
      { product: p.id, quantity: 2, addons: [a.id], unit: p.price + a.price },
    ],
  };
  keys.push(payload.key);
  const login = await request("auth/login", {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  assert.equal(login.status, 201);
  const cookie = login.headers.getSetCookie()[0].split(";")[0];
  await t.test("authorization", async () => {
    assert.equal((await request("admin/orders")).status, 401);
    assert.equal(
      (await request("admin/orders", undefined, "GET", cookie)).status,
      200,
    );
  });
  await t.test("current price and option relationships", async () => {
    for (const [override, code] of [
      [{ addons: ["invalid"] }, 400],
      [{ unit: 1 }, 409],
      [{ quantity: 0 }, 400],
    ])
      assert.equal(
        (
          await request("orders", {
            ...payload,
            lines: [{ ...payload.lines[0], ...override }],
          })
        ).status,
        code,
      );
  });
  let track;
  await t.test("concurrent checkout returns one order", async () => {
    const results = await Promise.all([
      request("orders", payload),
      request("orders", payload),
    ]);
    for (const res of results) assert.equal(res.status, 201);
    const [left, right] = await Promise.all(results.map((r) => r.json()));
    assert.equal(left.token, right.token);
    track = left.token;
    assert.equal(await db.order.count({ where: { key: payload.key } }), 1);
  });
  const order = await db.order.findUniqueOrThrow({
    where: { key: payload.key },
  });
  await t.test("status transitions and public tracking", async () => {
    const change = (from, to) =>
      request(
        "admin/orders/" + order.id,
        { from, to, reason: "" },
        "PATCH",
        cookie,
      );
    assert.equal((await change("pending", "completed")).status, 409);
    assert.equal((await change("pending", "confirmed")).status, 200);
    assert.equal((await change("pending", "confirmed")).status, 409);
    const o = await (await request("orders/" + track)).json();
    assert.equal(o.status, "confirmed");
    assert.equal(o.phone, undefined);
    assert.equal(o.address, undefined);
  });
  await t.test("menu price changes preserve snapshots", async () => {
    try {
      await db.product.update({
        where: { id: p.id },
        data: { price: p.price + 500 },
      });
      const o = await (await request("orders/" + track)).json();
      assert.equal(o.total, 2 * (p.price + a.price));
      assert.equal(o.items[0].unit, p.price + a.price);
    } finally {
      await db.product.update({
        where: { id: p.id },
        data: { price: p.price },
      });
    }
  });
  await t.test("delivery and cash total", async () => {
    const key = randomUUID();
    keys.push(key);
    const res = await request("orders", {
      ...payload,
      key,
      method: "delivery",
      zone: zone.id,
      address: "عنوان تجريبي",
      fee: zone.fee,
    });
    assert.equal(res.status, 201);
    const o = await (
      await request("orders/" + (await res.json()).token)
    ).json();
    assert.equal(o.total, 2 * (p.price + a.price) + zone.fee);
  });
  await t.test("paused checkout", async () => {
    try {
      await db.restaurant.update({ where: { id: 1 }, data: { paused: true } });
      assert.equal(
        (await request("orders", { ...payload, key: randomUUID() })).status,
        409,
      );
      assert.equal((await request("menu")).status, 200);
    } finally {
      await db.restaurant.update({
        where: { id: 1 },
        data: { paused: r.paused },
      });
    }
  });
  await request("auth/logout", {}, "POST", cookie);
});
