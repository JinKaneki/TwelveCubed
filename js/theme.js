/* Light and dark plates, and the mobile menu. Loaded last on every page.
   The plate is set before first paint by a tiny inline script in <head> (so there is no flash);
   this file wires the buttons. A saved choice wins; otherwise the device preference is followed.
   Nothing here touches the network. */
(function () {
  "use strict";
  var KEY = "tc_theme";
  var root = document.documentElement;
  var btn = document.querySelector(".theme-toggle");
  var label = btn ? btn.querySelector(".tt-label") : null;
  var meta = document.querySelector('meta[name="theme-color"]');
  var COLOR = { dark: "#08104a", light: "#eef1f8" };
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;

  function stored() {
    try { var v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : null; } catch (e) { return null; }
  }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: the choice lasts for this page only */ } }
  function current() { return root.getAttribute("data-theme") === "light" ? "light" : "dark"; }

  function paint(t) {
    root.setAttribute("data-theme", t);
    if (meta) meta.setAttribute("content", COLOR[t]);
    if (btn) {
      var other = t === "dark" ? "light" : "dark";
      btn.setAttribute("aria-label", "Switch to the " + other + " plate");
      if (label) label.textContent = other === "light" ? "Light" : "Dark";
    }
  }

  function flip(t, remember) {
    root.classList.add("theme-switching");
    paint(t);
    if (remember) save(t);
    window.setTimeout(function () { root.classList.remove("theme-switching"); }, 420);
  }

  paint(current());
  if (btn) btn.addEventListener("click", function () { flip(current() === "dark" ? "light" : "dark", true); });

  /* follow the device when no choice has been saved */
  if (mq) {
    var onSystem = function () { if (!stored()) flip(mq.matches ? "light" : "dark", false); };
    if (mq.addEventListener) mq.addEventListener("change", onSystem); else if (mq.addListener) mq.addListener(onSystem);
  }
  /* a choice made in another tab */
  window.addEventListener("storage", function (ev) {
    if (ev.key === KEY && (ev.newValue === "light" || ev.newValue === "dark")) paint(ev.newValue);
  });

  /* ---------- keep the screen on (the Screen Wake Lock API) ----------
     window.TCWake is the one place that asks the browser to keep the screen awake. Several things can want it at once (the menu icon,
     the button on RoTao, Clock mode); the screen stays on while any of them does, and is let go when the last one stops.
       TCWake.on(name) -> Promise of true/false    TCWake.off(name)    TCWake.offAll()    TCWake.has(name)    TCWake.active()
       TCWake.supported()    TCWake.state() = { supported, on, holding, refused, lost }    TCWake.onChange(fn(state))
     The browser lets the lock go whenever the page is hidden; it is asked for again when the page is shown. Nothing is sent anywhere. */
  var Wake = (function () {
    var holders = {}, lock = null, subs = [], refused = false, lost = false;
    function noop() {}
    function supported() { return !!(navigator.wakeLock && navigator.wakeLock.request); }
    function any() { for (var k in holders) if (holders[k]) return true; return false; }
    function state() { return { supported: supported(), on: any(), holding: !!lock, refused: refused, lost: lost }; }
    function tell() { var s = state(); subs.slice().forEach(function (f) { try { f(s); } catch (e) { /* a listener must not stop the others */ } }); }
    function acquire() {
      if (!any() || lock || !supported() || document.visibilityState !== "visible") return Promise.resolve(!!lock);
      return navigator.wakeLock.request("screen").then(function (s) {
        if (!any()) { s.release().catch(noop); return false; }
        lock = s; refused = false; lost = false;
        s.addEventListener("release", function () {
          if (lock !== s) return;
          lock = null;
          if (any() && document.visibilityState === "visible") lost = true;       /* taken back while the page is shown: battery saver */
          tell();
        });
        tell();
        return true;
      }).catch(function () { refused = true; tell(); return false; });
    }
    function release() { var l = lock; lock = null; if (l) l.release().catch(noop); }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && any()) acquire(); });
    window.addEventListener("pagehide", release);
    return {
      supported: supported, state: state, active: any,
      has: function (name) { return !!holders[name]; },
      on: function (name) { holders[name] = true; lost = false; return acquire(); },
      off: function (name) { delete holders[name]; if (!any()) { release(); refused = false; lost = false; } tell(); },
      offAll: function () { holders = {}; release(); refused = false; lost = false; tell(); },
      onChange: function (f) { if (typeof f === "function") subs.push(f); }
    };
  })();
  window.TCWake = Wake;

  /* The eye icon to the left of Light/Dark, on every page (added from here, so no page needs editing). The choice is remembered on this device
     (tc_wake); the screen lock itself cannot outlive a page, so each page asks again, and if the browser wants a tap first it is asked
     on the first touch, click or key. */
  (function wakeButton() {
    var tools = document.querySelector(".masthead-tools");
    if (!tools || !Wake.supported() || tools.querySelector(".wake-toggle")) return;
    var WKEY = "tc_wake", b = document.createElement("button"), toast = null, toastTimer = 0, tries = 0;
    b.type = "button"; b.className = "wake-toggle";
    b.innerHTML = '<svg class="wk-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle class="pupil" cx="12" cy="12" r="3"/></svg>' +
      '<span class="sr wk-label">Keep the screen on</span>';
    var anchor = tools.querySelector(".theme-toggle");                   /* the eye of the RoTao page, to the left of Light/Dark */
    if (anchor) tools.insertBefore(b, anchor); else tools.insertBefore(b, tools.firstChild);

    function chosen() { try { return localStorage.getItem(WKEY) === "1"; } catch (e) { return false; } }
    function choose(on) { try { if (on) localStorage.setItem(WKEY, "1"); else localStorage.removeItem(WKEY); } catch (e) { /* private mode: lasts for this page only */ } }
    function say(t) {
      if (!toast) { toast = document.createElement("div"); toast.className = "wake-toast"; toast.setAttribute("role", "status"); toast.setAttribute("aria-live", "polite"); document.body.appendChild(toast); }
      toast.textContent = t; toast.classList.add("show");
      clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 5200);
    }
    function paintWake(s, initial) {
      var wait = s.on && !s.holding;
      b.setAttribute("aria-pressed", s.on ? "true" : "false");
      b.classList.toggle("is-wait", wait);
      b.title = !s.on ? "Keep the screen on while you read (off)" : wait ? "Waiting for a tap, then the screen stays on" : "The screen is kept on. Press to let it sleep again";
      b.setAttribute("aria-label", !s.on ? "Keep the screen on while reading: off" : wait ? "Keep the screen on: waiting for a tap" : "Keep the screen on while reading: on");
      if (!s.on && !initial) choose(false);                       /* turned off here or from RoTao: not remembered either */
    }
    var REFUSED = "The browser would not keep the screen on. Battery saver and low power mode often refuse; it may work once they are off.";
    function arm() {                                              /* some browsers want a touch before they agree */
      if (tries++ > 4) return;
      var go = function () {
        ["pointerdown", "keydown", "touchend"].forEach(function (t) { document.removeEventListener(t, go, true); });
        if (Wake.has("menu")) Wake.on("menu").then(function (ok) { if (!ok && Wake.has("menu")) arm(); });
      };
      ["pointerdown", "keydown", "touchend"].forEach(function (t) { document.addEventListener(t, go, true); });
    }
    Wake.onChange(paintWake);
    paintWake(Wake.state(), true);
    b.addEventListener("click", function () {
      if (Wake.active()) { Wake.offAll(); say("The screen may sleep again."); return; }
      choose(true);
      Wake.on("menu").then(function (ok) { say(ok ? "The screen will stay on while you read. It is asked again on each page." : REFUSED); if (!ok) arm(); });
    });
    if (chosen()) Wake.on("menu").then(function (ok) { if (!ok) arm(); });
  })();

  /* R46: a clock icon to the left of the eye, on every page: it opens Clock mode. On the Daily page that is the Clock mode button there; on any other page
     it goes to the Daily page, which opens Clock mode as soon as it has loaded (the "#clock" address). */
  (function clockButton() {
    var tools = document.querySelector(".masthead-tools");
    if (!tools || tools.querySelector(".clock-toggle")) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "clock-toggle";
    b.title = "Clock mode: a full-screen dark clock"; b.setAttribute("aria-label", "Open Clock mode, a full-screen dark clock");
    b.innerHTML = '<svg class="wk-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.6 2.2"/></svg>';
    var anchor = tools.querySelector(".wake-toggle") || tools.querySelector(".theme-toggle");
    if (anchor) tools.insertBefore(b, anchor); else tools.insertBefore(b, tools.firstChild);
    b.addEventListener("click", function () {
      var here = document.querySelector(".cm-open");                      /* the Daily page: its own button */
      if (here) { here.click(); return; }
      var root = document.body.getAttribute("data-root") || "";
      window.location.href = root + "daily/index.html#clock";
    });
  })();

  /* ---------- mobile menu ---------- */
  var nav = document.getElementById("site-nav");
  var burger = document.querySelector(".nav-toggle");
  if (!nav || !burger) return;

  function setNav(open, focusBack) {
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.setAttribute("data-open", open ? "true" : "false");
    if (!open && focusBack) burger.focus();
  }
  setNav(false, false);

  burger.addEventListener("click", function () { setNav(burger.getAttribute("aria-expanded") !== "true", false); });
  nav.addEventListener("click", function (ev) { if (ev.target.closest("a")) setNav(false, false); });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && burger.getAttribute("aria-expanded") === "true") setNav(false, true);
  });
  document.addEventListener("click", function (ev) {
    if (burger.getAttribute("aria-expanded") === "true" && !ev.target.closest(".masthead")) setNav(false, false);
  });
  var wide = window.matchMedia ? window.matchMedia("(min-width: 56.01rem)") : null;
  if (wide) {
    var onWide = function () { if (wide.matches) setNav(false, false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide); else if (wide.addListener) wide.addListener(onWide);
  }
})();
