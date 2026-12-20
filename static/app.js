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
      ? `<section class="hero"><div class="eyebrow"><span></span>Студентам и выпускникам РУТ МИИТ</div><h1>Твоя карьера<br>начинается <em>здесь</em></h1><form class="search">${icon("search")}<input type="search" aria-label="Поиск вакансий" placeholder="Должность или компания" value="${esc(q)}"><button class="blue">Найти</button></form></section>`
      : "") +
    `<div class="heading row"><h2>${home ? "Вакансии" : "Избранное"} <span id="count"></span></h2><select class="sort" aria-label="Сортировка" onchange="sort=this.selectedIndex;listing()"><option>Сначала новые</option><option ${sort ? "selected" : ""}>По зарплате</option></select></div><div class="filters">${["Все вакансии", ...types].map((t, n) => btn(t, `type='${n ? t : ""}';document.querySelectorAll('.filters button').forEach(b=>b.classList.remove('on'));this.classList.add('on');listing()`, type === (n ? t : "") ? "on" : "")).join("")}${filter("format", "Формат работы", formats, format)}${filter("exp", "Опыт работы", experience, exp)}${me?.role === "employer" ? btn("+ Вакансия", "publish()", "blue") : ""}</div><div class="grid" id="results"></div>`;
  if (home) {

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
const reduced=matchMedia("(prefers-reduced-motion: reduce)")
main.addEventListener("pointermove", (e) => {
  const card = e.target.closest(".card");
  if (card && e.pointerType === "mouse" && !reduced.matches) {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--x", e.clientX - r.left + "px");
    card.style.setProperty("--y", e.clientY - r.top + "px");
  }
});
