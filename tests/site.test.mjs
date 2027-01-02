// Runs the built site against a temporary database. Never uses MONGODB_URI from .env.local.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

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
  name, phone: String(++phone), school: "GHSS Test", class: "Plus One", sector: "Puthanathani", unit: "Unit", ...extra,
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

// ---------- Sectors ----------

test("only listed sectors are accepted, in every form", async () => {
  const body = student("Wrong Sector", { sector: "AJGSH" });
  const saved = await register("Right Sector");
  for (const result of [
    await call("/api/register", { body }),
    await staff("spot", body),
    await call(`/api/admin/registrations/${saved._id}`, { method: "PATCH", cookie: admin, body }),
  ]) {
    assert.equal(result.status, 400);
    assert.ok(result.data.errors.sector);
  }
  assert.equal((await students.findOne({ _id: saved._id })).sector, "Puthanathani");
});

test("a registration with an old sector still works and is shown as not in the list", async () => {
  const { _id, token, url } = await register("Old Sector");
  await students.updateOne({ _id }, { $set: { sector: "OLDTOWN" } });
  assert.equal((await call(url, { method: "GET" })).status, 200);
  assert.equal((await staff("checkin", { token })).data.status, "ok");
  assert.match((await call("/admin?sector=OLDTOWN", { method: "GET", cookie: admin })).data, /OLDTOWN (<!-- -->)?\(not in list\)/);
  await students.deleteOne({ _id });
});

// ---------- Certificates ----------

const setWindow = (body, cookie = admin) => call("/api/admin/certificate-window", { body, cookie });
const get = (path, cookie = "") => call(path, { method: "GET", cookie });
const settings = () => mongoose.connection.collection("biennale_settings");

