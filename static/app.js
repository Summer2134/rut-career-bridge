const examples = [
  [
    "РЖД",
    "Инженер-проектировщик",
    "от 85 000 ₽",
    "Полный день",
    "Офис",
    "Помогайте проектировать железнодорожные станции, готовьте чертежи в AutoCAD и сверяйте документацию вместе с ведущим инженером.",
  ],
  [
    "Яндекс",
    "Стажёр-аналитик данных",
    "от 75 000 ₽",
    "Стажировка",
    "Гибрид",
    "Анализируйте маршруты городского транспорта. Пригодятся SQL, Python и умение понятно объяснять результаты исследования.",
  ],
  [
    "Московский транспорт",
    "Специалист по логистике",
    "90 000 – 120 000 ₽",
    "Полный день",
    "Офис",
    "Координируйте движение наземного транспорта, анализируйте загрузку линий и предлагайте изменения расписания.",
  ],
  [
    "Сбер",
    "Frontend-разработчик",
    "от 110 000 ₽",
    "Полный день",
    "Удалённо",
    "Разрабатывайте интерфейсы внутренних сервисов на TypeScript и React. Приложите примеры работ.",
  ],
  [
    "Т-Банк",
    "Стажёр в отдел маркетинга",
    "от 60 000 ₽",
    "Стажировка",
    "Удалённо",
    "Исследуйте аудиторию, готовьте отчёты и запускайте кампании для студентов вместе с наставником.",
  ],
  [
    "Аэрофлот",
    "Ассистент диспетчера",
    "от 65 000 ₽",
    "Частичная занятость",
    "Гибрид",
    "Помогайте с планированием рейсов и обработкой оперативных данных. Нужны внимательность и уверенное владение Excel.",
  ],
].map(([company, title, salary, type, format, text], n) => ({
  id: -n - 1,
  company,
  title,
  salary,
  type,
  format,
  text,
  city: "Москва",
  exp: [0, 0, 1, 1, 0, 0][n] ? "От 1 года" : "Без опыта",
  sample: true,
}));
const $ = (q) => document.querySelector(q),
  modal = $("dialog"),
  main = $("main"),
  links = {};
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icon = (x) => `<i style="--i:url(i/${x}.svg)" aria-hidden="true"></i>`;
const btn = (t, a, c = "") =>
  `<button type="button" class="${c}" onclick="${a}">${t}</button>`;
const roles = {
  student: "Студент",
  teacher: "Преподаватель",
  employer: "Работодатель",
};
const types = ["Стажировка", "Полный день", "Частичная занятость"],
  formats = ["Офис", "Гибрид", "Удалённо"],
  experience = ["Без опыта", "От 1 года", "От 3 лет"];
const options = (a, v) =>
  a
    .map((x) => `<option ${v === x ? "selected" : ""}>${esc(x)}</option>`)
    .join("");
let data,
  me,
  jobs,
  students,
  reviews,
  q = "",
  type = "",
  format = "",
  exp = "",
  sort = "",
  timer;
let saved = JSON.parse(localStorage.favorites || "[]");
const page = () => location.hash.slice(1) || "jobs";
function go(p) {
  modal.close();
  if (page() === p) render();
  else location.hash = p;
}
function popup(html) {
  $("#body").innerHTML = html;
  modal.showModal();
  modal.scrollTop = 0;
  $("#body")
    .getAnimations()
    .forEach((x) => {
      x.cancel();
      x.play();
    });
}
modal.onclick = (e) => {
  if (e.target === modal) {
    let r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close();
  }
};
function toast(t) {
  clearTimeout(timer);
  $("#toast").textContent = t;
  $("#toast").className = "visible";
  timer = setTimeout(() => ($("#toast").className = ""), 2600);
}
async function request(action = "state", d = {}) {
  {
    let f = new FormData();
    for (let k in d) f.append(k, d[k]);
    let r = await fetch("/api/" + action, {
      method: "POST",
      body: f,
      headers: { "X-Bridge": "1" },
    });
    if (!r.ok)
      throw Error(
        r.status === 413 ? "Файл слишком большой" : (await r.json()).error,
      );
    data = await r.json();
  }
  me = data.me;
  jobs = [...data.jobs, ...examples];
  students = data.students;
  reviews = data.reviews;
}
async function send(action, d = {}) {
  try {
    await request(action, d);
    modal.close();
    if (["register", "login", "post"].includes(action)) {
      history.pushState(null, "", "#account");
      render();
      scrollTo(0, 0);
      if (action !== "login") pending();
    } else {
      if (action === "logout") {
        saved = [];
        localStorage.removeItem("favorites");
        go("jobs");
      } else render();
      if (action === "apply") toast("Отклик отправлен");
      if (action === "upload") toast("Выписка загружена");
    }
  } catch (e) {
    let el = modal.open && $(".err");
    if (el) el.textContent = e.message;
    else toast(e.message);
  }
}
function pending() {
  popup(
    `<div class="logo">${icon("sparkles")}</div><div class="stack"><h2>Заявка принята</h2><div><span class="status">На проверке</span></div><p>Заявка отправлена администратору. После одобрения данные появятся на сайте. ${data.ai ? "Заявку проверит ИИ-агент." : "Проверка ИИ-агентом пока отключена."}</p>${btn("Понятно", "modal.close()", "blue")}</div>`,
  );
}
const field = (label, key, kind = "text", extra = "") =>
  `<label>${label}<input required type="${kind}" name="${key}" maxlength="160" ${extra}></label>`;
