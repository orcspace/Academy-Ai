import Art, { Icon } from "./Art.jsx";
import { Heart, MessageCircle, Pin, Flag, Trash2, Plus } from "lucide-react";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Menu,
  X,
  Play,
  Bookmark,
  Check,
  Lock,
  Layers3,
  Copy,
  Search,
  Pause,
  Camera,
  LogOut,
  CheckCircle2,
  Settings2,
  GraduationCap,
  RotateCcw,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";

const [, code, section = "", param = "0", step = "0"] =
  location.pathname.split("/");
const en = code === "en" ? 1 : 0,
  lang = en ? "en" : "ru";
document.documentElement.lang = lang;
const t = (ru, eng) => (en ? eng : ru);
const url = (p) => "/" + lang + "/" + p;
const go = (p) => location.assign(url(p));
const img = (id) =>
  String(id).startsWith("data:") ? id : "/pattern" + (Number(id) || 0) + ".svg";
const get = (i) => courses.find((c) => c.id === i);
const tr = (v) => v?.[en] || v?.[1 - en] || "";
const nav = {
  courses: t("Курсы", "Courses"),
  roadmap: "Roadmap",
  templates: t("Шаблоны", "Templates"),
  community: t("Сообщество", "Community"),
  pricing: t("Тарифы", "Pricing"),
};
const login = t("Войти", "Log in"),
  signup = t("Регистрация", "Sign up"),
  profile = t("Профиль", "Profile"),
  start = t("Начать бесплатно", "Start for free"),
  all = t("Все", "All"),
  min = t("мин", "min"),
  save = t("Сохранить", "Save"),
  admin = t("Управление", "Dashboard");
const next = () => {
  const v = new URLSearchParams(location.search).get("next");
  return v && /^[a-z0-9/-]+$/.test(v) ? v : "profile";
};
const gate = (p = section + "/" + param + "/" + step) =>
  go("signup?next=" + encodeURIComponent(p));
