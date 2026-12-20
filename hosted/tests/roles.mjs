import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { serve } from "../app/service.ts";
import assert from "node:assert/strict";
const db = new DatabaseSync(":memory:");
for (const name of readdirSync("drizzle")
  .filter((x) => x.endsWith(".sql"))
  .sort())
  db.exec(readFileSync("drizzle/" + name, "utf8"));
const admin = { login: "admin", password: randomUUID() };
const objects = new Map();
const env = {
  ADMIN_DIGEST: createHash("sha256")
    .update("admin:" + admin.password)
    .digest("hex"),
  DB: {
    prepare(q) {
      const st = db.prepare(q);
      let a = [];
      return {
        bind(...args) {
          a = args;
          return this;
        },
        all() {
          return { results: st.all(...a) };
        },
        first() {
          return st.get(...a);
        },
        run() {
          return { meta: st.run(...a) };
        },
      };
    },
  },
  BUCKET: {
    put: (k, body) => objects.set(k, { body }),
    get: (k) => objects.get(k),
    delete: (k) => objects.delete(k),
  },
};
const cookies = {},
  password = randomUUID();
async function call(role, action = "state", d = {}, status = 200) {
  if (action === "register") d = { ...d, login: role || "admin", password };
  if (action === "apply") d = { ...d, email: role + "@example.org" };
  const f = new FormData();
  for (const [k, v] of Object.entries(d)) f.append(k, v);
  const headers = { "X-Bridge": "1", cookie: cookies[role] || "" };
  const r = await serve(
    new Request(
      "https://localhost/api/" + action,
      action === "transcript"
        ? { headers }
        : { method: "POST", headers, body: f },
    ),
    env,
    null,
  );
  const cookie = r.headers.get("set-cookie");
  if (cookie) {
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Secure/);
    cookies[role] = cookie.split(";")[0];
  }
  assert.equal(r.status, status, action);
  return action === "transcript" ? r.text() : r.json();
}
const approve = (table, id) =>
  call(null, "admin", { ...admin, table, id, decision: "approved" });
await call(null, "admin", { login: "admin", password: "incorrect" }, 403);
await call(null, "register", { role: "admin", consent: "on" }, 400);
for (const role of ["student", "teacher", "employer", "second"]) {
  const { me } = await call(role, "register", {
    name: role,
    role: role === "second" ? "employer" : role,
    info: "МИИТ",
    consent: "on",
  });
  assert.equal(me.status, "pending");
  if (role === "student") assert.equal((await call(null)).students.length, 0);
  await approve("users", me.id);
  assert.equal((await call(role)).me.status, "approved");
}
const text = "Тестовое сообщение для проверки";
await call("student", "post", { text }, 400);
await call("teacher", "post", { text, student: 1 });
await call("employer", "post", {
  title: "Инженер",
  city: "Москва",
  salary: "100 000 ₽",
  type: "Стажировка",
  format: "Офис",
  exp: "Без опыта",
  text,
});
assert.equal((await call(null)).jobs.length, 0);
await approve("posts", 1);
await approve("posts", 2);
assert.equal((await call(null)).reviews.length, 1);
assert.equal((await call(null)).jobs.length, 1);
await call("student", "apply", { job: 2, text });
await call("student", "apply", { job: 2, text }, 400);
assert.equal((await call("second")).apps.length, 0);
assert.equal((await call("employer")).apps[0].email, "student@example.org");
const pdf = "%PDF-1.6\n%%EOF";
await call("student", "upload", { file: new File([pdf], "test.pdf") });
await call("teacher", "transcript", {}, 404);
assert.equal(await call("student", "transcript"), pdf);
await call("student", "delete");
await call("student", "transcript", {}, 404);
console.log("Roles, admin login, approvals, privacy and applications OK");

const old = cookies.student;
await call("student", "logout");
cookies.student = old;
assert.equal((await call("student")).me, null);
await call(
  "student",
  "login",
  { login: "student", password: randomUUID() },
  400,
);
assert.equal(
  (await call("student", "login", { login: "STUDENT", password })).me.id,
  1,
);
assert.notEqual(cookies.student, old);
await call(
  "student",
  "register",
  { name: "Иван", role: "student", info: "Курс", consent: "on" },
  400,
);
assert.equal((await call(null)).me, null);
assert.equal(
  db.prepare("select verifier from users where id=1").get().verifier ===
    password,
  false,
);
console.log("Password, duplicate login, logout and session checks OK");