function form(title, action, html, submit) {
  popup(
    `<h2>${title}</h2><form class="stack" id="editor">${html}<div role="alert" class="err"></div><button class="blue">${submit}</button></form>`,
  );
  $("#editor").onsubmit = (e) => {
    e.preventDefault();
    let f = e.target;
    let d = Object.fromEntries(new FormData(f));
    if (action === "login" && d.login.trim().toLowerCase() === "admin") {
      history.pushState(null, "", "#admin");
      adminKey = new FormData(f);
      admin();
      return;
    }
    if (Object.values(d).some((x) => typeof x === "string" && !x.trim()))
      return ($(".err").textContent = "Заполните все поля");
    f.querySelector(".blue:last-child").disabled = true;
    send(action, d).finally(() => {
      f.querySelector("button:last-child").disabled = false;
    });
  };
}
function auth(reg = false) {
  if (me) return go("account");
  const credentials =
    field(
      "Логин",
      "login",
      "text",
      'autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" placeholder="Например, ivan_23"',
    ) +
    field(
      "Пароль",
      "password",
      "password",
      `autocomplete="${reg ? "new-password" : "current-password"}" minlength="8" placeholder="От 8 символов"`,
    );
  if (!reg) {
    form("Вход", "login", credentials, "Войти");
    $("#body").insertAdjacentHTML(
      "beforeend",
      `<div class="auth-links">${btn("Создать аккаунт", "auth(true)", "flat")}${btn("Администратор", "go('admin')", "flat")}</div>${links.login ? '<a class="previous" target="_top" href="' + links.login + '">Войти в старый профиль через ChatGPT</a>' : ""}`,
    );
    return;
  }
  form(
    "Регистрация",
    "register",
    `<label>Ваша роль<select name="role" onchange="updateRole(this.value)">${Object.entries(
      roles,
    )
      .map(([v, t]) => `<option value="${v}">${t}</option>`)
      .join(
        "",
      )}</select></label>${field("Имя и фамилия", "name")}${field('<span id="infoLabel">Направление и курс</span>', "info")}${credentials}<small>После одобрения имя и сведения профиля могут стать публичными. Почта передаётся работодателю только при отклике. Регистрация не подтверждает связь с университетом.</small><label style="display:block"><input required type="checkbox" name="consent" style="width:auto"> Согласен на публикацию профиля и рекомендаций</label>`,
    "Зарегистрироваться",
  );
  $("#body").insertAdjacentHTML(
    "beforeend",
    btn("Уже есть аккаунт? Войти", "auth()", "flat"),
  );
}
function updateRole(r) {
  $("#infoLabel").textContent = {
    student: "Направление и курс",
    teacher: "Кафедра, должность",
    employer: "Название компании",
  }[r];
}
function publish(id) {
  if (!me) return auth();
  const job = me.role === "employer";
  const pick = (k, t, a) =>
    `<label>${t}<select name="${k}">${options(a)}</select></label>`;
  if (me.status && me.status !== "approved")
    return toast("Сначала нужно одобрение профиля");
  if (!job && !students.length) return toast("Пока нет доступных студентов");
  form(
    job ? "Новая вакансия" : "Новая рекомендация",
    "post",
    (job
      ? field("Должность", "title") +
        field("Зарплата, ₽ или «По договорённости»", "salary") +
        field("Город", "city") +
        pick("type", "Занятость", types) +
        pick("format", "Формат", formats) +
        pick("exp", "Опыт", experience)
      : `<label>Студент<select name="student">${students.map((s) => `<option value="${s.id}" ${id === s.id ? "selected" : ""}>${esc(s.name)} · ${esc(s.info)}</option>`).join("")}</select></label>`) +
      `<label>${job ? "Задачи, требования и условия" : "Публичная рекомендация"}<textarea required name="text" minlength="15" maxlength="4000"></textarea></label>`,
    "Отправить на публикацию",
  );
}
function toggle(id, e) {
  e?.stopPropagation();
  saved = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
  localStorage.favorites = JSON.stringify(saved);
  if (page() === "saved") render();
  else e.currentTarget.outerHTML = mark(id);
  toast(saved.includes(id) ? "В избранном" : "Удалено из избранного");
}
const mark = (id) =>
  `<button aria-label="В избранное" aria-pressed="${saved.includes(id)}" class="icon ${saved.includes(id) ? "saved" : ""}" onclick="toggle(${id},event)">${icon("bookmark")}${saved.includes(id) ? "✓" : ""}</button>`;
