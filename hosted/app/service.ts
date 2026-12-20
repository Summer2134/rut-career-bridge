import { random, derive, digest, matches } from "./credentials.ts";
type Identity = { userId: string; email: string } | null;
type User = {
  id: number;
  name: string;
  info: string;
  role: string;
  status: string;
  file: number;
};
class Problem extends Error {}
const requireValue = (ok: unknown, msg = "Действие недоступно") => {
  if (!ok) throw new Problem(msg);
};
const json = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function serve(
  req: Request,
  env: Cloudflare.Env,
  identity: Identity,
) {
  try {
    const db = env.DB!,
      bucket = env.BUCKET!;
    const sql = (q: string, ...args: any[]) =>
      args.length ? db.prepare(q).bind(...args) : db.prepare(q);
    const list = async (q: string, ...args: any[]) =>
      (await sql(q, ...args).all()).results;
    const action = new URL(req.url).pathname.split("/").pop();
    if (action !== "transcript")
      requireValue(
        req.method === "POST" && req.headers.get("X-Bridge") === "1",
      );
    const d = req.method === "POST" ? await req.formData() : new FormData();
    function val(name: string, max = 160, min = 1) {
      const v = d.get(name);
      if (typeof v !== "string" || v.trim().length < min || v.length > max)
        throw new Problem("Проверьте заполнение полей");
      return v.trim();
    }
    function id(key: string) {
      const n = Number(val(key));
      requireValue(Number.isSafeInteger(n) && n > 0);
      return n;
    }
    async function limit(key: string, max: number) {
      const time = Math.floor(Date.now() / 1000);
      await sql("DELETE FROM throttle WHERE expires<=?", time).run();
      const row = await sql(
        "INSERT INTO throttle(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
        key,
        time + 600,
      ).first<{ count: number }>();
      requireValue(
        row && row.count <= max,
        "Слишком много попыток. Попробуйте через 10 минут.",
      );
    }
    if (action === "admin") {
      const adminDigest = env.ADMIN_DIGEST;
      const bytes = new TextEncoder().encode(
        val("login") + ":" + val("password"),
      );
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      if (
        !adminDigest ||
        adminDigest.length !== 64 ||
        hash.reduce(
          (diff, b, i) =>
            diff | (b ^ parseInt(adminDigest.slice(2 * i, 2 * i + 2), 16)),
          0,
        ) !== 0
      ) {
        await limit(
          "admin:" +
            (await digest(req.headers.get("cf-connecting-ip") || "unknown")),
          15,
        );
        return json({ error: "Неверный логин или пароль" }, 403);
      }
      if (d.has("decision")) {
        const table = val("table"),
          status = val("decision");
        requireValue(
          ["users", "posts"].includes(table) &&
            ["approved", "rejected"].includes(status),
        );
        await sql(
          "UPDATE " + table + " SET status=? WHERE id=? AND status!='closed'",
          status,
          id("id"),
        ).run();
      }
      return json({
        users: await list(
          "SELECT id,name,role,info,status FROM users ORDER BY status='pending' DESC,id DESC",
        ),
        posts: await list(
          "SELECT p.id,p.title,p.text,p.city,p.salary,p.type,p.format,p.exp,p.status,u.name,u.info,s.name recipient FROM posts p JOIN users u ON p.owner=u.id LEFT JOIN users s ON s.id=p.student WHERE p.status!='closed' ORDER BY p.status='pending' DESC,p.id DESC",
        ),
      });
    }
    const now = Math.floor(Date.now() / 1000);
    const raw = req.headers
      .get("cookie")
      ?.match(/(?:^|;\s*)rut_sid=([a-f0-9]{64})(?:;|$)/)?.[1];
    const token = raw ? await digest(raw) : null;
    const cookie = (v: string, age: number) =>
      "rut_sid=" +
      v +
      "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
      age +
      (new URL(req.url).protocol === "https:" ? "; Secure" : "");
    let setCookie = "";
    const current = async () =>
      token
        ? sql(
            "SELECT u.id,u.name,u.role,u.info,u.status,u.file FROM users u JOIN sessions s ON u.id=s.uid WHERE s.token=? AND s.expires>?",
            token,
            now,
          ).first<User>()
        : null;
    let u = await current();
    if (action === "register" || action === "login" || action === "legacy") {
      const ip = req.headers.get("cf-connecting-ip");
      if (ip) await limit("ip:" + (await digest(ip)), 60);
      let uid: number;
      if (action === "legacy") {
        const old =
          identity &&
          (await sql(
            "SELECT id FROM users WHERE identity=? AND login IS NULL",
            identity.userId,
          ).first<{ id: number }>());
        if (!old)
          throw new Problem(
            "Старый профиль не найден. Зарегистрируйтесь по логину и паролю.",
          );
        uid = old.id;
      } else {
        const login = val("login", 32, 3).normalize("NFC").toLowerCase();
        requireValue(
          /^[а-яёa-z0-9_.-]{3,32}$/.test(login) && login !== "admin",
          "Введите логин из 3–32 букв, цифр, точек, дефисов или подчёркиваний. Логин admin зарезервирован.",
        );
        const password = d.get("password");
        if (
          typeof password !== "string" ||
          password.length > 160 ||
          password.trim().length < 8
        )
          throw new Problem("Введите пароль от 8 до 160 символов");
        if (action === "register") {
          const role = val("role");
          requireValue(
            ["teacher", "employer", "student"].includes(role) &&
              d.get("consent") === "on",
            "Выберите роль и подтвердите согласие",
          );
          const salt = random();
          const created = await sql(
            "INSERT OR IGNORE INTO users(identity,login,salt,verifier,name,role,info,status) VALUES(?,?,?,?,?,?,?,'pending') RETURNING id",
            "local:" + random(),
            login,
            salt,
            await derive(password, salt),
            val("name"),
            role,
            val("info"),
          ).first<{ id: number }>();
          if (!created)
            throw new Problem("Логин занят. Выберите другой или войдите.");
          uid = created.id;
        } else {
          await limit("account:" + (await digest(login)), 12);
          const account = await sql(
            "SELECT id,salt,verifier FROM users WHERE login=?",
            login,
          ).first<{ id: number; salt: string; verifier: string }>();
          const check = await derive(password, account?.salt || random());
          if (!account || !matches(check, account.verifier))
            throw new Problem("Неверный логин или пароль");
          uid = account.id;
        }
      }
      const secret = random(),
        ttl = 7 * 86400;
      await sql(
        "DELETE FROM sessions WHERE expires<=? OR token=?",
        now,
        token || "",
      ).run();
      await sql(
        "INSERT INTO sessions(token,uid,expires) VALUES (?,?,?)",
        await digest(secret),
        uid,
        now + ttl,
      ).run();
      setCookie = cookie(secret, ttl);
      u = await sql(
        "SELECT id,name,role,info,status,file FROM users WHERE id=?",
        uid,
      ).first<User>();
    } else if (action === "logout") {
      if (token) await sql("DELETE FROM sessions WHERE token=?", token).run();
      setCookie = cookie("", 0);
      u = null;
    }
    if (action === "transcript") {
      if (!u || !u.file || u.role !== "student")
        return new Response(null, { status: 404 });
      const obj = await bucket.get("private/" + u.id + ".pdf");
      return obj
        ? new Response(obj.body, {
            headers: {
              "Content-Type": "application/pdf",
              "Cache-Control": "private,no-store",
              "Content-Disposition": 'attachment; filename="transcript.pdf"',
              "X-Content-Type-Options": "nosniff",
            },
          })
        : new Response(null, { status: 404 });
    }
    if (
      !["register", "login", "state", "legacy", "logout"].includes(action || "")
    ) {
      if (!u) throw new Problem("Сначала создайте профиль");
      if (action === "upload" || action === "delete") {
        requireValue(u.role === "student");
        const key = "private/" + u.id + ".pdf";
        if (action === "upload") {
          const f = d.get("file");
          if (
            !f ||
            typeof f === "string" ||
            f.size > 5242880 ||
            !(
              (await f.slice(0, 5).text()) === "%PDF-" &&
              (await f.slice(-1024).text()).includes("%%EOF")
            )
          )
            throw new Problem("Нужен PDF до 5 МБ");
          await bucket.put(key, await f.arrayBuffer());
        } else await bucket.delete(key);
        await sql(
          "UPDATE users SET file=? WHERE id=?",
          action === "upload" ? 1 : 0,
          u.id,
        ).run();
        u = await current();
      } else if (action === "withdraw") {
        await sql(
          "UPDATE posts SET status='closed' WHERE owner=? AND id=?",
          u.id,
          id("id"),
        ).run();
      } else {
        requireValue(
          u.status === "approved",
          "Сначала нужно одобрение профиля",
        );
        if (action === "post" && u.role === "employer") {
          await sql(
            "INSERT INTO posts(owner,title,salary,city,type,format,exp,text,status) VALUES(?,?,?,?,?,?,?,?,'pending')",
            u.id,
            val("title"),
            val("salary"),
            val("city"),
            val("type"),
            val("format"),
            val("exp"),
            val("text", 4000, 15),
          ).run();
        } else if (action === "post" && u.role === "teacher") {
          const student = id("student");
          requireValue(
            await sql(
              "SELECT id FROM users WHERE role='student' AND status='approved' AND id=?",
              student,
            ).first(),
          );
          await sql(
            "INSERT INTO posts(owner,student,text,status) VALUES(?,?,?,'pending')",
            u.id,
            student,
            val("text", 4000, 15),
          ).run();
        } else if (action === "apply" && u.role === "student") {
          const email = val("email");
          requireValue(
            /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),
            "Проверьте почту для ответа",
          );
          const result = await sql(
            "INSERT OR IGNORE INTO applications(job,student,email,text) SELECT p.id,?,?,? FROM posts p JOIN users u ON p.owner=u.id WHERE p.id=? AND p.title IS NOT NULL AND p.status='approved' AND u.status='approved'",
            u.id,
            email,
            val("text", 3000),
            id("job"),
          ).run();
          requireValue(
            result.meta.changes,
            "Вы уже откликнулись или вакансия закрыта",
          );
        } else throw new Problem("Действие недоступно");
      }
    }
    const [students, jobs, reviews, mine, apps] = await Promise.all([
      list(
        "SELECT id,name,info FROM users WHERE status='approved' AND role='student' ORDER BY id DESC",
      ),
      list(
        "SELECT p.id,p.title,p.salary,p.city,p.type,p.format,p.exp,p.text,u.info company FROM posts p JOIN users u ON u.id=p.owner WHERE p.status='approved' AND u.status='approved' AND p.title IS NOT NULL ORDER BY p.id DESC",
      ),
      list(
        "SELECT p.id,p.student,p.text,u.name author,u.info department FROM posts p JOIN users u ON u.id=p.owner JOIN users s ON s.id=p.student WHERE p.status='approved' AND u.status='approved' AND s.status='approved' ORDER BY p.id DESC",
      ),
      u
        ? list(
            "SELECT id,student,title,text,status FROM posts WHERE owner=? AND status!='closed' ORDER BY id DESC",
            u.id,
          )
        : [],
      u?.status === "approved"
        ? list(
            "SELECT a.job,a.student,a.text,a.email,s.name,p.title FROM applications a JOIN users s ON s.id=a.student JOIN posts p ON p.id=a.job WHERE " +
              (u.role === "employer"
                ? "p.owner=? AND s.status='approved'"
                : "a.student=?") +
              " ORDER BY a.id DESC",
            u.id,
          )
        : [],
    ]);
    const response = json({
      signed: !!u,
      me: u ?? null,
      students,
      jobs,
      reviews,
      mine,
      apps,
    });
    if (setCookie) response.headers.set("Set-Cookie", setCookie);
    return response;
  } catch (e) {
    if (e instanceof Problem) return json({ error: e.message }, 400);
    console.error("Request failed", e instanceof Error ? e.name : "failure");
    return json(
      { error: "Ошибка сервера. Обновите страницу и повторите попытку." },
      500,
    );
  }
}
