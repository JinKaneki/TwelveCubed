/* Chart finder page. Every field is optional. A date gives the Sun (and the Moon on most days),
   a time and place add the Rising. All maths runs here; nothing is uploaded. The cities file
   (about 1 MB) loads only when the place box is first used. */
(function () {
  "use strict";
  var TC = window.TC, Astro = window.TCAstro;
  var form = document.getElementById("birth");
  if (!form || !TC || !Astro) return;

  var el = {
    date: document.getElementById("b-date"), time: document.getElementById("b-time"),
    place: document.getElementById("b-place"), list: document.getElementById("b-places"),
    lat: document.getElementById("b-lat"), lon: document.getElementById("b-lon"), tz: document.getElementById("b-tz"),
    found: document.getElementById("found")
  };
  var dial = window.TCDial.mount({
    dial: document.getElementById("dial"), byName: document.getElementById("by-name"), result: document.getElementById("result")
  });
  el.found.setAttribute("tabindex", "-1");
  var pendingChosen = null;      // the signs a saved person had chosen, applied when their chart has been worked out
  var nameField = "";            // the name typed (or loaded) for saving and printing
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  var peopleBody = document.querySelector("[data-people-body]");
  if (peopleBody && window.TCPeople) window.TCPeople.mount(peopleBody, { open: function (p) { openPerson(p); } });

  /* ---------- cities, loaded on demand ---------- */
  var cities = null, cityPromise = null, norm = null, regionNames = null;
  function fold(t) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function loadCities() {
    if (cities) return Promise.resolve(cities);
    if (cityPromise) return cityPromise;
    cityPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = TC.ROOT + "data/cities.js";
      s.onload = function () {
        var d = window.CODEX_CITIES;
        if (!d) { reject(new Error("no data")); return; }
        cities = d;
        norm = d.c.map(function (c) { return fold(c[0]); });
        resolve(d);
      };
      s.onerror = function () { cityPromise = null; reject(new Error("load failed")); };
      document.head.appendChild(s);
    });
    return cityPromise;
  }
  function countryName(cc) {
    try {
      regionNames = regionNames || new Intl.DisplayNames(["en"], { type: "region" });
      return regionNames.of(cc) || cc;
    } catch (e) { return cc; }
  }
  function cityLabel(c) { return c[0] + (c[2] ? ", " + c[2] : "") + ", " + countryName(c[1]); }
  function cityToPlace(c) { return { name: cityLabel(c), lat: c[3], lon: c[4], tz: cities.tz[c[5]] }; }

  function searchCities(q) {
    var f = fold(q.trim());
    if (f.length < 2 || !cities) return [];
    var starts = [], words = [], inside = [];
    for (var i = 0; i < norm.length; i++) {
      var n = norm[i], at = n.indexOf(f);
      if (at === 0) starts.push(i);
      else if (at > 0 && /[\s'\-]/.test(n.charAt(at - 1))) words.push(i);
      else if (at > 0) inside.push(i);
    }
    function byPop(a, b) { return cities.c[b][6] - cities.c[a][6]; }
    return starts.sort(byPop).concat(words.sort(byPop), inside.sort(byPop)).slice(0, 8);
  }

  var picked = null;          // a place chosen from the list
  var activeOpt = -1;
  function closeList() { el.list.hidden = true; el.place.setAttribute("aria-expanded", "false"); activeOpt = -1; }
  function openList(ids) {
    if (!ids.length) { closeList(); return; }
    el.list.innerHTML = ids.map(function (i, k) {
      var c = cities.c[i];
      return '<li role="option" id="b-opt-' + k + '" data-i="' + i + '"><span>' + TC.esc(c[0]) + '</span> <span class="sub">' +
        TC.esc((c[2] ? c[2] + ", " : "") + countryName(c[1])) + "</span></li>";
    }).join("");
    el.list.hidden = false;
    el.place.setAttribute("aria-expanded", "true");
    activeOpt = -1;
  }
  function choose(i) {
    picked = cityToPlace(cities.c[i]);
    el.place.value = picked.name;
    closeList();
  }
  function markActive(n) {
    var opts = el.list.querySelectorAll("li");
    opts.forEach(function (o, k) { o.setAttribute("aria-selected", k === n ? "true" : "false"); });
    if (opts[n]) { el.place.setAttribute("aria-activedescendant", opts[n].id); opts[n].scrollIntoView({ block: "nearest" }); }
  }

  el.place.addEventListener("focus", function () { loadCities().catch(function () {}); });
  el.place.addEventListener("input", function () {
    picked = null;
    loadCities().then(function () { openList(searchCities(el.place.value)); }).catch(function () { closeList(); });
  });
  el.place.addEventListener("keydown", function (ev) {
    var n = el.list.querySelectorAll("li").length;
    if (el.list.hidden || !n) return;
    if (ev.key === "ArrowDown") { ev.preventDefault(); activeOpt = (activeOpt + 1) % n; markActive(activeOpt); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); activeOpt = (activeOpt + n - 1) % n; markActive(activeOpt); }
    else if (ev.key === "Enter" && activeOpt >= 0) { ev.preventDefault(); choose(+el.list.querySelectorAll("li")[activeOpt].getAttribute("data-i")); }
    else if (ev.key === "Escape") { closeList(); }
  });
  el.list.addEventListener("mousedown", function (ev) {
    var li = ev.target.closest("li");
    if (li) { ev.preventDefault(); choose(+li.getAttribute("data-i")); }
  });
  el.place.addEventListener("blur", function () { setTimeout(closeList, 120); });

  /* ---------- time zone menu ---------- */
  (function fillZones() {
    var zones = [];
    try { zones = Intl.supportedValuesOf("timeZone"); } catch (e) { /* older browsers: filled from the cities file below */ }
    function put(list) {
      el.tz.innerHTML = '<option value="">Automatic (from the place)</option>' +
        list.map(function (z) { return '<option value="' + z + '">' + z.replace(/_/g, " ") + "</option>"; }).join("");
    }
    put(zones);
    if (!zones.length) loadCities().then(function (d) { put(d.tz.slice().sort()); }).catch(function () {});
  })();

  /* ---------- reading the form ---------- */
  function num(t) {
    if (t === null || String(t).trim() === "") return NaN;
    return parseFloat(String(t).replace(",", "."));
  }
  function nearestZone(lat, lon) {
    var best = -1, bd = 1e9, la = lat * Math.PI / 180;
    for (var i = 0; i < cities.c.length; i++) {
      var c = cities.c[i], dla = (c[3] - lat) * Math.PI / 180, dlo = (c[4] - lon) * Math.PI / 180 * Math.cos(la);
      var d = dla * dla + dlo * dlo;
      if (d < bd) { bd = d; best = i; }
    }
    return best < 0 ? null : { zone: cities.tz[cities.c[best][5]], city: cities.c[best][0] };
  }
  function deviceZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; }
  }

  function gather() {
    var notes = [];
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(el.date.value.trim());
    if (!m) return { error: "Enter a birth date first, as year-month-day. Or choose your signs by hand below." };
    var y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1800 || y > 2100) return { error: "The chart finder covers the years 1800 to 2100." };
    var test = new Date(Date.UTC(y, mo - 1, d));
    if (test.getUTCMonth() !== mo - 1) return { error: "That date does not exist." };

    var time = null, tm = /^(\d{1,2}):(\d{2})/.exec(el.time.value.trim());
    if (tm) time = { h: +tm[1], mi: +tm[2] };

    var place = null, label = null, zone = el.tz.value, source = zone ? "your choice" : null;
    var lat = num(el.lat.value), lon = num(el.lon.value);
    var typed = el.place.value.trim();

    var ready = Promise.resolve();
    if (isFinite(lat) || isFinite(lon)) {
      if (!(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)) return { error: "Latitude must be between -90 and 90, and longitude between -180 and 180." };
      place = { lat: lat, lon: lon }; label = lat.toFixed(2) + ", " + lon.toFixed(2);
      if (!zone) {
        ready = loadCities().then(function () {
          var n = nearestZone(lat, lon);
          if (n) { zone = n.zone; source = "nearest listed city (" + n.city + ")"; }
        }).catch(function () {});
      }
    } else if (picked) {
      place = picked; label = picked.name; if (!zone) { zone = picked.tz; source = "the place"; }
    } else if (typed) {
      ready = loadCities().then(function () {
        var hit = searchCities(typed)[0];
        if (hit !== undefined) { picked = cityToPlace(cities.c[hit]); place = picked; label = picked.name; el.place.value = picked.name; if (!zone) { zone = picked.tz; source = "the place"; } }
        else notes.push("I could not find “" + typed + "” in the city list, so the Rising is skipped. Open “My place isn’t listed” to type coordinates.");
      }).catch(function () { notes.push("The city list could not be loaded, so the place was skipped. You can still type coordinates."); });
    }
    return { y: y, mo: mo, d: d, time: time, ready: ready, finish: function () {
      if (!zone) { zone = deviceZone(); source = "this device"; if (time || true) notes.push("No place or time zone was given, so the zone of this device (" + zone.replace(/_/g, " ") + ") was assumed."); }
      try {
        var offS = Astro.offsetSec(Astro.localToUtc(y, mo, d, time ? time.h : 12, time ? time.mi : 0, zone).ms, zone);
        if (offS % 900 !== 0) notes.push("Before standard time zones, clocks followed each town's own solar time. This browser holds one such value for the whole zone (UTC" +
          (offS < 0 ? "-" : "+") + String(Math.floor(Math.abs(offS) / 3600)).padStart(2, "0") + ":" + String(Math.floor(Math.abs(offS) % 3600 / 60)).padStart(2, "0") +
          "), which can differ by a few minutes from your birthplace's. The Rising moves about one degree for every four minutes, so treat it as approximate.");
      } catch (e) { /* zone unknown: reported when computing */ }
      return { y: y, mo: mo, d: d, time: time, place: place && isFinite(place.lat) ? { lat: place.lat, lon: place.lon } : null,
        label: label, tz: zone, source: source, notes: notes };
    } };
  }

  /* ---------- drawing the answer ---------- */
  var LABEL = { sun: "Sun", moon: "Moon", rising: "Rising" };
  var chosen = { sun: "", moon: "", rising: "" };
  var calc = null;

  function degText(r) { return r.deg + "°" + (r.min < 10 ? "0" : "") + r.min + "′"; }
  function chip(light, sign, extra) {
    return '<button type="button" data-light="' + light + '" data-sign="' + sign + '" aria-pressed="' + (chosen[light] === sign ? "true" : "false") + '">' +
      TC.glyph(sign) + "<span>" + sign + (extra ? " " + TC.esc(extra) : "") + "</span></button>";
  }
  function segText(seg, i, n) {
    if (n === 1) return "all day";
    if (i === 0) return "until " + seg.toClock;
    if (i === n - 1) return "from " + seg.fromClock;
    return seg.fromClock + "–" + seg.toClock;
  }

  function lightBlock(k, v) {
    var h = '<div class="f-line"><h3>' + LABEL[k] + "</h3>";
    if (v.kind === "exact") {
      h += '<p class="f-big">' + TC.glyph(v.sign) + "<span>" + v.sign + '</span> <span class="hint">' + degText(v) + "</span></p>";
      if (v.near.length) {
        var alts = v.near.join(" or ");
        h += '<p class="f-warn">Within ' + v.nearMinutes + " minutes of a sign change, so the other side is possible: " + TC.esc(alts) +
          ". Birth times are often rounded, so read both if you are unsure.</p>" +
          '<div class="chips" role="group" aria-label="Choose your ' + LABEL[k] + ' sign">' + chip(k, v.sign) + v.near.map(function (s) { return chip(k, s); }).join("") + "</div>";
      }
    } else if (v.kind === "range") {
      var n = v.segments.length;
      if (n === 1) {
        h += '<p class="f-big">' + TC.glyph(v.segments[0].sign) + "<span>" + v.segments[0].sign + '</span></p><p class="hint">The same sign all day.</p>';
      } else if (k === "rising") {
        h += '<p class="hint">Your Rising changes sign about every two hours, so it depends on the birth time. Choose the one that fits what you know:</p>' +
          '<div class="chips" role="group" aria-label="Choose your Rising sign">' +
          v.segments.map(function (s, i) { return chip(k, s.sign, "(" + segText(s, i, n) + ")"); }).join("") + "</div>";
      } else {
        h += '<p class="hint">Your ' + LABEL[k] + " changes sign this day, so the time decides: " +
          v.segments.map(function (s, i) { return s.sign + " " + segText(s, i, n); }).join(", then ") + ".</p>" +
          '<div class="chips" role="group" aria-label="Choose your ' + LABEL[k] + ' sign">' +
          v.segments.map(function (s) { return chip(k, s.sign); }).join("") + "</div>";
      }
    } else {
      h += '<p class="hint">Needs the birth ' + v.what + ". Add " + (v.what === "place" ? "it" : "them") + " above and press the button again, or choose a Rising sign by hand below" +
        (k === "rising" ? " (with your Sun and Moon chosen, you will see all twelve)." : ".") + "</p>";
    }
    return h + "</div>";
  }

  function defaultChoice(k, v) {
    if (v.kind === "exact") return v.sign;
    if (v.kind === "range" && v.segments.length === 1) return v.segments[0].sign;
    return "";
  }

  function assumptionLine(c) {
    var when = c.y + "-" + String(c.mo).padStart(2, "0") + "-" + String(c.d).padStart(2, "0") +
      (c.time ? " at " + String(c.time.h).padStart(2, "0") + ":" + String(c.time.mi).padStart(2, "0") : ", time unknown");
    var off = "";
    try {
      var s = Astro.offsetSec(Astro.localToUtc(c.y, c.mo, c.d, c.time ? c.time.h : 12, c.time ? c.time.mi : 0, c.tz).ms, c.tz) / 60;
      off = " (UTC" + (s < 0 ? "-" : "+") + String(Math.floor(Math.abs(s) / 60)).padStart(2, "0") + ":" + String(Math.round(Math.abs(s) % 60)).padStart(2, "0") + ")";
    } catch (e) { /* zone not known to this browser */ }
    return "Born " + when + (c.label ? " · " + c.label : " · place not given") + " · time zone " + c.tz.replace(/_/g, " ") + off +
      (c.source ? " from " + c.source : "") + ".";
  }

  /* ---------- "Which Rising fits?": a date and a place but no birth time. The whole day, one stretch for each Rising sign, with the portrait each would give ---------- */
  function signIn(v, ms) {
    if (v.kind === "exact") return v.sign;
    var s = v.segments, i;
    for (i = 0; i < s.length; i++) { if (ms < s[i].to) return s[i].sign; }
    return s[s.length - 1].sign;
  }
  /* The day cut wherever the Rising, the Moon or the Sun changes sign; stretches under 90 seconds are folded into their neighbour. */
  function dayStretches(r) {
    var rs = r.rising.segments, t0 = rs[0].from, t1 = rs[rs.length - 1].to, pts = [], cut = [t0], rows = [], i;
    ["sun", "moon", "rising"].forEach(function (k) {
      if (r[k].kind === "range") r[k].segments.forEach(function (s) { pts.push(s.from, s.to); });
    });
    pts = pts.filter(function (t) { return t > t0 && t < t1; }).sort(function (a, b) { return a - b; });
    pts.forEach(function (t) { if (t - cut[cut.length - 1] >= 90000 && t1 - t >= 90000) cut.push(t); });
    cut.push(t1);
    for (i = 0; i < cut.length - 1; i++) {
      var mid = (cut[i] + cut[i + 1]) / 2, last = rows[rows.length - 1],
        row = { from: cut[i], to: cut[i + 1], sun: signIn(r.sun, mid), moon: signIn(r.moon, mid), rising: signIn(r.rising, mid) };
      if (last && last.sun === row.sun && last.moon === row.moon && last.rising === row.rising) last.to = row.to; else rows.push(row);
    }
    return { t0: t0, t1: t1, rows: rows };
  }
  function sunEvents(place, t0, t1) {
    var ev = { rise: null, set: null };
    try {
      var A = window.Astronomy, ob = new A.Observer(place.lat, place.lon, 0), from = new Date(t0),
        a = A.SearchRiseSet(A.Body.Sun, ob, 1, from, 1.05), b = A.SearchRiseSet(A.Body.Sun, ob, -1, from, 1.05);
      if (a && a.date.getTime() < t1) ev.rise = a.date.getTime();
      if (b && b.date.getTime() < t1) ev.set = b.date.getTime();
    } catch (e) { /* no sunrise for this place: the daylight stripe is simply left out */ }
    return ev;
  }
  function whichRising(c, r) {
    var v = r.rising;
    if (!v || v.kind !== "range" || v.segments.length < 2 || !c.place) return "";
    var d = dayStretches(r), span = d.t1 - d.t0, ev = sunEvents(c.place, d.t0, d.t1), esc = TC.esc, tz = c.tz;
    function clk(ms) { return Astro.clock(ms, tz); }
    function endClk(ms) { return ms >= d.t1 ? "24:00" : clk(ms); }
    function pct(ms) { return Math.max(0, Math.min(100, (ms - d.t0) / span * 100)); }
    function lit(a, b) { return '<span class="fw-lit" style="left:' + pct(a).toFixed(2) + "%;width:" + (pct(b) - pct(a)).toFixed(2) + '%"></span>'; }

    var segs = v.segments.map(function (s) {
      var f = (s.to - s.from) / span;
      return '<span class="fw-seg ' + TC.element(s.sign) + '" data-r="' + s.sign + '" style="flex-grow:' + Math.max(f * 1000, 1).toFixed(1) +
        '" title="' + esc(s.sign + ", " + clk(s.from) + " to " + endClk(s.to)) + '">' + (f >= 0.05 ? TC.glyph(s.sign) : "") + "</span>";
    }).join("");
    var ticks = [0, 6, 12, 18, 24].map(function (h) {
      var t = h === 0 ? d.t0 : h === 24 ? d.t1 : Astro.localToUtc(c.y, c.mo, c.d, h, 0, tz).ms;
      return '<span style="left:' + pct(t).toFixed(2) + '%">' + (h < 10 ? "0" : "") + h + ":00</span>";
    }).join("");
    var grid = [6, 12, 18].map(function (h) {
      return '<i style="left:' + pct(Astro.localToUtc(c.y, c.mo, c.d, h, 0, tz).ms).toFixed(2) + '%"></i>';
    }).join("");
    var day = "";
    if (ev.rise != null || ev.set != null) {
      if (ev.rise != null && ev.set != null && ev.set < ev.rise) day = lit(d.t0, ev.set) + lit(ev.rise, d.t1);
      else day = lit(ev.rise != null ? ev.rise : d.t0, ev.set != null ? ev.set : d.t1);
      day = '<div class="fw-day" aria-hidden="true">' + day + "</div>";
    }
    var said = v.segments.map(function (s, i) { return s.sign + (i === 0 ? " until " + clk(s.to) : " from " + clk(s.from)); }).join(", ");

    var rows = d.rows.map(function (x) {
      var t = TC.titleOf(x.sun, x.moon, x.rising), tags = [], body;
      if (ev.rise != null && ev.rise >= x.from && ev.rise < x.to) tags.push("Sunrise " + clk(ev.rise));
      if (ev.set != null && ev.set >= x.from && ev.set < x.to) tags.push("Sunset " + clk(ev.set));
      if (r.moon.kind === "range" && r.moon.segments.length > 1) tags.push("Moon in " + x.moon);
      if (r.sun.kind === "range" && r.sun.segments.length > 1) tags.push("Sun in " + x.sun);
      if (t) {
        body = '<a class="fw-title" href="' + TC.readHref(x.sun, x.moon, x.rising) + '">&ldquo;' + esc(t) + "&rdquo;</a>" +
          '<span class="fw-ess">' + esc(TC.essenceOf(x.sun, x.moon, x.rising)) + "</span>";
      } else {
        var ps = [["Sun and Rising", "sun-rising", x.sun, x.rising], ["Moon and Rising", "moon-rising", x.moon, x.rising]].map(function (q) {
          var pt = TC.pairOf(q[1], q[2], q[3])[0];
          return pt ? '<a href="' + TC.pairHref(q[1], q[2], q[3]) + '">' + q[0] + "</a>, &ldquo;" + esc(pt) + "&rdquo;" : "";
        }).filter(Boolean);
        body = '<a class="fw-title fw-soon" href="' + TC.readHref(x.sun, x.moon, x.rising) + '">Still being written</a>' +
          '<span class="fw-ess">' + (ps.length ? "Its parts can be read now: " + ps.join(" &middot; ") + "." : "Its page is open, with links to the parts.") + "</span>";
      }
      return '<li class="fw-row"><span class="fw-time">' + clk(x.from) + "&ndash;" + endClk(x.to) + "</span>" +
        '<div class="fw-mid"><span class="fw-rise">' + TC.glyph(x.rising) + "<span>" + x.rising + " Rising</span>" +
        tags.map(function (g) { return '<em class="fw-tag">' + esc(g) + "</em>"; }).join("") + "</span>" + body + "</div>" +
        '<div class="fw-act"><button type="button" class="fw-pick" aria-pressed="false" aria-label="Use ' + esc(x.rising) + " Rising, " + clk(x.from) + " to " + endClk(x.to) +
        '" data-s="' + x.sun + '" data-m="' + x.moon + '" data-r="' + x.rising + '">Use this one</button>' +
        '<button type="button" class="fw-go">See your reading</button></div></li>';
    }).join("");

    function change(name, m) {
      if (m.kind !== "range" || m.segments.length !== 2) return "";
      return " The " + name + " moves from " + m.segments[0].sign + " to " + m.segments[1].sign + " at " + clk(m.segments[1].from) +
        ", so the stretches after that have " + (/^A/.test(m.segments[1].sign) ? "an " : "a ") + m.segments[1].sign + " " + name + ".";
    }
    var hours = span / 3600000, notes = "";
    if (Math.abs(hours - 24) > 0.02) notes += " The clocks changed on this day, so it runs " + (Math.round(hours * 100) / 100) + " hours.";
    notes += change("Moon", r.moon) + change("Sun", r.sun);
    var sunTxt = day ? " The gold stripe under the bar is daylight" + (ev.rise != null ? ", sunrise " + clk(ev.rise) : "") + (ev.set != null ? ", sunset " + clk(ev.set) : "") + "." : "";

    return '<div class="f-line f-which"><h3>Which Rising fits?</h3>' +
      '<p class="hint">You gave a date and a place but no birth time, so the Rising could be any of these. Here is the whole day' + (c.label ? " at " + esc(c.label) : "") +
      ", in local clock time: one stretch for each Rising sign, and the portrait it would give you. If you know roughly when you were born, such as around sunrise, at noon or in the evening, pick the stretch that covers it.</p>" +
      '<div class="fw-bar" role="img" aria-label="' + esc("The day from midnight to midnight, with the Rising sign in each stretch: " + said + ".") + '">' +
      '<div class="fw-segs">' + segs + '</div><div class="fw-grid">' + grid + "</div>" + day + '<div class="fw-ticks">' + ticks + "</div></div>" +
      '<ol class="fw-list">' + rows + "</ol>" +
      '<p class="hint fw-notes">' + esc((sunTxt + notes).trim()) + " The Rising is worked out from the time and place, so it is only as good as the time you pick.</p></div>";
  }

  function paintFound() {
    var c = calc.inp, r = calc.out;
    var h = '<p class="hint">' + TC.esc(assumptionLine(c)) + "</p>";
    c.notes.concat(r.notes).forEach(function (n) { h += '<p class="f-warn">' + TC.esc(n) + "</p>"; });
    ["sun", "moon", "rising"].forEach(function (k) { h += lightBlock(k, r[k]); if (k === "rising") h += whichRising(c, r); });
    h += '<div class="f-line" id="f-reading"><h3>Your reading</h3><div class="result found-result" aria-live="polite"></div></div>';
    h += '<div class="f-line f-actions"><h3>Keep this chart</h3><div class="act-row">' +
      '<label class="act-name">Name <input type="text" id="f-name" maxlength="60" autocomplete="off" placeholder="e.g. Me, or Mum" value="' + TC.esc(nameField) + '"></label>' +
      '<button type="button" class="act-btn" data-act="save">Save to my people</button>' +
      (window.TCPeople && window.TCPeople.skyHref ? '<a class="act-btn act-sky" href="' + TC.esc(window.TCPeople.skyHref(personFromCalc(nameField))) + '" title="Open the Sun and Moon clock at the moment and place of this birth">Sky at birth</a>' : "") +
      '<button type="button" class="act-btn" data-act="card">Save as picture</button>' +
      '<button type="button" class="act-btn" data-act="print">Print or save as PDF</button></div>' +
      '<p class="hint act-status" role="status" data-act-status></p></div>';
    el.found.innerHTML = h;
    paintResult();
  }
  function paintResult() {
    TC.renderResult(el.found.querySelector(".found-result"), chosen);
    dial.set(chosen);
    el.found.querySelectorAll(".chips button").forEach(function (b) {
      b.setAttribute("aria-pressed", chosen[b.getAttribute("data-light")] === b.getAttribute("data-sign") ? "true" : "false");
    });
    el.found.querySelectorAll(".fw-pick").forEach(function (b) {
      var on = chosen.sun === b.getAttribute("data-s") && chosen.moon === b.getAttribute("data-m") && chosen.rising === b.getAttribute("data-r");
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "Chosen" : "Use this one";
      b.closest(".fw-row").classList.toggle("is-on", on);
    });
    el.found.querySelectorAll(".fw-seg").forEach(function (g) { g.classList.toggle("is-on", !!chosen.rising && g.getAttribute("data-r") === chosen.rising); });
    pushMySky();
  }

  function actStatus(t) { var s = el.found.querySelector("[data-act-status]"); if (s) s.textContent = t; }
  function personFromCalc(name) {
    var c = calc.inp;
    return {
      name: name, date: c.y + "-" + pad2(c.mo) + "-" + pad2(c.d), time: c.time ? pad2(c.time.h) + ":" + pad2(c.time.mi) : "", tz: c.tz,
      place: c.place && c.label ? { name: c.label, lat: c.place.lat, lon: c.place.lon } : null,
      chosen: { sun: chosen.sun, moon: chosen.moon, rising: chosen.rising }
    };
  }
  function openPerson(p) {
    el.date.value = p.date; el.time.value = p.time || "";
    el.lat.value = ""; el.lon.value = ""; el.tz.value = "";
    if (p.place) { picked = { name: p.place.name, lat: p.place.lat, lon: p.place.lon, tz: p.tz }; el.place.value = p.place.name; }
    else { picked = null; el.place.value = ""; try { el.tz.value = p.tz; } catch (e) { /* zone not in this browser's menu */ } }
    pendingChosen = p.chosen; nameField = p.name;
    run();
  }

  el.found.addEventListener("click", function (ev) {
    var pk = ev.target.closest(".fw-pick");
    if (pk) {
      chosen.sun = pk.getAttribute("data-s"); chosen.moon = pk.getAttribute("data-m"); chosen.rising = pk.getAttribute("data-r");
      paintResult();
      return;
    }
    if (ev.target.closest(".fw-go")) {
      var rd = el.found.querySelector("#f-reading"), calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (rd) rd.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      return;
    }
    var b = ev.target.closest(".chips button");
    if (b) {
      var k = b.getAttribute("data-light"), s = b.getAttribute("data-sign");
      chosen[k] = chosen[k] === s ? "" : s;
      paintResult();
      return;
    }
    var sk = ev.target.closest(".act-sky");
    if (sk && calc && window.TCPeople && window.TCPeople.skyHref) { var nf = el.found.querySelector("#f-name"); sk.href = window.TCPeople.skyHref(personFromCalc(nf ? nf.value.trim() : "")); return; }
    var a = ev.target.closest("[data-act]");
    if (!a || !calc) return;
    var input = el.found.querySelector("#f-name"), nm = input ? input.value.trim() : "";
    nameField = nm;
    if (a.getAttribute("data-act") === "save") {
      if (!nm) { actStatus("Give the chart a name first."); if (input) input.focus(); return; }
      if (!window.TCPeople) return;
      var r = window.TCPeople.add(personFromCalc(nm));
      actStatus(r.ok ? (r.updated ? "Updated “" + nm + "”." : "Saved “" + nm + "”.") + " It stays in this browser; the backup under Saved people keeps a copy elsewhere."
        : r.blocked ? "This browser would not keep it (a private window?). Print the reading instead, or try a normal window." : "Could not save this chart.");
      return;
    }
    /* the My Chart card: one picture of the lights (js/chartcard.js); no birth details on it */
    if (a.getAttribute("data-act") === "card") {
      var n2 = ["sun", "moon", "rising"].filter(function (x) { return chosen[x]; }).length;
      if (n2 < 2) { actStatus("Choose at least two of your lights above first, for example the Sun and the Moon."); return; }
      if (!window.TCCard) return;
      actStatus("Making your card…");
      window.TCCard.save({ name: nm, chosen: chosen })
        .then(function () { actStatus("Your card is saved as a picture. The birth date, time and place are not on it."); })
        .catch(function () { actStatus("The card could not be made in this browser. Printing the reading still works."); });
      return;
    }
    /* print or save as PDF */
    var known = ["sun", "moon", "rising"].filter(function (x) { return chosen[x]; }).length;
    if (known < 2) { actStatus("Choose at least two of your lights above first, for example the Sun and the Moon."); return; }
    if (!window.TCReading) return;
    actStatus("Getting your reading ready…");
    window.TCReading.print({
      name: nm, inp: calc.inp, chosen: chosen, birth: assumptionLine(calc.inp),
      sheet: function () { return skyApi && skyApi.printSheet ? skyApi.printSheet() : ""; }
    }).then(function () { actStatus("Choose “Save as PDF” as the printer to keep it as a file."); })
      .catch(function () { actStatus("The reading could not be prepared. Reload the page and try again."); });
  });

  function run() {
    var g = gather();
    if (g.error) { el.found.innerHTML = '<p class="f-warn">' + TC.esc(g.error) + "</p>"; return; }
    g.ready.then(function () {
      var inp = g.finish();
      var out;
      try {
        out = Astro.compute({ y: inp.y, mo: inp.mo, d: inp.d, time: inp.time, tz: inp.tz, place: inp.place });
      } catch (e) {
        el.found.innerHTML = '<p class="f-warn">That time zone is not known to this browser. Pick another from the Time zone menu.</p>';
        return;
      }
      calc = { inp: inp, out: out };
      ["sun", "moon", "rising"].forEach(function (k) { chosen[k] = defaultChoice(k, out[k]); });
      if (pendingChosen) { ["sun", "moon", "rising"].forEach(function (k) { if (pendingChosen[k]) chosen[k] = pendingChosen[k]; }); pendingChosen = null; }
      paintFound();
      showSky(inp);
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.found.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.found.focus({ preventScroll: true });
    });
  }

  /* ---------- the natal chart wheel, under the TwelveCubed wheel ---------- */
  var skyApi = null;
  function showSky(inp) {
    var sec = document.getElementById("sky-find");
    if (!sec || !TC.loadSky) return;
    var ms = Astro.localToUtc(inp.y, inp.mo, inp.d, inp.time ? inp.time.h : 12, inp.time ? inp.time.mi : 0, inp.tz).ms;
    var full = !!(inp.time && inp.place);
    var note = !inp.time ? "birth time not given: sky at 12:00 local, no houses" : !inp.place ? "place not given: no houses" : "";
    var input = { ms: ms, lat: full ? inp.place.lat : null, lon: full ? inp.place.lon : null, tz: inp.tz, place: inp.label || "", note: note };
    TC.loadSky().then(function (S) {
      sec.hidden = false;
      var app = sec.querySelector("[data-sky-app]");
      if (skyApi) skyApi.update(input);
      else skyApi = S.mount(app, { mode: "chart", input: input });
    }).catch(function () { /* the chart wheel is an extra; the three signs above already work */ });
  }

  /* ---------- My sky today (js/mysky.js): today's sky over the chart just found, or over a saved person ---------- */
  var mySky = null;
  function pushMySky() {
    if (mySky && calc) mySky.setChart(personFromCalc(nameField.trim()));
  }
  (function loadMySky() {
    var s = document.createElement("script");
    s.src = TC.ROOT + "js/mysky.js";
    s.onload = function () {
      if (!window.TCMySky) return;
      mySky = window.TCMySky.mount({ before: form });
      pushMySky();
    };
    s.onerror = function () { /* an extra: the finder works without it */ };
    document.head.appendChild(s);
  })();

  form.addEventListener("submit", function (ev) { ev.preventDefault(); run(); });
})();
