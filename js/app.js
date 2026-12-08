(function () {
  "use strict";

  var KEY = "domything-si-industrious-v1";
  var PRACTICE = [
    { id: "life", title: "Life development", hint: "What will you develop in your life today?" },
    { id: "produce", title: "Productivity", hint: "What is today's main build, and what will you finish?" },
    { id: "sharp", title: "Mental sharpness", hint: "How will you keep your mind keen today?" },
    { id: "fun", title: "Fun", hint: "What will you do today for the fun of it?" },
    { id: "industry", title: "Enterprise", hint: "What move will you make toward joining industry or launching your enterprise?" }
  ];

  function todayISO(d) {
    d = d || new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }
  function parseISO(iso) {
    var p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function addDays(iso, n) {
    var d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return todayISO(d);
  }
  function formatLong(iso) {
    return parseISO(iso).toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }
  function emptyDay() {
    return {
      build: "",
      life: "", lifeDone: false,
      produce: "", produceDone: false,
      sharp: "", sharpDone: false,
      fun: "", funDone: false,
      industry: "", industryDone: false,
      complete: false
    };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return { days: {}, ideas: [] };
      var data = JSON.parse(raw);
      data.days = data.days || {};
      data.ideas = data.ideas || [];
      return data;
    } catch (e) {
      return { days: {}, ideas: [] };
    }
  }
  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }
  function getDay(data, iso) {
    if (!data.days[iso]) data.days[iso] = emptyDay();
    return data.days[iso];
  }
  function streakCount(data, iso) {
    var cursor = iso;
    var day = data.days[cursor];
    if (!day || !day.complete) cursor = addDays(iso, -1);
    var n = 0;
    while (data.days[cursor] && data.days[cursor].complete) {
      n += 1;
      cursor = addDays(cursor, -1);
    }
    return n;
  }
  function uid() {
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }

  var data = load();
  var currentISO = todayISO();
  var root = document.getElementById("planner");
  if (!root) return;

  function $(sel, el) { return (el || root).querySelector(sel); }
  function $all(sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); }

  function renderStreak() {
    var n = streakCount(data, todayISO());
    var box = $(".streak");
    var count = $(".streak-count");
    count.textContent = String(n);
    box.classList.toggle("is-lit", n > 0);
    $(".streak-word").textContent = n === 1 ? "day" : "days";
  }

  function renderDay() {
    var day = getDay(data, currentISO);
    var isToday = currentISO === todayISO();
    $(".planner-date").textContent = formatLong(currentISO);
    $(".planner-sub").textContent = isToday ? "Today, on this device" : "Earlier day, still on this device";
    $("#prev-day").disabled = false;
    $("#next-day").disabled = currentISO >= todayISO();
    $("#jump-today").hidden = isToday;
    $("#main-build").value = day.build || "";
    PRACTICE.forEach(function (p) {
      var row = $('[data-practice="' + p.id + '"]');
      row.querySelector("textarea").value = day[p.id] || "";
      row.querySelector('input[type="checkbox"]').checked = !!day[p.id + "Done"];
      row.classList.toggle("is-done", !!day[p.id + "Done"]);
    });
    var completeBtn = $("#mark-complete");
    completeBtn.textContent = day.complete ? "Completed — undo" : "Mark this day complete";
    completeBtn.classList.toggle("btn-primary", !day.complete);
    completeBtn.classList.toggle("btn-ghost", day.complete);
    root.classList.toggle("day-complete", !!day.complete);
    renderStreak();
  }

  function persistFromForm() {
    var day = getDay(data, currentISO);
    day.build = $("#main-build").value;
    PRACTICE.forEach(function (p) {
      var row = $('[data-practice="' + p.id + '"]');
      day[p.id] = row.querySelector("textarea").value;
      day[p.id + "Done"] = row.querySelector('input[type="checkbox"]').checked;
    });
    save(data);
  }

  root.addEventListener("input", function (e) {
    if (e.target.closest("#idea-form")) return;
    persistFromForm();
  });
  root.addEventListener("change", function (e) {
    if (e.target.matches('input[type="checkbox"]') && e.target.closest("[data-practice]")) {
      e.target.closest("[data-practice]").classList.toggle("is-done", e.target.checked);
      persistFromForm();
    }
  });

  $("#prev-day").addEventListener("click", function () {
    persistFromForm();
    currentISO = addDays(currentISO, -1);
    renderDay();
  });
  $("#next-day").addEventListener("click", function () {
    if (currentISO >= todayISO()) return;
    persistFromForm();
    currentISO = addDays(currentISO, 1);
    if (currentISO > todayISO()) currentISO = todayISO();
    renderDay();
  });
  $("#jump-today").addEventListener("click", function () {
    persistFromForm();
    currentISO = todayISO();
    renderDay();
  });
  $("#mark-complete").addEventListener("click", function () {
    persistFromForm();
    var day = getDay(data, currentISO);
    day.complete = !day.complete;
    save(data);
    renderDay();
  });

  $all("[data-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-tab");
      $all("[data-tab]").forEach(function (b) { b.setAttribute("aria-selected", b === btn ? "true" : "false"); });
      $all("[data-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== id; });
    });
  });

  function renderIdeas() {
    var list = $("#idea-list");
    if (!data.ideas.length) {
      list.innerHTML = '<p class="empty">No ideas saved yet. Name one below — it stays on this device.</p>';
      return;
    }
    list.innerHTML = data.ideas.map(function (idea) {
      return (
        '<article class="idea" data-id="' + idea.id + '">' +
          "<h3></h3>" +
          (idea.serves ? '<p><strong>Who it serves.</strong> <span class="serves"></span></p>' : "") +
          (idea.firstBuild ? '<p><strong>First build.</strong> <span class="first"></span></p>' : "") +
          (idea.tell ? '<p><strong>First person to tell.</strong> <span class="tell"></span></p>' : "") +
          (idea.fun ? '<p><strong>What is fun about it.</strong> <span class="fun"></span></p>' : "") +
          '<div class="idea-actions"><button type="button" class="btn btn-ghost" data-del>Remove</button></div>' +
        "</article>"
      );
    }).join("");
    $all(".idea", list).forEach(function (el, i) {
      var idea = data.ideas[i];
      el.querySelector("h3").textContent = idea.name;
      var serves = el.querySelector(".serves"); if (serves) serves.textContent = idea.serves;
      var first = el.querySelector(".first"); if (first) first.textContent = idea.firstBuild;
      var tell = el.querySelector(".tell"); if (tell) tell.textContent = idea.tell;
      var fun = el.querySelector(".fun"); if (fun) fun.textContent = idea.fun;
    });
  }

  $("#idea-list").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-del]");
    if (!btn) return;
    var id = btn.closest(".idea").getAttribute("data-id");
    data.ideas = data.ideas.filter(function (x) { return x.id !== id; });
    save(data);
    renderIdeas();
  });

  $("#idea-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#idea-name").value.trim();
    if (!name) return;
    data.ideas.unshift({
      id: uid(),
      name: name,
      serves: $("#idea-serves").value.trim(),
      firstBuild: $("#idea-build").value.trim(),
      tell: $("#idea-tell").value.trim(),
      fun: $("#idea-fun").value.trim(),
      created: todayISO()
    });
    save(data);
    e.target.reset();
    renderIdeas();
  });

  renderDay();
  renderIdeas();
})();
