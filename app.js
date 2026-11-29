(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString("en-US"); };

  /* ---------------------------------------------------------------- data */
  var DATA = window.BEAR_DATA || { leaders: [], rotation: 0, updated: "" };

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

  // Joiner slot-1 heroes, best first. group: L = lethality, A = attack.
  var JOIN_HEROES = [
    { n: "Chenko", g: "L" }, { n: "Amadeus", g: "L" }, { n: "Yeonwoo", g: "L" },
    { n: "Amane", g: "A" }, { n: "Margot", g: "A" }, { n: "Luna", g: "A" },
    { n: "Wee & Woo", g: "?" }, { n: "Ava", g: "?" }, { n: "Vivian", g: "?" },
    { n: "Hilde", g: "A", weak: true },
    { n: "Marlin", g: "C" }, { n: "Zoe", g: "C" }, { n: "Jaeger", g: "C" }, { n: "Petra", g: "C" }, { n: "Rosa", g: "C" }
  ];

  /* --------------------------------------------------------- leader list */
  function renderLeaders(trap) {
    $("allianceTag").textContent = DATA.alliance || "HBK";
    $("listUpdated").textContent = DATA.updated || "–";
    $("listRotation").textContent = DATA.rotation || 0;
    var sorted = DATA.leaders.slice().sort(function (a, b) {
      return (b.lastDamage || 0) - (a.lastDamage || 0) || (b.power || 0) - (a.power || 0);
    });
    // Rotation: shift the opening order within each trap.
    var byTrap = {};
    sorted.forEach(function (l) { var k = String(l.trap); (byTrap[k] = byTrap[k] || []).push(l); });
    Object.keys(byTrap).forEach(function (k) {
      var arr = byTrap[k], n = arr.length, r = ((DATA.rotation || 0) % n + n) % n;
      arr.forEach(function (l, i) { l._opens = ((i - r + n) % n) + 1; });
    });
    var rows = sorted.filter(function (l) { return trap === "all" || String(l.trap) === trap || l.trap === "both"; });
    if (trap !== "all") rows.sort(function (a, b) { return a._opens - b._opens; });
    var tb = $("leaderTable").querySelector("tbody");
    tb.innerHTML = "";
    rows.forEach(function (l) {
      var tr = document.createElement("tr");
      [l._opens, l.name, l.lastDamage ? l.lastDamage.toLocaleString("en-US") : "–", (l.power || 0).toLocaleString("en-US"),
        l.archerTier || "", l.leadHeroes || "", l.trap, l.notes || ""].forEach(function (v, i) {
        var td = document.createElement("td");
        td.textContent = v;
        if (i === 0 || i === 2 || i === 3) td.className = "num";
        if (i === 1) td.style.fontWeight = "600";
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
  }
  document.querySelectorAll("#trapFilter button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("#trapFilter button").forEach(function (x) { x.classList.toggle("on", x === b); });
      renderLeaders(b.dataset.trap);
    });
  });
  renderLeaders("all");

  /* ---------------------------------------------------------- calculator */
  var role = "joiner";
  var LS_KEY = "hbk-bear-calc";
  var inputs = ["gen", "ratioMode", "rInf", "rCav", "rArc", "march", "rallyCap", "cap", "joiners", "haveInf", "haveCav", "haveArc", "marches"];

  var hc = $("heroChecks");
  JOIN_HEROES.forEach(function (h) {
    var l = document.createElement("label");
    l.innerHTML = '<input type="checkbox" value="' + h.n + '"> ' + h.n;
    hc.appendChild(l);
  });

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(LS_KEY) || "null");
      if (!s) return;
      inputs.forEach(function (k) { if (s[k] != null) $(k).value = s[k]; });
      if (s.role) setRole(s.role, true);
      (s.heroes || []).forEach(function (n) {
        var cb = hc.querySelector('input[value="' + n + '"]'); if (cb) cb.checked = true;
      });
    } catch (e) { /* storage unavailable */ }
  }
  function save() {
    try {
      var s = { role: role, heroes: owned() };
      inputs.forEach(function (k) { s[k] = $(k).value; });
      localStorage.setItem(LS_KEY, JSON.stringify(s));
    } catch (e) { /* ignore */ }
  }
  function owned() {
    return Array.prototype.map.call(hc.querySelectorAll("input:checked"), function (c) { return c.value; });
  }
  function num(id) { var v = parseFloat($(id).value); return isFinite(v) && v > 0 ? v : 0; }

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
      var r = [num("rInf"), num("rCav"), num("rArc")], s = r[0] + r[1] + r[2];
      return s > 0 ? r.map(function (x) { return x / s * 100; }) : GEN_RATIO[gen];
    }
    return PRESET[mode] || GEN_RATIO[gen];
  }

  // Split `total` by ratio, limited by what is available per march.
  function split(total, r, avail) {
    var t = [Math.round(total * r[0] / 100), Math.round(total * r[1] / 100), 0];
    t[2] = total - t[0] - t[1];
    var take = t.map(function (x, i) { return Math.min(x, avail[i]); });
    var missing = total - take[0] - take[1] - take[2];
    // Fill gaps: archers first, then cavalry, then infantry.
    [2, 1, 0].forEach(function (i) {
      if (missing <= 0) return;
      var add = Math.min(missing, avail[i] - take[i]);
      take[i] += add; missing -= add;
    });
    return { want: t, take: take, short: missing };
  }

  function calc() {
    var gen = +$("gen").value, r = ratio(), march = num("march");
    var marches = role === "leader" ? 1 : Math.max(1, Math.round(num("marches")) || 1);
    var have = [num("haveInf"), num("haveCav"), num("haveArc")];
    var notes = [];
    var perRally = march;

    if (role === "joiner") {
      var cap = num("cap");
      if (cap > 0 && cap < march) { perRally = cap; notes.push(["good", "Send exactly the cap (" + fmt(cap) + "), not your full march, so more people fit."]); }
    }

    // Leader: keep ~5,000 infantry on big marches (community-tested, not official).
    var rr = r.slice();
    if (role === "leader" && perRally >= 100000 && perRally * rr[0] / 100 < 5000) {
      var infPct = 5000 / perRally * 100, diff = infPct - rr[0];
      rr = [infPct, rr[1], Math.max(0, rr[2] - diff)];
      notes.push(["", "Raised infantry to about 5,000. Community tests keep at least that much on big marches (not officially confirmed)."]);
    }

    var avail = have.map(function (h) { return Math.floor(h / marches); });
    var s = split(perRally, rr, avail);
    var sent = s.take[0] + s.take[1] + s.take[2];

    $("outTotal").textContent = fmt(sent) + (marches > 1 && role === "joiner" ? " × " + marches + " marches" : "");
    var bar = $("outBar"); bar.innerHTML = "";
    ["inf", "cav", "arc"].forEach(function (c, i) {
      var pct = sent ? s.take[i] / sent * 100 : 0;
      var sp = document.createElement("span"); sp.className = c; sp.style.width = pct + "%";
      sp.textContent = pct >= 8 ? Math.round(pct) + "%" : "";
      bar.appendChild(sp);
    });
    var names = ["Infantry", "Cavalry", "Archers"], tb = $("outTable"); tb.innerHTML = "";
    names.forEach(function (n, i) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + n + "</td><td class='num'>" + (sent ? (s.take[i] / sent * 100).toFixed(1) : "0") + "</td><td class='num'><b>" + fmt(s.take[i]) + "</b></td>";
      tb.appendChild(tr);
    });

    if (s.short > 0) notes.push(["bad", "You don't have enough troops for " + marches + " full marches. Each march is short by " + fmt(s.short) + ". Send fewer marches, or fill them as far as you can."]);
    else if (s.take[2] < s.want[2]) notes.push(["", "Not enough archers for the ideal split, so the gap was filled with cavalry, then infantry. Training more archers raises your bear damage."]);

    if (role === "leader") {
      var rallyCap = num("rallyCap"), joiners = Math.max(1, Math.round(num("joiners")) || 14);
      var free = Math.max(0, rallyCap - sent);
      var capPer = Math.floor(free / joiners / 1000) * 1000;
      notes.push(["good", "<b>Set the joiner cap to " + fmt(capPer) + "</b>. That fits " + joiners + " joiners into your rally: (" + fmt(rallyCap) + " − " + fmt(sent) + ") ÷ " + joiners + ", rounded down."]);
      notes.push(["", "Heroes to lead with in Gen " + (gen >= 7 ? "7+" : gen) + ": <b>" + LEAD_HEROES[gen] + "</b>. Post your ratio (" + rr.map(function (x) { return Math.round(x); }).join(" / ") + ") and cap in alliance chat before opening."]);
    } else {
      var own = owned();
      var picks = JOIN_HEROES.filter(function (h) { return own.indexOf(h.n) >= 0; });
      var strong = picks.filter(function (h) { return h.g !== "C" && !h.weak; });
      var chance = picks.filter(function (h) { return h.g === "C"; });
      var lines = [];
      for (var i = 0; i < marches; i++) {
        var h = strong[i] || (i === strong.length && picks.filter(function (p) { return p.weak; })[0]) || (i === strong.length && chance[0]);
        lines.push("March " + (i + 1) + ": " + (h ? "<b>" + h.n + "</b> in slot 1" : "<b>no hero</b>, troops only"));
      }
      if (!own.length) notes.push(["", "Tick the heroes you own to get a slot-1 recommendation."]);
      else notes.push(["good", "Put each joiner hero in a <b>different</b> rally:<br>" + lines.join("<br>") + "<br>Pick rallies that still need your hero's type (Lethality: Chenko, Amadeus, Yeonwoo; Attack: Amane, Margot)."]);
    }

    $("outNotes").innerHTML = notes.map(function (n) { return '<div class="note ' + n[0] + '">' + n[1] + "</div>"; }).join("");
    save();
  }

  inputs.forEach(function (k) { $(k).addEventListener("input", calc); });
  hc.addEventListener("change", calc);
  load();
  calc();
})();
