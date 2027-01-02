/* Home page: the Dial with its result panel, and the sky section (loaded when it nears the screen). */

/* One loader for the scripts the Sun and Moon clock and My sky today both need, so each is fetched once however the two sections start. */
(function () {
  "use strict";
  var seen = {};
  window.TCLoadOnce = function (src) {
    if (seen[src]) return seen[src];
    var root = window.TC && window.TC.ROOT ? window.TC.ROOT : "";
    var p = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = root + src; s.onload = function () { resolve(); };
      s.onerror = function () { delete seen[src]; reject(new Error("could not load " + src)); };
      document.head.appendChild(s);
    });
    seen[src] = p;
    return p;
  };
})();

(function () {
  "use strict";
  var dial = document.getElementById("dial");
  if (dial && window.TCDial) {
    var wheel = window.TCDial.mount({
      dial: dial,
      byName: document.getElementById("by-name"),
      result: document.getElementById("result")
    });
    /* By chance, one visit in two opens with the wheel already turning (and the Know Thyself wheel with it); the other half opens as it always did. Never for a
       reader who asked for less motion. The button works as before either way. */
    var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (wheel && wheel.spin && !calm && Math.random() < 0.5) wheel.spin(true);
  }

  var sec = document.getElementById("sky"), TC = window.TC;
  if (!sec || !TC || !TC.loadSky) return;
  var app = sec.querySelector("[data-sky-app]"), started = false;
  function start() {
    if (started) return;
    started = true;
    TC.loadSky().then(function (S) {
      var n = S.now();
      app.innerHTML = "";
      S.mount(app, { mode: "now", input: n.input });
    }).catch(function () {
      app.innerHTML = '<p class="sky-wait">The chart wheel could not be loaded. Reload the page to try again.</p>';
    });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: "700px 0px" });
    io.observe(sec);
  } else start();
})();

/* The Sun and Moon clock: loaded as it comes near the screen (js/sunclock.js, the sky engine, the painted Earth). */
(function () {
  "use strict";
  var sec = document.getElementById("sunclock"), TC = window.TC;
  if (!sec) return;
  var app = sec.querySelector("[data-sc-app]"), started = false, root = TC && TC.ROOT ? TC.ROOT : "";
  /* "Sky at birth" (Find page, Saved people) brings the moment and place of a birth in the address: #birth={...}. The clock opens at once, paused at that moment. */
  function birthFromHash() {
    if (location.hash.indexOf("#birth=") !== 0) return null;
    try {
      var o = JSON.parse(decodeURIComponent(location.hash.slice(7)));
      if (!o || typeof o.d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(o.d) || typeof o.z !== "string" || o.z.length > 80) return null;
      if (o.t && !/^\d{1,2}:\d{2}$/.test(o.t)) return null;
      if (o.p && !(isFinite(o.p.a) && isFinite(o.p.o) && Math.abs(o.p.a) <= 90 && Math.abs(o.p.o) <= 360 && typeof o.p.n === "string")) return null;
      return { n: typeof o.n === "string" ? o.n.slice(0, 60) : "", d: o.d, t: o.t || "", z: o.z, p: o.p ? { n: o.p.n.slice(0, 160), a: +o.p.a, o: +o.p.o } : null };
    } catch (e) { return null; }
  }
  var birth = birthFromHash();
  function loadScript(src) {
    if (window.TCLoadOnce) return window.TCLoadOnce(src);
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = root + src; s.onload = function () { resolve(); }; s.onerror = function () { reject(new Error("could not load " + src)); };
      document.head.appendChild(s);
    });
  }
  /* My sky today (just below) opens the clock on a saved person's birth without leaving the page */
  window.TCHomeClock = {
    showBirth: function (b) {
      function go() { if (sec.scrollIntoView) sec.scrollIntoView(); }
      if (app.TCSunclock && app.TCSunclock.showBirth) { app.TCSunclock.showBirth(b); go(); return; }
      birth = b; start(); go(); setTimeout(go, 500); setTimeout(go, 1500);
    }
  };
  function start() {
    if (started) return;
    started = true;
    var seq = [];
    if (!window.Astronomy) seq.push("vendor/astronomy.browser.min.js");
    if (!window.TCAstro) seq.push("js/astro.js");
    if (!window.TC_CHIRON) seq.push("js/chiron.js");
    if (!window.TCEphem) seq.push("js/ephem.js");
    if (!window.TC_TZPLACE) seq.push("data/tzplace.js");
    if (!window.TCSunclock) seq.push("js/sunclock.js");
    seq.reduce(function (p, src) { return p.then(function () { return loadScript(src); }); }, Promise.resolve()).then(function () {
      app.innerHTML = "";
      window.TCSunclock.mount(app);
      if (birth && app.TCSunclock && app.TCSunclock.showBirth) {
        app.TCSunclock.showBirth(birth);
        try { history.replaceState(null, "", location.pathname + location.search + "#sunclock"); } catch (e) { /* file:// or a locked-down browser */ }
        var go = function () { if (sec.scrollIntoView) sec.scrollIntoView(); };
        go(); setTimeout(go, 500); setTimeout(go, 1500);
      }
    }).catch(function () {
      started = false;
      app.innerHTML = '<p class="sc-wait">The Sun and Moon clock could not be loaded. Reload the page to try again.</p>';
    });
  }
  if (birth) start();
  else if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: "600px 0px" });
    io.observe(sec);
  } else start();
})();

/* My sky today, under the clock: today's sky laid over the people saved on this device (js/mysky.js, js/people.js, the sky engine); loaded as it comes near the screen. */
(function () {
  "use strict";
  var slot = document.getElementById("mysky-slot"), TC = window.TC;
  if (!slot || !TC || !window.TCLoadOnce) return;
  var started = false, root = TC.ROOT || "";
  var EMPTY = '<p class="ms-lede">Today&rsquo;s sky laid over your own Sun, Moon and Rising.</p>' +
    '<p class="hint">Find your chart on the chart finder and press <em>Save to my people</em>. Its sign ring, the planets as they stand now and the lines where they touch your lights then appear here, and this page remembers them on this device only. Nothing is uploaded.</p>' +
    '<p class="ms-go"><a class="act-btn" href="' + root + 'find.html">Find your chart</a></p>';
  function start() {
    if (started) return;
    started = true;
    var seq = [];
    if (!window.Astronomy) seq.push("vendor/astronomy.browser.min.js");
    if (!window.TCAstro) seq.push("js/astro.js");
    if (!window.TC_CHIRON) seq.push("js/chiron.js");
    if (!window.TCEphem) seq.push("js/ephem.js");
    if (!window.TCPeople) seq.push("js/people.js");
    if (!window.TCMySky) seq.push("js/mysky.js");
    seq.reduce(function (p, src) { return p.then(function () { return window.TCLoadOnce(src); }); }, Promise.resolve()).then(function () {
      slot.innerHTML = "";
      window.TCMySky.mount({
        into: slot,
        empty: EMPTY,
        onClock: function (person) {
          var b = window.TCPeople && window.TCPeople.skyData ? window.TCPeople.skyData(person) : null;
          if (b && window.TCHomeClock) window.TCHomeClock.showBirth(b);
        }
      });
    }).catch(function () {
      started = false;
      slot.innerHTML = '<p class="ms-wait">My sky today could not be loaded. Reload the page to try again.</p>';
    });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: "700px 0px" });
    io.observe(slot);
  } else start();
})();