let data, me, courses, refresh, notify;
async function api(path = "", body) {
  try {
    const response = await fetch(
      "/api/" + (path || "state"),
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Academy": "1" },
            body: JSON.stringify(body),
          }
        : {},
    );
    if (!response.ok) throw response.status;
    if (body) {
      await refresh();
      return true;
    }
    return await response.json();
  } catch (e) {
    notify(
      {
        409: t("Этот email уже зарегистрирован", "Email already registered"),
        401: t("Проверьте email и пароль", "Check your email and password"),
        422: t(
          "Лимит закладок. Измените тариф или удалите закладку.",
          "Bookmark limit reached. Remove one or upgrade.",
        ),
        429: t(
          "Слишком много попыток. Попробуйте позже.",
          "Too many attempts. Try later.",
        ),
        400: t("Проверьте данные формы", "Check your entries"),
      }[e] ||
        t(
          "Ошибка соединения. Обновите страницу.",
          "Connection error. Reload the page.",
        ),
    );
    return false;
  }
}
function App() {
  const [state, set] = useState(null),
    [notice, msg] = useState(""),
    timer = useRef();
  notify = (s) => {
    msg(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => msg(""), 3700);
  };
  refresh = async () => {
    const result = await api();
    if (result) set(result);
  };
  useEffect(() => {
    refresh();
  }, []);
  data = state;
  me = data?.user;
  courses = data?.courses;
  const Page =
    {
      "": Home,
      courses: Library,
      templates: Library,
      course: Course,
      roadmap: Roadmap,
      pricing: Pricing,
      profile: me ? Profile : Auth,
      signup: Auth,
      login: Auth,
      community: Community,
      admin: me?.admin ? Admin : Missing,
    }[section] || Missing;
  return (
    <>
      {!state && !notice && (
        <div className="loading" role="status">
          <Brand />
        </div>
      )}
      {state && (
        <>
          <Header />
          <main>
            <Page />
          </main>
          <footer>
            <Brand />
            <span>© Academy · </span>
            <a href={url("pricing")}>{nav.pricing}</a>
          </footer>
        </>
      )}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </>
  );
}
function Brand() {
  return (
    <a className="brand" href={url("")}>
      <img width="39" src="/logo.svg" alt="" />
      Academy
    </a>
  );
}
function Header() {
  const [open, toggle] = useState(false);
  return (
    <header>
      <Brand />
      <nav className={open ? "open" : ""}>
        {Object.entries(nav).map(([p, label]) => (
          <a key={p} className={p === section ? "active" : ""} href={url(p)}>
            {label}
          </a>
        ))}
        {me?.admin ? <a href={url("admin")}>{admin}</a> : null}
        <a className="mobile" href={url(me ? "profile" : "login")}>
          {me ? profile : login}
        </a>
      </nav>
      <div className="tools">
        <a
          className="lang"
          href={
            "/" +
            (en ? "ru" : "en") +
            "/" +
            location.pathname.split("/").slice(2).join("/") +
            location.search
          }
        >
          <Globe2 size={17} />
          {lang.toUpperCase()}
        </a>
        {me ? (
          <a href={url("profile")} title={profile}>
            <img className="avatar" src={img(me.avatar)} alt={profile} />
          </a>
        ) : (
          <>
            <a className="desktop" href={url("login")}>
              {login}
            </a>
            <a className="btn white" href={url("signup")}>
              {signup}
            </a>
          </>
        )}
        <button
          className="mobile"
          aria-expanded={open}
          aria-label={t("Меню", "Menu")}
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
function Home() {
  const [paused, pause] = useState(false),
    [art, change] = useState(0);
  return (
    <>
      <section className="hero">
        <div className="visual">
          <Art kind={art} large paused={paused} />
        </div>
        <div className="copy">
          <div className="eyebrow">
            <i />
            {t("ОНЛАЙН-АКАДЕМИЯ", "ONLINE ACADEMY")}
          </div>
          <h1>
            {en ? (
              <>
                Become an
                <br />
                <em>AI creator</em>
              </>
            ) : (
              <>
                Стань
                <br />
                <em>AI-креатором</em>
              </>
            )}
          </h1>
          <p>
            {t(
              "Освой генерацию изображений, видео и визуальных эффектов с помощью нейросетей.",
              "Master image generation, video and visual effects with AI.",
            )}
          </p>
          <div className="row actions">
            <a className="btn orange" href={url(me ? "profile" : "signup")}>
              {me ? t("Моё обучение", "My learning") : start}
              <ArrowRight size={19} />
            </a>
            <a className="btn glass" href={url("roadmap")}>
              <Icon />
              {t("Программа", "Roadmap")}
            </a>
          </div>
        </div>
        <div className="slider">
          {[0, 1, 2].map((n) => (
            <button
              key={n}
              aria-label={t("Визуал ", "Visual ") + (n + 1)}
              aria-pressed={art === n}
              onClick={() => change(n)}
            />
          ))}
          <button
            className="circle glass"
            aria-label={paused ? t("Запустить", "Play") : t("Пауза", "Pause")}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        </div>
      </section>
      <div className="between heading">
        <h2>{t("Путь обучения", "Learning path")}</h2>
        <a className="muted" href={url("roadmap")}>
          {t("Весь roadmap", "Full roadmap")} <ArrowUpRight size={18} />
        </a>
      </div>
      <div className="stages">
        {data.stages.map((s, i) => (
          <a
            key={i}
            className={"stage tone" + i}
            href={url("roadmap#stage" + i)}
          >
            <div className="between">
              <Icon n={i} />
              <small>
                {t("ЭТАП", "STAGE")} 0{i + 1}
              </small>
            </div>
            <Art kind={i} paused={paused} />
            <h3>
              {s[lang]}
              <ArrowUpRight size={18} />
            </h3>
          </a>
        ))}
      </div>
      <div className="grid links">
        {["courses", "templates", "community"].map((k, i) => (
          <a className="panel" key={k} href={url(k)}>
            <Icon n={i ? 3 + i : 0} />
            <h3>{nav[k]}</h3>
            <p>
              {
                [
                  t(
                    "Выбирай курсы по этапам обучения.",
                    "Browse courses by stage.",
                  ),
                  t(
                    "Адаптируй промпты под свои проекты.",
                    "Adapt prompts to your projects.",
                  ),
                  t(
                    "Делись работами и обсуждай идеи.",
                    "Share work and discuss ideas.",
                  ),
                ][i]
              }
            </p>
            <ArrowRight />
          </a>
        ))}
      </div>
    </>
  );
}
function Empty({ label }) {
  return (
    <div className="panel empty">
      <Icon n={3} />
      <h3>{label}</h3>
      {me?.admin ? (
        <a href={url("admin")}>{admin} →</a>
      ) : (
        <a href={url("community")}>{nav.community} →</a>
      )}
    </div>
  );
}
function Card({ i }) {
  const c = get(i),
    saved = me?.saved.includes(i);
  if (!c) return null;
  return (
    <article>
      <a href={url("course/" + i)}>
        <div className={"cover tone" + c.stage}>
          <Art kind={c.stage} paused />
          <span>{data.stages[c.stage][lang]}</span>
        </div>
        <h3>{tr(c.title)}</h3>
        <div className="meta">
          <Layers3 size={15} />
          {t("Уроков", "Lessons")} · {c.lessons.length}{" "}
          {!c.published && t("Черновик", "Draft")}{" "}
          {c.locked ? <Lock size={14} /> : null}
        </div>
      </a>
      <button
        className="circle glass bookmark"
        aria-label={t("Закладка", "Bookmark")}
        aria-pressed={!!saved}
        onClick={() => (me ? api("save", { id: i }) : gate("courses"))}
      >
        <Bookmark size={18} fill={saved ? "white" : "none"} />
      </button>
    </article>
  );
}
function Library() {
  const templates = section === "templates";
  const [q, query] = useState(""),
    [filter, choose] = useState(-1);
  const list = courses
    .flatMap((c) =>
      (templates ? c.lessons : [c]).map((l, j) => ({ i: c.id, j, c, l })),
    )
    .filter(
      ({ c, l }) =>
        (!templates || tr(l.prompt) || c.locked) &&
        (filter === -1 || filter === c.stage) &&
        [c.title, l.title, l.prompt]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    );
  return (
    <>
      <Title label={nav[section]} />
      <div className="between filters">
        <div className="row">
          {[all, ...data.stages.map((s) => s[lang])].map((s, n) => (
            <button
              className={"chip " + (n - 1 === filter ? "white" : "")}
              key={n}
              onClick={() => choose(n - 1)}
            >
              {s}
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={18} />
          <input
            type="search"
            placeholder={t("Поиск", "Search")}
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </label>
      </div>
      <div className="grid">
        {list.map(({ i, j, c, l }) =>
          templates ? (
            <a
              key={i + "-" + j}
              className="panel"
              href={url("course/" + i + "/" + j + "#prompt")}
            >
              <div className="between">
                <small>
                  {data.stages[c.stage][lang]} / {j + 1}
                </small>
                {c.locked ? <Lock /> : <ArrowUpRight />}
              </div>
              <h3>{tr(l.title)}</h3>
              <p>{tr(l.prompt) || tr(c.title)}</p>
            </a>
          ) : (
            <Card key={i} i={i} />
          ),
        )}
      </div>
      {!list.length && (
        <Empty
          label={
            q || filter !== -1
              ? t("Ничего не найдено", "No matches")
              : t(
                  "Здесь появятся новые материалы",
                  "New materials will appear here",
                )
          }
        />
      )}
    </>
  );
}
function Title({ label }) {
  return <h1 className="title">{label}</h1>;
}
function Missing() {
  return (
    <>
      <Title label="404" />
      <a href={url("")}>← Academy</a>
    </>
  );
}
const done = (i, j) => me?.work[i + "-" + j]?.done;
const progress = (i) => get(i).lessons.filter((_, j) => done(i, j)).length;
function Roadmap() {
  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <>
      <Title label="Roadmap" />
      <p>
        {courses.length
          ? t("Пройдено уроков", "Lessons complete") +
            " · " +
            courses.reduce((n, c) => n + progress(c.id), 0) +
            " / " +
            courses.reduce((n, c) => n + c.lessons.length, 0)
          : t("Программа обучения · 4 этапа", "Learning path · 4 stages")}
      </p>
      <div className="timeline">
        {data.stages.map((s) => (
          <section
            className={"panel tone" + s.id}
            id={"stage" + s.id}
            key={s.id}
          >
            <Art kind={s.id} />
            <div>
              <small>
                {t("ЭТАП", "STAGE")} 0{s.id + 1}
              </small>
              <h2>{s[lang]}</h2>
              {courses
                .filter((c) => c.stage === s.id)
                .map((c) => (
                  <a key={c.id} className="step" href={url("course/" + c.id)}>
                    {c.locked ? <Lock /> : <ChevronRight />}
                    {tr(c.title)} · {progress(c.id)}/{c.lessons.length}
                  </a>
                ))}
              {!courses.some((c) => c.stage === s.id) && (
                <p>
                  {t("Курсы готовятся к публикации", "Courses coming soon")}
                </p>
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
function Course() {
  const i = Number(param),
    c = get(i),
    j = Number(step),
    l = c?.lessons[j];
  if (c && !c.published && !l)
    return <Empty label={t("Черновик курса", "Course draft")} />;
  if (!l) return <Missing />;
  return (
    <>
      <a className="back" href={url("courses")}>
        <ArrowLeft />
        {nav.courses}
      </a>
      <div className="split">
        <aside className="panel">
          <Art kind={c.stage} paused />
          <h3>{tr(c.title)}</h3>
          <p>{tr(c.goal)}</p>
          <div className="meta">
            {progress(i)}/{c.lessons.length}
          </div>
          {c.lessons.map((s, k) => (
            <a
              key={k}
              className={"step " + (k === j ? "active" : "")}
              href={url("course/" + i + "/" + k)}
            >
              {done(i, k) ? (
                <Check />
              ) : c.locked ? (
                <Lock size={16} />
              ) : (
                <span>0{k + 1}</span>
              )}
              {tr(s.title)}
            </a>
          ))}
        </aside>
        <div>
          {c.locked ? (
            <div className="panel">
              <Lock />
              <h2>{t("Открыть курс", "Unlock this course")}</h2>
              <p>
                {t("Доступен на тарифах", "Available on")}{" "}
                {data.plans
                  .filter((p) => p.courses > c.stage)
                  .map((p) => p.name)
                  .join(", ") || t("по запросу", "request")}
              </p>
              <a className="btn orange" href={url("pricing")}>
                {nav.pricing}
              </a>
            </div>
          ) : (
            <Lesson {...{ i, j, l }} />
          )}
        </div>
      </div>
    </>
  );
}
function Lesson({ i, j, l }) {
  const existing = me?.work[i + "-" + j];
  const [note, write] = useState(existing?.note ?? tr(l.prompt));
  useEffect(() => {
    if (location.hash === "#prompt")
      document.getElementById("prompt")?.scrollIntoView();
  }, []);
  async function record(complete) {
    if (!me) {
      sessionStorage.setItem("draft" + i + j, note);
      gate();
      return;
    }
    if (
      await api("work", {
        id: i,
        step: j,
        note,
        done: complete || !!existing?.done,
      })
    ) {
      sessionStorage.removeItem("draft" + i + j);
      if (complete)
        go(
          j === get(i).lessons.length - 1
            ? "roadmap"
            : "course/" + i + "/" + (j + 1),
        );
      else notify(t("Сохранено", "Saved"));
    }
  }
  useEffect(() => {
    const draft = sessionStorage.getItem("draft" + i + j);
    if (draft) write(draft);
  }, []);
  return (
    <section className="lesson">
      <small>
        {t("Урок", "Lesson")} {j + 1} / {get(i).lessons.length}
      </small>
      <h2>{tr(l.title)}</h2>
      {tr(l.video) && (
        <a
          className="btn glass"
          href={tr(l.video)}
          target="_blank"
          rel="noreferrer"
        >
          <Play />
          {t("Открыть видео", "Watch video")}
        </a>
      )}
      <p>{tr(l.guide)}</p>
      {tr(l.task) && (
        <>
          <h3>{t("Практика", "Exercise")}</h3>
          <p>{tr(l.task)}</p>
        </>
      )}
      <div className="panel" id="prompt">
        <div className="between">
          <strong>{t("Шаблон и заметки", "Template and notes")}</strong>
          <button onClick={() => write(tr(l.prompt))}>
            <RotateCcw size={17} />
            {t("Сбросить", "Reset")}
          </button>
        </div>
        <textarea
          aria-label={t("Промпт", "Prompt")}
          maxLength="3000"
          rows="6"
          value={note}
          onChange={(e) => write(e.target.value)}
        />
        <div className="between">
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(note);
                notify(t("Скопировано", "Copied"));
              } catch {
                document.querySelector("textarea").select();
                notify(t("Нажмите Ctrl+C", "Press Ctrl+C"));
              }
            }}
          >
            <Copy size={16} />
            {t("Копировать", "Copy")}
          </button>
          <button className="chip" onClick={() => record(false)}>
            {save}
          </button>
        </div>
      </div>
      <div className="row">
        <button className="btn orange" onClick={() => record(true)}>
          <Check size={18} />
          {j === get(i).lessons.length - 1
            ? t("Завершить урок", "Complete lesson")
            : t("Завершить и далее", "Complete and continue")}
        </button>
        {!me && (
          <a
            href={url(
              j === get(i).lessons.length - 1
                ? "roadmap"
                : "course/" + i + "/" + (j + 1),
            )}
          >
            {t("Далее без записи", "Skip saving")} →
          </a>
        )}
      </div>
    </section>
  );
}
function Auth() {
  const sign = section === "signup";
  if (me) return <Profile />;
  return (
    <div className="auth">
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await api(
              sign ? "signup" : "login",
              Object.fromEntries(new FormData(e.currentTarget)),
            )
          )
            go(next());
        }}
      >
        <Brand />
        <h2>{sign ? signup : login}</h2>
        {sign && (
          <label>
            {t("Имя", "Name")}
            <input required name="name" maxLength="48" autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input required type="email" name="email" autoComplete="email" />
        </label>
        <label>
          {t("Пароль", "Password")}
          <input
            type="password"
            name="password"
            autoComplete={sign ? "new-password" : "current-password"}
            minLength="8"
            maxLength="256"
            placeholder={t("Минимум 8 символов", "At least 8 characters")}
            required
          />
        </label>
        <button className="btn orange">
          {sign ? t("Создать аккаунт", "Create account") : login}
          <ArrowRight />
        </button>
        <a href={url((sign ? "login" : "signup") + location.search)}>
          {sign
            ? t("Уже есть аккаунт? Войти", "Already registered? Log in")
            : t("Создать аккаунт", "Create account")}
        </a>
      </form>
    </div>
  );
}
function Pricing() {
  return (
    <>
      <Title label={nav.pricing} />
      <p>
        {t(
          "Доступ на 30 дней после подтверждения администратором. Без автосписания. Генераторы оплачиваются отдельно.",
          "30 days after approval by an administrator. No automatic charges. Generator fees are separate.",
        )}
      </p>
      {me?.request != null && (
        <div className="between panel">
          {t("Заявка на рассмотрении", "Request pending")} ·{" "}
          {data.plans[me.request].name}
          <button
            className="chip"
            onClick={() => api("request", { plan: null })}
          >
            {t("Отменить", "Cancel")}
          </button>
        </div>
      )}
      <div className="grid prices">
        {data.plans.map((p) => (
          <div key={p.id} className={"panel " + (p.id === 1 ? "hot" : "")}>
            <h2>{p.name}</h2>
            <h3>
              {p.price} {t("USD", "USD")}{" "}
              <small>/ {t("30 дней", "30 days")}</small>
            </h3>
            <p>
              {t("Этапы", "Stages")} · {p.courses} / 4<br />
              {t("Закладки", "Bookmarks")} · {p.saves}
            </p>
            <button
              className={"btn " + (p.id === 1 ? "orange" : "white")}
              disabled={me && (me.plan === p.id || me.request != null)}
              onClick={() =>
                !me ? gate("pricing") : api("request", { plan: p.id })
              }
            >
              {me?.plan === p.id
                ? t("Текущий план", "Current plan")
                : me?.request === p.id
                  ? t("В обработке", "Pending")
                  : p.id === 0 && !me
                    ? start
                    : t("Подать заявку", "Request access")}
            </button>
            {data.stages.slice(0, p.courses).map((c) => (
              <div className="row" key={c.id}>
                <Check size={16} />
                {c[lang]}
              </div>
            ))}
          </div>
        ))}
      </div>
      <p>
        {t(
          "Заявка передаёт администратору ваш email и выбранный план для согласования оплаты. При подтверждении новый план заменит текущий. По окончании срока вернётся Start.",
          "The administrator receives your email and plan choice to arrange payment. Approval replaces your current plan. Your account returns to Start when the term ends.",
        )}
      </p>
    </>
  );
}
async function photo(file, banner) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const w = (canvas.width = banner ? 1200 : 320),
    h = (canvas.height = 320);
  const scale = Math.max(w / bitmap.width, h / bitmap.height);
  canvas
    .getContext("2d")
    .drawImage(
      bitmap,
      (w - bitmap.width * scale) / 2,
      (h - bitmap.height * scale) / 2,
      bitmap.width * scale,
      bitmap.height * scale,
    );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
function Profile() {
  const [edit, toggle] = useState(false),
    [form, set] = useState({
      name: me.name,
      bio: me.bio,
      avatar: me.avatar,
      banner: me.banner,
    });
  const view = edit ? form : me;
  const inProgress = courses
    .map((c) => c.id)
    .filter((i) => get(i).lessons.some((_, j) => me.work[i + "-" + j]));
  return (
    <>
      <div
        className="banner"
        style={{ backgroundImage: "url(" + img(view.banner) + ")" }}
      >
        <img className="avatar" src={img(view.avatar)} alt="" />
      </div>
      <div className="between">
        <h2>{view.name}</h2>
        <div className="row">
          <button className="chip" onClick={() => toggle(!edit)}>
            <Settings2 size={18} />
            {edit ? t("Закрыть", "Close") : t("Настройки", "Settings")}
          </button>
          <button
            aria-label={t("Выйти", "Logout")}
            onClick={async () => {
              if (await api("logout", {})) go("");
            }}
          >
            <LogOut />
          </button>
        </div>
      </div>
      <p>{view.bio}</p>
      {edit && (
        <form
          className="panel edit"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await api("profile", form)) {
              toggle(false);
              notify(t("Сохранено", "Saved"));
            }
          }}
        >
          <label>
            {t("Имя", "Name")}
            <input
              required
              value={form.name}
              maxLength="48"
              onChange={(e) => set({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            {t("О себе", "Bio")}
            <textarea
              value={form.bio}
              maxLength="300"
              onChange={(e) => set({ ...form, bio: e.target.value })}
            />
          </label>
          {["avatar", "banner"].map((k) => (
            <div key={k}>
              <h3>
                {k === "avatar"
                  ? t("Аватар", "Avatar")
                  : t("Обложка", "Banner")}
              </h3>
              <div className="row">
                {["hero", "0", "1", "2", "3", "4", "5"].map((v) => (
                  <button
                    type="button"
                    aria-pressed={form[k] === v}
                    key={v}
                    onClick={() => set({ ...form, [k]: v })}
                  >
                    <img className="avatar" src={img(v)} alt={k + " " + v} />
                  </button>
                ))}
                <label className="chip">
                  <Camera size={17} />
                  {t("Загрузить", "Upload")}
                  <input
                    className="sr"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files[0];
                      if (!f) return;
                      try {
                        if (f.size > 10000000) throw Error();
                        const result = await photo(f, k === "banner");
                        set((old) => ({ ...old, [k]: result }));
                      } catch {
                        notify(
                          t(
                            "Выберите изображение до 10 МБ",
                            "Select an image under 10 MB",
                          ),
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
          <button className="btn orange">{save}</button>
        </form>
      )}
      <div className="panel between">
        <strong>
          {data.plans[me.plan].name}{" "}
          {me.plan > 0 &&
            " · " +
              t("до ", "until ") +
              new Date(me.expires).toLocaleDateString(lang)}
        </strong>
        <a href={url("pricing")}>
          {t("Подписка", "Subscription")}
          <ChevronRight />
        </a>
      </div>
      <h2>{t("Моё обучение", "My learning")}</h2>
      {(inProgress.length
        ? inProgress
        : courses.slice(0, 1).map((c) => c.id)
      ).map((i) => (
        <a
          key={i}
          className="path panel"
          href={url(
            "course/" +
              i +
              "/" +
              Math.max(
                0,
                get(i).lessons.findIndex((_, j) => !done(i, j)),
              ),
          )}
        >
          <GraduationCap />
          <strong>{tr(get(i).title)}</strong>
          <span>
            {progress(i)}/{get(i).lessons.length}
          </span>
          <ArrowRight />
        </a>
      ))}
      {!courses.length && (
        <Empty label={t("Пока нет курсов", "No courses yet")} />
      )}
      <h2>
        {t("Закладки", "Bookmarks")} · {me.saved.length}/
        {data.plans[me.plan].saves}
      </h2>
      <div className="grid">
        {me.saved.map((i) => (
          <Card i={i} key={i} />
        ))}
      </div>
      {!me.saved.length && (
        <a href={url("courses")}>{t("Перейти к курсам", "Browse courses")} →</a>
      )}
    </>
  );
}
function Admin() {
  return (
    <>
      <Title label={admin} />
      <div className="grid metrics">
        {[
          [t("Участники", "Members"), data.members.length, 5],
          [
            t("Опубликовано курсов", "Published courses"),
            courses.filter((c) => c.published).length,
            0,
          ],
          [
            t("Заявки на тариф", "Plan requests"),
            data.members.filter((m) => m.request != null).length,
            3,
          ],
        ].map(([name, total, n]) => (
          <a
            key={n}
            href={n === 0 ? "#content" : "#members"}
            className={"panel tone" + n}
          >
            <div className="between">
              {name}
              <Icon n={n} />
            </div>
            <h2>{total}</h2>
          </a>
        ))}
      </div>
      <Editor />
      <h2 id="plans">{nav.pricing}</h2>
      <div className="grid">
        {data.plans.map((p) => (
          <form
            className="panel"
            key={p.id}
            onSubmit={async (e) => {
              e.preventDefault();
              const b = { id: p.id };
              for (const [k, v] of new FormData(e.target)) b[k] = Number(v);
              if (await api("plan", b)) notify(t("Сохранено", "Saved"));
            }}
          >
            <h2>{p.name}</h2>
            {Object.entries({
              price: t("Цена, USD", "Price, USD"),
              courses: t("Этапы", "Stages"),
              saves: t("Закладки", "Bookmarks"),
            }).map(([k, s]) => (
              <label key={k}>
                {s}
                <input
                  type="number"
                  required
                  name={k}
                  min={k === "price" ? 0 : 1}
                  max={k === "price" ? 999999 : k === "courses" ? 4 : 1000}
                  readOnly={!p.id && k === "price"}
                  defaultValue={p[k]}
                />
              </label>
            ))}
            <button className="chip">{save}</button>
          </form>
        ))}
      </div>
      <h2 id="members">
        {t("Ученики", "Students")} · {data.members.length}
      </h2>
      {data.members.map((m) => (
        <div className="between panel" key={m.id}>
          <div>
            {m.name} · {m.email}
            <p>{data.plans[m.expires > Date.now() ? m.plan : 0].name}</p>
          </div>
          <form
            className="row"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                confirm(
                  t(
                    "Заменить текущую подписку?",
                    "Replace the current subscription?",
                  ),
                )
              )
                await api("assign", {
                  id: m.id,
                  plan: Number(e.currentTarget.elements.plan.value),
                });
            }}
          >
            <select
              style={{ width: "auto", margin: 0 }}
              aria-label={nav.pricing}
              name="plan"
              key={m.expires}
              defaultValue={m.expires > Date.now() ? m.plan : 0}
            >
              {data.plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button className="chip">{t("Назначить", "Assign")}</button>
          </form>
          {m.request !== null && (
            <div className="row">
              {data.plans[m.request].name}
              {[true, false].map((accept) => (
                <button
                  className="chip"
                  key={String(accept)}
                  onClick={() => {
                    if (
                      confirm(
                        accept
                          ? t(
                              "Подтвердить смену плана?",
                              "Approve plan change?",
                            )
                          : t("Отклонить заявку?", "Reject request?"),
                      )
                    )
                      api("approve", { id: m.id, accept });
                  }}
                >
                  {accept ? t("Одобрить", "Approve") : t("Отклонить", "Reject")}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
function Community() {
  const [feed, set] = useState(null),
    [filter, choose] = useState(-1),
    [opened, open] = useState(null),
    [author, view] = useState(null);
  const topics = [
    t("Общее", "General"),
    t("Работы", "Showcase"),
    t("Вопросы", "Questions"),
    t("Инструменты", "Tools"),
  ];
  const reload = async () => set(await api("feed"));
  useEffect(() => {
    reload();
  }, []);
  const change = async (a, b) => {
    if (!me) return gate("community");
    if (await api(a, b)) {
      await reload();
      if (a === "report") notify(t("Жалоба отправлена", "Reported"));
      return true;
    }
  };
  const composer = (id = 0) =>
    me ? (
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget;
          if (
            await change("post", {
              text: f.elements.message.value,
              topic: Number(f.elements.topic?.value || 0),
              id,
            })
          )
            f.reset();
        }}
      >
        <textarea
          name="message"
          placeholder={
            id
              ? t("Ваш комментарий", "Your comment")
              : t(
                  "Поделитесь идеей, ссылкой на работу или вопросом…",
                  "Share an idea, link to your work or question…",
                )
          }
          rows={id ? 2 : 3}
          maxLength="3000"
          required
        />
        <div className="between">
          {!id && (
            <select
              name="topic"
              aria-label={t("Тема", "Topic")}
              style={{ width: "auto", margin: 0 }}
            >
              {topics.map((s, i) => (
                <option key={i} value={i}>
                  {s}
                </option>
              ))}
            </select>
          )}
          <button className="btn orange">
            {id ? t("Ответить", "Reply") : t("Опубликовать", "Post")}
            <ArrowUpRight />
          </button>
        </div>
      </form>
    ) : (
      <a className="btn orange" href={url("login?next=community")}>
        {t("Войти для обсуждения", "Log in to join")}
      </a>
    );
  const posts = feed?.posts || [];
  function render(p) {
    const a = feed.authors[p.author],
      replies = posts.filter((x) => x.parent === p.id);
    return (
      <article className="panel" key={p.id}>
        <div className="between">
          <button onClick={() => view(p.author)}>
            <img className="avatar" src={img(a.avatar)} alt="" />
            {a.name}
            {!!a.admin && <CheckCircle2 size={16} />}
          </button>
          <span className="meta">
            {!!p.pinned && <Pin size={15} />}
            {!p.parent && topics[p.topic]} ·{" "}
            {new Date(p.created).toLocaleDateString(lang)}
          </span>
        </div>
        <p>
          {p.text.split(/(https?:\/\/[^\s]+)/g).map((s, i) =>
            i % 2 ? (
              <a
                key={i}
                style={{ display: "inline", color: "var(--accent)" }}
                href={s}
                rel="noopener noreferrer nofollow"
                target="_blank"
              >
                {s}
              </a>
            ) : (
              s
            ),
          )}
        </p>
        <div className="row">
          <button
            aria-label={t("Нравится", "Like")}
            onClick={() => change("like", { id: p.id })}
          >
            <Heart size={18} fill={p.liked ? "#aa79ff" : "none"} />
            {p.likes}
          </button>
          {!p.parent && (
            <button onClick={() => open(opened === p.id ? null : p.id)}>
              <MessageCircle size={18} />
              {replies.length} {t("Обсудить", "Discuss")}
            </button>
          )}
          <button
            title={t("Пожаловаться", "Report")}
            onClick={() => change("report", { id: p.id })}
          >
            <Flag size={16} />
          </button>
          {!!me?.admin && !p.parent && (
            <button
              title={t("Закрепить", "Pin")}
              onClick={() => change("pin", { id: p.id })}
            >
              <Pin size={17} />
            </button>
          )}
          {!!p.flags && (
            <button onClick={() => change("dismiss", { id: p.id })}>
              {t("Снять жалобы", "Dismiss reports")} ({p.flags})
            </button>
          )}
          {(me?.id === p.author || !!me?.admin) && (
            <button
              title={t("Удалить", "Delete")}
              onClick={() =>
                confirm(
                  t("Удалить вместе с ответами?", "Delete with replies?"),
                ) && change("remove", { id: p.id })
              }
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>
        {!p.parent && (opened === p.id || filter === -2) && (
          <>
            {replies.reverse().map(render)}
            {composer(p.id)}
          </>
        )}
      </article>
    );
  }
  const list = posts.filter(
    (p) =>
      !p.parent &&
      (filter === -2
        ? p.flags || posts.some((x) => x.parent === p.id && x.flags)
        : filter === -1 || filter === p.topic) &&
      (!author || p.author === author),
  );
  const a = feed?.authors[author];
  return (
    <div className="community">
      <Title label={nav.community} />
      {a && (
        <div className="panel">
          <div
            className="banner"
            style={{ backgroundImage: "url(" + img(a.banner) + ")" }}
          >
            <img className="avatar" src={img(a.avatar)} alt="" />
          </div>
          <div className="between">
            <h3>{a.name}</h3>
            <button onClick={() => view(null)}>
              <X />
            </button>
          </div>
          <p>{a.bio}</p>
        </div>
      )}
      <div className="row">
        {[all, ...topics, ...(me?.admin ? [t("Жалобы", "Reports")] : [])].map(
          (s, i) => {
            const k = i === 5 ? -2 : i - 1;
            return (
              <button
                key={k}
                className={"chip " + (filter === k ? "white" : "")}
                onClick={() => choose(k)}
              >
                {s}
              </button>
            );
          },
        )}
      </div>
      <br />
      {!author && composer()}
      {list.map(render)}
      {feed && !list.length && (
        <div className="empty panel">
          <Icon n={5} />
          <h3>{t("Нет публикаций", "No posts yet")}</h3>
        </div>
      )}
    </div>
  );
}
function Editor() {
  const [current, set] = useState(null),
    [locale, select] = useState(en);
  const blank = () => ({
    title: ["", ""],
    guide: ["", ""],
    task: ["", ""],
    prompt: ["", ""],
    video: ["", ""],
  });
  function field(k, label, max, index = null) {
    const row = index === null ? current : current.lessons[index];
    const Tag = max > 500 ? "textarea" : "input";
    return (
      <label>
        {label}
        <Tag
          rows={k === "guide" ? 9 : 3}
          maxLength={max}
          value={row[k][locale]}
          onChange={(e) => {
            const copy = structuredClone(current);
            const dest = index === null ? copy : copy.lessons[index];
            dest[k][locale] = e.target.value;
            set(copy);
          }}
        />
      </label>
    );
  }
  async function submit(published) {
    if (
      !tr(current.title).trim() ||
      (published &&
        (!current.lessons.length ||
          current.lessons.some(
            (l) => !tr(l.title).trim() || !tr(l.guide).trim(),
          )))
    )
      return notify(
        t(
          "Укажите название курса. Для публикации добавьте урок с названием и текстом.",
          "Name the course. To publish, add a lesson with a title and text.",
        ),
      );
    if (await api("content", { ...current, published })) {
      set(null);
      notify(t("Сохранено", "Saved"));
    }
  }
  return (
    <>
      <div className="row">
        <a className="chip" href="#content">
          {nav.courses}
        </a>
        <a className="chip" href="#map">
          Roadmap
        </a>
        <a className="chip" href="#plans">
          {nav.pricing}
        </a>
        <a className="chip" href="#members">
          {t("Ученики", "Students")}
        </a>
        <a className="chip" href={url("community")}>
          {t("Модерация", "Moderation")}
          <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="between" id="content">
        <h2>
          {nav.courses} · {courses.length}
        </h2>
        {!current && (
          <button
            className="btn orange"
            onClick={() =>
              set({ title: ["", ""], goal: ["", ""], lessons: [], stage: 0 })
            }
          >
            <Plus />
            {t("Создать курс", "New course")}
          </button>
        )}
      </div>
      {!current &&
        courses.map((c) => (
          <div className="panel between" key={c.id}>
            <strong>
              {tr(c.title)} ·{" "}
              {c.published ? t("Опубликован", "Live") : t("Черновик", "Draft")}
            </strong>
            {!c.published && (
              <button
                onClick={() =>
                  confirm(
                    t(
                      "Удалить черновик и прогресс учеников?",
                      "Delete this draft and its student progress?",
                    ),
                  ) && api("deleteCourse", { id: c.id })
                }
              >
                <Trash2 size={18} />
                {t("Удалить", "Delete")}
              </button>
            )}
            <button className="chip" onClick={() => set(c)}>
              {t("Изменить", "Edit")}
            </button>
          </div>
        ))}
      {current && (
        <section className="panel editor">
          <div className="between">
            <div className="row">
              {["RU", "EN"].map((s, i) => (
                <button
                  key={s}
                  className={"chip " + (locale === i ? "white" : "")}
                  onClick={() => select(i)}
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              aria-label={t("Закрыть", "Close")}
              onClick={() =>
                confirm(t("Закрыть без сохранения?", "Discard changes?")) &&
                set(null)
              }
            >
              <X />
            </button>
          </div>
          <br />
          {field("title", t("Название курса", "Course title"), 120)}
          <label>
            {t("Этап", "Stage")}
            <select
              value={current.stage}
              onChange={(e) => set({ ...current, stage: +e.target.value })}
            >
              {data.stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s[lang]}
                </option>
              ))}
            </select>
          </label>
          {field("goal", t("Описание", "Description"), 600)}
          {current.lessons.map((l, i) => (
            <details open key={i}>
              <summary>
                {t("Урок", "Lesson")} {i + 1} · {tr(l.title)}
              </summary>
              {field("title", t("Название", "Title"), 120, i)}
              {field("guide", t("Текст урока", "Lesson text"), 30000, i)}
              {field(
                "video",
                t("Видео по ссылке HTTPS", "HTTPS video link"),
                500,
                i,
              )}
              {field("task", t("Задание", "Exercise"), 3000, i)}
              {field("prompt", t("Шаблон промпта", "Prompt template"), 3000, i)}
              {i === current.lessons.length - 1 && (
                <button
                  onClick={() =>
                    confirm(
                      t("Удалить последний урок?", "Remove the last lesson?"),
                    ) &&
                    set({ ...current, lessons: current.lessons.slice(0, -1) })
                  }
                >
                  <Trash2 size={16} />
                  {t("Удалить урок", "Remove lesson")}
                </button>
              )}
            </details>
          ))}
          <button
            className="chip"
            onClick={() =>
              set({ ...current, lessons: [...current.lessons, blank()] })
            }
          >
            <Plus size={16} />
            {t("Добавить урок", "Add lesson")}
          </button>
          <br />
          <div className="row">
            <button className="btn glass" onClick={() => submit(false)}>
              {current.published
                ? t("Снять с публикации", "Unpublish")
                : t("Сохранить черновик", "Save draft")}
            </button>
            <button className="btn orange" onClick={() => submit(true)}>
              {t("Опубликовать", "Publish")}
            </button>
          </div>
        </section>
      )}
      <h2 id="map">Roadmap</h2>
      {data.stages.map((s) => (
        <form
          key={s.id}
          className="panel stageedit"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await api("stage", {
                id: s.id,
                ...Object.fromEntries(new FormData(e.currentTarget)),
              })
            )
              notify(t("Сохранено", "Saved"));
          }}
        >
          <Icon n={s.id} />
          {["ru", "en"].map((k) => (
            <label key={k}>
              {k.toUpperCase()}
              <input name={k} required maxLength="59" defaultValue={s[k]} />
            </label>
          ))}
          <button className="chip">{save}</button>
        </form>
      ))}
    </>
  );
}
