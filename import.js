/* Screenshot import + "send to planners" for the formation planner.
 *
 * Screenshots are read on the player's own device with Tesseract.js (OCR).
 * They are never uploaded. Only the numbers the player confirms are sent,
 * and only when they press "Send".
 *
 * Numbers are found by their position on screen, not by labels, so the
 * game's language doesn't matter.
 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var DATA = window.BEAR_DATA || {};
  var TESSERACT_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  var TYPES = [["inf", "Infantry"], ["cav", "Cavalry"], ["arc", "Archers"]];

  /* ------------------------------------------------------------ OCR engine */
  var workerPromise = null;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = function () { rej(new Error("Could not load the text reader")); };
      document.head.appendChild(s);
    });
  }
  function getWorker() {
    if (!workerPromise) {
      workerPromise = (window.Tesseract ? Promise.resolve() : loadScript(TESSERACT_URL))
        .then(function () { return window.Tesseract.createWorker("eng"); })
        .then(function (w) { return w.setParameters({ tessedit_pageseg_mode: "11" }).then(function () { return w; }); });
      workerPromise.catch(function () { workerPromise = null; });
    }
    return workerPromise;
  }

  /* ------------------------------------------------------------ images */
  function loadImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { res(img); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("Not an image")); };
      img.src = url;
    });
  }
  // Upscale and turn into black text on white. mode "dark" keeps dark text,
  // mode "light" keeps white (outlined) text, which the game uses for headers.
  function binarize(img, scale, mode) {
    var c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
    var ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, c.width, c.height);
    var d = ctx.getImageData(0, 0, c.width, c.height), p = d.data;
    for (var i = 0; i < p.length; i += 4) {
      var y = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      var ink = mode === "dark" ? y < 110 : y > 215;
      p[i] = p[i + 1] = p[i + 2] = ink ? 0 : 255;
    }
    ctx.putImageData(d, 0, 0);
    return c;
  }
  function thumb(img, box) {
    var c = document.createElement("canvas"), w = box.x1 - box.x0, h = box.y1 - box.y0;
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(img, box.x0, box.y0, w, h, 0, 0, w, h);
    return c.toDataURL("image/jpeg", 0.8);
  }

  /* ------------------------------------------------------------ parsing */
  var DIGITS = { "٠": 0, "١": 1, "٢": 2, "٣": 3, "٤": 4, "٥": 5, "٦": 6, "٧": 7, "٨": 8, "٩": 9,
    "۰": 0, "۱": 1, "۲": 2, "۳": 3, "۴": 4, "۵": 5, "۶": 6, "۷": 7, "۸": 8, "۹": 9 };
  function westernDigits(s) { return s.replace(/[٠-٩۰-۹]/g, function (c) { return DIGITS[c]; }); }
  // "150.615", "150,615", "150 615", "150615" -> 150615. Decimals like "496,9" -> null.
  function toInt(s) {
    s = westernDigits(String(s)).replace(/^[(\[]+|[)\]]+$/g, "");
    if (/^\d{1,3}([.,\s  '’]\d{3})+$/.test(s) || /^\d+$/.test(s)) return parseInt(s.replace(/\D/g, ""), 10);
    return null;
  }
  function wordsOf(data) {
    var out = [];
    (data.blocks || []).forEach(function (b) { (b.paragraphs || []).forEach(function (p) { (p.lines || []).forEach(function (l) {
      (l.words || []).forEach(function (w) { out.push(w); }); }); }); });
    if (!out.length && data.words) out = data.words;
    return out;
  }
  function overlap(a, b) {
    var x = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), y = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    var small = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
    return small ? x * y / small : 0;
  }

  // Read one screenshot: two OCR passes (dark text, white text), keep the
  // best reading of each number, then work out which screen it is.
  function readShot(img, onStep) {
    var scale = Math.min(2, 2600 / img.naturalWidth);
    return getWorker().then(function (w) {
      var tokens = [];
      var pass = function (mode) {
        return w.recognize(binarize(img, scale, mode), {}, { blocks: true }).then(function (r) {
          wordsOf(r.data).forEach(function (x) {
            var t = westernDigits(x.text || "").trim();
            if (!/\d/.test(t)) return;
            tokens.push({ text: t, conf: x.confidence, x0: x.bbox.x0 / scale, y0: x.bbox.y0 / scale, x1: x.bbox.x1 / scale, y1: x.bbox.y1 / scale });
          });
        });
      };
      onStep && onStep(1);
      return pass("dark").then(function () { onStep && onStep(2); return pass("light"); }).then(function () {
        // Overlapping readings of the same spot: keep the most confident, longest one.
        var score = function (t) { return t.conf + 3 * t.text.replace(/\D/g, "").length; };
        tokens.sort(function (a, b) { return score(b) - score(a); });
        var kept = [];
        tokens.forEach(function (t) { if (!kept.some(function (k) { return overlap(k, t) > 0.4; })) kept.push(t); });
        return classify(kept, img);
      });
    });
  }

  function classify(tokens, img) {
    var W = img.naturalWidth, H = img.naturalHeight;
    var byY = function (a, b) { return a.y0 - b.y0 || a.x0 - b.x0; };
    var pct = tokens.filter(function (t) { return /%/.test(t.text); });
    var plus = pct.filter(function (t) { return /^\+/.test(t.text); });

    // Rally bonus window: a long list of "+12,3%" bonuses under two big numbers.
    if (plus.length >= 4) {
      var top = Math.min.apply(null, plus.map(function (t) { return t.y0; }));
      var ints = tokens.filter(function (t) { return t.y0 < top && toInt(t.text) != null && toInt(t.text) >= 1000; }).sort(byY);
      if (ints.length >= 2) return { screen: "rally", total: { v: toInt(ints[0].text), t: ints[0] }, max: { v: toInt(ints[1].text), t: ints[1] } };
      return { screen: "rally" };
    }

    // Deploy screen: "141.996/141.996" near the top, sliders with "/150.615" below.
    var sliders = tokens.filter(function (t) { return /^\/\d/.test(t.text); });
    var marchTok = tokens.filter(function (t) {
      var m = t.text.match(/^\(?([\d.,\s]+)\/([\d.,\s]+)\)?$/);
      return m && t.y0 < H * 0.3 && toInt(m[2]) >= 1000;
    }).sort(byY)[0];
    if (sliders.length >= 2 || (marchTok && pct.length >= 2)) {
      if (!marchTok) return { screen: "deploy" };
      var mm = marchTok.text.match(/\/([\d.,\s]+)\)?$/);
      return { screen: "deploy", march: { v: toInt(mm[1]), t: marchTok } };
    }

    // Troop overview: a grid of plain counts, in reading order.
    var counts = tokens.filter(function (t) { return t.y0 > H * 0.15 && toInt(t.text) != null && toInt(t.text) > 0 && t.conf > 40; });
    if (!counts.length) return { screen: "unknown" };
    var rowH = Math.max(20, H * 0.03);
    counts.sort(function (a, b) { return Math.abs(a.y0 - b.y0) < rowH ? a.x0 - b.x0 : a.y0 - b.y0; });
    return {
      screen: "troops",
      troops: counts.map(function (t, i) {
        // The troop picture sits left of the number; crop it so players can check type and tier.
        var bw = W * 0.14;
        var box = { x0: Math.max(0, Math.round(t.x0 - bw)), y0: Math.max(0, Math.round(t.y0 - W * 0.07)),
          x1: Math.min(W, Math.round(t.x1 + W * 0.02)), y1: Math.min(H, Math.round(t.y1 + W * 0.03)) };
        return { v: toInt(t.text), conf: t.conf, type: i % 3, top: i < 3, img: thumb(img, box) };
      })
    };
  }

  /* ------------------------------------------------------------ UI */
  var root = $("importBox");
  if (!root) return;
  var state = { troops: [], march: null, rallyCap: null, marchImg: null, rallyImg: null };

  function setField(id, v) {
    var el = $(id); if (!el || v == null) return;
    el.value = v; el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function status(html, cls) { $("importStatus").className = "note " + (cls || ""); $("importStatus").innerHTML = html; $("importStatus").hidden = !html; }

  $("importFiles").addEventListener("change", function () {
    var files = Array.prototype.slice.call(this.files || []);
    this.value = "";
    if (!files.length) return;
    var done = 0, found = [];
    status("Loading the text reader (first time only, about 3 MB)…");
    var next = function () {
      if (!files.length) return finish();
      var f = files.shift();
      return loadImage(f).then(function (img) {
        return readShot(img, function (step) {
          status("Reading screenshot " + (done + 1) + " of " + (done + 1 + files.length) + " (step " + step + " of 2)…");
        }).then(function (r) { r.name = f.name; found.push(r); done++; });
      }).catch(function (e) { found.push({ screen: "error", name: f.name, err: e.message }); done++; }).then(next);
    };
    var finish = function () {
      var msgs = [];
      found.forEach(function (r) {
        if (r.screen === "troops") { state.troops = r.troops; msgs.push("Troop overview: " + r.troops.length + " troop counts"); }
        else if (r.screen === "deploy" && r.march) { state.march = r.march.v; state.marchConf = r.march.t.conf; msgs.push("Deploy screen: march size"); }
        else if (r.screen === "rally" && r.max) { state.rallyCap = r.max.v; state.rallyTotal = r.total.v; msgs.push("Rally bonus: max rally"); }
        else if (r.screen === "rally") msgs.push("<b>" + esc(r.name) + "</b>: this is the Rally bonus window scrolled down. Scroll to the top so the first two numbers (total troops, max rally) show.");
        else if (r.screen === "deploy") msgs.push("<b>" + esc(r.name) + "</b>: couldn't read the march size at the top. Try again with 3 heroes selected.");
        else msgs.push("<b>" + esc(r.name) + "</b>: couldn't find the numbers. Check it's one of the screens shown above, uncropped.");
      });
      status(msgs.join("<br>"), found.some(function (r) { return /troops|deploy|rally/.test(r.screen); }) ? "good" : "bad");
      render();
    };
    next();
  });

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function render() {
    var box = $("importReview"), html = "";
    if (state.troops.length) {
      html += '<h4>Troops found</h4><p class="hint">Check each number against its picture. Mark your highest tier as "Highest"; the planner uses those.</p><div class="imp-grid">';
      state.troops.forEach(function (t, i) {
        html += '<div class="imp-row' + (t.conf < 75 ? " unsure" : "") + '"><img alt="" src="' + t.img + '">' +
          '<div class="imp-fields"><input type="number" min="0" data-i="' + i + '" data-k="v" value="' + t.v + '" aria-label="Count">' +
          '<select data-i="' + i + '" data-k="type" aria-label="Type">' + TYPES.map(function (ty, j) { return '<option value="' + j + '"' + (t.type === j ? " selected" : "") + ">" + ty[1] + "</option>"; }).join("") + "</select>" +
          '<select data-i="' + i + '" data-k="top" aria-label="Tier"><option value="1"' + (t.top ? " selected" : "") + '>Highest</option><option value="0"' + (t.top ? "" : " selected") + ">Lower</option></select>" +
          (t.conf < 75 ? '<span class="hint">Please double-check</span>' : "") + "</div></div>";
      });
      html += "</div>";
    }
    if (state.march != null || state.rallyCap != null) {
      html += '<div class="row3 imp-single">';
      if (state.march != null) html += '<div class="field"><label for="impMarch">March size</label><input id="impMarch" type="number" value="' + state.march + '"></div>';
      if (state.rallyCap != null) html += '<div class="field"><label for="impRally">Max rally</label><input id="impRally" type="number" value="' + state.rallyCap + '"></div>';
      html += "</div>";
    }
    if (html) html += '<button class="small" type="button" id="importApply">Looks right, use these numbers</button> <span class="hint" id="importApplied"></span>';
    box.innerHTML = html;
    box.querySelectorAll("[data-i]").forEach(function (el) {
      el.addEventListener("change", function () {
        var t = state.troops[+el.dataset.i], k = el.dataset.k;
        t[k] = k === "top" ? el.value === "1" : +el.value;
      });
    });
    if ($("importApply")) $("importApply").addEventListener("click", apply);
  }

  function apply() {
    if (state.troops.length) {
      var top = [0, 0, 0], low = [0, 0, 0];
      state.troops.forEach(function (t) { (t.top ? top : low)[t.type] += t.v || 0; });
      setField("haveInf", top[0]); setField("haveCav", top[1]); setField("haveArc", top[2]);
      state.lower = low;
    }
    if ($("impMarch")) setField("march", +$("impMarch").value);
    if ($("impRally")) setField("rallyCap", +$("impRally").value);
    $("importApplied").textContent = "Done. The planner below is updated.";
  }

  /* ------------------------------------------------------------ send to planners */
  var send = $("sendBox");
  if (!send) return;
  var url = DATA.rosterUrl || "";
  if (!url) { send.hidden = true; return; }
  var NAME_KEY = "hbk-bear-name";
  try { $("sendName").value = localStorage.getItem(NAME_KEY) || ""; } catch (e) { /* ignore */ }

  $("sendBtn").addEventListener("click", function () {
    var name = $("sendName").value.trim(), code = $("sendCode").value.trim();
    if (!name || !code) { $("sendMsg").textContent = "Enter your in-game name and the alliance code."; return; }
    var v = function (id) { var n = parseFloat(($(id) || {}).value); return isFinite(n) && n >= 0 ? Math.round(n) : ""; };
    var roleBtn = document.querySelector("#roleSeg button.on");
    var heroes = Array.prototype.map.call(document.querySelectorAll("#heroChecks input:checked"), function (c) { return c.value; });
    var low = state.lower || ["", "", ""];
    var body = {
      code: code, name: name, role: roleBtn ? roleBtn.dataset.role : "",
      inf: v("haveInf"), cav: v("haveCav"), arc: v("haveArc"),
      lowInf: low[0], lowCav: low[1], lowArc: low[2],
      march: v("march"), rallyCap: v("rallyCap"), marches: v("marches"),
      heroes: heroes.join(", "), lang: navigator.language || ""
    };
    $("sendBtn").disabled = true; $("sendMsg").textContent = "Sending…";
    // text/plain keeps this a "simple" request, which Google Apps Script accepts.
    fetch(url, { method: "POST", body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r.ok) {
          $("sendMsg").textContent = "Sent. Thanks, " + name + "!";
          try { localStorage.setItem(NAME_KEY, name); } catch (e) { /* ignore */ }
        } else {
          $("sendMsg").textContent = r.error === "code" ? "Wrong alliance code. Ask an R4 in alliance chat." :
            r.error === "busy" ? "Too many sends right now. Try again in a minute." : "Couldn't save. Check your name and try again.";
        }
      })
      .catch(function () { $("sendMsg").textContent = "Couldn't reach the roster. Check your connection and try again."; })
      .then(function () { $("sendBtn").disabled = false; });
  });
})();
