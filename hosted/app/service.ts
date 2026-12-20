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
    if (action === "admin") {
      const digest = env.ADMIN_DIGEST;
      const bytes = new TextEncoder().encode(
        val("login") + ":" + val("password"),
      );
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      if (
        !digest ||
        digest.length !== 64 ||
        hash.reduce(
          (diff, b, i) =>
            diff | (b ^ parseInt(digest.slice(2 * i, 2 * i + 2), 16)),
          0,
        ) !== 0
      )
        return json({ error: "Неверный логин или пароль" }, 403);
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
    const current = () =>
      identity
        ? sql(
            "SELECT id,name,role,info,status,file FROM users WHERE identity=?",
            identity.userId,
          ).first<User>()
        : null;
    let u = await current();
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
    if (action === "register") {
      requireValue(
        identity && !u && d.get("consent") === "on",
        "Войдите в аккаунт или обновите страницу",
      );
      const role = val("role");
      requireValue(["teacher", "employer", "student"].includes(role));
      await sql(
        "INSERT INTO users(identity,name,role,info,status) VALUES(?,?,?,?,'pending')",
        identity!.userId,
        val("name"),
        role,
        val("info"),
      ).run();
      u = await current();
    } else if (action !== "state") {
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
          const result = await sql(
            "INSERT OR IGNORE INTO applications(job,student,email,text) SELECT p.id,?,?,? FROM posts p JOIN users u ON p.owner=u.id WHERE p.id=? AND p.title IS NOT NULL AND p.status='approved' AND u.status='approved'",
            u.id,
            identity!.email,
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
    return json({
      signed: !!identity,
      me: u,
      students,
      jobs,
      reviews,
      mine,
      apps,
    });
  } catch (e) {
    if (e instanceof Problem) return json({ error: e.message }, 400);
    console.error("Request failed", e instanceof Error ? e.name : "failure");
    return json(
      { error: "Ошибка сервера. Обновите страницу и повторите попытку." },
      500,
    );
  }
}
