/* The Wheel of 231 Gates (petals/sacred-geometry/sefer-yetzirah-wheel.html).
   The wheel, the rings and the tables are drawn by tools/petals/yetzirah.py; this script only makes them respond:
   tap a letter (or turn the wheel) and its card appears; the letter at the top of the wheel lights its 21 gates;
   a second tap on one of those gates shows the pair read forward and back. Hand-edited: builds never overwrite it. */
(function () {
  "use strict";
  var root = document.getElementById("yz");
  if (!root) return;
  var L;
  try { L = JSON.parse(document.getElementById("yz-data").textContent); } catch (err) { return; }
  var gatesView = document.getElementById("yz-v-gates"), tsmView = document.getElementById("yz-v-tsm");
  var tabGates = document.getElementById("yz-tab-gates"), tabTsm = document.getElementById("yz-tab-tsm");
  var panel = document.getElementById("yz-panel");
  var ring = gatesView.querySelector("[data-ring]");
  var ups = Array.prototype.slice.call(ring.querySelectorAll(".up"));
  var turnBox = root.querySelector(".yz-turn");
  var STEP = 360 / 22;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rootPath = document.body.getAttribute("data-root") || "";
  var state = { k: 0, view: "gates", trad: "gra", pick: -1 };
  var theta = 0, anim = 0;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function gateNo(a, b) { if (a > b) { var t = a; a = b; b = t; } return 21 * a - a * (a - 1) / 2 + (b - a - 1) + 1; }
  function he(i) { return '<span class="yz-he" lang="he">' + L[i].g + "</span>"; }

  /* ---- the wheel ---- */
  function setTheta(t) {
    theta = t;
    ring.setAttribute("transform", "rotate(" + t.toFixed(3) + ")");
    for (var i = 0; i < ups.length; i++) ups[i].setAttribute("transform", "rotate(" + (-t).toFixed(3) + ")");
  }
  function turnTo(k, animate) {
    var target = k * STEP;
    var d = (((target - theta) % 360) + 540) % 360 - 180;
    var from = theta, to = theta + d;
    if (anim) cancelAnimationFrame(anim);
    if (!animate || reduce || Math.abs(d) < 0.01) { setTheta(to); return; }
    var t0 = null, dur = Math.min(900, 260 + Math.abs(d) * 4);
    function frame(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), q = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setTheta(from + (to - from) * q);
      if (p < 1) anim = requestAnimationFrame(frame); else anim = 0;
    }
    anim = requestAnimationFrame(frame);
  }
  function lightGates() {
    var all = ring.querySelectorAll(".ch");
    for (var i = 0; i < all.length; i++) all[i].classList.remove("is-on", "is-pick");
    var on = ring.querySelectorAll(".ch.a" + state.k);
    for (var j = 0; j < on.length; j++) on[j].classList.add("is-on");
    if (state.pick >= 0) {
      var a = Math.min(state.k, state.pick), b = Math.max(state.k, state.pick);
      var p = ring.querySelector(".ch.a" + a + ".a" + b);
      if (p) { p.classList.add("is-pick"); p.parentNode.appendChild(p); }
    }
  }
  function markNodes() {
    var nds = root.querySelectorAll(".nd");
    for (var i = 0; i < nds.length; i++) {
      var n = +nds[i].getAttribute("data-i");
      nds[i].classList.toggle("is-sel", n === state.k);
      nds[i].classList.toggle("is-pick", state.view === "gates" && n === state.pick);
    }
  }

  /* ---- the card ---- */
  function row(label, value) { return "<dt>" + label + "</dt><dd>" + value + "</dd>"; }
  function card(d) {
    var kind, rows = "", note = "";
    if (d.grp === "mother") {
      kind = "Mother letter";
      rows = row("King over", cap(d.rule)) + row("In the universe", d.uni) + row("In the year", cap(d.year)) + row("In the soul", cap(d.soul));
      note = d.line;
    } else if (d.grp === "double") {
      kind = "Double letter";
      var t = state.trad === "gd" ? d.gd : d.gra, src = state.trad === "gd" ? "Golden Dawn" : "Gra version";
      rows = row("King over", d.pow + ", reversed: " + d.rev.toLowerCase()) + row("Planet", esc(t[0]) + ' <span class="yz-src">' + src + "</span>") +
        row("Day", cap(t[1])) + row("In the soul", cap(d.soul));
      note = "Each double letter has a hard and a soft sound: a structure of soft and hard, strong and weak.";
    } else {
      kind = "Simple letter";
      rows = row("King over", cap(d.rule)) +
        row("Sign", '<a href="' + rootPath + "signs/" + d.signslug + '.html">' + esc(d.sign) + "</a> <span class=\"yz-src\">" + cap(d.el) + "</span>") +
        row("Month", d.month) + row("In the soul", cap(d.soul));
    }
    var head = '<div class="yz-card-head"><span class="yz-big" lang="he">' + d.g + '</span><div><h2>' + esc(d.n) + '</h2><p>' + esc(kind) + " &middot; value " + d.v + "</p></div></div>";
    return head + "<dl>" + rows + "</dl>" + (note ? '<p class="yz-note">' + esc(note) + "</p>" : "");
  }
  function gatesList() {
    var k = state.k, out = "";
    for (var s = 1; s < 22; s++) {
      var j = (k + s) % 22;
      out += '<button type="button" class="yz-gate' + (j === state.pick ? " is-pick" : "") + '" data-j="' + j + '" aria-label="' + esc(L[k].n) + " and " + esc(L[j].n) + '">' +
        '<span class="yz-he" lang="he">' + L[k].g + L[j].g + "</span><span class=\"yz-gn\">" + esc(L[j].n) + "</span></button>";
    }
    var line = "";
    if (state.pick >= 0) {
      var a = L[k], b = L[state.pick];
      line = '<p class="yz-pick"><b>Gate ' + gateNo(k, state.pick) + ' of 231.</b> <span class="yz-he" lang="he">' + a.g + b.g + '</span> forward, <span class="yz-he" lang="he">' + b.g + a.g +
        "</span> back: " + esc(a.n) + " and " + esc(b.n) + ".</p>";
    }
    return '<h3>The 21 gates of ' + esc(L[k].n) + "</h3>" + '<div class="yz-gates">' + out + "</div>" + line;
  }
  function render() {
    var d = L[state.k];
    panel.innerHTML = card(d) + (state.view === "gates" ? gatesList() : "");
    markNodes();
    if (state.view === "gates") lightGates();
  }

  /* ---- actions ---- */
  function select(i, animate) {
    state.k = ((i % 22) + 22) % 22; state.pick = -1;
    if (state.view === "gates") turnTo(state.k, animate !== false);
    render();
  }
  function setView(v) {
    state.view = v; state.pick = -1;
    gatesView.hidden = v !== "gates"; tsmView.hidden = v !== "tsm";
    tabGates.setAttribute("aria-selected", v === "gates"); tabTsm.setAttribute("aria-selected", v === "tsm");
    tabGates.tabIndex = v === "gates" ? 0 : -1; tabTsm.tabIndex = v === "tsm" ? 0 : -1;
    turnBox.hidden = v !== "gates";
    if (v === "gates") turnTo(state.k, false);
    render();
  }
  tabGates.addEventListener("click", function () { setView("gates"); });
  tabTsm.addEventListener("click", function () { setView("tsm"); });
  [tabGates, tabTsm].forEach(function (b) {
    b.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") { var v = state.view === "gates" ? "tsm" : "gates"; setView(v); (v === "gates" ? tabGates : tabTsm).focus(); ev.preventDefault(); }
    });
  });
  Array.prototype.forEach.call(root.querySelectorAll("[data-turn]"), function (b) {
    b.addEventListener("click", function () { select(state.k + (+b.getAttribute("data-turn"))); });
  });
  Array.prototype.forEach.call(root.querySelectorAll('input[name="yz-trad"]'), function (r) {
    r.addEventListener("change", function () { if (r.checked) { state.trad = r.value; render(); } });
  });
  root.addEventListener("click", function (ev) {
    var nd = ev.target.closest && ev.target.closest(".nd");
    if (nd && root.contains(nd)) { var i = +nd.getAttribute("data-i"); if (state.view === "gates" && i === state.k) return; select(i); return; }
    var g = ev.target.closest && ev.target.closest(".yz-gate");
    if (g) { state.pick = state.pick === +g.getAttribute("data-j") ? -1 : +g.getAttribute("data-j"); render(); }
  });
  root.addEventListener("keydown", function (ev) {
    var nd = ev.target.closest && ev.target.closest(".nd");
    if (nd && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); select(+nd.getAttribute("data-i")); nd.focus(); }
  });

  root.classList.add("is-js");
  setView("gates");
})();
