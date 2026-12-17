(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString("en-US"); };
  var k = function (n) { return n >= 1000 ? (Math.round(n / 100) / 10).toLocaleString("en-US") + "K" : String(Math.round(n)); };

  /* ---------------------------------------------------------------- data */
  var DATA = window.BEAR_DATA || { leaders: [], rotation: 0, updated: "" };
  var LEADER_MARCH = DATA.leaderMarch || 100000;
  var SPOTS = DATA.joinerSpots || 14;
  var PER_WAVE = Math.max(1, DATA.leadersPerWave || 2);
  var STARTS = DATA.waveStarts || ["30:00", "28:30", "27:00", "25:30"];

  // Community starting ratios [inf, cav, arc] (see Troops section + sources).
  var GEN_RATIO = { 1: [10, 30, 60], 2: [10, 20, 70], 3: [10, 10, 80], 4: [1, 10, 89], 5: [1, 10, 89], 6: [1, 10, 89], 7: [1, 10, 89] };
  var PRESET = { safe: [10, 10, 80], cav: [5, 25, 70] };

  var LEAD_HEROES = {
    1: "Amadeus, Jabel, Saul (F2P: Howard, Jabel, Quinn)",
    2: "Amadeus, Hilde, Marlin (F2P: Zoe, Jabel, Quinn)",
    3: "Amadeus, Petra, Marlin (F2P: Zoe, Petra, Quinn)",
    4: "Amadeus, Petra, Rosa (F2P: Zoe, Petra, Rosa)",
    5: "Amadeus, Petra, Rosa (F2P: Zoe, Petra, Rosa)",
    6: "Amadeus, Petra, Yang (F2P: Zoe, Petra, Rosa)",
    7: "Amadeus or Helga, Ava, Yang or Wee & Woo"
  };

  // Joiner slot-1 heroes, best first. g: L = lethality, A = attack, C = chance-based.
  var JOIN_HEROES = [
    { n: "Chenko", g: "L" }, { n: "Amadeus", g: "L" }, { n: "Yeonwoo", g: "L" },
    { n: "Amane", g: "A" },
    { n: "Hilde", g: "A", weak: true },
    { n: "Marlin", g: "C" }, { n: "Zoe", g: "C" }
  ];

  function joinerCap(l) {
    if (!l.rallyCap) return 0;
    return Math.max(0, Math.floor((l.rallyCap - LEADER_MARCH) / SPOTS / 1000) * 1000);
  }

  /* --------------------------------------------------------- leader list */
  var sorted = DATA.leaders.slice().sort(function (a, b) {
    return (b.lastDamage || 0) - (a.lastDamage || 0) || (b.power || 0) - (a.power || 0);
  });
  // Rotation: shift the opening order within each trap, then group into waves.
  var byTrap = {};
  sorted.forEach(function (l) { var t = String(l.trap); (byTrap[t] = byTrap[t] || []).push(l); });
  Object.keys(byTrap).forEach(function (t) {
    var arr = byTrap[t], n = arr.length, r = ((DATA.rotation || 0) % n + n) % n;
    arr.forEach(function (l, i) {
      l._opens = ((i - r + n) % n) + 1;
      l._wave = Math.ceil(l._opens / PER_WAVE);
    });
  });
  function waveStart(w) { return STARTS[w - 1] || "later"; }

  function renderLeaders(trap) {
    var rows = sorted.filter(function (l) { return trap === "all" || String(l.trap) === trap || l.trap === "both"; });
    if (trap !== "all") rows = rows.slice().sort(function (a, b) { return a._opens - b._opens; });
    var tb = $("leaderTable").querySelector("tbody");
    tb.innerHTML = "";
    rows.forEach(function (l) {
      var tr = document.createElement("tr");
      var cap = joinerCap(l);
      [l._opens, "W" + l._wave + " · " + waveStart(l._wave), l.name, cap ? fmt(cap) : "–",
        l.lastDamage ? l.lastDamage.toLocaleString("en-US") : "–", (l.power || 0).toLocaleString("en-US"),
        l.archerTier || "", l.leadHeroes || "", l.trap, l.notes || ""].forEach(function (v, i) {
        var td = document.createElement("td");
        td.textContent = v;
        if (i === 0 || i === 3 || i === 4 || i === 5) td.className = "num";
        if (i === 2 || i === 3) td.style.fontWeight = "600";
        if (i === 1) td.style.whiteSpace = "nowrap";
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
  }

  function renderWaves() {
    var trapKey = /2/.test(DATA.trapName || "") ? "2" : "1";
    var list = (byTrap[trapKey] || []).slice().sort(function (a, b) { return a._opens - b._opens; });
    var waves = {};
    list.forEach(function (l) { (waves[l._wave] = waves[l._wave] || []).push(l.name); });
    var box = $("waveTimeline");
    box.innerHTML = "";
    Object.keys(waves).forEach(function (w, i) {
      var d = document.createElement("div");
      d.className = "wave" + (i === 0 ? " first" : "");
      var t = document.createElement("div"); t.className = "wave-t"; t.textContent = "Wave " + w + " · " + waveStart(+w);
      var n = document.createElement("div"); n.className = "wave-n"; n.textContent = waves[w].join(", ");
      d.appendChild(t); d.appendChild(n); box.appendChild(d);
    });
    if (!list.length) box.textContent = "Add leaders in data/leaders.js";
    var caps = list.map(joinerCap).filter(Boolean);
    if (caps.length) {
      var lo = Math.min.apply(null, caps), hi = Math.max.apply(null, caps);
      $("todayCap").textContent = lo === hi ? k(lo) : k(lo) + "–" + k(hi);
    }
    var nh = DATA.nextHunt;
    $("nextHunt").innerHTML = "";
    $("nextHunt").textContent = nh ? nh : "Time TBA";
  }

  /* --------------------------------------------------------------- views */
  var VIEWS = ["today", "guide", "leaders", "planner"];
  function route() {
    var id = (location.hash || "#today").slice(1);
    var target = document.getElementById(id);
    var view = target && target.closest ? target.closest(".view") : null;
    if (!view) { view = document.getElementById("today"); target = view; }
    document.querySelectorAll(".view").forEach(function (v) { v.classList.toggle("active", v === view); });
    document.querySelectorAll(".tab").forEach(function (t) { t.classList.toggle("on", t.dataset.view === view.id); });
    if (target === view || VIEWS.indexOf(id) >= 0) window.scrollTo(0, 0);
    else target.scrollIntoView();
  }
  window.addEventListener("hashchange", route);
  window.addEventListener("load", route); // undo the browser's own jump to #view on first load

  document.querySelectorAll(".trapName").forEach(function (e) { e.textContent = DATA.trapName || "Bear Trap 1"; });
  $("ruleLeaderMarch").textContent = k(LEADER_MARCH);
  $("listUpdated").textContent = DATA.updated || "–";
  $("listRotation").textContent = DATA.rotation || 0;
  document.querySelectorAll("#trapFilter button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("#trapFilter button").forEach(function (x) { x.classList.toggle("on", x === b); });
      renderLeaders(b.dataset.trap);
    });
  });
  renderLeaders("1");
  renderWaves();
  route();

  /* --------------------------------------------------------- wave planner */
  function waveCalc() {
    var j = Math.max(0, +$("wpJoiners").value || 0), m = Math.max(1, +$("wpMarches").value || 1), L = Math.max(1, +$("wpLeaders").value || 1);
    var marches = j * m, per = Math.floor(marches / SPOTS);
    var out;
    if (per < 1) {
      out = "Only " + marches + " joiner marches: not enough to fill even one rally. Run fewer leaders and let the rest join.";
    } else {
      var useLeaders = Math.min(L, per * 3);
      var waves = Math.ceil(useLeaders / Math.min(per, L));
      var perWave = Math.ceil(useLeaders / waves);
      out = "<b>" + marches + " joiner marches fill " + per + " rall" + (per === 1 ? "y" : "ies") + " at a time.</b> Open <b>" + perWave + " leader" + (perWave === 1 ? "" : "s") + " per wave</b>, " + waves + " wave" + (waves === 1 ? "" : "s") + ".";
      if (per >= L) out += " You have enough joiners for every leader at once, but stagger them anyway so the list fills top down.";
      if (useLeaders < L) out += " With this many joiners, " + (L - useLeaders) + " leader" + (L - useLeaders === 1 ? " is" : "s are") + " better off joining.";
    }
    $("wpOut").innerHTML = out;
  }
  ["wpJoiners", "wpMarches", "wpLeaders"].forEach(function (id) { $(id).addEventListener("input", waveCalc); });
  waveCalc();

  /* ---------------------------------------------------- formation planner */
  var role = "joiner";
  var LS_KEY = "hbk-bear-planner";
  var inputs = ["gen", "ratioMode", "rInf", "rCav", "rArc", "march", "rallyCap", "cap", "joiners", "haveInf", "haveCav", "haveArc", "marches", "infPer", "leaderMarch"];

  var hc = $("heroChecks");
  JOIN_HEROES.forEach(function (h) {
    var l = document.createElement("label");
    l.innerHTML = '<input type="checkbox" value="' + h.n + '"> ' + h.n;
    hc.appendChild(l);
  });
  $("leaderMarch").value = LEADER_MARCH;

  function owned() {
    return Array.prototype.map.call(hc.querySelectorAll("input:checked"), function (c) { return c.value; });
  }
  function num(id) { var v = parseFloat($(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(LS_KEY) || "null");
      if (!s) return;
      inputs.forEach(function (key) { if (s[key] != null) $(key).value = s[key]; });
      if (s.role) setRole(s.role, true);
      (s.heroes || []).forEach(function (n) {
        var cb = hc.querySelector('input[value="' + n + '"]'); if (cb) cb.checked = true;
      });
    } catch (e) { /* storage unavailable */ }
  }
  function save() {
    try {
      var s = { role: role, heroes: owned() };
      inputs.forEach(function (key) { s[key] = $(key).value; });
      localStorage.setItem(LS_KEY, JSON.stringify(s));
    } catch (e) { /* ignore */ }
  }
  function setRole(r, silent) {
    role = r;
    document.querySelectorAll("#roleSeg button").forEach(function (b) { b.classList.toggle("on", b.dataset.role === r); });
    document.querySelectorAll(".leaderOnly").forEach(function (e) { e.classList.toggle("hidden", r !== "leader"); });
    document.querySelectorAll(".joinerOnly").forEach(function (e) { e.classList.toggle("hidden", r !== "joiner"); });
    if (!silent) calc();
  }
  document.querySelectorAll("#roleSeg button").forEach(function (b) {
    b.addEventListener("click", function () { setRole(b.dataset.role); });
  });

  function ratio() {
    var mode = $("ratioMode").value, gen = +$("gen").value;
    $("customRatio").classList.toggle("hidden", mode !== "custom");
    if (mode === "custom") {
      var r = [num("rInf"), num("rCav"), num("rArc")];
      return r[1] + r[2] > 0 ? r : GEN_RATIO[gen];
    }
    return PRESET[mode] || GEN_RATIO[gen];
  }

  // One formation of `size` troops, given what's available for this march.
  // Infantry: fixed amount. Rest split cavalry/archers by ratio.
  // Gaps are filled with archers first, then cavalry, then infantry.
  function formation(size, avail, infPer, r) {
    var inf = Math.min(infPer, avail[0], size);
    var rest = size - inf;
    var arcT = Math.round(rest * r[2] / (r[1] + r[2]) / 100) * 100;
    var cavT = rest - arcT;
    var f = [inf, Math.min(cavT, avail[1]), Math.min(arcT, avail[2])];
    var missing = size - f[0] - f[1] - f[2];
    [2, 1, 0].forEach(function (i) {
      if (missing <= 0) return;
      var add = Math.min(missing, avail[i] - f[i]);
      f[i] += add; missing -= add;
    });
    return f;
  }

  function heroPlan(marches) {
    var own = owned();
    var picks = JOIN_HEROES.filter(function (h) { return own.indexOf(h.n) >= 0; });
    var strong = picks.filter(function (h) { return h.g !== "C" && !h.weak; });
    var backup = picks.filter(function (h) { return h.weak; }).concat(picks.filter(function (h) { return h.g === "C"; }));
    var out = [];
    for (var i = 0; i < marches; i++) {
      var h = strong[i] || (i === strong.length ? backup[0] : null);
      out.push(h ? h.n : "No hero");
    }
    return out;
  }

  var lastPlan = "";
  function calc() {
    var gen = +$("gen").value, r = ratio(), infPer = num("infPer");
    var have = [num("haveInf"), num("haveCav"), num("haveArc")];
    var totalHave = have[0] + have[1] + have[2];
    var notes = [], rows = [], size, marches, heroes;

    if (role === "leader") {
      marches = 1;
      size = Math.min(num("leaderMarch") || LEADER_MARCH, totalHave);
      heroes = ["Your 3 hosting heroes"];
    } else {
      marches = Math.max(1, Math.round(num("marches")) || 1);
      var march = num("march") || Infinity, cap = num("cap");
      size = Math.min(march, cap || march);
      if (!isFinite(size)) size = 0;
      heroes = heroPlan(marches);
    }

    // Spread troops evenly over all marches so every march gets the same mix.
    var perMarch = Math.min(size, Math.floor(totalHave / marches / 100) * 100);
    var avail = have.map(function (h) { return Math.floor(h / marches / 100) * 100; });
    var f = formation(perMarch, avail, infPer, r);
    var sentEach = f[0] + f[1] + f[2];

    var tb = $("outTable"); tb.innerHTML = "";
    var planLines = [];
    for (var i = 0; i < marches; i++) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + (role === "leader" ? "Rally" : "March " + (i + 1)) + "</td><td>" + heroes[i] + "</td>" +
        "<td class='num'>" + k(f[0]) + "</td><td class='num'>" + k(f[1]) + "</td><td class='num'>" + k(f[2]) + "</td><td class='num'><b>" + k(sentEach) + "</b></td>";
      tb.appendChild(tr);
      planLines.push((role === "leader" ? "Rally" : "M" + (i + 1)) + ": " + heroes[i] + " | " + k(f[0]) + " inf / " + k(f[1]) + " cav / " + k(f[2]) + " arc");
    }
    lastPlan = planLines.join("\n");

    $("outKicker").textContent = role === "leader" ? "Your rally march" : "Your formations";
    $("outTotal").textContent = role === "leader" ? fmt(sentEach) : marches + " × " + fmt(sentEach);
    $("outSub").textContent = role === "leader" ? "" : "Same mix in every march, so your archers are spread evenly.";

    var bar = $("outBar"); bar.innerHTML = "";
    ["inf", "cav", "arc"].forEach(function (c, i) {
      var pct = sentEach ? f[i] / sentEach * 100 : 0;
      var sp = document.createElement("span"); sp.className = c; sp.style.width = pct + "%";
      sp.textContent = pct >= 8 ? Math.round(pct) + "%" : "";
      bar.appendChild(sp);
    });

    var arcPct = sentEach ? f[2] / sentEach * 100 : 0;
    if (role === "joiner") {
      if (sentEach < size && size > 0) {
        var full = Math.floor(totalHave / size);
        notes.push(["", "You don't have enough troops for " + marches + " full marches of " + fmt(size) + ", so each march is " + fmt(sentEach) + ". " +
          (full >= 1 ? "If rallies are full and others are waiting for a spot, send <b>" + full + " full march" + (full === 1 ? "" : "es") + "</b> instead. If rallies have empty spots, send all " + marches + "." : "Every troop still counts, so send them.")]);
      }
      if (!owned().length) notes.push(["", "Tick the heroes you own to see which one goes in slot 1 of each march."]);
      else notes.push(["good", "Put each slot-1 hero in a <b>different</b> rally. Pick rallies that still need your hero's kind: Lethality (Chenko, Amadeus, Yeonwoo) or Attack (Amane)."]);
    } else {
      var rallyCap = num("rallyCap"), joiners = Math.max(1, Math.round(num("joiners")) || SPOTS);
      var capPer = Math.max(0, Math.floor((rallyCap - sentEach) / joiners / 1000) * 1000);
      notes.push(["good", "<b>Joiner cap: " + fmt(capPer) + "</b>. That fits " + joiners + " joiners: (" + fmt(rallyCap) + " − " + fmt(sentEach) + ") ÷ " + joiners + ", rounded down. Post it in chat and put it in the leader list."]);
      notes.push(["", "Heroes to lead with in Gen " + gen + ": <b>" + LEAD_HEROES[gen] + "</b>."]);
    }
    if (sentEach && arcPct < 65) notes.push(["bad", "Only " + Math.round(arcPct) + "% archers. Guides recommend 70–90% archers from Gen 2 on. Training archers is the best way to raise your bear damage."]);

    notes.push(["", '<button class="small" id="copyPlan" type="button">Copy plan for chat</button> <span id="copied" style="font-size:.85rem;color:var(--muted)"></span>']);
    $("outNotes").innerHTML = notes.map(function (n) { return '<div class="note ' + n[0] + '">' + n[1] + "</div>"; }).join("");
    $("copyPlan").addEventListener("click", function () {
      var done = function () { $("copied").textContent = "Copied"; };
      try { navigator.clipboard.writeText(lastPlan).then(done, function () { $("copied").textContent = lastPlan; }); }
      catch (e) { $("copied").textContent = lastPlan; }
    });
    save();
  }

  inputs.forEach(function (key) { $(key).addEventListener("input", calc); });
  hc.addEventListener("change", calc);
  load();
  calc();
})();