/** Downloads a PDF and returns its pages with the text on each. */
async function pdf(path, cookie = "") {
  const response = await fetch(BASE + path, { headers: { cookie } });
  assert.equal(response.status, 200, path);
  assert.equal(response.headers.get("content-type"), "application/pdf");
  const file = await getDocument({ data: new Uint8Array(await response.arrayBuffer()), verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= file.numPages; i++) {
    const page = await file.getPage(i);
    const items = (await page.getTextContent()).items.filter((item) => item.str.trim());
    pages.push({ width: page.view[2], height: page.view[3], items, text: items.map((item) => item.str).join("") });
  }
  return pages;
}

test("student certificate: needs check-in and an open window, and undo takes it away", async () => {
  const { _id, token, url } = await register("Certificate Student");
  const id = String(_id);
  const path = `${url}/certificate`;
  const refused = async (pattern) => {
    const result = await get(path);
    assert.equal(result.status, 403);
    assert.match(result.data, pattern);
  };
  const page = async () => (await get(url)).data;

  await refused(/attended/); // not checked in, never opened
  assert.ok(!/Certificates will be available/.test(await page()));

  const { enteredAt } = (await staff("checkin", { token })).data.student;
  await refused(/available soon/); // closed by default
  assert.match(await page(), /Certificates will be available soon/);

  await setWindow({ action: "open" });
  const [certificate] = await pdf(path);
  assert.equal(certificate.text, "Certificate Student");
  assert.ok((await page()).includes(path));

  await staff("undo", { id, enteredAt });
  await refused(/attended/); // window still open
  assert.ok(!(await page()).includes(path));
  await staff("checkin", { token });
  await pdf(path);

  await setWindow({ action: "close" });
  await refused(/has closed/);
  assert.match(await page(), /Certificate download has closed/);

  const hour = 3_600_000;
  const at = (start, end) => settings().updateOne({ _id: "settings" }, { $set: { certStart: new Date(Date.now() + start), certEnd: new Date(Date.now() + end) } });
  await at(hour, 2 * hour);
  await refused(/available soon/);
  await at(-2 * hour, -1000);
  await refused(/has closed/);
  await at(-hour, 1500);
  await pdf(path);
  await new Promise((resolve) => setTimeout(resolve, 1600));
  await refused(/has closed/); // expired by itself

  assert.equal((await get("/ticket/HSB-001/certificate")).status, 404);
});

test("window times are Indian time and are checked", async () => {
  assert.equal((await setWindow({ action: "schedule", start: "2027-01-10T17:00", end: "2027-01-12T20:30" })).status, 200);
  const saved = await settings().findOne({ _id: "settings" });
  assert.equal(saved.certStart.toISOString(), "2027-01-10T11:30:00.000Z");
  assert.equal(saved.certEnd.toISOString(), "2027-01-12T15:00:00.000Z");
  assert.match((await get("/admin", admin)).data, /value="2027-01-10T17:00"/);

  for (const body of [
    { action: "schedule", start: "2027-01-12T17:00", end: "2027-01-10T17:00" },
    { action: "schedule", start: "2027-01-12T17:00", end: "" },
    { action: "schedule", start: "nonsense", end: { $ne: 1 } },
    { action: "other" },
  ]) assert.equal((await setWindow(body)).status, 400, JSON.stringify(body));

  assert.equal((await setWindow({ action: "schedule", start: "", end: "" })).data.status, "soon");
  assert.notEqual((await settings().findOne({ _id: "settings" })).registrationOpen, false);
});

test("certificate APIs refuse the counter role and signed-out visitors", async () => {
  const { _id, token } = await register("Role Check");
  await staff("checkin", { token });
  for (const path of ["/api/admin/certificates", "/api/admin/certificates?preview=1", `/api/admin/certificates/${_id}`]) {
    assert.equal((await get(path, counter)).status, 403, path);
    assert.equal((await get(path)).status, 401, path);
  }
  assert.equal((await setWindow({ action: "open" }, counter)).status, 403);
  assert.equal((await setWindow({ action: "open" }, "")).status, 401);
  assert.ok(!/certificate/i.test((await get("/counter", counter)).data));
  assert.equal((await get("/certificate-template.png")).status, 307);
  assert.notEqual((await get("/_next/image?url=%2Fcertificate-template.png&w=1080&q=75")).status, 200);
});

test("admin downloads while closed: one student, all, and by sector", async () => {
  await setWindow({ action: "schedule", start: "", end: "" });
  const here = await register("Kanmanam Person", { sector: "Kanmanam" });
  const absent = await register("Absent Person", { sector: "Kanmanam" });
  await staff("checkin", { token: here.token });

  assert.equal((await pdf(`/api/admin/certificates/${here._id}`, admin))[0].text, "Kanmanam Person");
  assert.equal((await get(`/api/admin/certificates/${absent._id}`, admin)).status, 409);
  assert.equal((await get("/api/admin/certificates/zzz", admin)).status, 404);

  assert.deepEqual((await pdf("/api/admin/certificates?sector=Kanmanam", admin)).map((p) => p.text), ["Kanmanam Person"]);
  const all = await pdf("/api/admin/certificates", admin);
  assert.equal(all.length, await students.countDocuments({ enteredAt: { $ne: null } }));
  assert.ok(!all.some((p) => p.text === "Absent Person"));
  assert.equal((await get("/api/admin/certificates?sector=Vettichira", admin)).status, 404);
});

test("certificate names are centred and fit the line, however long", async () => {
  const wide = await register("W".repeat(59) + "M");
  await staff("checkin", { token: wide.token });
  const pages = [
    ...(await pdf("/api/admin/certificates?preview=1", admin)),
    ...(await pdf(`/api/admin/certificates/${wide._id}`, admin)),
  ];
  assert.equal(pages.length, 3);
  for (const { width, height, items } of pages) {
    assert.ok(Math.abs(width / height - 1307 / 924) < 0.01, "template shape");
    assert.equal(new Set(items.map((item) => item.transform[5])).size, 1, "one line");
    const left = Math.min(...items.map((item) => item.transform[4]));
    const right = Math.max(...items.map((item) => item.transform[4] + item.width));
    assert.ok(left >= width * 0.18 && right <= width * 0.82, `inside the line: ${left} to ${right}`);
    assert.ok(Math.abs((left + right) / 2 - width / 2) < 2, "centred");
  }
});

// ---------- WhatsApp reports ----------

/** Opens the reports page and returns the exact text of each preview. */
async function reports(sector = "Vettichira") {
  const { status, data } = await get(`/admin/reports?${new URLSearchParams({ sector })}`, admin);
  assert.equal(status, 200);
  const decode = (html) => html.replace(/<!--.*?-->/g, "").replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const text = Object.fromEntries([...data.matchAll(/<pre[^>]*data-report="(\w+)"[^>]*>([\s\S]*?)<\/pre>/g)].map((m) => [m[1], decode(m[2])]));
  return { html: data, links: [...data.matchAll(/href="(https:\/\/wa\.me[^"]+)"/g)].map((m) => decode(m[1])), ...text };
}
let fake = 0;
const add = (sector, registered, entered, name = (i) => `Student ${i}`) =>
  students.insertMany(Array.from({ length: registered }, (_, i) => ({
    regId: `R-${++fake}`, token: `secret-token-${fake}`, name: name(i), nameKey: `r${fake}`, phone: String(8000000000 + fake),
    school: "S", class: "Plus One", sector, unit: "U", enteredAt: i < entered ? new Date() : null, createdAt: new Date(),
  })));
const withoutTime = (text) => text.replace(/🗓 \d\d [A-Z][a-z]{2} \d{4}, \d{1,2}:\d\d [AP]M/, "🗓 TIME");
const TOP = "*HIGHER SECONDARY STUDENTS' BIENNALE*\n_SSF Puthanathani Division_\n\n";
const A_TO_Z = ["Athavanad", "Kalpakanchery", "Kanmanam", "Parammalangadi", "Pattarnadakkavu", "Puthanathani",
  "Randathani East", "Randathani West", "Thirunavaya", "Thuvvakkad", "Valavannoor", "Vettichira"];

test("reports with no students at all show zeros, never NaN", async () => {
  await students.deleteMany({});
  const page = await reports();
  assert.equal(withoutTime(page.registration), `${TOP}📋 *Registration Status*\n🗓 TIME\n\n${A_TO_Z.map((s, i) => `${i + 1}. ${s}: *0*`).join("\n")}\n\n*Total: 0*\n\n🔗 Register: https://biennaleptni.vercel.app/`);
  assert.equal(withoutTime(page.checkin), `${TOP}✅ *Check-in Status*\n🗓 TIME\n\n${A_TO_Z.map((s, i) => `${i + 1}. ${s}: *0/0* (0%)`).join("\n")}\n\n*Entered: 0/0* (0%)\n*Yet to arrive: 0*`);
  assert.equal(withoutTime(page.sector), `${TOP}📍 *Vettichira Sector*\n🗓 TIME\n\nNo students registered yet\n\n*Entered: 0/0*`);
  assert.ok(!page.html.includes("NaN"));
});

test("reports sort, count old sectors as Other, and match the exact format", async () => {
  await add("Vettichira", 24, 20);
  await add("Athavanad", 18, 12);
  await add("Kanmanam", 3, 3);
  await add("Puthanathani", 3, 0);
  await add("OLDTOWN", 30, 1);
  await add("old town 2", 2, 1);
  const page = await reports();

  const registered = page.registration.split("\n").filter((line) => /^\d+\. /.test(line));
  assert.deepEqual(registered.slice(0, 5), ["1. Vettichira: *24*", "2. Athavanad: *18*", "3. Kanmanam: *3*", "4. Puthanathani: *3*", "5. Kalpakanchery: *0*"]);
  assert.equal(registered.length, 13);
  assert.equal(registered[12], "13. Other: *32*");
  assert.match(page.registration, /\n\n\*Total: 80\*\n\n/);

  const entered = page.checkin.split("\n").filter((line) => /^\d+\. /.test(line));
  assert.deepEqual(entered.slice(0, 4), ["1. Kanmanam: *3/3* (100%)", "2. Vettichira: *20/24* (83%)", "3. Athavanad: *12/18* (67%)", "4. Kalpakanchery: *0/0* (0%)"]);
  assert.equal(entered[12], "13. Other: *2/32* (6%)");
  assert.ok(page.checkin.endsWith("\n\n*Entered: 37/80* (46%)\n*Yet to arrive: 43*"));
  assert.ok((await reports("Other")).sector.endsWith("*Entered: 2/32*"));
});

test("sector report: clean names, entered first, nothing private, and links carry the exact text", async () => {
  await add("Valavannoor", 3, 1, (i) => ["Zed *Bold*", "_Under_ ~Strike~", "Amina `Code`\nK"][i]);
  const page = await reports("Valavannoor");
  assert.equal(withoutTime(page.sector), `${TOP}📍 *Valavannoor Sector*\n🗓 TIME\n\n✅ Zed Bold\n▫️ Amina Code K\n▫️ Under Strike\n\n*Entered: 1/3*`);
  assert.ok(!/secret-token|80000\d{5}|\/ticket\//.test(page.html), "no phone numbers or pass links");

  assert.equal(page.links.length, 3);
  assert.deepEqual(page.links.map((link) => new URL(link).searchParams.get("text")), [page.registration, page.checkin, page.sector]);
  assert.ok(page.links.every((link) => link.startsWith("https://wa.me/?text=") && link.length <= 2000));
});

test("a sector with 120 names is listed in full and copied instead of linked", async () => {
  await add("Thirunavaya", 120, 50, (i) => `Muhammed Student ${i}`);
  const page = await reports("Thirunavaya");
  assert.equal(page.sector.match(/^(✅|▫️) /gmu).length, 120);
  assert.ok(page.sector.endsWith("*Entered: 50/120*"));
  assert.equal(page.links.length, 2, "only the two short reports use a link");
});

test("reports are for the admin only", async () => {
  for (const [cookie, to] of [[counter, "/counter"], ["", "/login"]]) {
    const result = await get("/admin/reports", cookie);
    assert.equal(result.status, 307);
    assert.equal(result.headers.get("location"), to);
    assert.ok(!result.data.includes("Registration Status"));
  }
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
