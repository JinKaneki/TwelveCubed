/* My sky today: today's sky laid over one person's own three lights, on the chart finder page.
   Nothing is uploaded. The people come from the chart just found on the page and from the saved people (localStorage tc_people);
   the only thing this file stores is which person was last looked at (tc_mysky_who).

   It shows: the Sun and the Moon now (sign, degree, the Moon's phase, when she changes sign, the next Full and New Moon), the house
   each stands in for that person (whole-sign, counted from their Rising), how today's Moon sits against their Sun, Moon and Rising by
   sign, the planets that touch the Sun, Moon or Rising by degree (orbs: 3 deg for the Sun and Moon, 2 for Mercury to Saturn, 1.5 for the
   outer three, major aspects only) and the next solar return.  A reflection, not a forecast.

   window.TCMySky.mount({ before: node }) -> { setChart(person), refresh() }
   Also on the home page, under the Sun and Moon clock (js/home.js): mount({ into: node, empty: html, onClock: function (person) {} }) puts the section inside node,
   shows `empty` when no one is saved, and adds a "See this birth on the clock" button that calls onClock with the person chosen.
   window.TCMySky.compute(person, ms)     -> Promise of the numbers behind the page (used by the tests)
   person = { name, date "YYYY-MM-DD", time "HH:MM" | "", tz, place { name, lat, lon } | null, chosen { sun, moon, rising } } */
