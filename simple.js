// Simple guide: switch between the four views (Hunt day, Starter, Joiner, Leader jobs).
(function () {
  "use strict";
  var VIEWS = ["today", "starter", "joiner", "tasks"];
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
  route();
})();
