// Runs the built site against a temporary database. Never uses MONGODB_URI from .env.local.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

const PORT = 3199;
const BASE = `http://localhost:${PORT}`;
let db, server, students, admin, counter;
let phone = 9000000000;
let ip = 0;

async function call(path, { method = "POST", body = {}, cookie = "", from = `10.0.0.${++ip % 250}` } = {}) {
  const response = await fetch(BASE + path, {
    method,
    redirect: "manual",
    headers: { "Content-Type": "application/json", "x-real-ip": from, cookie },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = text;
  try { data = JSON.parse(text); } catch {}
  return { status: response.status, data, headers: response.headers };
}
const student = (name, extra = {}) => ({
  name, phone: String(++phone), school: "GHSS Test", class: "Plus One", sector: "Test", unit: "Unit", ...extra,
});
async function register(name, extra) {
  const body = student(name, extra);
  const result = await call("/api/register", { body });
  assert.equal(result.status, 201, JSON.stringify(result.data));
  return { ...(await students.findOne({ phone: body.phone })), url: result.data.url };
}
const login = async (password) =>
  (await call("/api/login", { body: { password } })).headers.get("set-cookie").split(";")[0];
const staff = (path, body, cookie = counter) => call(`/api/staff/${path}`, { body, cookie });

before(async () => {
  db = await MongoMemoryServer.create();
  const uri = db.getUri("test");
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, MONGODB_URI: uri, ADMIN_PASSWORD: "test-admin", COUNTER_PASSWORD: "test-counter", SESSION_SECRET: "test-secret" },
  });
  await mongoose.connect(uri);
  students = mongoose.connection.collection("biennale_registrations");
  for (let i = 0; ; i++) {
    try { await fetch(BASE); break; } catch (error) {
      if (i > 60) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  admin = await login("test-admin");
  counter = await login("test-counter");
});
after(async () => {
  server?.kill();
  await mongoose.disconnect();
  await db?.stop();
});

test("duplicate registration is refused, also in other spellings and at the same moment", async () => {
  const first = await register("M. Ali Khan");
  const again = await call("/api/register", { body: student("m ali  KHAN", { phone: `+91 ${first.phone}` }) });
  assert.equal(again.status, 409);
  assert.ok(!JSON.stringify(again.data).includes(first.token), "must not reveal the pass");

  const body = student("Same Moment");
  const all = await Promise.all(Array.from({ length: 5 }, () => call("/api/register", { body })));
  assert.deepEqual(all.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
  assert.equal(await students.countDocuments({ phone: body.phone }), 1);
});

test("20 students registering at once get 20 different IDs and tokens", async () => {
  const all = await Promise.all(Array.from({ length: 20 }, (_, i) => register(`Crowd ${"abcdefghijklmnopqrst"[i]}`)));
  assert.equal(new Set(all.map((s) => s.regId)).size, 20);
  assert.equal(new Set(all.map((s) => s.token)).size, 20);
  assert.ok(all.every((s) => /^HSB-\d{3,}$/.test(s.regId)));
});

test("the same pass scanned twice enters once and shows the first time", async () => {
  const { token } = await register("Scanned Twice");
  const first = await staff("checkin", { token });
  const second = await staff("checkin", { token });
  assert.equal(first.data.status, "ok");
  assert.equal(second.data.status, "already");
  assert.equal(second.data.student.enteredAt, first.data.student.enteredAt);
  assert.equal((await staff("checkin", { token: "HSB-001" })).data.status, "invalid");
});

test("QR and counter check-ins at the same moment: exactly one wins", async () => {
  const { _id, token } = await register("Two Doors");
  const all = await Promise.all(Array.from({ length: 30 }, (_, i) => staff("checkin", i % 2 ? { token } : { id: String(_id) })));
  assert.equal(all.filter((r) => r.data.status === "ok").length, 1);
  assert.equal(all.filter((r) => r.data.status === "already").length, 29);
});

test("undo works once, and only for the entry that was shown", async () => {
  const { _id } = await register("Undo Me");
  const id = String(_id);
  const { enteredAt } = (await staff("checkin", { id })).data.student;
  assert.equal((await staff("undo", { id, enteredAt: new Date(0).toISOString() })).status, 409);
  assert.equal((await staff("undo", { id, enteredAt })).status, 200);
  assert.equal((await staff("undo", { id, enteredAt })).status, 409);
  assert.equal((await staff("checkin", { id })).data.status, "ok");
});

test("roles: counter and signed-out visitors cannot use admin pages or APIs", async () => {
  const { _id, token, phone } = await register("Protected Person");
  const forged = counter.replace("counter.", "admin.");
  for (const [method, path] of [
    ["GET", "/api/admin/export"],
    ["POST", "/api/admin/settings"],
    ["PATCH", `/api/admin/registrations/${_id}`],
    ["DELETE", `/api/admin/registrations/${_id}`],
  ]) {
    assert.equal((await call(path, { method, cookie: counter })).status, 403, `counter ${method} ${path}`);
    assert.equal((await call(path, { method })).status, 401, `signed out ${method} ${path}`);
    assert.equal((await call(path, { method, cookie: forged })).status, 401, `forged ${method} ${path}`);
  }
  for (const path of ["search", "checkin", "undo", "spot"]) assert.equal((await staff(path, {}, "")).status, 401, path);
  assert.ok(await students.findOne({ _id }), "nothing was deleted");

  const page = (path, cookie) => call(path, { method: "GET", cookie });
  assert.equal((await page("/admin", counter)).headers.get("location"), "/counter");
  for (const path of ["/admin", "/admin/scan", "/counter"]) assert.equal((await page(path, "")).headers.get("location"), "/login");
  assert.equal((await page("/admin/scan", counter)).status, 200);
  assert.equal((await page("/admin", admin)).status, 200);

  const found = JSON.stringify((await staff("search", { query: "protected" })).data);
  assert.ok(found.includes("Protected Person") && !found.includes(phone) && !found.includes(token));
});

test("long names produce a full-size pass", async () => {
  mkdirSync("tests/output", { recursive: true });
  const names = { words: "Muhammed Abdurahman Kunhimarakkar Valiyaparambil Thangal", unbroken: "W".repeat(60) };
  for (const [file, name] of Object.entries(names)) {
    const { url } = await register(name, { school: "Government Model Higher Secondary School for Boys and Girls, Randathani East" });
    const image = Buffer.from(await (await fetch(`${BASE}${url}/pass.png`)).arrayBuffer());
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1080, 1920]);
    writeFileSync(`tests/output/${file}.png`, image); // check these by eye
  }
  assert.equal((await call("/api/register", { body: student("A".repeat(61)) })).status, 400);
});

