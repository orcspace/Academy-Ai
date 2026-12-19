import express from "express";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const db = new DatabaseSync(process.env.DATABASE_PATH || "academy.sqlite");
db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS students (
 id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,password TEXT,avatar TEXT DEFAULT '0',banner TEXT DEFAULT 'hero',bio TEXT DEFAULT '',
 admin INTEGER DEFAULT 0,plan INTEGER DEFAULT 0,expires INTEGER DEFAULT 0,request INTEGER,work TEXT DEFAULT '{}',saved TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS plans (id INTEGER PRIMARY KEY,name TEXT,price INTEGER,courses INTEGER,saves INTEGER);
INSERT OR IGNORE INTO plans VALUES(0,'Start',0,1,5),(1,'Creator',15,3,25),(2,'Studio',29,4,100);
CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY AUTOINCREMENT,author INTEGER,topic INTEGER,text TEXT,parent INTEGER,pinned INTEGER DEFAULT 0,created INTEGER);
CREATE TABLE IF NOT EXISTS likes(post INTEGER,user INTEGER,PRIMARY KEY(post,user));
CREATE TABLE IF NOT EXISTS reports(post INTEGER,user INTEGER,PRIMARY KEY(post,user));
CREATE TABLE IF NOT EXISTS content(id INTEGER PRIMARY KEY AUTOINCREMENT,body TEXT);
CREATE TABLE IF NOT EXISTS stages(id INTEGER PRIMARY KEY,ru TEXT,en TEXT);
INSERT OR IGNORE INTO stages VALUES(0,'Основы','Foundations'),(1,'Изображения','Images'),(2,'Видео','Video'),(3,'Портфолио','Portfolio');`);
const sql = (s) => db.prepare(s);
if (process.argv[2] === "--admin") {
  const result = sql("UPDATE students SET admin=1 WHERE email=?").run(
    process.argv[3]?.toLowerCase() || "",
  );
  console.log(result.changes ? "Admin enabled" : "Register this email first");
  process.exit(result.changes ? 0 : 1);
}
const app = express(),
  prod = process.argv.includes("--production");
const random = () => randomBytes(32).toString("hex");
const hash = (s) => createHash("sha256").update(s).digest("hex");
const key = promisify(scrypt);
const day = 86400000;
app.disable("x-powered-by");
app.use(
  "/api",
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.method === "POST" &&
      (!req.is("application/json") || req.get("X-Academy") !== "1")
    )
      return res.sendStatus(403);
    next();
  },
  express.json({ limit: "1mb" }),
  (req, res, next) => {
    req.token = hash(
      req.headers.cookie?.match(/(?:^|; *)ala=([a-f0-9]{64})/)?.[1] || "",
    );
    req.user = sql(
      "SELECT students.* FROM students JOIN sessions ON id=user WHERE token=? AND sessions.expires>?",
    ).get(req.token, Date.now());
    if (req.user?.expires <= Date.now()) req.user.plan = 0;
    next();
  },
);
app.post(
  ["/api/login", "/api/signup"],
  rateLimit({ windowMs: 600000, limit: 40 }),
  async (req, res) => {
    const { password, name } = req.body,
      email = String(req.body.email).trim().toLowerCase();
    if (
      !/^\S+@\S+\.\S+$/.test(email) ||
      email.length > 180 ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 256
    )
      return res.sendStatus(400);
    const row = sql("SELECT * FROM students WHERE email=?").get(email);
    const signup = req.path.endsWith("signup");
    let id = row?.id;
    const salt = signup ? random() : row?.password.split(".")[0] || random();
    const digest = await key(password, salt, 64);
    if (signup) {
      if (typeof name !== "string" || !name.trim() || name.length > 48)
        return res.sendStatus(400);
      const result = sql(
        "INSERT OR IGNORE INTO students(email,name,password) VALUES(?,?,?)",
      ).run(email, name.trim(), salt + "." + digest.toString("hex"));
      if (!result.changes) return res.sendStatus(409);
      id = result.lastInsertRowid;
    } else if (
      !row ||
      !timingSafeEqual(digest, Buffer.from(row.password.split(".")[1], "hex"))
    )
      return res.sendStatus(401);
    const token = random();
    sql("DELETE FROM sessions WHERE expires<? OR token=?").run(
      Date.now(),
      req.token,
    );
    sql("INSERT INTO sessions VALUES(?,?,?)").run(
      hash(token),
      id,
      Date.now() + 30 * day,
    );
    res
      .cookie("ala", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.SECURE_COOKIE === "1" || req.secure,
        maxAge: 30 * day,
      })
      .json({});
  },
);
const plans = () => sql("SELECT * FROM plans ORDER BY id").all();
const catalog = () =>
  sql("SELECT * FROM content ORDER BY id")
    .all()
    .map((r) => ({ ...JSON.parse(r.body), id: r.id }));
const access = (u) => (u?.admin ? 4 : plans()[u?.plan || 0].courses);
const visible = (u, c) => c && (c.published || u?.admin);
const editable = (u, c) => visible(u, c) && c.stage < access(u);
app.get("/api/feed", (req, res) => {
  const posts = sql(`SELECT p.*,s.name,s.avatar,s.bio,s.banner,s.admin,
 (SELECT count(*) FROM likes WHERE post=p.id) AS likes,
 EXISTS(SELECT 1 FROM likes WHERE post=p.id AND user=?) AS liked,
 (SELECT count(*) FROM reports WHERE post=p.id) AS flags
 FROM posts p JOIN students s ON p.author=s.id ORDER BY pinned DESC,p.id DESC`).all(
    req.user?.id || 0,
  );
  const authors = {};
  for (const p of posts) {
    authors[p.author] ??= {
      name: p.name,
      avatar: p.avatar,
      bio: p.bio,
      banner: p.banner,
      admin: p.admin,
    };
    for (const k of ["name", "avatar", "bio", "banner", "admin"]) delete p[k];
    if (!req.user?.admin) delete p.flags;
  }
  res.json({ posts, authors });
});
app.get("/api/state", (req, res) => {
  const u = req.user;
  const entries = catalog().filter((c) => visible(u, c));
  if (u) {
    delete u.password;
    u.work = JSON.parse(u.work);
    u.saved = JSON.parse(u.saved).filter((id) =>
      entries.some((c) => c.id === id),
    );
  }
  res.json({
    user: u,
    plans: plans(),
    stages: sql("SELECT * FROM stages ORDER BY id").all(),
    courses: entries.map((c) => ({
      ...c,
      locked: !editable(u, c),
      lessons: c.lessons.map((l) => (editable(u, c) ? l : { title: l.title })),
    })),
    members: u?.admin
      ? sql(
          "SELECT id,name,email,plan,expires,request,admin FROM students ORDER BY request IS NULL,id DESC",
        ).all()
      : [],
  });
});
app.post(
  "/api/:action",
  rateLimit({ windowMs: 60000, limit: 120 }),
  (req, res) => {
    const u = req.user,
      a = req.params.action,
      b = req.body;
    if (!u) return res.sendStatus(401);
    const { id, plan } = b;
    const valid = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
    const bad = () => res.sendStatus(400);
    const entries = catalog();
    const c = entries.find((c) => c.id === id);
    if (["post", "like", "remove", "pin", "report", "dismiss"].includes(a)) {
      const post = sql("SELECT * FROM posts WHERE id=?").get(id || 0);
      if (a === "post") {
        if (
          typeof b.text !== "string" ||
          !b.text.trim() ||
          b.text.length > 3000 ||
          !valid(b.topic, 4) ||
          (id && (!post || post.parent))
        )
          return bad();
        sql(
          "INSERT INTO posts(author,topic,text,parent,created) VALUES(?,?,?,?,?)",
        ).run(u.id, b.topic, b.text.trim(), id || 0, Date.now());
      } else if (!post) return bad();
      else if (a === "like" || a === "report") {
        if (
          a === "like" &&
          sql("SELECT 1 FROM likes WHERE post=? AND user=?").get(id, u.id)
        )
          sql("DELETE FROM likes WHERE post=? AND user=?").run(id, u.id);
        else
          sql(
            a === "like"
              ? "INSERT OR IGNORE INTO likes VALUES(?,?)"
              : "INSERT OR IGNORE INTO reports VALUES(?,?)",
          ).run(id, u.id);
      } else if (a === "remove" && (post.author === u.id || u.admin)) {
        for (const table of ["reports", "likes"])
          sql(
            "DELETE FROM " +
              table +
              " WHERE post=? OR post IN (SELECT id FROM posts WHERE parent=?)",
          ).run(id, id);
        sql("DELETE FROM posts WHERE id=? OR parent=?").run(id, id);
      } else if (a === "pin" && u.admin && !post.parent)
        sql("UPDATE posts SET pinned=1-pinned WHERE id=?").run(id);
      else if (a === "dismiss" && u.admin)
        sql("DELETE FROM reports WHERE post=?").run(id);
      else return res.sendStatus(403);
    } else if (a === "assign" && u.admin) {
      if (!valid(plan, 3) || !Number.isInteger(id)) return bad();
      sql("UPDATE students SET plan=?,expires=?,request=NULL WHERE id=?").run(
        plan,
        plan ? Date.now() + 30 * day : 0,
        id,
      );
    } else if (a === "deleteCourse" && u.admin) {
      if (!c || c.published) return bad();
      db.exec("BEGIN");
      try {
        sql("DELETE FROM content WHERE id=?").run(id);
        const update = sql("UPDATE students SET saved=?,work=? WHERE id=?");
        for (const row of sql("SELECT id,saved,work FROM students").all()) {
          const work = JSON.parse(row.work);
          for (const key of Object.keys(work))
            if (key.startsWith(id + "-")) delete work[key];
          update.run(
            JSON.stringify(JSON.parse(row.saved).filter((v) => v !== id)),
            JSON.stringify(work),
            row.id,
          );
        }
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    } else if (a === "stage" && u.admin) {
      if (
        !valid(id, 4) ||
        ![b.ru, b.en].every(
          (v) => typeof v === "string" && v.trim() && v.length < 60,
        )
      )
        return bad();
      sql("UPDATE stages SET ru=?,en=? WHERE id=?").run(b.ru, b.en, id);
    } else if (a === "content" && u.admin) {
      const pair = (v, max) =>
        Array.isArray(v) &&
        v.length === 2 &&
        v.every((s) => typeof s === "string" && s.length <= max);
      const { stage, title, goal, lessons, published } = b;
      if (
        !valid(stage, 4) ||
        typeof published !== "boolean" ||
        !pair(title, 120) ||
        !title.some((s) => s.trim()) ||
        !pair(goal, 600) ||
        !Array.isArray(lessons) ||
        lessons.length > 100 ||
        (published && !lessons.length)
      )
        return bad();
      const rows = [];
      for (const l of lessons) {
        if (
          !pair(l.title, 120) ||
          !pair(l.guide, 30000) ||
          !pair(l.prompt, 3000) ||
          !pair(l.task, 3000) ||
          !pair(l.video, 500) ||
          l.video.some((s) => s && !/^https:\/\//i.test(s)) ||
          (published &&
            (!l.title.some((v) => v.trim()) || !l.guide.some((v) => v.trim())))
        )
          return bad();
        rows.push({
          title: l.title,
          guide: l.guide,
          prompt: l.prompt,
          task: l.task,
          video: l.video,
        });
      }
      const body = JSON.stringify({
        title,
        goal,
        stage,
        published,
        lessons: rows,
      });
      if (Buffer.byteLength(body) > 900000) return bad();
      if (id) {
        if (!c) return bad();
        sql("UPDATE content SET body=? WHERE id=?").run(body, id);
      } else sql("INSERT INTO content(body) VALUES(?)").run(body);
    } else if (a === "logout") {
      sql("DELETE FROM sessions WHERE token=?").run(req.token);
      res.clearCookie("ala");
    } else if (a === "profile") {
      const { name, bio, avatar, banner } = b;
      const img = (v) =>
        typeof v === "string" &&
        v.length < 470000 &&
        /^(hero|[0-5]|data:image\/jpeg;base64,[a-zA-Z0-9+/=]+)$/.test(v);
      if (
        !img(avatar) ||
        !img(banner) ||
        typeof name !== "string" ||
        !name.trim() ||
        name.length > 48 ||
        typeof bio !== "string" ||
        bio.length > 300
      )
        return bad();
      sql("UPDATE students SET name=?,bio=?,avatar=?,banner=? WHERE id=?").run(
        name.trim(),
        bio,
        avatar,
        banner,
        u.id,
      );
    } else if (a === "work") {
      if (
        !editable(u, c) ||
        !valid(b.step, c.lessons.length) ||
        typeof b.note !== "string" ||
        b.note.length > 3000 ||
        typeof b.done !== "boolean"
      )
        return bad();
      const work = JSON.parse(u.work);
      work[id + "-" + b.step] = { note: b.note, done: b.done };
      sql("UPDATE students SET work=? WHERE id=?").run(
        JSON.stringify(work),
        u.id,
      );
    } else if (a === "save") {
      if (!visible(u, c) && !JSON.parse(u.saved).includes(id)) return bad();
      let list = JSON.parse(u.saved);
      if (list.includes(id)) list = list.filter((i) => i !== id);
      else if (
        list.filter((id) => entries.some((c) => c.id === id && visible(u, c)))
          .length < plans()[u.plan].saves
      )
        list.push(id);
      else return res.sendStatus(422);
      sql("UPDATE students SET saved=? WHERE id=?").run(
        JSON.stringify(list),
        u.id,
      );
    } else if (a === "request") {
      if (plan !== null && (!valid(plan, 3) || plan === u.plan)) return bad();
      sql("UPDATE students SET request=? WHERE id=?").run(plan, u.id);
    } else if (a === "approve" && u.admin) {
      const target = sql("SELECT * FROM students WHERE id=?").get(id);
      if (!target || target.request === null) return bad();
      if (b.accept === true)
        sql(
          "UPDATE students SET plan=request,expires=?,request=NULL WHERE id=?",
        ).run(target.request ? Date.now() + 30 * day : 0, id);
      else sql("UPDATE students SET request=NULL WHERE id=?").run(id);
    } else if (a === "plan" && u.admin) {
      if (
        !valid(id, 3) ||
        !valid(b.price, 1000000) ||
        (!id && b.price) ||
        !valid(b.courses, 5) ||
        b.courses < 1 ||
        !valid(b.saves, 1001) ||
        b.saves < 1
      )
        return bad();
      sql("UPDATE plans SET price=?,courses=?,saves=? WHERE id=?").run(
        b.price,
        b.courses,
        b.saves,
        id,
      );
    } else return res.sendStatus(403);
    res.json({});
  },
);
app.use("/api", (req, res) => res.sendStatus(404));
if (prod) {
  app.use(express.static("dist"));
  app.get("/{*rest}", (req, res) =>
    res.sendFile("dist/index.html", { root: process.cwd() }),
  );
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: {
      middlewareMode: true,
      fs: { deny: ["**/.env*", "**/*.sqlite*", "**/.git/**", "**/server.js"] },
    },
  });
  app.use(vite.middlewares);
}
app.listen(Number(process.env.PORT || 3000), "0.0.0.0");