(function () {
  "use strict";
  var TC = window.TC;
  if (!TC) return;
  var SIGNS = TC.SIGNS, esc = TC.esc, WHO_KEY = "tc_mysky_who", LENS_KEY = "tc_lens";
  var LEDE_PLAIN = "Today’s sky laid over your own three lights. A reflection, not a forecast.";
  var LEDE_ESO = "Today’s sky laid over your own three lights, read through the esoteric lens: one tradition’s framework, after Alice A. Bailey, in our own words. A reflection, not a forecast.";
  var LENS_HINT = "Exoteric is the everyday reading, with a closed Esoteric lens drop-down under each part. Esoteric reads every part in that voice, and Save it all then saves that version.";
  var E = null, Astro = null, libs = null;

  /* ---------- the sky engine, loaded in the same order as TC.loadSky (Chiron before the ephemeris, so the wheel keeps it) ---------- */
  function loadScript(src) {
    if (window.TCLoadOnce) return window.TCLoadOnce(src);      /* the home page shares one loader between the clock and this section */
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = TC.ROOT + src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("could not load " + src)); };
      document.head.appendChild(s);
    });
  }
  function need() {
    if (libs) return libs;
    var seq = [];
    if (!window.Astronomy) seq.push("vendor/astronomy.browser.min.js");
    if (!window.TCAstro) seq.push("js/astro.js");
    if (!window.TC_CHIRON) seq.push("js/chiron.js");
    if (!window.TCEphem) seq.push("js/ephem.js");
    libs = seq.reduce(function (p, s) { return p.then(function () { return loadScript(s); }); }, Promise.resolve()).then(function () {
      E = window.TCEphem; Astro = window.TCAstro;
      if (!E || !Astro) throw new Error("no sky engine");
      /* the planet drawings of the chart wheel, for the picture (without them the picture uses letters), and the esoteric lens (without it the page stays plain) */
      var more = [];
      if (!window.TCWheel) more.push(loadScript("js/chartwheel.js").catch(function () { /* optional */ }));
      if (!window.TCEso) more.push(loadScript("js/esoteric.js").catch(function () { /* optional */ }));
      if (!window.TCFestival) more.push(loadScript("js/festival.js").catch(function () { /* optional */ }));
      return Promise.all(more);
    });
    libs.catch(function () { libs = null; });
    return libs;
  }

  /* ---------- the words ---------- */
  var STIR = {
    sun: "vitality and attention", moon: "mood and appetite", mercury: "talk, thought and errands", venus: "affection, taste and ease",
    mars: "drive, heat and impatience", jupiter: "growth, generosity and the wish for more", saturn: "limits, duty and slow work",
    uranus: "sudden change and restlessness", neptune: "dreams, blur and longing", pluto: "pressure and deep clearing"
  };
  var PNAME = { sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptune", pluto: "Pluto" };
  var LIGHT = { sun: "who you are becoming", moon: "what you need", rising: "how you arrive" };
  var LNAME = { sun: "Sun", moon: "Moon", rising: "Rising" };
  var TRANSITS = ["moon", "sun", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];
  var ORB = { moon: 3, sun: 3, mercury: 2, venus: 2, mars: 2, jupiter: 2, saturn: 2, uranus: 1.5, neptune: 1.5, pluto: 1.5 };
  var ASPECTS = [
    { key: "conjunction", angle: 0 }, { key: "sextile", angle: 60 }, { key: "square", angle: 90 },
    { key: "trine", angle: 120 }, { key: "opposition", angle: 180 }
  ];
  function aspectLine(asp, stir, light) {
    var S = stir.charAt(0).toUpperCase() + stir.slice(1);
    switch (asp) {
      case "conjunction": return S + " sit right on " + light + "; the two act as one.";
      case "sextile": return S + " open a door to " + light + ". It helps if you walk through.";
      case "square": return S + " press on " + light + ". The friction asks for something to do.";
      case "trine": return S + " flow into " + light + " without effort. Easy things are easy to overlook.";
      default: return S + " face " + light + " across the sky. It pulls two ways, and shows you both.";
    }
  }
  var RELATION = [
    "in the same sign: the Moon is on familiar ground", "in neighbouring signs: little in common today", "in a sextile: an easy opening",
    "in a square: some friction", "in a trine: flowing", "in a quincunx: an awkward fit, adjust as you go", "in opposition: a mirror"
  ];
  var HOUSE = ["", "your own body and first moves", "money, belongings and what you value", "talk, siblings and short trips", "home and roots",
    "pleasure, play and making things", "work, routines and health habits", "partners and one-to-one", "shared resources, intimacy and loss",
    "far places, study and belief", "your work in public and your standing", "friends, groups and hopes", "rest, solitude and what is hidden"];
  function ordinal(n) { return n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"); }

  /* ---------- time, in this device's own clock ---------- */
  function dayKey(ms) { var d = new Date(ms); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function clock(ms) { return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
  function dayShort(ms) { return new Date(ms).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); }
  function dayLong(ms) { return new Date(ms).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }
  function when(ms, now, withTime) {
    var tm = new Date(now); tm.setDate(tm.getDate() + 1);
    var k = dayKey(ms), lead = k === dayKey(now) ? "today" : k === dayKey(tm.getTime()) ? "tomorrow" : dayShort(ms);
    return lead + (withTime ? " at " + clock(ms) : "");
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function dmOrb(o) { var t = Math.round(o * 60); return Math.floor(t / 60) + "°" + pad2(t % 60) + "′"; }

  /* ---------- the maths ---------- */
  function signIdx(lon) { return Math.floor(E.norm(lon) / 30) % 12; }

  function moonIngress(ms) {                     /* the next change of the Moon's sign, to the second */
    var s0 = signIdx(E.lonOf("moon", ms)), step = 1800000, lim = ms + 4 * 86400000, lo = ms, hi = null, t;
    for (t = ms + step; t <= lim; t += step) {
      if (signIdx(E.lonOf("moon", t)) !== s0) { hi = t; break; }
      lo = t;
    }
    if (hi === null) return null;
    for (var i = 0; i < 32; i++) {
      var mid = (lo + hi) / 2;
      if (signIdx(E.lonOf("moon", mid)) === s0) lo = mid; else hi = mid;
    }
    return { ms: Math.round(hi), to: SIGNS[(s0 + 1) % 12] };
  }

  function solarReturn(lon, ms) {                /* the next moment the Sun stands on this longitude */
    function f(t) { return E.diff(E.lonOf("sun", t), lon); }
    var day = 86400000, t = ms, ft = f(t);
    for (var i = 0; i < 372; i++) {
      var t2 = t + day, f2 = f(t2);
      if (ft <= 0 && f2 > 0 && Math.abs(ft) < 5 && Math.abs(f2) < 5) {
        var lo = t, hi = t2;
        for (var k = 0; k < 36; k++) { var mid = (lo + hi) / 2; if (f(mid) <= 0) lo = mid; else hi = mid; }
        return Math.round(hi);
      }
      t = t2; ft = f2;
    }
    return null;
  }

  function parsePerson(p) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.date || "");
    if (!m) return null;
    var tm = /^(\d{1,2}):(\d{2})/.exec(p.time || "");
    return { y: +m[1], mo: +m[2], d: +m[3], time: tm ? { h: +tm[1], mi: +tm[2] } : null };
  }

  /* the three lights of a person, with the exact longitude where the birth details allow it */
  function natalOf(p) {
    var dt = parsePerson(p);
    if (!dt) throw new Error("date");
    var ms = Astro.localToUtc(dt.y, dt.mo, dt.d, dt.time ? dt.time.h : 12, dt.time ? dt.time.mi : 0, p.tz).ms;
    var full = !!(dt.time && p.place);
    var ch = E.chart({ ms: ms, lat: full ? p.place.lat : null, lon: full ? p.place.lon : null });
    var chosen = p.chosen || {}, by = {};
    ch.bodies.forEach(function (b) { by[b.key] = b; });
    var lights = {};
    function light(k, lon, can) {
      var comp = lon == null ? "" : E.split(lon).sign, sign = chosen[k] || (can ? comp : "");
      if (!sign) return;
      lights[k] = { key: k, sign: sign, lon: lon, exact: !!(can && lon != null && sign === comp) };
    }
    light("sun", by.sun.lon, true);
    light("moon", by.moon.lon, !!dt.time);
    light("rising", ch.angles ? ch.angles.asc : null, full);
    return { ms: ms, haveTime: !!dt.time, full: full, lights: lights, angles: full && ch.angles ? { asc: ch.angles.asc, mc: ch.angles.mc } : null };
  }

  function compute(p, now) {
    return need().then(function () {
      var nat = natalOf(p), L = nat.lights, sky = E.chart({ ms: now }), by = {};
      sky.bodies.forEach(function (b) { by[b.key] = b; });
      var out = { person: p, now: now, natal: nat, sky: sky, sun: by.sun, moon: by.moon };

      var rs = L.rising ? SIGNS.indexOf(L.rising.sign) : -1;
      function house(sign) { return rs < 0 ? 0 : ((SIGNS.indexOf(sign) - rs + 12) % 12) + 1; }
      out.sunHouse = house(by.sun.sign); out.moonHouse = house(by.moon.sign);
      out.ingress = moonIngress(now);

      out.rel = ["sun", "moon", "rising"].filter(function (k) { return L[k]; }).map(function (k) {
        return { light: k, sign: L[k].sign, dist: TC.distance(by.moon.sign, L[k].sign) };
      });

      out.touches = [];
      TRANSITS.forEach(function (key) {
        var b = by[key]; if (!b) return;
        ["sun", "moon", "rising"].forEach(function (k) {
          var lt = L[k]; if (!lt || !lt.exact) return;
          var d = Math.abs(E.diff(b.lon, lt.lon));
          for (var i = 0; i < ASPECTS.length; i++) {
            var o = Math.abs(d - ASPECTS[i].angle);
            if (o <= ORB[key]) {
              var later = Math.abs(Math.abs(E.diff(E.lonOf(key, now + 3600000), lt.lon)) - ASPECTS[i].angle);
              out.touches.push({ body: b, light: k, nat: lt, aspect: ASPECTS[i].key, orb: o, closing: later < o });
              break;
            }
          }
        });
      });
      out.touches.sort(function (a, b) { return a.orb - b.orb; });

      out.sunReturn = L.sun && L.sun.exact ? solarReturn(L.sun.lon, now) : null;
      out.missing = [];
      if (!L.moon || !L.moon.exact) out.missing.push("the Moon");
      if (!L.rising || !L.rising.exact) out.missing.push("the Rising");
      return out;
    });
  }

  /* ---------- the picture: the sign ring with today's planets outside it and your own lights inside, a line for each touch ----------
     The ring is turned like a birth chart: the Rising sits at 9 o'clock (Aries at 9 o'clock when the Rising is not known), signs run counterclockwise. */
  var VR = { out: 196, inn: 156, sign: 176, planet: 226, light: 134, house: 100 };
  /* the esoteric wheel (lens "eso"): a wider ring, so the signs can be drawn large and in colour, with a thin track of house numbers inside it */
  var VE = { out: 206, inn: 146, tr: 166, hn: 156, sign: 186, planet: 236, light: 122, house: 100, axis: 250, axl: 264 };
  var ELNAME = ["fire", "earth", "air", "water"];
  var ASPNAME = { conjunction: "Conjunction", sextile: "Sextile", square: "Square", trine: "Trine", opposition: "Opposition" };
  function pol(r, a) { var t = a * Math.PI / 180; return [r * Math.cos(t), -r * Math.sin(t)]; }
  function n1(x) { return Math.round(x * 10) / 10; }
  function xy(p) { return n1(p[0]) + " " + n1(p[1]); }
  function wrap(a) { a = a % 360; return a < 0 ? a + 360 : a; }

  /* keep neighbouring glyphs from touching: push close ones apart, never changing their order (angles in degrees) */
  function spread(items, min) {
    var a = items.slice().sort(function (x, y) { return x.lon - y.lon; }), n = a.length, i, it;
    a.forEach(function (o) { o.ang = o.lon; });
    if (n < 2 || n * min >= 360) return;
    for (it = 0; it < 80; it++) {
      var moved = false;
      for (i = 0; i < n; i++) {
        var j = (i + 1) % n, gap = wrap(a[j].ang - a[i].ang);
        if (gap < min) { var d = (min - gap) / 2 + 0.01; a[i].ang -= d; a[j].ang += d; moved = true; }
      }
      if (!moved) break;
    }
  }

  function planetMark(key, x, y, size) {
    var W = window.TCWheel;
    if (W && W.GLYPH && W.GLYPH[key]) {
      return '<g transform="translate(' + n1(x) + " " + n1(y) + ") scale(" + n1(size / 100) + ') translate(-50 -50)">' + W.GLYPH[key]("currentColor") + "</g>";
    }
    return '<text x="' + n1(x) + '" y="' + n1(y + 4) + '" text-anchor="middle" class="msw-letter">' + PNAME[key].charAt(0) + "</text>";
  }

  /* a small orange square where a touch line meets the ring */
  function pip(p) { return '<path class="msw-pip" d="M' + n1(p[0] - 3) + " " + n1(p[1] - 3) + 'h6v6h-6z"/>'; }

  /* the ring of the esoteric wheel: signs large and in the colour of their element, standing upright from the centre; a track of house numbers inside them;
     a degree ring outside; and, when the birth time and place are known, the four angles in red */
  function esoRing(d, th, at, rs) {
    var h = "", i, deg, r0, len, ticks = "";
    for (i = 0; i < 12; i++) {
      var a0 = th(i * 30), gp = pol(VE.sign, th(i * 30 + 15)), hp = pol(VE.hn, th(i * 30 + 15)), slug = TC.slug(SIGNS[i]), rot = n1(90 - th(i * 30 + 15));
      h += '<path class="msw-cusp" d="M' + xy(pol(VE.inn, a0)) + "L" + xy(pol(VE.out, a0)) + '"/>';
      h += '<g transform="translate(' + xy(gp) + ") rotate(" + rot + ')"><title>' + SIGNS[i] + '</title><use href="#g-' + slug + '" class="msw-sgo" x="-17" y="-17" width="34" height="34"/>' +
        '<use href="#g-' + slug + '" class="msw-sg msw-' + ELNAME[i % 4] + '" x="-17" y="-17" width="34" height="34"/></g>';
      if (rs >= 0) h += '<text class="msw-hn" x="' + n1(hp[0]) + '" y="' + n1(hp[1] + 4) + '" text-anchor="middle">' + (((i - rs + 12) % 12) + 1) + "</text>";
    }
    h += '<circle class="msw-edge" r="' + VE.out + '"/><circle class="msw-edge msw-edge2" r="' + VE.tr + '"/><circle class="msw-edge" r="' + VE.inn + '"/>';
    for (deg = 0; deg < 360; deg++) {
      len = deg % 10 === 0 ? 7 : deg % 5 === 0 ? 5 : 3;
      ticks += "M" + xy(at(VE.out, deg)) + "L" + xy(at(VE.out + len, deg));
    }
    h += '<path class="msw-tick" d="' + ticks + '"/>';
    var an = d.natal.angles, L = d.natal.lights;
    if (an && L.rising && L.rising.exact) {
      [["AC", an.asc], ["DC", an.asc + 180], ["MC", an.mc], ["IC", an.mc + 180]].forEach(function (a) {
        var lon = wrap(a[1]), lp = pol(VE.axl, th(lon));
        h += '<path class="msw-cusp msw-ax" d="M' + xy(at(VE.inn, lon)) + "L" + xy(at(VE.out, lon)) + '"/>' +
          '<path class="msw-axis" d="M' + xy(at(VE.out, lon)) + "L" + xy(at(VE.axis, lon)) + '"/>' +
          '<text class="msw-axl" x="' + n1(lp[0]) + '" y="' + n1(lp[1] + 4.5) + '" text-anchor="middle">' + a[0] + "</text>";
      });
    }
    return h;
  }

  function wheel(d, lens) {
    var eso = lens === "eso", R = eso ? VE : VR;
    var L = d.natal.lights, sky = d.sky, i, h = "";
    var rs = L.rising ? SIGNS.indexOf(L.rising.sign) : -1;
    var ref = L.rising ? (L.rising.exact ? L.rising.lon : rs * 30 + 15) : 0;
    function th(lon) { return 180 + (lon - ref); }
    function at(r, lon) { return pol(r, th(lon)); }

    /* the sign ring */
    if (eso) h += esoRing(d, th, at, rs); else {
    for (i = 0; i < 12; i++) {
      var a0 = th(i * 30), a1 = th(i * 30 + 30), p1 = pol(VR.out, a0), p2 = pol(VR.out, a1), p3 = pol(VR.inn, a1), p4 = pol(VR.inn, a0), gp = pol(VR.sign, th(i * 30 + 15));
      h += '<path class="msw-sec msw-' + ELNAME[i % 4] + '" d="M' + xy(p1) + "A" + VR.out + " " + VR.out + " 0 0 0 " + xy(p2) + "L" + xy(p3) + "A" + VR.inn + " " + VR.inn + " 0 0 1 " + xy(p4) + 'Z"><title>' + SIGNS[i] + "</title></path>";
      h += '<use href="#g-' + TC.slug(SIGNS[i]) + '" class="msw-sg msw-' + ELNAME[i % 4] + '" x="' + n1(gp[0] - 11) + '" y="' + n1(gp[1] - 11) + '" width="22" height="22"/>';
      if (rs >= 0) { var hp = pol(VR.house, th(i * 30 + 15)); h += '<text class="msw-hn" x="' + n1(hp[0]) + '" y="' + n1(hp[1] + 3) + '" text-anchor="middle">' + (((i - rs + 12) % 12) + 1) + "</text>"; }
    }
    h += '<circle class="msw-edge" r="' + VR.out + '"/><circle class="msw-edge" r="' + VR.inn + '"/>';
    }

    /* the touches: one line from the planet's place on the ring to the light it touches */
    var lines = "", seen = {};
    d.touches.forEach(function (t, n) {
      var a = at(R.inn, t.body.lon), b = at(R.inn, t.nat.lon), w = 1.3 + 2.2 * (1 - Math.min(1, t.orb / ORB[t.body.key]));
      seen[t.aspect] = 1;
      lines += '<path class="msw-ch msw-a-' + t.aspect + '" data-t="' + n + '" style="stroke-width:' + n1(w) + 'px" d="M' + xy(a) + "L" + xy(b) + '"><title>' +
        PNAME[t.body.key] + " " + t.aspect + " your " + LNAME[t.light] + "</title></path>";
    });
    h += lines;
    if (eso) d.touches.forEach(function (t) { h += pip(at(R.inn, t.body.lon)) + pip(at(R.inn, t.nat.lon)); });

    /* today's planets, outside the ring */
    var hit = {}, bodies = [];
    d.touches.forEach(function (t) { hit[t.body.key] = 1; });
    TRANSITS.forEach(function (k) { var b = sky.bodies.filter(function (x) { return x.key === k; })[0]; if (b) bodies.push({ key: k, lon: b.lon, b: b }); });
    spread(bodies, 7.2);
    bodies.forEach(function (o) {
      var t0 = at(R.out, o.lon), t1 = at(R.out + 8, o.lon), g = pol(R.planet, th(o.ang)), e = pol(R.planet - 13, th(o.ang));
      h += '<path class="msw-lead" d="M' + xy(t0) + "L" + xy(t1) + "L" + xy(e) + '"/>';
      h += '<g class="msw-p msw-p-' + o.key + (hit[o.key] ? " hit" : "") + '">' + (hit[o.key] ? '<circle class="msw-halo" cx="' + n1(g[0]) + '" cy="' + n1(g[1]) + '" r="15"/>' : "") +
        planetMark(o.key, g[0], g[1], eso ? 25 : 23) + (o.b.retro ? '<text class="msw-rx" x="' + n1(g[0] + 11) + '" y="' + n1(g[1] + 15) + '">r</text>' : "") +
        "<title>" + PNAME[o.key] + " " + E.dm(o.lon) + " " + o.b.sign + (o.b.retro ? " (retrograde)" : "") + "</title></g>";
    });

    /* your lights, inside the ring */
    var lights = [], touched = {};
    d.touches.forEach(function (t) { touched[t.light] = 1; });
    ["sun", "moon", "rising"].forEach(function (k) {
      var lt = L[k]; if (!lt) return;
      lights.push({ key: k, lt: lt, lon: lt.exact ? lt.lon : SIGNS.indexOf(lt.sign) * 30 + 15 });
    });
    spread(lights, 12);
    lights.forEach(function (o) {
      var on = at(R.inn, o.lon), g = pol(R.light, th(o.ang)), guess = !o.lt.exact;
      h += '<path class="msw-lead msw-nl" d="M' + xy(on) + "L" + xy(at(R.inn - 8, o.lon)) + (Math.abs(o.ang - o.lon) > 1.5 ? "L" + xy(pol(R.light + 12, th(o.ang))) : "") + '"/>';
      h += '<g class="msw-n msw-n-' + o.key + (guess ? " guess" : "") + (touched[o.key] ? " hit" : "") + '"><circle class="msw-badge" cx="' + n1(g[0]) + '" cy="' + n1(g[1]) + '" r="14"/>' +
        (o.key === "rising" ? '<text class="msw-ac" x="' + n1(g[0]) + '" y="' + n1(g[1] + 4) + '" text-anchor="middle">AC</text>' : planetMark(o.key, g[0], g[1], 20)) +
        "<title>Your " + LNAME[o.key] + " in " + o.lt.sign + (guess ? " (the sign only; the exact degree is not known)" : " " + E.dm(o.lt.lon)) + "</title></g>";
    });

    var label = "Today's sky laid over your lights. Today the Sun is in " + d.sun.sign + " and the Moon in " + d.moon.sign + ". " +
      lights.map(function (o) { return "Your " + LNAME[o.key] + " is in " + o.lt.sign + "."; }).join(" ") + " " +
      (d.touches.length ? d.touches.length + (d.touches.length === 1 ? " planet touches" : " planets touch") + " your lights, listed below." : "No planet touches your lights at the moment.");

    var key = Object.keys(seen).length ? '<ul class="msw-key" aria-hidden="true">' + ASPECTS.filter(function (a) { return seen[a.key]; }).map(function (a) {
      return '<li><svg viewBox="0 0 34 8" width="34" height="8"><path class="msw-ch msw-a-' + a.key + '" d="M2 4H32"/></svg>' + ASPNAME[a.key] + "</li>";
    }).join("") + "</ul>" : "";

    if (eso) h += '<circle class="msw-core" r="18"/>';
    var axes = eso && d.natal.angles && L.rising && L.rising.exact;
    return '<figure class="ms-viz' + (eso ? " ms-viz-eso" : "") + '" data-at="' + d.now + '"><svg class="msw' + (eso ? " msw-eso" : "") + '" viewBox="' + (eso ? "-282 -282 564 564" : "-250 -250 500 500") + '" role="img" aria-label="' + esc(label) + '">' + h + "</svg>" +
      '<figcaption class="hint">Outside the ring: the planets as they stand now. Inside: your own ' + (lights.length === 3 ? "Sun, Moon and Rising" : "lights") +
      (lights.some(function (o) { return !o.lt.exact; }) ? " (a dashed outline means only the sign is known, so it sits in the middle of the sign)" : "") +
      ". " + (rs >= 0 ? "The small numbers are your houses, counted sign by sign from your Rising. " : "") +
      (axes ? "The red marks are the four angles of your chart: AC, your Rising; DC, opposite it; MC, the Midheaven; IC, below it. " : "") +
      (d.touches.length ? "Each line joins a planet to the light it touches; the thicker the line, the closer the touch." : "") + "</figcaption>" + key + "</figure>";
  }

  /* ---------- the page ---------- */
  function bornLine(p) {
    var nm = p.place ? (/^-?\d/.test(p.place.name) ? p.place.name : p.place.name.split(",")[0]) : "";   /* a typed latitude and longitude is shown whole */
    return "Born " + p.date + (p.time ? " at " + p.time : ", time not given") + (nm ? " · " + nm : "");
  }

  /* the two Save buttons (js/skysave.js makes the pictures, loaded when one is pressed): the wheel alone, or the wheel with every word of the section */
  var SAVE_IC = '<svg class="ms-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4v10"/><path d="M8 10.5l4 4 4-4"/><path d="M5 19h14"/></svg>';
  function savesRow(hasWheel) {
    return '<div class="ms-saves" role="group" aria-label="Save as a picture">' +
      (hasWheel ? '<button type="button" class="act-btn" data-ms-save="ring" title="Save the ring of signs, as it is on the screen now, as a picture">' + SAVE_IC + "<span>Save the wheel</span></button>" : "") +
      '<button type="button" class="act-btn" data-ms-save="full" title="Save the wheel and everything written below it as one picture">' + SAVE_IC + "<span>Save it all</span></button>" +
      '<p class="hint ms-save-note" role="status" aria-live="polite"></p></div>';
  }

  /* the closed Esoteric lens drop-down that sits under a plain reading (its paragraphs use .ms-eline, which the saved picture leaves out) */
  function esoBox(lines) {
    var l = lines.filter(Boolean);
    return l.length ? '<details class="ms-eso"><summary>Esoteric lens</summary>' + l.map(function (t) { return '<p class="ms-eline">' + esc(t) + "</p>"; }).join("") + "</details>" : "";
  }

  /* the festival moon, in the esoteric voice (js/festival.js): the full moon just past, if it was within the last day and a half, and the next one.
     Lucis Trust names a full moon by the Sun's sign, so the Moon is in the opposite sign; the lines say so. Plain strings: the caller escapes them. */
  function festLines(now) {
    var F = window.TCFestival, out = [], r;
    if (!F) return out;
    try { r = F.around(now); } catch (e) { return out; }
    function stamp(i) { var m = Math.round(i.ms / 60000) * 60000; return dayShort(m) + " at " + clock(m); }      /* to the nearest minute, as the Moon calendar shows it */
    if (r.kept) out.push("The full moon was on " + stamp(r.kept) + ". " + F.signsLine(r.kept) + " " + F.festivalLine(r.kept) + (F.twinLine(r.kept) ? " " + F.twinLine(r.kept) : ""));
    if (r.next) {
      var i = r.next;
      if (r.kept) out.push("The next full moon is on " + stamp(i) + ": " + F.label(i) + ".");
      else out.push("The next full moon is on " + stamp(i) + ". " + F.signsLine(i) + " " + F.festivalLine(i) + (F.twinLine(i) ? " " + F.twinLine(i) : "") + " " + F.labourLine(i));
    }
    return out;
  }

  /* the rays the three lights touch: how often each ray comes up for the signs of your Sun, Moon and Rising and for the planets that rule them.
     "One way to look", said so in the text; in the Esoteric reading it is part of the page, in the Exoteric reading it sits in a closed drop-down. */
  function rayTally(d, eso, dd) {
    var X = window.TCEso, L = d.natal.lights, lights = [], t, lines, detail;
    if (!X || !X.tally) return "";
    ["sun", "moon", "rising"].forEach(function (k) { if (L[k]) lights.push({ label: LNAME[k], sign: L[k].sign }); });
    if (!lights.length) return "";
    t = X.tally(lights); lines = X.tallyLines(t);
    if (!lines.length) return "";
    detail = X.tallyDetail(t).join(" ");
    if (eso) {
      return '<h3 class="ms-h3">The rays your lights touch: one way to look</h3><p class="ms-line">' + esc(lines.join(" ")) + '</p><p class="ms-line">' + esc(detail) +
        '</p><p class="hint ms-miss">' + esc(X.TALLY_NOTE) + "</p>";
    }
    return dd ? '<details class="ms-eso"><summary>Esoteric lens: the rays your lights touch</summary><p class="ms-eline">' + esc(lines.join(" ")) + '</p><p class="ms-eline">' + esc(detail) +
      '</p><p class="ms-eline">' + esc(X.TALLY_NOTE) + "</p></details>" : "";
  }

  /* lens: "plain" (the everyday reading, each part with a closed Esoteric lens drop-down) or "eso" (every part re-read in the esoteric voice) */
  function paint(d, lens) {
    var X = window.TCEso, eso = lens === "eso" && !!X, dd = lens !== "eso" && !!X;
    var p = d.person, L = d.natal.lights, now = d.now, h = "";
    h += '<p class="hint ms-born">' + esc(bornLine(p)) + " · " + esc(dayLong(now)) + ", " + esc(clock(now)) + ".</p>";
    var hasWheel = false;
    try { h += wheel(d, eso ? "eso" : "plain"); hasWheel = true; } catch (e) { /* the picture is an extra: the words below stand without it */ }
    if (hasWheel && /<\/figure>$/.test(h)) h = h.replace(/<\/figure>$/, savesRow(true) + "</figure>");      /* the Save buttons sit under the wheel, inside its figure */
    else h += savesRow(hasWheel);

    /* the Sun and the Moon now */
    var sunLine = d.sunHouse
      ? "In your " + ordinal(d.sunHouse) + " house (" + HOUSE[d.sunHouse] + "): the part of your life the Sun is lighting this month."
      : "Add your Rising to see which part of your life the Sun is lighting.";
    var mi = d.sky.moon, litLine = mi.name + ", " + Math.round(mi.illum * 100) + "% lit.";
    var houseLine = d.moonHouse ? "In your " + ordinal(d.moonHouse) + " house (" + HOUSE[d.moonHouse] + "): where her attention rests today." : "";
    var ingLine = d.ingress ? "She moves into " + d.ingress.to + " " + when(d.ingress.ms, now, true) + "." : "";
    var nx = [];
    if (mi.nextFull) nx.push({ t: mi.nextFull, n: "Full Moon" });
    if (mi.nextNew) nx.push({ t: mi.nextNew, n: "New Moon" });
    nx.sort(function (a, b) { return a.t - b.t; });
    var nextLine = nx.length ? "Next: " + nx.map(function (x) { return x.n + " " + dayShort(x.t); }).join(", then ") + "." : "";
    var sunLines = [sunLine], moonLines = [litLine, houseLine, ingLine, nextLine].filter(Boolean), sunBox = "", moonBox = "";
    if (X) {
      var sunE = [X.sunSign(d.sun.sign), X.cross(d.sun.sign), X.sunHouse(d.sunHouse, HOUSE[d.sunHouse])];
      var moonE = [X.moonPhase(mi.name), X.moonSign(d.moon.sign), X.moonHouse(d.moonHouse, HOUSE[d.moonHouse])], festE = festLines(now);
      if (eso) {
        sunLines = sunE;
        moonLines = [litLine + " " + moonE[0], moonE[1], moonE[2], ingLine, nextLine].concat(festE).filter(Boolean);
      } else { sunBox = esoBox(sunE); moonBox = esoBox(moonE.concat(festE)); }
    }
    h += '<div class="ms-now">' +
      '<div class="ms-card"><h3>The Sun today</h3><p class="ms-big">' + TC.glyph(d.sun.sign) + "<span>" + d.sun.sign + '</span> <span class="hint">' + E.dm(d.sun.lon) + "</span></p>" +
      sunLines.map(function (t) { return '<p class="ms-line">' + esc(t) + "</p>"; }).join("") + sunBox + "</div>" +
      '<div class="ms-card"><h3>The Moon today</h3><p class="ms-big">' + TC.glyph(d.moon.sign) + "<span>" + d.moon.sign + '</span> <span class="hint">' + E.dm(d.moon.lon) + "</span></p>" +
      moonLines.map(function (t) { return '<p class="ms-line">' + esc(t) + "</p>"; }).join("") + moonBox + "</div></div>";

    /* today's Moon against the three lights, by sign */
    if (d.rel.length) {
      h += '<h3 class="ms-h3">The Moon today, from your own lights</h3><ul class="ms-rel">' + d.rel.map(function (r) {
        if (eso) { var q = X.relation(r.light, r.sign, d.moon.sign, r.dist); return "<li>" + TC.glyph(r.sign) + "<span><strong>" + esc(q[0]) + "</strong>" + esc(q[1]) + "</span></li>"; }
        return "<li>" + TC.glyph(r.sign) + "<span><strong>Your " + LNAME[r.light] + " in " + r.sign + "</strong> and today&rsquo;s Moon in " + d.moon.sign + " are " + esc(RELATION[r.dist]) + ".</span></li>";
      }).join("") + "</ul>";
      if (dd) {
        h += '<details class="ms-eso"><summary>Esoteric lens</summary><ul class="ms-elist">' + d.rel.map(function (r) {
          var q = X.relation(r.light, r.sign, d.moon.sign, r.dist); return "<li><strong>" + esc(q[0]) + "</strong>" + esc(q[1]) + "</li>";
        }).join("") + "</ul></details>";
      }
    }

    /* the rays your three lights touch: a count, "one way to look" (js/esoteric.js tally) */
    h += rayTally(d, eso, dd);

    /* planets touching the lights, by degree */
    h += '<h3 class="ms-h3">Touching your lights today</h3>';
    if (d.touches.length) {
      h += '<ul class="ms-touch">' + d.touches.map(function (t) {
        var key = t.body.key, special = null;
        if (t.aspect === "conjunction" && key === "sun" && t.light === "sun") special = "The Sun is back on your own Sun: your solar return, the start of a new solar year.";
        if (t.aspect === "conjunction" && key === "moon" && t.light === "moon") special = "The Moon is back on your own Moon, as she is about every four weeks: a day that tends to feel like yourself, and rawer for it.";
        var line = special || aspectLine(t.aspect, STIR[key], LIGHT[t.light]);
        if (t.body.retro) line += " It is retrograde, so it turns back over old ground.";
        var eLine = X ? X.touch(key, t.aspect, t.light, t.nat.sign, t.body.retro, special ? (key === "sun" ? "sun-sun" : "moon-moon") : null) : "";
        return '<li data-t="' + d.touches.indexOf(t) + '"><p class="ms-t"><strong>' + PNAME[key] + '</strong> <span class="ms-asp">' + t.aspect + "</span> <strong>your " + LNAME[t.light] + "</strong></p>" +
          '<p class="ms-s">' + esc(eso ? eLine : line) + "</p>" + (dd ? esoBox([eLine]) : "") +
          '<p class="hint ms-m">' + (Math.round(t.orb * 60) === 0 ? "Exact now" : dmOrb(t.orb) + " from exact, " + (t.closing ? "closing in" : "easing")) +
          " · " + PNAME[key] + " at " + E.dm(t.body.lon) + " " + t.body.sign + (t.body.retro ? " (retrograde)" : "") + ", your " + LNAME[t.light] + " at " + E.dm(t.nat.lon) + " " + t.nat.sign + ".</p></li>";
      }).join("") + "</ul>";
    } else {
      h += '<p class="ms-quiet">' + (eso ? esc(X.quiet()) : "No planet is within orb of your " + (d.missing.length ? "known lights" : "Sun, Moon or Rising") + " at this moment. A quiet sky for you, which is also a kind of weather.") + "</p>";
      if (dd) h += esoBox([X.quiet()]);
    }
    if (d.missing.length) {
      var why = !d.natal.haveTime ? "the birth time is not known" : !d.natal.full ? "the birth place is not known" : "the sign you chose differs from the one calculated";
      h += '<p class="hint ms-miss">Aspects to ' + esc(d.missing.join(" and ")) + " are left out because " + esc(why) + "." +
        (d.natal.full ? "" : " Find the chart again with those details and save it.") + "</p>";
    }

    /* the next solar return */
    if (d.sunReturn) {
      var days = Math.round((d.sunReturn - now) / 86400000);
      h += '<h3 class="ms-h3">Your solar return</h3><p class="ms-line">The Sun comes back to its birth degree ' + (d.natal.haveTime ? "" : "(give or take a day, as the birth time is not known) ") +
        "on " + esc(dayShort(d.sunReturn)) + (days <= 0 ? ", today" : days === 1 ? ", tomorrow" : ", in " + days + " days") +
        (eso ? ". " + esc(X.solar()) : ". That is a little different from the birthday on the calendar.") + "</p>" + (dd ? esoBox([X.solar()]) : "");
    }
    if (eso) h += '<p class="hint ms-miss">' + esc(X.NOTE) + "</p>";
    return h;
  }

  /* ---------- the people ---------- */
  function savedPeople() {
    try { return window.TCPeople && window.TCPeople.list ? window.TCPeople.list().sort(function (a, b) { return a.name.localeCompare(b.name); }) : []; }
    catch (e) { return []; }
  }
  function sameAs(a, b) {                        /* the same birth details, whatever name they were saved under */
    var pa = a.place, pb = b.place;
    return a.date === b.date && (a.time || "") === (b.time || "") &&
      ((!pa && !pb) || (pa && pb && Math.abs(pa.lat - pb.lat) < 1e-6 && Math.abs(pa.lon - pb.lon) < 1e-6));
  }
  function remembered() { try { return localStorage.getItem(WHO_KEY) || ""; } catch (e) { return ""; } }
  function remember(v) { try { localStorage.setItem(WHO_KEY, v); } catch (e) { /* a private window: nothing is kept */ } }
  function savedLens() { try { return localStorage.getItem(LENS_KEY) === "eso" ? "eso" : "plain"; } catch (e) { return "plain"; } }
  function keepLens(v) { try { localStorage.setItem(LENS_KEY, v); } catch (e) { /* nothing is kept */ } }

  function mount(cfg) {
    if (document.getElementById("my-sky")) return null;
    var sec = document.createElement("section");
    sec.className = "mysky"; sec.id = "my-sky"; sec.setAttribute("aria-labelledby", "ms-h");
    sec.innerHTML = '<h2 id="ms-h">My sky today</h2><div class="ms-top" data-ms-top></div><div class="ms-body" data-ms-body></div>';
    if (cfg && cfg.into) { cfg.into.appendChild(sec); sec.classList.add("mysky-home"); }
    else if (cfg && cfg.before && cfg.before.parentNode) cfg.before.parentNode.insertBefore(sec, cfg.before); else document.body.appendChild(sec);
    var top = sec.querySelector("[data-ms-top]"), body = sec.querySelector("[data-ms-body]");
    var chart = null, who = "", lastPaint = 0, token = 0, lastD = null, lens = savedLens();
    sec.setAttribute("data-lens", lens);

    function options() {
      var list = savedPeople().map(function (p) { return { id: p.id, label: p.name, person: p }; });
      if (chart && !list.some(function (o) { return sameAs(o.person, chart); })) list.unshift({ id: "chart", label: (chart.name ? chart.name + " (this chart)" : "This chart"), person: chart });
      return list;
    }
    function current(list) {
      var f = list.filter(function (o) { return o.id === who; })[0];
      return f || list[0] || null;
    }

    function paintTop(list) {
      if (!list.length) {
        top.innerHTML = cfg && cfg.empty ? cfg.empty : '<p class="hint">Find your chart below, or open someone from Saved people, and today&rsquo;s sky appears here laid over your Sun, Moon and Rising. It is worked out on this device and nothing is uploaded.</p>';
        body.innerHTML = "";
        return;
      }
      var cur = current(list), h = '<p class="ms-lede">' + esc(lens === "eso" ? LEDE_ESO : LEDE_PLAIN) + '</p><div class="ms-who">';
      if (list.length > 1) {
        h += '<label>Whose sky <select data-ms-who>' + list.map(function (o) {
          return '<option value="' + esc(o.id) + '"' + (o === cur ? " selected" : "") + ">" + esc(o.label) + "</option>";
        }).join("") + "</select></label>";
      } else {
        h += '<p class="ms-one">For <strong>' + esc(cur.label) + "</strong></p>";
      }
      h += '<button type="button" class="act-btn ms-refresh" data-ms-refresh>Update now</button>' +
        (cfg && cfg.onClock ? '<button type="button" class="act-btn ms-clockb" data-ms-clock title="Open the Sun and Moon clock above at the moment and place of this birth">See this birth on the clock</button>' : "") + "</div>";
      h += '<div class="ms-lens" role="group" aria-label="Reading voice"><span class="ms-lens-l">Read it</span>' +
        [["plain", "Exoteric"], ["eso", "Esoteric"]].map(function (k) {
          return '<button type="button" class="ms-lens-b" data-ms-lens="' + k[0] + '" aria-pressed="' + (lens === k[0]) + '">' + k[1] + "</button>";
        }).join("") + '</div><p class="hint ms-lens-h">' + esc(LENS_HINT) + ' <a href="https://www.lucistrust.org/" target="_blank" rel="noopener">Lucis Trust</a></p>';
      top.innerHTML = h;
    }

    function paintBody(list) {
      var cur = current(list);
      if (!cur) return;
      var mine = ++token;
      body.setAttribute("aria-busy", "true");
      compute(cur.person, Date.now()).then(function (d) {
        if (mine !== token) return;
        lastD = d; body.innerHTML = paint(d, lens); lastPaint = d.now; body.removeAttribute("aria-busy");
      }).catch(function (e) {
        if (mine !== token) return;
        body.removeAttribute("aria-busy");
        body.innerHTML = '<p class="f-warn">' + (e && e.message === "date" ? "This person&rsquo;s birth date could not be read." :
          "Today&rsquo;s sky could not be worked out here. Check that this browser knows the time zone of the birth place, or find the chart again.") + "</p>";
      });
    }

    function render(all) {
      var list = options();
      if (all !== false) paintTop(list);
      if (list.length) paintBody(list); else body.innerHTML = "";
    }

    top.addEventListener("change", function (ev) {
      if (!ev.target.matches || !ev.target.matches("[data-ms-who]")) return;
      who = ev.target.value; if (who !== "chart") remember(who);
      render(false);
    });
    function lightUp(n) {                          /* point at a touch in the list and its line in the picture shines, the others dim */
      var lines = body.querySelectorAll(".msw > .msw-ch"), items = body.querySelectorAll(".ms-touch li"), i;
      for (i = 0; i < lines.length; i++) { lines[i].classList.toggle("on", n !== null && lines[i].getAttribute("data-t") === n); lines[i].classList.toggle("dim", n !== null && lines[i].getAttribute("data-t") !== n); }
      for (i = 0; i < items.length; i++) items[i].classList.toggle("on", n !== null && items[i].getAttribute("data-t") === n);
    }
    body.addEventListener("mouseover", function (ev) {
      var li = ev.target.closest && ev.target.closest(".ms-touch li"), ch = ev.target.closest && ev.target.closest(".msw > .msw-ch");
      lightUp(li ? li.getAttribute("data-t") : ch ? ch.getAttribute("data-t") : null);
    });
    body.addEventListener("mouseleave", function () { lightUp(null); });
    body.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-ms-save]");
      if (!b) return;
      var kind = b.getAttribute("data-ms-save");
      function say(t) { var n = body.querySelector(".ms-save-note"); if (n) n.textContent = t; }
      function lock(on) { Array.prototype.forEach.call(body.querySelectorAll("[data-ms-save]"), function (x) { x.disabled = on; }); }
      lock(true); say("Making the picture…");
      (window.TCSave ? Promise.resolve() : loadScript("js/skysave.js")).then(function () { return window.TCSave.sky(kind, sec); })
        .then(function () { say("Saved as a picture. The birth date, time and place are not written on it."); })
        .catch(function () { say("The picture could not be made in this browser."); })
        .then(function () { lock(false); });
    });
    top.addEventListener("click", function (ev) {
      var lb = ev.target.closest && ev.target.closest("[data-ms-lens]");
      if (lb) {                                    /* Plain | Esoteric: repaint from the numbers already worked out */
        var to = lb.getAttribute("data-ms-lens");
        if (to !== lens) {
          lens = to; keepLens(to); sec.setAttribute("data-lens", to);
          paintTop(options());
          if (lastD) body.innerHTML = paint(lastD, lens);
        }
        return;
      }
      if (ev.target.closest("[data-ms-refresh]")) { render(false); return; }
      if (ev.target.closest("[data-ms-clock]") && cfg && cfg.onClock) { var cc = current(options()); if (cc) cfg.onClock(cc.person); }
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && lastPaint && Date.now() - lastPaint > 10 * 60000) render(false);
    });
    if (window.TCPeople && window.TCPeople.onChange) window.TCPeople.onChange(function () { render(true); });

    who = remembered();
    render(true);

    return {
      setChart: function (p) {
        if (!p || !p.date) return;
        if (chart && JSON.stringify(chart) === JSON.stringify(p)) return;
        chart = p;
        var match = savedPeople().filter(function (q) { return sameAs(q, p); })[0];
        who = match ? match.id : "chart";
        render(true);
      },
      refresh: function () { render(false); }
    };
  }

  window.TCMySky = { mount: mount, compute: compute };
})();
