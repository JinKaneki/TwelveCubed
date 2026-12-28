/* Home page: the Dial with its result panel, and the sky section (loaded when it nears the screen). */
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
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = root + src; s.onload = function () { resolve(); }; s.onerror = function () { reject(new Error("could not load " + src)); };
      document.head.appendChild(s);
    });
  }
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
    }).catch(function () {
      started = false;
      app.innerHTML = '<p class="sc-wait">The Sun and Moon clock could not be loaded. Reload the page to try again.</p>';
    });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: "600px 0px" });
    io.observe(sec);
  } else start();
})();