const company = (j) =>
  `<div class="company"><span aria-hidden="true" class="logo l${j.sample ? -j.id : 0}">${j.sample ? ["ржд", "Я", "М", "С", "Т", "А"][-j.id - 1] : esc(j.company[0])}</span>${esc(j.company)}</div>`;
const tags = (j) =>
  `<div class="meta">${icon("map-pin")}${esc(j.city)} · ${esc(j.format)}</div><div class="tags"><span class="${j.type === types[0] ? "intern" : ""}">${esc(j.type)}</span><span>${esc(j.exp)}</span>${j.sample ? '<span class="sample">Пример</span>' : ""}</div>`;
function card(j, n) {
  return `<article class="card click" style="--n:${Math.min(n, 6)}" tabindex="0" onclick="detail(${j.id})"><div class="row">${company(j)}${mark(j.id)}</div><h3>${esc(j.title)}</h3><div class="salary">${esc(j.salary)}</div>${tags(j)}</article>`;
}
function detail(id) {
  const j = jobs.find((x) => x.id === id);
  popup(
    `${company(j)}<div class="stack"><h2>${esc(j.title)}</h2><div class="salary">${esc(j.salary)}</div>${tags(j)}<p>${esc(j.text)}</p>${j.sample ? "<small>Учебный пример. Компания не размещала эту вакансию на сайте, отклики недоступны.</small>" : !me ? btn("Войти для отклика", "auth()", "blue") : me.role !== "student" ? "<small>Отклики доступны студентам</small>" : data.apps.some((a) => +a.job === id) ? "Вы уже откликнулись" : me.status !== "approved" ? "Профиль на проверке" : btn("Откликнуться", "applyJob(" + id + ")", "blue")}</div>`,
  );
}
function applyJob(id) {
  form(
    "Отклик на вакансию",
    "apply",
    `<input type="hidden" name="job" value="${id}">${field("Почта для ответа", "email", "email", 'autocomplete="email"')}<label>Сопроводительное письмо<textarea required name="text" maxlength="3000"></textarea></label><small>Работодатель увидит ваш профиль и почту. Выписка останется приватной.</small>`,
    "Отправить отклик",
  );
}
function listing() {
  let a = jobs.filter(
    (j) =>
      (page() !== "saved" || saved.includes(j.id)) &&
      (!type || j.type === type) &&
      (!format || j.format === format) &&
      (!exp || j.exp === exp) &&
      [j.company, j.title, j.text, j.city]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  if (sort)
    a.sort(
      (x, y) =>
        Number(y.salary.replace(/\s/g, "").match(/\d+/)?.[0] || 0) -
        Number(x.salary.replace(/\s/g, "").match(/\d+/)?.[0] || 0),
    );
  $("#count").textContent = a.length;
  $("#results").innerHTML =
    a.map(card).join("") ||
    `<div class="empty">Ничего не найдено<br>${btn("Все вакансии", "resetList()")}</div>`;
}
function resetList() {
  q = type = format = exp = sort = "";
  go("jobs");
}
function listView() {
  const filter = (k, t, a, v) =>
    `<select aria-label="${t}" onchange="${k}=this.value;listing()"><option value="">${t}</option>${options(a, v)}</select>`;
  const home = page() !== "saved";
  main.innerHTML =
    (home
      ? `<section class="hero"><div class="panorama" aria-hidden="true"><canvas id="trails"></canvas></div><div class="eyebrow"><span></span>Карьерный портал РУТ МИИТ</div><h1>Карьера на<br><em>полной скорости</em></h1><p>Вакансии и стажировки для студентов и выпускников</p><form class="search">${icon("search")}<input type="search" aria-label="Поиск вакансий" placeholder="Должность или компания" value="${esc(q)}"><button class="blue">Найти</button></form><div class="motionTools"><button type="button" class="trip" onclick="launchTrip()">${icon("orbit")} 3D-поездка</button><button type="button" id="motion" class="icon" aria-label="Приостановить анимацию"></button></div></section>`
      : "") +
    `<div class="heading row"><h2>${home ? "Вакансии" : "Избранное"} <span id="count"></span></h2><select class="sort" aria-label="Сортировка" onchange="sort=this.selectedIndex;listing()"><option>Сначала новые</option><option ${sort ? "selected" : ""}>По зарплате</option></select></div><div class="filters">${["Все вакансии", ...types].map((t, n) => btn(t, `type='${n ? t : ""}';document.querySelectorAll('.filters button').forEach(b=>b.classList.remove('on'));this.classList.add('on');listing()`, type === (n ? t : "") ? "on" : "")).join("")}${filter("format", "Формат работы", formats, format)}${filter("exp", "Опыт работы", experience, exp)}${me?.role === "employer" ? btn("+ Вакансия", "publish()", "blue") : ""}</div><div class="grid" id="results"></div>`;
  if (home) {
    animateTracks();
    $(".search").onsubmit = (e) => {
      e.preventDefault();
      q = $(".search input").value;
      listing();
      $(".heading").scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    };
    $(".search input").onsearch = (e) => {
      if (!e.target.value) {
        q = "";
        listing();
      }
    };
  }
  listing();
}
function student(id) {
  return students.find((s) => s.id === +id) || { name: "Студент", info: "" };
}
function person(s) {
  return `<div class="company"><div class="logo">${esc(s.name[0])}</div><div>${esc(s.name)}<small style="display:block">${esc(s.info)}</small></div></div>`;
}
const letter = (r) =>
  `<p>${esc(r.text)}</p><small>${icon("graduation-cap")} ${esc(r.author)} · ${esc(r.department || "РУТ МИИТ")}</small>`;
function profile(id) {
  popup(
    person(student(id)) +
      `<div class="stack"><h3>Рекомендации</h3>${
        reviews
          .filter((r) => +r.student === id)
          .map((r) => "<div>" + letter(r) + "</div>")
          .join("") || "Пока нет рекомендаций"
      }${me?.role === "teacher" ? btn("Рекомендовать", "publish(" + id + ")", "blue") : ""}</div>`,
  );
}
function directory() {
  const rev = page() === "reviews";
  main.innerHTML = `<div class="heading row"><h2>${rev ? "Рекомендации" : "Студенты"}</h2>${me?.role === "teacher" ? btn("+ Рекомендация", "publish()", "blue") : ""}</div><div class="search">${icon("search")}<input placeholder="Найти студента" aria-label="Найти студента" style="padding:10px 0"></div><br><div class="grid"></div>`;
  const draw = () => {
    $(".grid").innerHTML =
      (rev ? reviews : students)
        .map((x, n) => {
          let s = rev ? student(x.student) : x;
          if (
            !(s.name + " " + s.info)
              .toLowerCase()
              .includes($(".search input").value.toLowerCase())
          )
            return "";
          return `<article class="card click" tabindex="0" style="--n:${Math.min(n, 5)}" onclick="profile(${s.id})">${person(s)}${rev ? letter(x) : "<small>Рекомендаций · " + reviews.filter((r) => +r.student === s.id).length + "</small>"}</article>`;
        })
        .join("") || "<p>Ничего не найдено</p>";
  };
  $(".search input").oninput = draw;
  draw();
}
const status = (s) =>
  `<span class="status">${{ pending: "На проверке", approved: "Одобрено", rejected: "Отклонено", manual: "У модератора" }[s] || "Профиль"}</span>`;
function account() {
  if (!me) {
    main.innerHTML =
      '<div class="empty">' + btn("Войти", "auth()", "blue") + "</div>";
    return;
  }
  let stu = me.role === "student",
    job = me.role === "employer";
  main.innerHTML = `<div class="heading row"><h2>Личный кабинет</h2>${btn(icon("log-out") + " Выйти", "signOut()")}</div><section class="panel"><div class="row">${person(me)}${status(me.status)}</div><p>${roles[me.role]}</p>${!stu ? btn(job ? "Разместить вакансию" : "Написать рекомендацию", "publish()", "blue") : ""}</section>`;
  if (stu)
    main.innerHTML += `<section class="panel"><h3>Выписка оценок</h3><p>Доступна только вам. PDF до 5 МБ.</p>${me.file ? `<p>${'<a href="/transcript">Скачать PDF</a>'}</p>${btn("Удалить", "send('delete')")}` : ""}${btn(me.file ? "Заменить" : "Загрузить PDF", "upload()", "blue")}</section><section class="panel"><h3>Мои рекомендации</h3>${
      reviews
        .filter((r) => +r.student === me.id)
        .map(letter)
        .join("") || "Пока нет рекомендаций"
    }</section>`;
  else
    main.innerHTML +=
      "<h3>Мои публикации</h3>" +
      (data.mine
        .map(
          (x) =>
            `<section class="panel"><div class="row"><strong>${esc(x.title || student(x.student).name)}</strong>${status(x.status)}</div><p>${esc(x.text)}</p>${btn("Снять с публикации", `send('withdraw',{id:${x.id}})`)}</section>`,
        )
        .join("") || "Пока нет публикаций");
  if (job || stu)
    main.innerHTML +=
      "<h3>Отклики</h3>" +
      (data.apps
        .map(
          (a) =>
            `<section class="panel"><strong>${esc(a.title || jobs.find((j) => j.id === +a.job)?.title || "Вакансия закрыта")}</strong><p>${esc(a.text)}</p>${job ? btn(esc(a.name), "profile(" + a.student + ")") + " " + esc(a.email) : ""}</section>`,
        )
        .join("") || "Пока нет откликов");
}
function upload() {
  form(
    "Загрузить выписку",
    "upload",
    field("PDF до 5 МБ", "file", "file", 'accept="application/pdf"') +
      "<small>Файл доступен только владельцу профиля.</small>",
    "Сохранить",
  );
  $("input[type=file]").onchange = (e) => {
    let f = e.target.files[0];
    e.target.setCustomValidity(
      f && (f.size > 5242880 || f.type !== "application/pdf")
        ? "Нужен PDF до 5 МБ"
        : "",
    );
  };
}
function render() {
  stopMotion();
  modal.close();
  let p = page();
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.classList.toggle("on", a.hash === "#" + p));
  $("#actions").innerHTML =
    `<button class="icon ${p === "saved" ? "saved" : ""}" aria-label="Избранное" onclick="go('saved')">${icon("bookmark")}</button>` +
    btn(
      icon("user-round") + (me ? "Кабинет" : "Войти"),
      me ? "go('account')" : "auth()",
      "blue",
    );
  if (!me && !data.signed)
    $("#actions").insertAdjacentHTML(
      "afterbegin",
      btn("Регистрация", "auth(true)", "signup"),
    );
  if (!me && data.signed)
    $("#actions").insertAdjacentHTML(
      "afterbegin",
      btn(icon("log-out"), "signOut()", "icon"),
    );
  $("#mode").innerHTML = '<a href="#admin">Администратор</a>';
  if (p !== "admin") adminKey = null;
  if (p === "admin") return admin();
  else if (p === "account") account();
  else if (["students", "reviews"].includes(p)) directory();
  else listView();
  main.classList.remove("enter");
  void main.offsetWidth;
  main.classList.add("enter");
}
window.onhashchange = () => {
  q = type = format = exp = sort = "";
  render();
  scrollTo(0, 0);
};
main.onkeydown = (e) => {
  if (e.key === "Enter" && e.target.matches("article")) e.target.click();
};
const legacy = new URLSearchParams(location.search).has("legacy");
request(legacy ? "legacy" : "state")
  .then(() => {
    render();
    if (legacy) {
      history.replaceState(null, "", "/");
      go("account");
    }
  })
  .catch((e) => {
    if (legacy) {
      history.replaceState(null, "", "/");
      request().then(() => {
        render();
        toast(e.message);
      });
      return;
    }
    main.innerHTML =
      '<div class="empty">Не удалось загрузить сайт. <button onclick="location.reload()">Повторить</button></div>';
    toast(e.message);
  });