test("invalid details are refused by the server", async () => {
  for (const extra of [{ phone: "12345" }, { phone: "5123456789" }, { class: "Plus Three" }, { name: "അലി" }, { school: "" }, { name: { $ne: 1 } }]) {
    assert.equal((await call("/api/register", { body: student("Valid Name", extra) })).status, 400, JSON.stringify(extra));
  }
});

test("search treats symbols as plain text", async () => {
  for (const query of [".*", "((", "[a-z]", "$$", "\\\\"]) {
    const result = await staff("search", { query });
    assert.equal(result.status, 200);
    assert.equal(result.data.students.length, 0, query);
  }
});

test("CSV neutralises formulas and includes entry time and method", async () => {
  const { token } = await register("Csv Person", { school: '=HYPERLINK("x")', unit: "@unit" });
  await staff("checkin", { token });
  const { data } = await call("/api/admin/export", { method: "GET", cookie: admin });
  const line = data.split("\r\n").find((row) => row.includes("Csv Person"));
  assert.match(line, /"'=HYPERLINK\(""x""\)"/);
  assert.match(line, /"'@unit"/);
  assert.match(line, /"qr"$/);
});

test("closed registration stops the public but not the counter", async () => {
  const set = (registrationOpen) => call("/api/admin/settings", { cookie: admin, body: { registrationOpen } });
  await set(false);
  try {
    assert.equal((await call("/api/register", { body: student("Too Late") })).status, 403);
    const body = student("Walk In");
    const all = await Promise.all([staff("spot", body), staff("spot", body)]);
    assert.deepEqual(all.map((r) => r.data.status).sort(), ["duplicate", "ok"]);
    assert.equal((await students.findOne({ phone: body.phone })).entryMethod, "spot");
  } finally {
    await set(true);
  }
});

test("find-pass needs the right name and phone; passes stay out of search engines", async () => {
  const { url, phone } = await register("Lost Pass");
  assert.equal((await call("/api/find-pass", { body: { name: "LOST pass", phone } })).data.url, url);
  assert.equal((await call("/api/find-pass", { body: { name: "Wrong", phone } })).status, 404);
  assert.match((await call(url, { method: "GET" })).headers.get("x-robots-tag"), /noindex/);
  assert.equal((await call("/ticket/HSB-001", { method: "GET" })).status, 404);
});

test("rate limits block login, find-pass and registration", async () => {
  // Blocked attempts are counted per time window; going well past the limit keeps this reliable.
  const blocked = async (count, path, body) => {
    const all = await Promise.all(Array.from({ length: count }, () => call(path, { body, from: "172.16.0.9" })));
    return all.some((r) => r.status === 429);
  };
  assert.ok(await blocked(25, "/api/login", { password: "wrong" }));
  assert.ok(await blocked(12, "/api/find-pass", { name: "No One", phone: "9123456789" }));
  assert.ok(await blocked(125, "/api/register", {}));
});