function signOut() {
  send("logout");
}
let adminKey = null;
async function admin(extra = {}) {
  modal.close();
  if (!adminKey) {
    main.innerHTML = `<section class="panel gate"><h2>Администратор</h2><form class="stack" id="gate">${field("Логин", "login", "text", 'autocomplete="username"')}${field("Пароль", "password", "password", 'autocomplete="current-password"')}<div class="err" role="alert"></div><button class="blue">Войти в панель</button></form></section>`;
    $("#gate").onsubmit = (e) => {
      e.preventDefault();
      adminKey = new FormData(e.target);
      admin();
    };
    return;
  }
  const key = adminKey;
  const f = new FormData();
  for (const [k, v] of key) f.append(k, v);
  for (const [k, v] of Object.entries(extra)) f.append(k, v);
  try {
    const r = await fetch("/api/admin", {
      method: "POST",
      headers: { "X-Bridge": "1" },
      body: f,
    });
    const a = await r.json();
    if (page() !== "admin" || adminKey !== key) return;
    if (!r.ok) throw Error(a.error);
    const row = (x, t) =>
      `<section class="panel"><div class="row"><strong>${esc(t === "users" ? roles[x.role] : x.title || "Рекомендация для " + x.recipient)}</strong>${status(x.status)}</div><p>${esc(x.name)} · ${esc(x.info)}</p>${x.title ? "<small>" + esc([x.city, x.salary, x.format, x.type, x.exp].join(" · ")) + "</small>" : ""}<p>${esc(x.text)}</p>${x.status !== "approved" ? btn("Одобрить", `admin({id:${x.id},table:'${t}',decision:'approved'})`, "blue") : ""}${x.status !== "rejected" ? btn(x.status === "approved" ? "Скрыть" : "Отклонить", `admin({id:${x.id},table:'${t}',decision:'rejected'})`) : ""}</section>`;
    main.innerHTML = `<div class="heading row"><h2>Панель администратора</h2>${btn("Выйти из панели", "adminKey=null;admin()")}</div><div class="row">${btn("Обновить", "admin()")}<small>На проверке · ${a.users.concat(a.posts).filter((x) => x.status === "pending").length}</small></div><div class="columns"><div><h3>Профили · ${a.users.length}</h3>${a.users.map((x) => row(x, "users")).join("") || "Заявок пока нет"}</div><div><h3>Публикации · ${a.posts.length}</h3>${a.posts.map((x) => row(x, "posts")).join("") || "Публикаций пока нет"}</div></div>`;
    if (extra.decision) await request();
  } catch (e) {
    if (page() === "admin") {
      adminKey = null;
      admin();
      $(".err").textContent = e.message;
    }
  }
}
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
// Кадровый мост · световые следы и вид из кабины
let stopMotion = () => {};
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function animateTracks() {
  const canvas = $("#trails"),
    c = canvas.getContext("2d"),
    control = $("#motion");
  if (!c) return;
  let frame,
    visible = true,
    active = !reduced.matches && localStorage.getItem("rut-motion") !== "off",
    time = 0,
    last = 0,
    w,
    h;
  const hero = canvas.closest(".hero");
  function size() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const scale = Math.min(1.5, devicePixelRatio);
    canvas.width = w * scale;
    canvas.height = h * scale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
  }
  function draw(now) {
    if (!visible || !active || document.hidden) return;
    frame = requestAnimationFrame(draw);
    if (now - last < 30 || document.getElementById("cockpit")) return;
    time += Math.min(0.06, (now - last) / 1000);
    last = now;
    c.clearRect(0, 0, w, h);
    const wide = w > 660;
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 36; i++) {
      const a = (time * (0.29 + (i % 7) * 0.043) + i * 0.38196) % 1;
      const lane = ((i * 17) % 37) / 37,
        b = 1 - a;
      const x1 = w * (0.99 - a * a * (wide ? 0.63 : 0.9) - lane * 0.045),
        y1 = h * ((wide ? 0.62 : 0.53) + a * (0.29 + 0.26 * lane));
      const x2 = x1 + w * (0.016 + 0.125 * a) * a,
        y2 = y1 - h * (0.012 + a * 0.05);
      const g = c.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, i % 3 ? "#7fcaff" : "#bc95ff");
      g.addColorStop(1, "#637dff00");
      c.strokeStyle = g;
      c.globalAlpha = Math.max(0, Math.sin(a * Math.PI) * 0.74);
      c.lineWidth = 0.5 + a * 1.6;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    }
    for (let i = 0; i < 48; i++) {
      const x = w * (1 - ((i * 0.618 + time * (0.024 + (i % 5) * 0.006)) % 1)),
        y = h * (0.12 + ((i * 19) % 59) * 0.014);
      c.globalAlpha = Math.max(0, 0.35 * Math.sin(time * 1.5 + i));
      c.fillStyle = "#9bbcfe";
      c.fillRect(x, y, 1 + (i % 3), 1);
    }
  }
  function update() {
    cancelAnimationFrame(frame);
    hero.classList.toggle("still", !active);
    control.innerHTML = icon(active ? "pause" : "play");
    control.setAttribute(
      "aria-label",
      active ? "Приостановить анимацию" : "Включить анимацию",
    );
    if (!active) c.clearRect(0, 0, w, h);
    else if (visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  control.onclick = () => {
    active = !active;
    localStorage.setItem("rut-motion", active ? "on" : "off");
    update();
  };
  const resize = new ResizeObserver(size),
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
  resize.observe(canvas);
  observer.observe(canvas);
  document.addEventListener("visibilitychange", update);
  size();
  update();
  stopMotion = () => {
    visible = false;
    cancelAnimationFrame(frame);
    resize.disconnect();
    observer.disconnect();
    document.removeEventListener("visibilitychange", update);
  };
}
main.addEventListener("pointermove", (e) => {
  const card = e.target.closest(".card");
  if (card && e.pointerType === "mouse" && !reduced.matches) {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--x", e.clientX - r.left + "px");
    card.style.setProperty("--y", e.clientY - r.top + "px");
  }
});
async function launchTrip() {
  if ($("#cockpit")) return;
  const screen = document.createElement("dialog");
  screen.id = "cockpit";
  screen.className = "cockpit";
  screen.innerHTML = `<canvas aria-label="Вид из кабины поезда на ночной город"></canvas>
 <div class="tripTop"><div>${icon("train-front")} Ночной экспресс</div><button aria-label="Закрыть поездку" class="icon" id="tripClose">${icon("x")}</button></div>
 <div class="tripBottom"><div class="speed"><strong>0</strong> км/ч</div><label>Скорость<input type="range" min="60" max="360" step="10" value="220"></label><button class="icon" id="tripPlay" aria-label="Пауза">${icon("pause")}</button></div>`;
  document.body.append(screen);
  screen.showModal();
  const surface = screen.querySelector("canvas"),
    ctx = surface.getContext("2d");
  const slider = screen.querySelector("input"),
    meter = screen.querySelector("strong"),
    pause = $("#tripPlay");
  let running = true,
    frame = 0,
    last = 0,
    speed = 100,
    distance = 0,
    pan = 0,
    target = 0,
    tilt = 0,
    goalTilt = 0,
    w,
    h,
    sky;
  const rnd = (n) => {
    let t = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return t - Math.floor(t);
  };
  const textures = Array.from({ length: 12 }, (_, i) => {
    const t = document.createElement("canvas");
    t.width = 96;
    t.height = 384;
    const g = t.getContext("2d");
    const fill = g.createLinearGradient(0, 0, 96, 0);
    fill.addColorStop(0, "#1c2a52");
    fill.addColorStop(0.35, "#0e1632");
    fill.addColorStop(1, "#060d20");
    g.fillStyle = fill;
    g.fillRect(0, 0, 96, 384);
    for (let y = 4; y < 384; y += 7)
      for (let x = 2; x < 94; x += 6) {
        let chance = rnd(y + x * 32 + i * 253);
        g.fillStyle =
          chance > 0.94
            ? "#ffeaca"
            : chance > 0.78
              ? "#90bdff"
              : chance > 0.65
                ? "#3d65ae"
                : chance > 0.6
                  ? "#715fbc"
                  : "#132043";
        g.fillRect(x, y, 4, 3);
      }
    g.fillStyle = i % 2 ? "#856aff" : "#6addff";
    g.fillRect(0, 0, 96, 2);
    if (i % 3 === 0) g.fillRect(3, 0, 2, 384);
    return t;
  });
  function resize() {
    w = surface.clientWidth;
    h = surface.clientHeight;
    if (!w || !h) return;
    let s = Math.min(devicePixelRatio, 1.5, 1900 / w);
    surface.width = w * s;
    surface.height = h * s;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    sky = document.createElement("canvas");
    sky.width = w;
    sky.height = h;
    let g = sky.getContext("2d"),
      gradient = g.createLinearGradient(0, 0, 0, h);
    [
      [0, "#020617"],
      [0.23, "#10194a"],
      [0.39, "#41489c"],
      [0.48, "#ec91cf"],
      [0.53, "#6469d0"],
      [0.68, "#131f4b"],
      [1, "#020610"],
    ].forEach(([a, b]) => gradient.addColorStop(a, b));
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 450; i++) {
      g.fillStyle = "rgba(204,222,255," + rnd(i) * 0.8 + ")";
      g.fillRect(w * rnd(i + 75), h * rnd(i + 880) * 0.43, 1.25, 1.25);
    }
    const r = Math.min(w, h) * 0.044;
    g.fillStyle = "#f9edff";
    g.shadowBlur = 42;
    g.shadowColor = "#9fd5ff";
    g.beginPath();
    g.arc(w * 0.59, h * 0.285, r, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    for (let i = 0; i < 130; i++) {
      let bw = w * (0.008 + rnd(i) * 0.023),
        bh = h * (0.02 + rnd(i + 36) * 0.114);
      g.fillStyle = i % 2 ? "#404781" : "#373e78";
      g.fillRect((i * w) / 130, h * 0.509 - bh, bw, bh);
    }
    draw();
  }
  function line(x, y, x1, y1, color, thickness) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  function quad(a, b, c, d, fill) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineTo(...c);
    ctx.lineTo(...d);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function draw() {
    if (!sky || !w || !h) return;
    ctx.drawImage(sky, 0, 0, w, h);
    const focus = Math.min(Math.max(w * 0.94, h * 0.7), h * 1.12),
      horizon = h * (0.5 + tilt * 0.065);
    const bend = (z) => Math.sin(z * 0.004) * 22 + Math.sin(z * 0.011) * 3.2;
    const slope =
      0.088 * Math.cos(distance * 0.004) + 0.0352 * Math.cos(distance * 0.011);
    const pitch = (z) => Math.sin(z * 0.008) * 2.5;
    function plane(z) {
      let k = focus / Math.max(0.35, z);
      return {
        k,
        x:
          w * (0.5 + pan * 0.15) +
          k * (bend(distance + z) - bend(distance) - slope * z),
        y: horizon + k * (2.45 + pitch(distance) - pitch(distance + z)),
      };
    }
    // Each tower has a front and a receding side, drawn from far to near.
    for (let i = 70; i >= 0; i--) {
      const z = i * 11 - (distance % 11) + 2;
      if (z < 1) continue;
      const n = Math.floor(distance / 11) + i,
        p = plane(z),
        far = plane(z + 9);
      ctx.globalAlpha = Math.max(0.06, 1 - z / 820);
      for (let side of [-1, 1]) {
        const id = n * 3 + side,
          offset = side * (11 + 12 * rnd(id) + Math.min(50, z * 0.072)),
          width = 5 + rnd(id * 3) * 11,
          top = 4 + 67 * rnd(id + 17),
          height = top + 20;
        const x = p.x + p.k * offset,
          x1 = far.x + far.k * offset;
        if ((x1 < 0 && x < 0 && side < 0) || (x1 > w && x > w && side > 0))
          continue;
        const y = p.y - p.k * top,
          y1 = far.y - far.k * top;
        quad(
          [x, y],
          [x1, y1],
          [x1, y1 + height * far.k],
          [x, y + height * p.k],
          "#0a112a",
        );
        for (let j = 1; j < 5; j++)
          line(
            x + ((x1 - x) * j) / 5,
            y + ((y1 - y) * j) / 5,
            x + ((x1 - x) * j) / 5,
            Math.min(h, p.y + 20 * p.k),
            j === 2 ? "#364e89" : "#192e60",
            0.75,
          );
        ctx.drawImage(
          textures[Math.abs(id) % 12],
          x + (side < 0 ? -width * p.k : 0),
          y,
          width * p.k,
          height * p.k,
        );
        if (n % 4 === 0) line(x, y, x, p.y + 10 * p.k, "#559cff", 1.1);
      }
    }
    ctx.globalAlpha = 1;
    const cross = (p, x, y = 0) => [p.x + p.k * x, p.y - p.k * y];
    // Track, station ribs, ties, guide lights and guard rails.
    for (let i = 111; i >= 0; i--) {
      const origin = i * 5 - (distance % 5) + 0.6;
      const z = Math.max(0.35, origin);
      let p = plane(z),
        f = plane(origin + 5),
        number = Math.floor(distance / 5) + i;
      let strip = (a, b, color, y = 0) =>
        quad(
          cross(p, a, y),
          cross(f, a, y),
          cross(f, b, y),
          cross(p, b, y),
          color,
        );
      strip(-6.8, 6.8, "#0a1026");
      for (let k = 0; k < 4; k++) {
        if (origin + k * 1.25 < 0.35) continue;
        const t = plane(origin + k * 1.25);
        if (z < 155)
          line(
            ...cross(t, -1.65),
            ...cross(t, 1.65),
            "#2d3856",
            Math.max(0.5, t.k * 0.17),
          );
      }
      for (let side of [-1, 1]) {
        strip(side * 0.97, side * 1.11, "#627cbc", 0.04);
        strip(side * 0.96, side * 0.995, "#cee5ff", 0.05);
        strip(side * 1.67, side * 1.85, "#2748af");
        strip(
          side * 2.7,
          side * 2.78,
          number % 5 === 0 ? "#99ffff" : "#458dff",
        );
        strip(side * 3.1, side * 4.8, "#121d3b");
        for (let y of [0.04, 0.62, 1.2]) {
          line(
            ...cross(p, 5.25 * side, y),
            ...cross(f, 5.25 * side, y),
            "#293e79",
            Math.max(1, p.k * 0.09),
          );
        }
        const light = side < 0 ? "#46c9ff" : "#a484ff";
        line(
          ...cross(p, 5.23 * side, 1.22),
          ...cross(f, 5.23 * side, 1.22),
          light,
          Math.max(1, p.k * 0.034),
        );
        line(
          ...cross(p, 5.23 * side, 0),
          ...cross(p, 5.23 * side, 1.3),
          "#40518b",
          Math.max(0.7, p.k * 0.095),
        );
      }
      const tunnel = number % 100 > 74;
      if (origin > 0.35 && (number % 6 === 0 || tunnel)) {
        const rib = [
          [-5, 0],
          [-5, 5],
          [-3.4, 6.7],
          [3.4, 6.7],
          [5, 5],
          [5, 0],
        ].map(([x, y]) => cross(p, x, y));
        ctx.lineJoin = "round";
        ctx.beginPath();
        rib.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        for (let [width, color] of [
          [0.45, "#0b112c"],
          [0.23, tunnel ? "#5332ad" : "#1553c8"],
          [0.075, tunnel ? "#c793ff" : "#85eaff"],
        ]) {
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(0.65, width * p.k);
          ctx.stroke();
        }
        if (z < 125) {
          ctx.shadowBlur = 14;
          ctx.shadowColor = tunnel ? "#8b49ff" : "#438dff";
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }
    }
    const fade = ctx.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, "#040819ac");
    fade.addColorStop(0.2, "#03081500");
    fade.addColorStop(0.65, "#03081500");
    fade.addColorStop(1, "#020616dc");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
    meter.textContent = Math.round(speed);
  }
  function tick(t) {
    if (!screen.open || !running || document.hidden) return;
    const dt = Math.min(0.14, (t - last) / 1000);
    if (dt > 0.02) {
      last = t;
      speed += (+slider.value - speed) * (1 - Math.exp(-dt * 1.8));
      distance += (dt * speed) / 3.6;
      pan += (target - pan) * dt * 4;
      tilt += (goalTilt - tilt) * dt * 4;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (running && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  pause.onclick = () => {
    running = !running;
    pause.innerHTML = icon(running ? "pause" : "play");
    pause.setAttribute("aria-label", running ? "Пауза" : "Продолжить");
    resume();
  };
  surface.onpointermove = (e) => {
    target = e.clientX / w - 0.5;
    goalTilt = e.clientY / h - 0.5;
  };
  surface.onpointerleave = () => {
    target = goalTilt = 0;
  };
  $("#tripClose").onclick = () => screen.close();
  const watch = new ResizeObserver(resize);
  watch.observe(surface);
  document.addEventListener("visibilitychange", resume);
  screen.onclose = () => {
    running = false;
    cancelAnimationFrame(frame);
    watch.disconnect();
    document.removeEventListener("visibilitychange", resume);
    screen.remove();
  };
  resize();
  resume();
}
