/* The Sun and Moon clock: the Earth seen from above the North Pole, with a 24-hour dial round it.

   window.TCSunclock.mount(element)        (needs window.Astronomy, TCAstro, TCEphem and TC_TZPLACE; js/chartwheel.js is loaded here when the zodiac ring is switched on)

   What is drawn (one 1000-unit square, centre 0,0, outer radius 500):
     the Earth     azimuthal equidistant map round the North Pole down to 60 degrees south, painted from img/earth-blue-marble-full.webp (the whole globe; the round view
                   uses its top 150 degrees, the flat view all of it). The map is turned so that the middle meridian of the pin's time zone points straight down and east lies to
                   the right; the dial then reads the clock time of that zone, 12 at the bottom, 24 at the top, the hours running clockwise.
     the night     shaded from the true height of the Sun above every point (soft twilight bands if wished), lightened a little where the Moon is up.
     the Sun, the Moon   over the points of the Earth where they are at the zenith; the Moon is lit as she really is, her bright side turned to the Sun.
     the hands     hour (gold, as on the Sunclock picture), minute (ice blue) and a straight red second hand.
     the flat view (Flat, above the clock) shows the same Earth, night, Sun, Moon and pin on an ordinary world map centred on the zone's middle meridian, the dial opened
                   out into a ruler along the top and the three hands on a small clock in the corner.
     the rings     (optional) the zodiac, the houses of the pin and the planets, round a smaller map, as on the celestial clock of the RoTao page.
     sky at a birth    the Find page and Saved people open this clock paused at the moment and place of a birth (the home page address carries it: #birth=...); a notice above the clock says so and brings the reader back.
     full screen       the Full screen button (beside Round, Flat and Oval) fills the screen with the clock and the time, keeps the screen on (window.TCWake, js/theme.js) and has Dim and Close.
   eclipses          Previous / Next eclipse jump the clock to the greatest eclipse of the next or the last solar or lunar eclipse (astronomy-engine finds them). The Moon's shadow is worked out from the true positions of the Sun and the Moon,
                     point by point, and shaded on every view (the dark core where the Sun is covered completely), the gold line is the track of the central shadow, a ringed mark is its centre now, and in a lunar eclipse the Earth's shadow
                     falls across the Moon. A slider walks through the eclipse; the card says what it looks like from the pin.
   planetary hours   the ruler of the day, the planet of the hour now and the 24 hours of the day under the clock, and (optional, round view) a ring of them round the dial.
   Dawn, sunrise, true noon, sunset, dusk, daylight and the Moon's rise and set are worked out for the pin (astronomy-engine). Nothing is sent anywhere. */
(function () {
  "use strict";

  var RAD = Math.PI / 180, DEG = 180 / Math.PI, NS = "http://www.w3.org/2000/svg";
  var COLAT = 150;                                   // degrees from the pole to the rim of the map: down to 60 degrees south
  var SUN_ECL = 0.5;                                 // the Sun's own picture is dimmed during a solar eclipse, or its glow would hide the Moon's shadow beneath it
  var AU_KM = 149597870.7, RE_KM = 6371, RS_KM = 695700, RMN_KM = 1737.4;          // an astronomical unit, the radii of the Earth, the Sun and the Moon
  var A = window.Astronomy, E = window.TCEphem, Astro = window.TCAstro, TZP = window.TC_TZPLACE || {}, GL = window.TC_GLYPHS || {};
  var reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  var ELCOL = ["#ff6b6b", "#46d37a", "#f2e24a", "#7ab0ff"];       // fire, earth, air, water: the colours of the signs on the My sky wheel
  var LIL = "177,188,217";                                          // the pale lilac of its ring lines
  var SG_FILL = 0.55, SG_SCALE = 0.52;                                // the signs: see-through colour inside, a strong line round it
  var BODIES = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto", "chiron", "node"];
  var NAMES = { sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptune", pluto: "Pluto", chiron: "Chiron", node: "True Node" };
  var SPEEDS = [[1, "Real time"], [60, "1 hour per minute"], [600, "10 hours per minute"], [3600, "1 hour per second"], [21600, "6 hours per second"], [86400, "1 day per second"]];
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var PH_CH = ["saturn", "jupiter", "mars", "sun", "venus", "mercury", "moon"];                      // the old order of the planets, slowest first
  var PH_RULER = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"];                    // the planet each weekday (Sunday first) is named for
  var PH_DAYNAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var PH_COL = { sun: "#ffb627", moon: "#dfe7f2", mars: "#ff6454", mercury: "#b794ff", jupiter: "#46cdbd", venus: "#ff8cc6", saturn: "#c8a46a" };
  var PH_USE = { sun: "leadership, health and being seen", moon: "home, rest and family", mars: "effort, courage and hard work", mercury: "letters, errands, study and trade", jupiter: "counsel, growth and generosity", venus: "friendship, beauty and pleasure", saturn: "patience, structure and finishing what is old" };
  var COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  var GREENWICH = { name: "Greenwich, GB", lat: 51.48, lon: 0, tz: "Europe/London" };
  var SERIF = "Literata, Georgia, 'Times New Roman', serif", SANS = "Arial, Helvetica, 'Liberation Sans', sans-serif";

  function norm(d) { d = d % 360; return d < 0 ? d + 360 : d; }
  function wrap180(d) { return norm(d + 180) - 180; }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function f2(n) { return (Math.round(n * 100) / 100).toString(); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* private window */ } return null; }
  function pol(r, a) { return [r * Math.sin(a * RAD), r * Math.cos(a * RAD)]; }          // a: degrees from straight DOWN, east (to the right) positive
  function P(r, a) { var p = pol(r, a); return f2(p[0]) + " " + f2(p[1]); }
  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function latText(v) { return Math.abs(v).toFixed(1) + "°" + (v >= 0 ? "N" : "S"); }
  function lonText(v) { v = wrap180(v); return Math.abs(v).toFixed(1) + "°" + (v >= 0 ? "E" : "W"); }
  function signText(lon) { var s = E.split(lon); return s.deg + "°" + two(s.min) + "′ " + s.sign; }
  function gmt(sec) { var s = sec < 0 ? "-" : "+", a = Math.abs(Math.round(sec / 60)); return "GMT" + s + two(Math.floor(a / 60)) + ":" + two(a % 60); }
  function hm(ms, offH) { var d = new Date(ms + offH * 3600000); return d.getUTCHours() + ":" + two(d.getUTCMinutes()); }
  function dur(ms) { var m = Math.round(ms / 60000); return Math.floor(m / 60) + ":" + two(m % 60); }

  /* ================================================================= small noise, for the painted Sun and Moon */
  function hash2(ix, iy, s) { var h = (ix * 374761393 + iy * 668265263 + s * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function vn2(x, y, s) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm2(x, y, s, o) { var t = 0, a = 0.5, f = 1, i; for (i = 0; i < o; i++) { t += a * vn2(x * f, y * f, s + i * 17); f *= 2.03; a *= 0.5; } return t; }
  function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ================================================================= the Sun: a smooth ball with a soft glow at its edge (no rays, no spikes) */
  var SUN_DISC = 40, SUN_HALF = 96;                           // units on the 1000-unit stage: disc radius, half-size of the disc sprite
  function paintSunDisc(cv) {
    var n = cv.width, c = n / 2, Rd = c * SUN_DISC / SUN_HALF, ctx = cv.getContext("2d"), img = ctx.createImageData(n, n), d = img.data, x, y;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      var dx = x + 0.5 - c, dy = y + 0.5 - c, rho = Math.sqrt(dx * dx + dy * dy) / Rd, o = (y * n + x) * 4, rr, gg, bb, al;
      if (rho <= 1.0) {
        /* a smooth ball: hot yellow-white in the middle, gold, then a soft amber-orange towards the edge, with a gentle brightening towards the upper left that gives it roundness; no grain */
        var mu = Math.sqrt(Math.max(0, 1 - rho * rho)), t = 1 - mu, tt = Math.pow(t, 1.25);
        var hx = dx / Rd + 0.2, hy = dy / Rd + 0.22, hl = Math.exp(-(hx * hx + hy * hy) * 2.6);
        rr = 255; gg = 245 - 92 * tt; bb = 196 - 150 * tt;
        gg += 10 * hl; bb += 34 * hl * (1 - tt);
        var fl = 0.985 + 0.015 * mu;
        rr = Math.min(255, rr * fl); gg = Math.max(0, Math.min(255, gg * fl)); bb = Math.max(0, Math.min(255, bb * fl));
        al = 255;
      } else {                                                // the soft glowing edge of the Sun
        /* the glow starts in exactly the colour of the ball's rim, so there is no ring between the two */
        var e = rho - 1, q = (0.5 * Math.exp(-e * 9) + 0.36 * Math.exp(-e * 3.2)) * Math.max(0, 1 - e / 1.5);
        rr = 255; gg = 153 + 60 * Math.min(1, e * 1.6); bb = 46 + 60 * Math.min(1, e * 1.6); al = q * 255;
      }
      d[o] = rr; d[o + 1] = gg; d[o + 2] = bb; d[o + 3] = al;
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ================================================================= the Moon: grey highlands, dark seas in their real places, craters, and a sphere lit from the Sun's side */
  var MOON_R = 24, MOON_HALF = 58, MOON_PX = 256;
  var MARIA = [                                                // [x, y (north up), rx, ry, depth]: after the Moon as the eye sees it from the north
    [-0.30, 0.46, 0.30, 0.2, 0.55], [0.12, 0.52, 0.17, 0.12, 0.5], [0.34, 0.17, 0.25, 0.2, 0.52], [0.7, 0.32, 0.12, 0.09, 0.55],
    [0.58, -0.1, 0.17, 0.2, 0.42], [-0.68, 0.06, 0.28, 0.46, 0.4], [-0.18, -0.36, 0.23, 0.17, 0.42], [-0.5, -0.4, 0.13, 0.12, 0.5],
    [0.02, 0.86, 0.3, 0.07, 0.32], [-0.08, 0.1, 0.09, 0.1, 0.28], [0.35, -0.38, 0.12, 0.08, 0.3]
  ];
  var moonSprite = null;
  function moonInit() {
    if (moonSprite) return moonSprite;
    var m = Math.round(MOON_R / MOON_HALF * MOON_PX / 2) * 2, c = m / 2, alb = new Float32Array(m * m), nx = new Float32Array(m * m), ny = new Float32Array(m * m), nz = new Float32Array(m * m), ins = new Float32Array(m * m);
    var rr = rnd(2026), cr = [], i, x, y;
    for (i = 0; i < 150; i++) { var q = Math.pow(rr(), 2.3); cr.push([(rr() * 2 - 1) * 0.95, (rr() * 2 - 1) * 0.95, 0.018 + 0.09 * q, 0.5 + 0.5 * rr()]); }
    var BRIGHT = [[-0.12, -0.78, 0.05, 1.0], [-0.30, 0.08, 0.035, 0.9], [-0.53, 0.18, 0.03, 0.8], [-0.46, 0.42, 0.025, 0.9], [0.5, 0.18, 0.022, 0.6]];
    for (y = 0; y < m; y++) for (x = 0; x < m; x++) {
      var u = (x + 0.5 - c) / c, v = (y + 0.5 - c) / c, rho = Math.sqrt(u * u + v * v), k = y * m + x;
      ins[k] = Math.max(0, Math.min(1, (1 - rho) * c + 0.5));
      if (rho >= 1.02) continue;
      var z = Math.sqrt(Math.max(0, 1 - rho * rho)); nx[k] = u; ny[k] = v; nz[k] = z;
      var a = 0.70 + 0.24 * (fbm2(u * 5 + 2, v * 5 + 7, 3, 4) - 0.5) + 0.07 * (fbm2(u * 22 + 9, v * 22 + 1, 9, 2) - 0.5), j;
      var yy = -v;                                             // north up
      for (j = 0; j < MARIA.length; j++) {
        var M = MARIA[j], ex = (u - M[0]) / M[2], ey = (yy - M[1]) / M[3], e = Math.sqrt(ex * ex + ey * ey) + (fbm2(u * 9 + j * 3, yy * 9, 21, 3) - 0.5) * 0.45;
        a *= 1 - M[4] * smooth(1.0, 0.62, e);
      }
      for (j = 0; j < cr.length; j++) {
        var C = cr[j], cx = u - C[0], cy = v - C[1], dd = Math.sqrt(cx * cx + cy * cy) / C[2];
        if (dd < 1.5) a += (dd < 1 ? -0.07 * C[3] * (1 - dd * dd) : 0) + 0.10 * C[3] * Math.exp(-Math.pow((dd - 1.08) / 0.2, 2));
      }
      for (j = 0; j < BRIGHT.length; j++) { var B = BRIGHT[j], bx = u - B[0], by = yy - B[1], bd = Math.sqrt(bx * bx + by * by); a += 0.35 * B[3] * Math.exp(-Math.pow(bd / B[2], 2)); }
      var ang = Math.atan2(yy + 0.78, u + 0.12), rd = Math.sqrt((u + 0.12) * (u + 0.12) + (yy + 0.78) * (yy + 0.78));       // the rays of Tycho
      a += 0.12 * Math.max(0, Math.pow(Math.abs(Math.sin(ang * 6.5 + 1.1)), 22)) * Math.exp(-rd * 1.6) * (rd > 0.05 ? 1 : 0);
      alb[k] = Math.max(0.08, Math.min(1.1, a));
    }
    moonSprite = { m: m, c: c, alb: alb, nx: nx, ny: ny, nz: nz, ins: ins };
    return moonSprite;
  }
  /* i: the phase angle (0 at the Full Moon, 180 at the New), chi: the direction of the Sun on the screen, radians (x to the right, y down) */
  function paintMoon(cv, iDeg, chi, lec) {
    var S = moonInit(), m = S.m, ctx = cv.getContext("2d"), n = cv.width, off = (n - m) / 2, img = ctx.createImageData(m, m), d = img.data;
    var si = Math.sin(iDeg * RAD), lx = si * Math.cos(chi), ly = si * Math.sin(chi), lz = Math.cos(iDeg * RAD), k;
    for (k = 0; k < m * m; k++) {
      var al = S.ins[k], o = k * 4;
      if (al <= 0) continue;
      var lam = S.nx[k] * lx + S.ny[k] * ly + S.nz[k] * lz, lit = smooth(-0.04, 0.42, lam), I = S.alb[k] * (0.05 + 0.98 * lit) * (0.9 + 0.1 * S.nz[k]);
      d[o] = Math.min(255, 236 * I + 7); d[o + 1] = Math.min(255, 232 * I + 10); d[o + 2] = Math.min(255, 224 * I + 18); d[o + 3] = al * 255;
    }
    ctx.clearRect(0, 0, n, n); ctx.putImageData(img, off, off);
    if (lec) {                                                 // a lunar eclipse: the Earth's faint outer shadow, then its dark inner shadow (copper-red at its heart), drawn only over the disc
      var rr = S.c, cx = lec.x * rr, cy = lec.y * rr, ru = lec.ru * rr, rp = lec.rp * rr, gr;
      ctx.save(); ctx.globalCompositeOperation = "source-atop"; ctx.translate(n / 2, n / 2);
      gr = ctx.createRadialGradient(cx, cy, ru * 0.92, cx, cy, rp); gr.addColorStop(0, "rgba(40,20,12,0.5)"); gr.addColorStop(1, "rgba(40,20,12,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, rp, 0, 6.2832); ctx.fill();
      if (lec.mag > 0) {
        gr = ctx.createRadialGradient(cx, cy, ru * 0.62, cx, cy, ru * 1.04); gr.addColorStop(0, "rgba(120,28,9,0.86)"); gr.addColorStop(0.78, "rgba(106,22,7,0.84)"); gr.addColorStop(1, "rgba(80,14,4,0.1)");
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, ru * 1.04, 0, 6.2832); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ================================================================= the sky at one instant */
  function sky(ms) {
    var d = new Date(ms), t = A.MakeTime(d), gast = A.SiderealTime(d) * 15, rot = A.Rotation_EQJ_EQD(t);
    function sub(vec) { var q = A.EquatorFromVector(A.RotateVector(rot, vec)); return { lat: q.dec, lon: wrap180(q.ra * 15 - gast) }; }
    var sv = A.GeoVector(A.Body.Sun, d, true), mv = A.GeoMoon(d), sun = sub(sv), moon = sub(mv);
    return { ms: ms, sun: sun, moon: moon, sunLon: E.lonOf("sun", ms), moonLon: E.lonOf("moon", ms), sunKm: sv.Length() * AU_KM, moonKm: mv.Length() * AU_KM };
  }
  function altAz(lat, lon, sub) {                              // height and compass bearing of a body over a place
    var H = (lon - sub.lon) * RAD, p = lat * RAD, dl = sub.lat * RAD;
    var alt = Math.asin(Math.sin(p) * Math.sin(dl) + Math.cos(p) * Math.cos(dl) * Math.cos(H)) * DEG;
    var az = norm(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(dl) * Math.cos(p)) * DEG + 180);
    return { alt: alt, az: az };
  }

  /* ================================================================= eclipses
     The Moon's shadow on the Earth: with the Sun S and the Moon M as vectors from the middle of the Earth (km, turned to the frame of the map), the axis of the shadow is the line through M in the direction u = (M - S) / |M - S|.
     For any point of the Earth the Sun and the Moon are seen at their true sizes and the share of the Sun's disc the Moon's disc covers is worked out (two circles on the sky); only points near the axis are looked at.
     The Earth's shadow on the Moon: the Moon's distance from the middle of the shadow is set against the size of the shadow at the Moon (the umbra and the penumbra). */
  var EC_COS = Math.cos(1.9 * RAD), EC_R2 = 4300 * 4300;
  function efVec(lat, lon, km) { var cl = Math.cos(lat * RAD); return [km * cl * Math.cos(lon * RAD), km * cl * Math.sin(lon * RAD), km * Math.sin(lat * RAD)]; }
  function ecAt(sk, lon0) {                                    // the Moon's shadow at this instant (points measured from the meridian lon0), or null when the Sun and the Moon are far apart
    var s = sk.sun, m = sk.moon;
    if (Math.sin(s.lat * RAD) * Math.sin(m.lat * RAD) + Math.cos(s.lat * RAD) * Math.cos(m.lat * RAD) * Math.cos((s.lon - m.lon) * RAD) < EC_COS) return null;
    var S = efVec(s.lat, s.lon - lon0, sk.sunKm), M = efVec(m.lat, m.lon - lon0, sk.moonKm);
    var ux = M[0] - S[0], uy = M[1] - S[1], uz = M[2] - S[2], D = Math.sqrt(ux * ux + uy * uy + uz * uz);
    ux /= D; uy /= D; uz /= D;
    var b = M[0] * ux + M[1] * uy + M[2] * uz, c = [M[0] - b * ux, M[1] - b * uy, M[2] - b * uz], g2 = c[0] * c[0] + c[1] * c[1] + c[2] * c[2], hit = null;
    if (g2 < RE_KM * RE_KM) {                                  // the axis meets the Earth: where, and how wide the dark core is there (negative: the Moon is too small to cover the Sun)
      var t = -b - Math.sqrt(RE_KM * RE_KM - g2), px = M[0] + t * ux, py = M[1] + t * uy, pz = M[2] + t * uz;
      hit = { lat: Math.asin(Math.max(-1, Math.min(1, pz / RE_KM))) * DEG, lon: wrap180(Math.atan2(py, px) * DEG + lon0), rU: RMN_KM - t * (RS_KM - RMN_KM) / D };
    }
    return { S: S, M: M, u: [ux, uy, uz], c: c, g: Math.sqrt(g2), hit: hit, key: sk.moon.lat.toFixed(2) + "," + sk.moon.lon.toFixed(2) };
  }
  function ecObs(ec, sp, cp, cl, sl) {                         // the share (0 to 1) of the Sun's disc covered by the Moon, seen from the point of the Earth with sine of latitude sp, cosine cp and cosine and sine of longitude cl, sl
    var px = cp * cl, py = cp * sl, pz = sp, u = ec.u, dp = px * u[0] + py * u[1] + pz * u[2];
    var qx = RE_KM * (px - dp * u[0]) - ec.c[0], qy = RE_KM * (py - dp * u[1]) - ec.c[1], qz = RE_KM * (pz - dp * u[2]) - ec.c[2];
    if (qx * qx + qy * qy + qz * qz > EC_R2) return 0;         // too far from the axis to see anything
    var X = RE_KM * px, Y = RE_KM * py, Z = RE_KM * pz;
    var sx = ec.S[0] - X, sy = ec.S[1] - Y, sz = ec.S[2] - Z, rs = Math.sqrt(sx * sx + sy * sy + sz * sz);
    if ((px * sx + py * sy + pz * sz) / rs < -0.012) return 0;  // the Sun is below the horizon
    var mx = ec.M[0] - X, my = ec.M[1] - Y, mz = ec.M[2] - Z, rm = Math.sqrt(mx * mx + my * my + mz * mz);
    var as = RS_KM / rs, am = RMN_KM / rm, cd = (sx * mx + sy * my + sz * mz) / (rs * rm), d = cd >= 1 ? 0 : Math.acos(cd);
    if (d >= as + am) return 0;
    if (d <= Math.abs(as - am)) return am >= as ? 1 : am * am / (as * as);
    var a2 = as * as, b2 = am * am;
    return Math.min(1, (a2 * Math.acos((d * d + a2 - b2) / (2 * d * as)) + b2 * Math.acos((d * d + b2 - a2) / (2 * d * am)) - 0.5 * Math.sqrt((-d + as + am) * (d + as - am) * (d - as + am) * (d + as + am))) / (Math.PI * a2));
  }
  function ecAlpha(o) { return o >= 0.995 ? 240 : Math.round(255 * 0.74 * Math.pow(o, 0.5)); }    // how dark the ground is where a share o of the Sun is covered
  function lunarEc(sk) {                                       // the Earth's shadow on the Moon: where it lies on the Moon's disc (in Moon radii), how big it is, and how deep the Moon is in it (umbral magnitude, penumbral magnitude)
    var s = sk.sun, m = sk.moon, cd = Math.sin(s.lat * RAD) * Math.sin(m.lat * RAD) + Math.cos(s.lat * RAD) * Math.cos(m.lat * RAD) * Math.cos((s.lon - m.lon) * RAD);
    if (cd > -EC_COS) return null;
    var th = Math.acos(Math.max(-1, Math.min(1, -cd))), dm = sk.moonKm, ds = sk.sunKm;
    var pm = Math.asin(RE_KM / dm), ps = Math.asin(RE_KM / ds), ss = Math.asin(RS_KM / ds), sm = Math.asin(RMN_KM / dm);
    var ru = (pm + ps - ss) * 1.02, rp = (pm + ps + ss) * 1.02, pmag = (rp + sm - th) / (2 * sm);       // 1.02: the Earth's air makes its shadow a little wider
    if (pmag <= 0) return null;
    var dl = wrap180(sk.moonLon - sk.sunLon - 180) * RAD, db = A.EclipticGeoMoon(new Date(sk.ms)).lat * RAD;
    return { x: dl / sm, y: db / sm, ru: ru / sm, rp: rp / sm, mag: (ru + sm - th) / (2 * sm), pmag: pmag, key: Math.round(dl / sm * 30) + "," + Math.round(db / sm * 30) };
  }
  function ecTrackEls(parent, w1, w2) {                        // the gold track of the central shadow, on a dark underline
    var g = el("g", { "class": "sc-ect" }, parent);
    return { g: g, base: el("path", { fill: "none", stroke: "rgba(0,0,0,0.6)", "stroke-width": w1, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), line: el("path", { fill: "none", stroke: "#ffd23f", "stroke-width": w2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) };
  }
  function ecPathD(segs, proj, brk) {
    var d = "";
    segs.forEach(function (seg) {
      var prev = null;
      seg.forEach(function (pt) {
        var p = proj(pt[0], pt[1]);
        if (!p) { prev = null; return; }
        d += (prev && !brk(prev, p) ? "L" : "M") + f2(p[0]) + " " + f2(p[1]); prev = p;
      });
    });
    return d;
  }
  var EC_KIND = { total: "Total", annular: "Annular", partial: "Partial", penumbral: "Penumbral" };
  function ecName(e) { return (EC_KIND[e.kind] || e.kind) + " " + e.body + " eclipse"; }
  function ecMake(body, e) {
    var r = { body: body, kind: e.kind, peak: e.peak.date.getTime(), obsc: e.obscuration };
    if (body === "solar") { r.lat = e.latitude; r.lon = e.longitude; r.dist = e.distance; r.win = 200; }
    else { r.sdPen = e.sd_penum; r.sdPart = e.sd_partial; r.sdTot = e.sd_total; r.win = Math.ceil(e.sd_penum) + 12; }
    r.id = body + r.peak; return r;
  }
  function ecFrom(ms, dir, body) {                             // the next (dir 1) or the previous (dir -1) eclipse of a kind whose greatest moment lies beyond ms; null if none is found
    var DAY_MS = 86400000, lim = 90000, e, prev = null, guard = 0, nxt = function (x) { return body === "solar" ? A.NextGlobalSolarEclipse(x.peak) : A.NextLunarEclipse(x.peak); };
    try {
      if (dir > 0) {
        e = body === "solar" ? A.SearchGlobalSolarEclipse(new Date(ms - 2 * DAY_MS)) : A.SearchLunarEclipse(new Date(ms - 2 * DAY_MS));
        while (e && e.peak.date.getTime() <= ms + lim && guard++ < 8) e = nxt(e);
        return e ? ecMake(body, e) : null;
      }
      e = body === "solar" ? A.SearchGlobalSolarEclipse(new Date(ms - 420 * DAY_MS)) : A.SearchLunarEclipse(new Date(ms - 420 * DAY_MS));
      while (e && e.peak.date.getTime() < ms - lim && guard++ < 14) { prev = e; e = nxt(e); }
      return prev ? ecMake(body, prev) : null;
    } catch (err) { return null; }
  }
  function ecNear(ms, dir) { var a = ecFrom(ms, dir, "solar"), b = ecFrom(ms, dir, "lunar"); return !a ? b : !b ? a : (dir > 0 ? (a.peak <= b.peak ? a : b) : (a.peak >= b.peak ? a : b)); }

  /* ================================================================= the night (a small canvas, smoothed by the browser) */
  var NB = 480, shade = null;
  function shadeInit() {
    if (shade) return shade;
    var n = NB * NB, sphi = new Float32Array(n), cphi = new Float32Array(n), slam = new Float32Array(n), clam = new Float32Array(n), inside = new Uint8Array(n), j, i;
    for (j = 0; j < NB; j++) for (i = 0; i < NB; i++) {
      var u = (i + 0.5) / NB * 2 - 1, v = (j + 0.5) / NB * 2 - 1, r = Math.sqrt(u * u + v * v), k = j * NB + i;
      if (r > 1.004) continue;
      var lat = (90 - COLAT * Math.min(1, r)) * RAD, lon = Math.atan2(u, v);
      inside[k] = 1; sphi[k] = Math.sin(lat); cphi[k] = Math.cos(lat); slam[k] = Math.sin(lon); clam[k] = Math.cos(lon);
    }
    var soft = new Uint8Array(1024), bands = new Uint8Array(1024);
    for (var m = 0; m < 1024; m++) {
      var s = -m / 1023, h = Math.asin(Math.max(-1, s)) * DEG;             // the Sun's height, 0 to -90 degrees
      soft[m] = Math.round(255 * 0.58 * smooth(0, 1.3, -h));                // one clean shade with a sharp edge, as on the Sunclock picture
      var al;                                                              // civil, nautical and astronomical twilight, each a little darker
      if (h > -6) al = 0.30 * smooth(0, 6, -h); else if (h > -12) al = 0.30 + 0.24 * smooth(6, 12, -h); else if (h > -18) al = 0.54 + 0.15 * smooth(12, 18, -h); else al = 0.69;
      bands[m] = Math.round(255 * al);
    }
    shade = { sphi: sphi, cphi: cphi, slam: slam, clam: clam, inside: inside, soft: soft, bands: bands, img: null };
    return shade;
  }
  function drawShade(cv, sun, moon, illum, twi, ec) {
    var S = shadeInit(), ctx = cv.getContext("2d");
    if (!S.img) S.img = ctx.createImageData(NB, NB);
    var data = S.img.data, sd = Math.sin(sun.lat * RAD), cd = Math.cos(sun.lat * RAD), cl = Math.cos(sun.lon * RAD), sl = Math.sin(sun.lon * RAD), n = NB * NB, k;
    var md = Math.sin(moon.lat * RAD), mc = Math.cos(moon.lat * RAD), mcl = Math.cos(moon.lon * RAD), msl = Math.sin(moon.lon * RAD), lut = twi ? S.bands : S.soft, mk = 0.5 * illum;
    for (k = 0; k < n; k++) {
      var o = k * 4;
      if (!S.inside[k]) { data[o + 3] = 0; continue; }
      var alt = S.sphi[k] * sd + S.cphi[k] * cd * (S.clam[k] * cl + S.slam[k] * sl);
      if (alt >= 0) {
        if (ec) { var eo = ecObs(ec, S.sphi[k], S.cphi[k], S.clam[k], S.slam[k]); if (eo > 0.004) { data[o] = 0; data[o + 1] = 0; data[o + 2] = 0; data[o + 3] = ecAlpha(eo); continue; } }
        data[o + 3] = 0; continue;
      }
      var a = lut[(-alt * 1023) | 0], ma = S.sphi[k] * md + S.cphi[k] * mc * (S.clam[k] * mcl + S.slam[k] * msl), ml = ma > 0 ? mk * Math.pow(ma, 0.7) : 0;
      data[o] = 2 + 46 * ml; data[o + 1] = 7 + 66 * ml; data[o + 2] = 24 + 100 * ml; data[o + 3] = a * (1 - 0.8 * ml);
    }
    ctx.putImageData(S.img, 0, 0);
  }

  /* the same night on the flat map: one value for every half degree, the map centred on the longitude lcDeg */
  var NBW = 720, NBH = 360, shadeF = null;
  function drawShadeFlat(cv, lcDeg, sun, moon, illum, twi, ec) {
    var S = shadeInit(), ctx = cv.getContext("2d"), i, j;
    if (!shadeF) {
      shadeF = { img: ctx.createImageData(NBW, NBH), sp: new Float32Array(NBH), cp: new Float32Array(NBH), sl: new Float32Array(NBW), cl: new Float32Array(NBW), lc: null };
      for (j = 0; j < NBH; j++) { var la = (90 - (j + 0.5) / NBH * 180) * RAD; shadeF.sp[j] = Math.sin(la); shadeF.cp[j] = Math.cos(la); }
    }
    var F = shadeF;
    if (F.lc !== lcDeg) { F.lc = lcDeg; for (i = 0; i < NBW; i++) { var lo = (lcDeg - 180 + (i + 0.5) / NBW * 360) * RAD; F.sl[i] = Math.sin(lo); F.cl[i] = Math.cos(lo); } }
    var data = F.img.data, sd = Math.sin(sun.lat * RAD), cd = Math.cos(sun.lat * RAD), cl = Math.cos(sun.lon * RAD), sl = Math.sin(sun.lon * RAD);
    var md = Math.sin(moon.lat * RAD), mc = Math.cos(moon.lat * RAD), mcl = Math.cos(moon.lon * RAD), msl = Math.sin(moon.lon * RAD), lut = twi ? S.bands : S.soft, mk = 0.5 * illum;
    for (j = 0; j < NBH; j++) {
      var sp = F.sp[j], cp = F.cp[j];
      for (i = 0; i < NBW; i++) {
        var o = (j * NBW + i) * 4, alt = sp * sd + cp * cd * (F.cl[i] * cl + F.sl[i] * sl);
        if (alt >= 0) {
          if (ec) { var eo = ecObs(ec, sp, cp, F.cl[i], F.sl[i]); if (eo > 0.004) { data[o] = 0; data[o + 1] = 0; data[o + 2] = 0; data[o + 3] = ecAlpha(eo); continue; } }
          data[o + 3] = 0; continue;
        }
        var a = lut[(-alt * 1023) | 0], ma = sp * md + cp * mc * (F.cl[i] * mcl + F.sl[i] * msl), ml = ma > 0 ? mk * Math.pow(ma, 0.7) : 0;
        data[o] = 2 + 46 * ml; data[o + 1] = 7 + 66 * ml; data[o + 2] = 24 + 100 * ml; data[o + 3] = a * (1 - 0.8 * ml);
      }
    }
    ctx.putImageData(F.img, 0, 0);
  }

  /* ================================================================= the oval map: the Hammer projection, the whole Earth in an ellipse (2000 x 1000 units), centred on a chosen meridian */
  var OW = 2000, OH = 1000, SQ2 = Math.SQRT2, HK = OW / (4 * SQ2);
  function ham(lat, dl) {                                      // latitude and degrees east of the middle meridian (-180 to 180) -> a point of the 2000 x 1000 box
    var l = dl * RAD / 2, cp = Math.cos(lat * RAD), den = Math.sqrt(1 + cp * Math.cos(l));
    return [OW / 2 + 2 * SQ2 * cp * Math.sin(l) / den * HK, OH / 2 - SQ2 * Math.sin(lat * RAD) / den * HK];
  }
  function hamInv(x, y) {                                      // a point of the box -> [latitude, degrees east of the middle meridian], or null outside the oval
    var X = (x - OW / 2) / HK, Y = (OH / 2 - y) / HK;
    if (X * X / 8 + Y * Y / 2 > 1) return null;
    var z2 = Math.max(0.5, 1 - X * X / 16 - Y * Y / 4), z = Math.sqrt(z2);
    return [Math.asin(Math.max(-1, Math.min(1, z * Y))) * DEG, 2 * Math.atan2(z * X, 2 * (2 * z2 - 1)) * DEG];
  }
  /* the same night on the oval: the same 720 x 360 grid as the flat map, laid over the oval; the angles of every cell are worked out once */
  var shadeO = null;
  function drawShadeOval(cv, lcDeg, sun, moon, illum, twi, ec) {
    var S = shadeInit(), ctx = cv.getContext("2d"), n = NBW * NBH, i, j, k;
    if (!shadeO) {
      shadeO = { img: ctx.createImageData(NBW, NBH), sp: new Float32Array(n), cp: new Float32Array(n), sl: new Float32Array(n), cl: new Float32Array(n), ins: new Uint8Array(n) };
      for (j = 0; j < NBH; j++) for (i = 0; i < NBW; i++) {
        var h = hamInv((i + 0.5) / NBW * OW, (j + 0.5) / NBH * OH); if (!h) continue;
        k = j * NBW + i; shadeO.ins[k] = 1; shadeO.sp[k] = Math.sin(h[0] * RAD); shadeO.cp[k] = Math.cos(h[0] * RAD); shadeO.sl[k] = Math.sin(h[1] * RAD); shadeO.cl[k] = Math.cos(h[1] * RAD);
      }
    }
    var F = shadeO, data = F.img.data, sd = Math.sin(sun.lat * RAD), cd = Math.cos(sun.lat * RAD), ds = (lcDeg - sun.lon) * RAD, cs = Math.cos(ds), ss = Math.sin(ds);
    var md = Math.sin(moon.lat * RAD), mc = Math.cos(moon.lat * RAD), dm = (lcDeg - moon.lon) * RAD, cm = Math.cos(dm), sm = Math.sin(dm), lut = twi ? S.bands : S.soft, mk = 0.5 * illum;
    for (k = 0; k < n; k++) {                                  // the longitude of a cell is lc + dl, so cos(lon - sunLon) = cos(dl + (lc - sunLon))
      var o = k * 4;
      if (!F.ins[k]) { data[o + 3] = 0; continue; }
      var alt = F.sp[k] * sd + F.cp[k] * cd * (F.cl[k] * cs - F.sl[k] * ss);
      if (alt >= 0) {
        if (ec) { var eo = ecObs(ec, F.sp[k], F.cp[k], F.cl[k], F.sl[k]); if (eo > 0.004) { data[o] = 0; data[o + 1] = 0; data[o + 2] = 0; data[o + 3] = ecAlpha(eo); continue; } }
        data[o + 3] = 0; continue;
      }
      var a = lut[(-alt * 1023) | 0], ma = F.sp[k] * md + F.cp[k] * mc * (F.cl[k] * cm - F.sl[k] * sm), ml = ma > 0 ? mk * Math.pow(ma, 0.7) : 0;
      data[o] = 2 + 46 * ml; data[o + 1] = 7 + 66 * ml; data[o + 2] = 24 + 100 * ml; data[o + 3] = a * (1 - 0.8 * ml);
    }
    ctx.putImageData(F.img, 0, 0);
  }
  function ovalMeridian(dl, step) { var d = "", la, p; for (la = -90; la <= 90; la += step) { p = ham(la, dl); d += (la === -90 ? "M" : "L") + f2(p[0]) + " " + f2(p[1]); } return d; }
  function ovalParallel(lat) { var d = "", dl, p; for (dl = -180; dl <= 180; dl += 3) { p = ham(lat, dl); d += (dl === -180 ? "M" : "L") + f2(p[0]) + " " + f2(p[1]); } return d; }

  /* ================================================================= mount */
  var instance = 0;
  function mount(host) {
    if (!A || !E || !Astro || host.getAttribute("data-mounted")) return;
    host.setAttribute("data-mounted", "1");
    var uid = "sc" + (++instance);

    /* ----- state ----- */
    var place = (function () {
      var saved = store("tc_astro_place");                     // the same pin as the celestial clock on the RoTao page
      if (saved) { try { var o = JSON.parse(saved); if (isFinite(o.lat) && isFinite(o.lon) && o.name) return o; } catch (e) { /* ignore */ } }
      var tz = "", t;
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* ignore */ }
      t = TZP[tz];
      return t ? { name: t[0] + ", " + t[1], lat: t[3], lon: t[4], tz: tz } : GREENWICH;
    })();
    function flag(k, dflt) { var v = store("tc_sc_" + k); return v === null || v === undefined ? dflt : v === "1"; }
    var opt = { grid: flag("grid", true), twi: flag("twi", true), trk: flag("trk", false), zod: flag("zod", false), hou: flag("hou", true), pla: flag("pla", true), utc: flag("utc", false), hrs: flag("hrs", false), ecl: flag("ecl", true) };
    var viewSaved = store("tc_sc_view"), flatOn = viewSaved === "flat", ovalOn = viewSaved === "oval";
    var clock = { base: Date.now(), perf: performance.now(), speed: 1, playing: true, subs: [], raf: 0, dirty: true };
    clock.now = function () { return clock.playing ? clock.base + (performance.now() - clock.perf) * clock.speed : clock.base; };
    function rebase() { clock.base = clock.now(); clock.perf = performance.now(); }
    clock.kick = function () { clock.dirty = true; if (!clock.raf) clock.raf = requestAnimationFrame(loop); };
    clock.set = function (ms) { clock.base = ms; clock.perf = performance.now(); clock.kick(); };
    clock.setSpeed = function (s) { rebase(); clock.speed = s; clock.kick(); };
    clock.play = function () { if (!clock.playing) { clock.perf = performance.now(); clock.playing = true; } clock.kick(); };
    clock.pause = function () { rebase(); clock.playing = false; clock.kick(); };
    clock.live = function () { clock.base = Date.now(); clock.perf = performance.now(); clock.speed = 1; clock.playing = true; clock.kick(); };
    clock.isLive = function () { return clock.playing && clock.speed === 1 && Math.abs(clock.now() - Date.now()) < 1500; };
    function loop() {
      clock.raf = 0;
      var ms = clock.now(), force = clock.dirty; clock.dirty = false;
      for (var i = 0; i < clock.subs.length; i++) { try { clock.subs[i](ms, force); } catch (e) { if (window.console) console.error(e); } }
      if (clock.playing && !document.hidden) clock.raf = requestAnimationFrame(loop);
    }
    document.addEventListener("visibilitychange", function () { if (!document.hidden) clock.kick(); });
    var maxSpeed = reduce ? 3 : SPEEDS.length - 1;

    /* ----- the time zone the dial reads: the pin's (or the nearest known one), UTC, or the pin's own solar hour ----- */
    var zoneCache = { at: -1e18, key: "", val: null };
    function zoneAt(ms) {
      var key = (opt.utc ? "u" : place.tz || "") + "|" + place.lon.toFixed(1);
      if (zoneCache.val && zoneCache.key === key && Math.abs(ms - zoneCache.at) < 60000) return zoneCache.val;
      var v;
      if (opt.utc) v = { off: 0, tz: "UTC", label: "UTC" };
      else {
        if (place.tz) { try { var s = Astro.offsetSec(ms, place.tz); v = { off: s / 3600, tz: place.tz, label: gmt(s) + " " + place.tz }; } catch (e) { v = null; } }
        if (!v) { var h = Math.round(place.lon / 15); v = { off: h, tz: "", label: gmt(h * 3600) + " (solar zone)" }; }
      }
      zoneCache = { at: ms, key: key, val: v };
      return v;
    }
    function offAt(ms) {                                       // the offset at another instant of the same zone (a day with a clock change)
      if (!opt.utc && place.tz) { try { return Astro.offsetSec(ms, place.tz) / 3600; } catch (e) { /* fall through */ } }
      return zoneAt(ms).off;
    }

    /* ----- markup ----- */
    var EXTRA = { "x:Cape Town": ["Cape Town", "ZA", -33.93, 18.42, "Africa/Johannesburg"], "x:Greenwich": ["Greenwich", "GB", 51.48, 0, "Europe/London"] };
    var tzList = Object.keys(TZP).map(function (k) { return { k: k, n: TZP[k][0], c: TZP[k][1] }; }).concat(Object.keys(EXTRA).map(function (k) { return { k: k, n: EXTRA[k][0], c: EXTRA[k][1] }; })).sort(function (a, b) { return a.n.localeCompare(b.n, "en"); });
    var placeOpts = '<option value="__pin">Dropped pin</option>' + tzList.map(function (t) { return '<option value="' + esc(t.k) + '">' + esc(t.n + ", " + t.c) + "</option>"; }).join("");
    var IC = {
      minus: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14"/></svg>',
      plus: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M12 5v14"/></svg>',
      play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="f" d="M8 5.5v13l11-6.5z"/></svg>',
      pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="f" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>',
      loc: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/><circle cx="12" cy="12" r="7.2"/></svg>',
      save: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/></svg>',
      full: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
      eye: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
      dim: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z"/></svg>',
      close: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>',
      prev: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7"/></svg>',
      next: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7"/></svg>'
    };
    host.innerHTML =
      '<div class="sc-fsbar" data-fs-bar hidden><span class="sc-fsttl">Sun and Moon clock</span><button type="button" class="sc-b sc-txt" data-fs-awake aria-pressed="false">' + IC.eye + '<span>Keep screen on</span></button><button type="button" class="sc-b sc-txt" data-fs-dim aria-pressed="false">' + IC.dim + '<span>Dim</span></button><button type="button" class="sc-b sc-txt sc-fsx" data-fs-close aria-label="Close full screen">' + IC.close + '<span>Close</span></button><span class="sc-fsnote" data-fs-note role="status" aria-live="polite"></span></div>' +
      '<div class="sc-birth" data-birth hidden><p class="sc-birth-t" data-birth-t></p><div class="sc-birth-b"><button type="button" class="sc-b sc-txt" data-birth-reset hidden>Back to the birth moment</button><button type="button" class="sc-b sc-txt" data-birth-back>Back to now</button></div></div>' +
      '<div class="sc-grid">' +
      '<div class="sc-stagewrap"><div class="sc-viewrow"><div class="sc-view" role="group" aria-label="Map view"><button type="button" class="sc-vb" data-view="round" aria-pressed="' + (flatOn || ovalOn ? "false" : "true") + '">Round</button><button type="button" class="sc-vb" data-view="flat" aria-pressed="' + (flatOn ? "true" : "false") + '">Flat</button><button type="button" class="sc-vb" data-view="oval" aria-pressed="' + (ovalOn ? "true" : "false") + '">Oval</button></div><button type="button" class="sc-b sc-fsb" data-fs-open title="Full screen clock" aria-label="Full screen clock">' + IC.full + '<span class="sc-fst">Full screen</span></button></div><div class="sc-stage" data-stage role="img" aria-label="Sun and Moon clock" title="Tap the map to move the pin">' +
      '<div class="sc-map" data-mapwrap><canvas data-map aria-hidden="true"></canvas><canvas data-shade width="' + NB + '" height="' + NB + '" aria-hidden="true"></canvas></div>' +
      '<svg class="sc-under" data-under viewBox="-500 -500 1000 1000" aria-hidden="true" focusable="false"></svg>' +
      '<div class="sc-moon" data-moon aria-hidden="true"><canvas width="' + MOON_PX + '" height="' + MOON_PX + '"></canvas></div>' +
      '<div class="sc-sun" data-sun aria-hidden="true"><canvas class="sd" width="384" height="384"></canvas></div>' +
      '<svg class="sc-over" data-over viewBox="-500 -500 1000 1000" aria-hidden="true" focusable="false"></svg>' +
      '</div>' +
      '<div class="sc-flat" data-flat role="img" aria-label="Sun and Moon on a flat map" title="Tap the map to move the pin">' +
      '<canvas class="sf-map" data-fmap aria-hidden="true"></canvas><canvas class="sf-shade" data-fshade width="' + NBW + '" height="' + NBH + '" aria-hidden="true"></canvas>' +
      '<svg class="sf-svg" data-funder viewBox="0 0 2000 1140" aria-hidden="true" focusable="false"></svg>' +
      '<canvas class="sf-sprites" data-fspr aria-hidden="true"></canvas>' +
      '<svg class="sf-svg" data-fover viewBox="0 0 2000 1140" aria-hidden="true" focusable="false"></svg>' +
      '</div>' +
      '<div class="sc-oval" data-oval role="img" aria-label="Sun and Moon on an oval map" title="Tap the map to move the pin"><div class="so-back"></div><div class="so-clip">' +
      '<canvas class="so-map" data-omap aria-hidden="true"></canvas><canvas class="so-shade" data-oshade width="' + NBW + '" height="' + NBH + '" aria-hidden="true"></canvas>' +
      '<svg class="so-svg" data-ounder viewBox="0 0 2000 1000" aria-hidden="true" focusable="false"></svg>' +
      '<canvas class="so-sprites" data-ospr aria-hidden="true"></canvas></div>' +
      '<svg class="so-svg" data-oover viewBox="0 0 2000 1000" aria-hidden="true" focusable="false"></svg>' +
      '</div></div>' +
      '<div class="sc-side">' +
      '<div class="sc-time"><p class="sc-clock" data-clock aria-live="off">--:--</p><p class="sc-date" data-date></p><p class="sc-place" data-placename></p><p class="sc-zone" data-zone></p><p class="sc-status" data-status></p></div>' +
      '<dl class="sc-ev" data-ev></dl>' +
      '<div class="sc-bar" data-bar aria-hidden="true"><span class="sc-bar-now" data-bar-now></span></div>' +
      '<div class="sc-now" data-now-read></div>' +
      '<div class="sc-ph" data-ph><span class="sc-lab">Planetary hours</span><p class="sc-phnow" data-ph-now></p><div class="sc-phs" data-ph-strip aria-hidden="true"></div>' +
      '<details class="sc-phd"><summary>All 24 hours</summary><div class="sc-phl" data-ph-list></div></details></div>' +
      '<div class="sc-ecl" data-ecl><span class="sc-lab">Eclipses</span>' +
      '<div class="sc-row"><button type="button" class="sc-b sc-txt" data-ecl-prev>' + IC.prev + '<span>Previous eclipse</span></button><button type="button" class="sc-b sc-txt" data-ecl-next><span>Next eclipse</span>' + IC.next + '</button></div>' +
      '<p class="sc-ecl-soon" data-ecl-soon></p>' +
      '<div class="sc-ecl-card" data-ecl-card hidden><div class="sc-ecl-h"><p class="sc-ecl-t" data-ecl-title></p><button type="button" class="sc-b sc-txt sc-ecl-x" data-ecl-clear aria-label="Clear the eclipse" title="Clear the eclipse">' + IC.close + '</button></div>' +
      '<div class="sc-ecl-body" data-ecl-body aria-live="polite"></div>' +
      '<div class="sc-ecl-play"><label class="sc-lab" for="' + uid + '-ecsl">Watch it happen</label><input id="' + uid + '-ecsl" class="sc-ecl-sl" type="range" min="-200" max="200" step="1" value="0" data-ecl-sl><div class="sc-ecl-slr"><span class="sc-ecl-sll" data-ecl-sll></span><button type="button" class="sc-b sc-txt" data-ecl-great>Greatest eclipse</button></div></div></div></div>' +
      '<div class="sc-ctl" role="group" aria-label="Clock controls">' +
      '<div class="sc-row"><button type="button" class="sc-b" data-slow aria-label="Slower" title="Slower">' + IC.minus + '</button><button type="button" class="sc-b sc-play" data-play aria-label="Pause" title="Pause or play">' + IC.pause + '</button>' +
      '<button type="button" class="sc-b" data-fast aria-label="Faster" title="Faster">' + IC.plus + '</button><button type="button" class="sc-b sc-txt" data-live title="Back to the real time">Now</button><span class="sc-speed" data-speed></span></div>' +
      '<div class="sc-row sc-pinrow"><label class="sc-pin"><span class="sc-lab">Pin</span><select data-place aria-label="The pin: the place the dial and the sun times are for">' + placeOpts + '</select></label>' +
      '<button type="button" class="sc-b" data-here aria-label="Use my location" title="Use my location">' + IC.loc + '</button></div>' +
      '<details class="sc-more"><summary>Show, step and jump</summary><div class="sc-more-body">' +
      '<fieldset class="sc-show"><legend class="sc-lab">Show</legend>' +
      '<label><input type="checkbox" data-opt="grid"> Map grid</label><label><input type="checkbox" data-opt="twi"> Twilight bands</label><label><input type="checkbox" data-opt="trk"> Day paths of the Sun and Moon</label><label><input type="checkbox" data-opt="ecl"> Eclipse shadow and track</label>' +
      '<label class="sc-rounds"><input type="checkbox" data-opt="zod"> Zodiac ring</label><label class="sc-sub sc-rounds"><input type="checkbox" data-opt="hou"> Houses and angles</label><label class="sc-sub sc-rounds"><input type="checkbox" data-opt="pla"> Planets</label><label class="sc-rounds"><input type="checkbox" data-opt="hrs"> Planetary hours ring</label>' +
      '<label><input type="checkbox" data-opt="utc"> Read the dial in UTC</label></fieldset>' +
      '<div class="sc-block"><span class="sc-lab">Step</span><div class="sc-row sc-steps"><button type="button" class="sc-b sc-txt" data-step="-86400000">&minus;1 day</button><button type="button" class="sc-b sc-txt" data-step="-3600000">&minus;1 h</button><button type="button" class="sc-b sc-txt" data-step="3600000">+1 h</button><button type="button" class="sc-b sc-txt" data-step="86400000">+1 day</button></div></div>' +
      '<div class="sc-block"><label class="sc-lab" for="' + uid + '-when">Jump to a date and time (the dial&rsquo;s own clock)</label><div class="sc-row"><input id="' + uid + '-when" type="datetime-local" step="60" min="1800-01-01T00:00" max="2199-12-31T23:59" data-when><button type="button" class="sc-b sc-txt" data-go>Go</button></div>' +
      '<label class="sc-lab" for="' + uid + '-ev">Or jump to</label><select id="' + uid + '-ev" class="sc-sel" data-event><option value="">Choose a moment&hellip;</option><option value="full">The next Full Moon</option><option value="new">The next New Moon</option><option value="season">The next equinox or solstice</option><option value="rise">The next sunrise at the pin</option><option value="set">The next sunset at the pin</option></select></div>' +
      '<p class="sc-hint">Or tap the map to drop the pin anywhere. The small dot is the pin and the thin ring (a line on the flat and oval maps) is its latitude.</p>' +
      '<button type="button" class="sc-b sc-txt sc-save" data-save>' + IC.save + '<span data-save-lab>Save as a picture</span></button>' +
      '</div></details>' +
      '</div></div></div>' +
      '<details class="sc-how"><summary>How to read the Sun and Moon clock</summary><div class="sc-how-body">' +
      '<p><b>The map</b> is the Earth seen from above the North Pole, as on a Sunclock: the equator is the circle half way out, and the rim is 60° south. It is turned so that the middle meridian of the pin&rsquo;s time zone points straight down, and east lies to the right. The shaded part is night.</p>' +
      '<p><b>The dial</b> reads the clock time of that zone: 12 at the bottom, 24 at the top, the hours running clockwise. The gold hand is the hour hand, the long blue one the minutes and the thin red line the seconds. Round noon the Sun stands near the gold hand; it can lie a little to one side of it, because the time zone is wider than the place and the Sun is not a perfect clock.</p>' +
      '<p><b>The Sun and the Moon</b> stand over the points of the Earth where each is directly overhead. The Moon is drawn lit as she really is, with her bright side turned to the Sun. The more of her is lit, the more the night near her is lightened.</p>' +
      '<p><b>Dawn and dusk</b> are civil twilight: the Sun six degrees below the horizon. <b>True noon</b> is when the Sun is highest at the pin. The times are for the pin and for the day on the dial, in the pin&rsquo;s own clock.</p>' +
      '<p><b>Planetary hours</b> are the old way of dividing the day: the time from sunrise to sunset is cut into twelve equal hours, and the time from sunset to the next sunrise into twelve more, so the hours are long by day in summer and long by night in winter. The first hour of each day belongs to the planet the day is named for (Sunday the Sun, Monday the Moon, Tuesday Mars, Wednesday Mercury, Thursday Jupiter, Friday Venus, Saturday Saturn), and the hours after it follow the old order of the planets: Saturn, Jupiter, Mars, the Sun, Venus, Mercury, the Moon, and round again. Under Show, <b>Planetary hours ring</b> draws the hours round the round dial.</p>' +
      '<p><b>Sky at a birth</b>: on the chart finder, <b>Sky at birth</b> (and the same button beside each saved person) opens this clock paused at the moment and place of that birth, with the pin on the birth place. A notice above the clock says whose birth it is; <b>Back to now</b> returns to the real time and to your own pin. Nothing about the birth is sent anywhere: it travels in the address of the page.</p>' +
      '<p><b>Full screen</b>, the button beside Round, Flat and Oval, fills the screen with the clock and puts the time, the date and the place with it, like a desk or bedside clock. The screen is kept on while it is open (if the browser allows it; battery saver often refuses), <b>Dim</b> darkens everything for the night, and <b>Close</b> (or Esc) brings the page back. Taps on the map do nothing there, so the pin cannot be moved by accident.</p>' +
      '<p><b>Eclipses</b>: <b>Next eclipse</b> and <b>Previous eclipse</b> (under the planetary hours) jump the clock to the greatest moment of the next or the last solar or lunar eclipse, paused, and a card says what kind it is and what it looks like from the pin. In a <b>solar eclipse</b> the Moon&rsquo;s shadow is worked out from the true places and distances of the Sun and the Moon and drawn on the map: the soft dark patch is the partial eclipse, the dark core is where the Sun is covered completely, the gold line is the track of the middle of the shadow across the Earth, and the ringed mark is where that middle is now. If the Moon is too far away to cover the Sun, the core is smaller than the Sun&rsquo;s disc and a bright ring is left (an annular eclipse). In a <b>lunar eclipse</b> the Earth&rsquo;s shadow falls across the Moon on the map: a faint outer shadow, then a dark inner one that turns the Moon copper-red when she is inside it; every place where she is above the horizon sees it. The slider walks through the eclipse, and the time can also be run with the buttons above. Under Show, <b>Eclipse shadow and track</b> switches the drawing off.</p>' +
      '<p><b>The zodiac ring</b>, switched on under Show, brings back the celestial clock&rsquo;s outer rings (the zodiac, the houses of the pin and the planets) round a smaller map. Everything is worked out in your browser; nothing is sent anywhere.</p>' +
      '<p><b>The flat map</b> (Flat, above the clock) shows the same Earth as an ordinary world map, centred on the middle meridian of the pin&rsquo;s time zone. The ruler along the top is the dial opened out: the gold marker stands at the clock time, and each number is where the Sun stands at that hour. As the day goes on the Sun walks west, to the left. The small clock in the corner has the three hands.</p>' +
      '<p><b>The oval map</b> (Oval) is the same Earth on an egg-shaped world map, with the middle meridian of the pin&rsquo;s time zone down the centre. The hours stand on the equator, 12 in the middle, 24 at the left edge and 0 at the right; the curved lines are the hour meridians, and the dashed gold one is where the Sun stands at the clock time. A map this shape keeps the sizes of the lands true but bends their shapes towards the edges. The small clock sits in the corner.</p>' +
      '</div></details>';

    var stage = host.querySelector("[data-stage]"), mapWrap = host.querySelector("[data-mapwrap]"), cvMap = host.querySelector("[data-map]"), cvShade = host.querySelector("[data-shade]");
    var under = host.querySelector("[data-under]"), over = host.querySelector("[data-over]"), sunEl = host.querySelector("[data-sun]"), moonEl = host.querySelector("[data-moon]");
    var q = function (s) { return host.querySelector(s); };
    var flatEl = q("[data-flat]"), cvFMap = q("[data-fmap]"), cvFShade = q("[data-fshade]"), fUnder = q("[data-funder]"), cvFS = q("[data-fspr]"), fOver = q("[data-fover]");
    var ovalEl = q("[data-oval]"), cvOMap = q("[data-omap]"), cvOShade = q("[data-oshade]"), oUnder = q("[data-ounder]"), cvOS = q("[data-ospr]"), oOver = q("[data-oover]");
    host.classList.toggle("is-flat", flatOn || ovalOn); host.classList.toggle("is-oval", ovalOn);
    var cvMoon = moonEl.querySelector("canvas"), cvSunD = sunEl.querySelector(".sd");
    paintSunDisc(cvSunD); paintMoon(cvMoon, 90, 0);

    /* ----- the layers drawn by script ----- */
    var L = null, W = window.TCWheel || null, wheelLoading = null;
    var gGeo, gParallel, gTrack, gSunPath, gMoonPath, gStatic, gZod, signEls = [], gHouse, cuspPath, anglePath, numEls = [], angEls = {}, gPl, plEls = {}, mcLine, icLine, gPin, pinRing, pinDot, pinTxt, gHands, hHour, hMin, hSec, hubs;
    var staticKey = "", gHrs = null, hrsKey = "", YEL = "#ffd21f";
    var gEclT = null, gEclM = null, curEc = null, curLec = null, curEcKey = "", ecSel = null;
    var defsOver;

    function layout() {
      if (!opt.zod) return { RM: 470, ring: false };
      var r = 500, o = { ring: true };
      if (opt.pla && W) { o.RP = 476; o.RPB = 18; r = 452; }
      if (opt.hou) { o.RH1 = r; o.RH0 = r - 28; r = o.RH0; }
      o.RZ1 = r; o.RZ0 = r - 54; r = o.RZ0 - 4; o.RB1 = r; o.RB0 = r - 34; o.RM = o.RB0 - 6;
      return o;
    }
    function rOf(lat) { return Math.min(L.RM, L.RM * (90 - lat) / COLAT); }

    function buildLayers() {
      var key = [opt.zod, opt.hou && opt.zod, opt.pla && opt.zod && !!W, opt.grid, small(), fineOn(), opt.hrs, opt.hrs && !!W].join(",");
      if (key === staticKey && L) return false;
      staticKey = key; L = layout(); stage.classList.toggle("is-ring", !!L.ring);
      under.innerHTML = ""; over.innerHTML = "";
      var i, s, h, m;
      var RM = L.RM;
      /* the map's size on the stage */
      var pct = f2(RM * 2 / 10) + "%";
      mapWrap.style.width = pct;

      /* --- under: the graticule, the day paths and the parallel of the pin, all in the frame with Greenwich straight down --- */
      gGeo = el("g", { "class": "sc-geo" }, under);
      if (opt.grid) {
        var d1 = "", la, k;
        for (k = 0; k < 24; k++) d1 += "M0 0L" + P(RM, k * 15);
        for (la = -45; la <= 75; la += 15) { if (la === 0) continue; var rr = RM * (90 - la) / COLAT; d1 += "M" + f2(rr) + " 0A" + f2(rr) + " " + f2(rr) + " 0 1 0 " + f2(-rr) + " 0A" + f2(rr) + " " + f2(rr) + " 0 1 0 " + f2(rr) + " 0";
        }
        el("path", { d: d1, fill: "none", stroke: "rgba(255,255,255,0.16)", "stroke-width": "1.1" }, gGeo);
        el("circle", { r: f2(RM * 90 / COLAT), fill: "none", stroke: "rgba(255,226,150,0.6)", "stroke-width": "1.7" }, gGeo);                                    // the equator
        [23.44, -23.44, 66.56].forEach(function (lat) { el("circle", { r: f2(RM * (90 - lat) / COLAT), fill: "none", stroke: "rgba(255,226,150,0.38)", "stroke-width": "1.2", "stroke-dasharray": "6 6" }, gGeo); });
      }
      gSunPath = el("circle", { fill: "none", stroke: "rgba(255,214,96,0.8)", "stroke-width": "2", "stroke-dasharray": "2 9", "stroke-linecap": "round", display: "none" }, gGeo);
      gMoonPath = el("circle", { fill: "none", stroke: "rgba(214,228,255,0.8)", "stroke-width": "2", "stroke-dasharray": "2 9", "stroke-linecap": "round", display: "none" }, gGeo);
      gParallel = el("circle", { fill: "none", stroke: "rgba(255,200,64,0.78)", "stroke-width": "1.8" }, gGeo);
      gEclT = ecTrackEls(gGeo, 5.6, 2.8); cur.ecr = "";
      var rim0 = L.RM;
      el("circle", { r: rim0, fill: "none", stroke: "rgba(201,165,90,0.9)", "stroke-width": "2.2" }, under);

      /* --- over: rims, the 24-hour numerals and ticks, and (optionally) the rings --- */
      gStatic = el("g", null, over);
      var rOut = L.ring ? L.RB1 : 494, fine = !L.ring && fineOn();
      if (!L.ring) {
        el("circle", { r: (RM + 500) / 2, fill: "none", stroke: "#0b2538", "stroke-width": 500 - RM }, gStatic);
        el("circle", { r: 497, fill: "none", stroke: YEL, "stroke-width": "6" }, gStatic);             // the outline: one strong yellow line on the edge of the dial
      } else {
        el("circle", { r: (L.RB0 + L.RB1) / 2, fill: "none", stroke: "#080f3a", "stroke-width": L.RB1 - L.RB0 }, gStatic);
        el("circle", { r: (L.RZ0 + L.RZ1) / 2, fill: "none", stroke: "#060c34", "stroke-width": L.RZ1 - L.RZ0 }, gStatic);
        if (opt.hou) el("circle", { r: (L.RH0 + L.RH1) / 2, fill: "none", stroke: "#0a1448", "stroke-width": L.RH1 - L.RH0 }, gStatic);
        [L.RB0, L.RB1, L.RZ0, L.RZ1].concat(opt.hou ? [L.RH1] : []).forEach(function (r) { el("circle", { r: r, fill: "none", stroke: "rgba(" + LIL + ",0.85)", "stroke-width": "1.3" }, gStatic); });
        el("circle", { r: 497.5, fill: "none", stroke: YEL, "stroke-width": "5" }, gStatic);              // the outline, on top of the bands
      }
      /* the scale, hanging from the outline like a ruler: a mark for every minute of the 24 hours (every 5 minutes on a smaller dial), the hours longest; 24 at the top, 12 at the bottom */
      var sc = L.ring ? [[13, 2.8, 1], [10, 2.2, 1], [8, 1.7, 0.95], [6, 1.4, 0.85]] : [[20, 3.4, 1], [15, 2.6, 1], [11, 1.9, 0.95], [8, 1.5, 0.85], [4.5, 1.05, 0.7]];
      var scP = sc.map(function () { return ""; }), nm = fine ? 1440 : 288, stp = fine ? 1 : 5, mi;
      for (m = 0; m < nm; m++) {
        mi = m * stp;
        var ci = mi % 60 === 0 ? 0 : mi % 30 === 0 ? 1 : mi % (fine ? 10 : 15) === 0 ? 2 : mi % 5 === 0 ? 3 : 4;
        if (ci > sc.length - 1) continue;
        var ang = 180 - mi * 0.25;
        scP[ci] += "M" + P(rOut, ang) + "L" + P(rOut - sc[ci][0], ang);
      }
      for (m = sc.length - 1; m >= 0; m--) el("path", { d: scP[m], fill: "none", stroke: "rgba(255,214,40," + sc[m][2] + ")", "stroke-width": sc[m][1] }, gStatic);
      var sm = small();
      for (h = 1; h <= 24; h++) {
        var every3 = h % 3 === 0;
        if (L.ring && sm && !every3) continue;
        var rad = L.ring ? L.RB0 + 14 : RM - 33, fs = L.ring ? (sm ? 25 : (every3 ? 21 : 15)) : (sm ? 40 : 38);
        var tp = pol(rad, 180 - h * 15), tx = el("text", { x: f2(tp[0]), y: f2(tp[1]), "text-anchor": "middle", "dominant-baseline": "central", "font-family": SANS, "font-size": fs, "font-weight": L.ring ? (every3 ? 600 : 400) : 500, "font-variant-numeric": "tabular-nums" }, gStatic);
        if (L.ring) { tx.setAttribute("fill", every3 ? "#efe4c6" : "#b2a481"); }
        else { tx.setAttribute("fill", "#ffffff"); tx.setAttribute("stroke", "rgba(6,28,44,0.78)"); tx.setAttribute("stroke-width", "6"); tx.setAttribute("paint-order", "stroke"); tx.setAttribute("stroke-linejoin", "round"); }
        tx.textContent = h;
      }

      /* the rings */
      gZod = null; gHouse = null; gPl = null; signEls = []; numEls = []; angEls = {}; plEls = {}; mcLine = icLine = null;
      if (L.ring) {
        gZod = el("g", null, over);
        var bnd = "", t1 = "", t5 = "", t10 = "", Ld;
        for (Ld = 0; Ld < 360; Ld++) {
          if (Ld % 30 === 0) { bnd += "M" + P(L.RZ0, Ld) + "L" + P(L.RZ1, Ld); continue; }
          var ln = Ld % 10 === 0 ? 12 : Ld % 5 === 0 ? 9 : 5.5, sg = "M" + P(L.RZ1, Ld) + "L" + P(L.RZ1 - ln, Ld);
          if (Ld % 10 === 0) t10 += sg; else if (Ld % 5 === 0) t5 += sg; else t1 += sg;
        }
        el("path", { d: t1, fill: "none", stroke: "rgba(" + LIL + ",0.55)", "stroke-width": "0.8" }, gZod);
        el("path", { d: t5, fill: "none", stroke: "rgba(" + LIL + ",0.8)", "stroke-width": "1" }, gZod);
        el("path", { d: t10, fill: "none", stroke: "rgba(" + LIL + ",0.95)", "stroke-width": "1.3" }, gZod);
        el("path", { d: bnd, fill: "none", stroke: "rgba(" + LIL + ",0.85)", "stroke-width": "1.3" }, gZod);
        for (s = 0; s < 12; s++) {                              // each sign: a dark halo, then the glyph in its element's colour, see-through inside, a strong line round it
          var sgG = el("g", null, over), sgD = GL[SIGNS[s]] || "";
          el("path", { d: sgD, fill: "rgba(2,6,30,0.8)", stroke: "rgba(2,6,30,0.8)", "stroke-width": "11", "stroke-linejoin": "round" }, sgG);
          el("path", { d: sgD, fill: ELCOL[s % 4], "fill-opacity": SG_FILL, stroke: ELCOL[s % 4], "stroke-width": "4.6", "stroke-linejoin": "round" }, sgG);
          signEls.push(sgG);
        }
        if (opt.hou) {
          gHouse = el("g", null, over);
          mcLine = el("line", { x1: 0, y1: 0, stroke: "#f0d089", "stroke-width": "2", "stroke-dasharray": "9 7", opacity: "0.9" }, gHouse);
          icLine = el("line", { x1: 0, y1: 0, stroke: "#f0d089", "stroke-width": "1.6", "stroke-dasharray": "5 9", opacity: "0.4" }, gHouse);
          cuspPath = el("path", { fill: "none", stroke: "rgba(" + LIL + ",0.7)", "stroke-width": "1.2" }, gHouse);
          anglePath = el("path", { fill: "none", stroke: "#f0d089", "stroke-width": "2.6" }, gHouse);
          for (i = 0; i < 12; i++) { var tn = el("text", { "text-anchor": "middle", "dominant-baseline": "central", fill: "#cfd8dc", "font-size": sm ? 19 : 16, "font-weight": 600, "font-family": SANS }, gHouse); tn.textContent = i + 1; numEls.push(tn); }
          ["AC", "MC", "DC", "IC"].forEach(function (kk) {
            var g = el("g", null, gHouse);
            el("rect", { x: -16, y: -10, width: 32, height: 20, rx: 10, fill: "#f0d089" }, g);
            var tt = el("text", { "text-anchor": "middle", "dominant-baseline": "central", fill: "#0a1a2c", "font-size": sm ? 16 : 13, "font-weight": 700, "font-family": SANS }, g); tt.textContent = kk;
            angEls[kk] = g;
          });
        }
        if (L.RP && W) {
          gPl = el("g", null, over);
          BODIES.forEach(function (k) {
            var g = el("g", null, gPl), ti = el("title", null, g), col = W.PAL.night[k] || W.PAL.night.grayDeg;
            var lead = el("path", { fill: "none", stroke: col, "stroke-width": "1.6" }, g), bead = el("g", null, g);
            el("circle", { r: L.RPB, fill: "#07182b", stroke: "rgba(201,165,90,0.75)", "stroke-width": "1.5" }, bead);
            var gl = el("g", { transform: "scale(0.3) translate(-50 -50)" }, bead); gl.innerHTML = W.GLYPH[k](col);
            var rt = el("text", { x: 14, y: 17, "text-anchor": "middle", fill: "#ff6a7c", "font-size": 14, "font-weight": 700, "font-family": SANS, display: "none" }, bead); rt.textContent = "R";
            plEls[k] = { g: g, lead: lead, bead: bead, retro: rt, title: ti };
          });
        }
      }

      /* the planetary hours ring (drawn by paintHrs once a second), then the pin and the hands on top */
      gHrs = opt.hrs ? el("g", { "class": "sc-hrs" }, over) : null; hrsKey = "";
      gPin = el("g", null, over);
      pinRing = el("circle", { r: 11, fill: "rgba(255,200,64,0.22)", stroke: "#ffc840", "stroke-width": "2.2" }, gPin);
      pinDot = el("circle", { r: 4, fill: "#ffc840" }, gPin);
      pinTxt = el("text", { x: 15, y: -10, fill: "#fff", "font-size": sm ? 26 : 19, "font-weight": 600, "font-family": SANS, "paint-order": "stroke", stroke: "rgba(4,12,24,0.9)", "stroke-width": "4.5", "stroke-linejoin": "round" }, gPin);
      gEclM = el("g", { display: "none" }, over);                // where the middle of the Moon's shadow is now: a gold ring round a dark dot
      el("circle", { r: 13, fill: "rgba(0,0,0,0.28)", stroke: "#ffd23f", "stroke-width": "2.6" }, gEclM); el("circle", { r: 4.2, fill: "#000", stroke: "#fff", "stroke-width": "1.2" }, gEclM);
      defsOver = el("defs", null, over);
      var gh = el("linearGradient", { id: uid + "-gh", x1: 0, y1: 1, x2: 0, y2: 0 }, defsOver);
      el("stop", { offset: "0", "stop-color": "#ffd23f", "stop-opacity": "0.62" }, gh); el("stop", { offset: "0.5", "stop-color": "#ffd23f", "stop-opacity": "0.26" }, gh); el("stop", { offset: "1", "stop-color": "#ffd23f", "stop-opacity": "0.04" }, gh);
      var gm = el("linearGradient", { id: uid + "-gm", x1: 0, y1: 1, x2: 0, y2: 0 }, defsOver);
      el("stop", { offset: "0", "stop-color": "#7fe3ff", "stop-opacity": "0.62" }, gm); el("stop", { offset: "0.5", "stop-color": "#7fe3ff", "stop-opacity": "0.24" }, gm); el("stop", { offset: "1", "stop-color": "#7fe3ff", "stop-opacity": "0.03" }, gm);
      gHands = el("g", { "class": "sc-hands" }, over);
      var LH = RM * 0.68, LM = RM * 0.93;
      function kite(Lh, w, k, tail) { return "M0 " + f2(-Lh) + "L" + f2(w) + " " + f2(-k * Lh) + "L0 " + f2(tail) + "L" + f2(-w) + " " + f2(-k * Lh) + "Z"; }
      hMin = el("path", { d: kite(LM, RM * 0.034, 0.2, 40), fill: "url(#" + uid + "-gm)", stroke: "#7fe3ff", "stroke-width": "2.2", "stroke-linejoin": "round" }, gHands);
      hHour = el("path", { d: kite(LH, RM * 0.054, 0.17, 36), fill: "url(#" + uid + "-gh)", stroke: "#ffd23f", "stroke-width": "2.6", "stroke-linejoin": "round" }, gHands);
      hSec = el("g", null, gHands);
      el("line", { x1: 0, y1: 40, x2: 0, y2: f2(-(RM - 2)), stroke: "#ff5a4a", "stroke-width": "2.2", "stroke-linecap": "round" }, hSec);
      el("circle", { cy: 40, r: 5, fill: "#ff5a4a" }, hSec);
      hubs = el("g", null, gHands);
      el("circle", { r: 17, fill: "rgba(8,24,40,0.55)", stroke: "#ffd23f", "stroke-width": "2.4" }, hubs); el("circle", { r: 5.5, fill: "#ffd23f" }, hubs); el("circle", { r: 2.2, fill: "#ff5a4a" }, hubs);
      return true;
    }
    function small() { var w = (ovalOn ? ovalEl : flatOn ? flatEl : stage).clientWidth; return w > 0 && w < 560; }
    function fineOn() { var w = stage.clientWidth; return w >= 520; }

    /* ----- the painted Earth: resampled from the equirectangular texture into the polar view ----- */
    var tex = null, texCv = null, texSpan = 180, mapPx = 0, mapTimer = 0;
    var TEX_SRC = "img/earth-blue-marble-full.webp";
    /* a small copy of the same picture travels inside this file: if the big one cannot be fetched or read (a half-finished update, a file:// preview), the Earth is still land and sea */
    var TEX_SMALL = "data:image/webp;base64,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";
    function loadTexture() {
      function attempt(src, next, tag) {
        var img = new Image(); img.decoding = "async";
        img.onload = function () {
          var c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
          var cx = c.getContext("2d", { willReadFrequently: true }), ok = true; cx.drawImage(img, 0, 0);
          try { tex = { w: c.width, h: c.height, d: cx.getImageData(0, 0, c.width, c.height).data }; texCv = c; texSpan = 360 * c.height / c.width; } catch (e) { ok = false; }
          if (ok) { host.setAttribute("data-tex", tag || "main"); mapsReady(); } else next();
        };
        img.onerror = next;
        img.src = src;
      }
      var root = window.TC && window.TC.ROOT ? window.TC.ROOT : "";
      function small() {
        attempt(TEX_SMALL, function () { host.setAttribute("data-tex", "none"); tex = null; texCv = null; mapsReady(); }, "small");
      }
      attempt(root + TEX_SRC, function () {                    // the picture file could not be read: try the same picture as a data address, then the small copy
        if (window.TC_EARTH_DATA) { attempt(window.TC_EARTH_DATA, small, "data"); return; }
        var s = document.createElement("script"); s.src = root + "js/earth-world-data.js";
        s.onload = function () { if (window.TC_EARTH_DATA) attempt(window.TC_EARTH_DATA, small, "data"); else small(); };
        s.onerror = small; document.head.appendChild(s);
      });
    }
    function mapsReady() { paintMap(true); paintFlatMap(true); paintOvalMap(true); stage.classList.add("is-ready"); flatEl.classList.add("is-ready"); ovalEl.classList.add("is-ready"); }
    function paintMap(force) {
      var w = stage.clientWidth; if (!w) return;
      var dpr = Math.min(2.5, window.devicePixelRatio || 1), px = Math.max(320, Math.min(2000, Math.round(w * 0.956 * dpr)));
      if (!force && Math.abs(px - mapPx) / Math.max(px, 1) < 0.15) return;
      mapPx = px; cvMap.width = px; cvMap.height = px;
      var ctx = cvMap.getContext("2d"), n = px, c = n / 2, R = c - 0.5, i, j;
      if (!tex) {                                              // no picture: a plain sea
        var g = ctx.createRadialGradient(c, c, 0, c, c, R); g.addColorStop(0, "#1a5a86"); g.addColorStop(1, "#0b3158"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R, 0, 6.2832); ctx.fill(); return;
      }
      var out = ctx.createImageData(n, n), od = out.data, td = tex.d, tw = tex.w, th = tex.h;
      for (j = 0; j < n; j++) {
        var v = (j + 0.5 - c) / R;
        for (i = 0; i < n; i++) {
          var u = (i + 0.5 - c) / R, r = Math.sqrt(u * u + v * v), o = (j * n + i) * 4;
          if (r > 1.002) { od[o + 3] = 0; continue; }
          var fy = Math.min(r, 1) * (COLAT / texSpan) * th - 0.5, fx = (Math.atan2(u, v) * DEG + 180) / 360 * tw - 0.5;
          var y0 = Math.floor(fy), x0 = Math.floor(fx), ty = fy - y0, tx = fx - x0, y1 = y0 + 1;
          if (y0 < 0) y0 = 0; if (y1 > th - 1) y1 = th - 1; if (y0 > th - 1) y0 = th - 1;
          var xa = ((x0 % tw) + tw) % tw, xb = (xa + 1) % tw, o00 = (y0 * tw + xa) * 4, o10 = (y0 * tw + xb) * 4, o01 = (y1 * tw + xa) * 4, o11 = (y1 * tw + xb) * 4;
          var w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
          od[o] = td[o00] * w00 + td[o10] * w10 + td[o01] * w01 + td[o11] * w11;
          od[o + 1] = td[o00 + 1] * w00 + td[o10 + 1] * w10 + td[o01 + 1] * w01 + td[o11 + 1] * w11;
          od[o + 2] = td[o00 + 2] * w00 + td[o10 + 2] * w10 + td[o01 + 2] * w01 + td[o11 + 2] * w11;
          od[o + 3] = Math.max(0, Math.min(1, (1.002 - r) * R)) * 255;
        }
      }
      ctx.putImageData(out, 0, 0);
    }
    function onResize() {
      clearTimeout(mapTimer);
      mapTimer = setTimeout(function () {
        if (ovalOn) { ovalResize(); clock.kick(); return; }
        if (flatOn) { flatResize(); clock.kick(); return; }
        var rebuilt = buildLayers(); paintMap(false); clock.kick(); if (rebuilt) cur.lc = null;
      }, 120);
    }
    if ("ResizeObserver" in window) { var ro = new ResizeObserver(onResize); ro.observe(stage); ro.observe(flatEl); ro.observe(ovalEl); } else window.addEventListener("resize", onResize);

    /* ----- the day's events at the pin: dawn, sunrise, true noon, sunset, dusk, daylight, moonrise and moonset ----- */
    var evCache = null;
    function dayBounds(ms) {
      var z = zoneAt(ms), local = new Date(ms + z.off * 3600000), y = local.getUTCFullYear(), mo = local.getUTCMonth(), d = local.getUTCDate(), start = null, end = null;
      if (z.tz && z.tz !== "UTC") {
        try {
          start = Astro.localToUtc(y, mo + 1, d, 0, 0, z.tz).ms; var nx = new Date(Date.UTC(y, mo, d + 1));
          end = Astro.localToUtc(nx.getUTCFullYear(), nx.getUTCMonth() + 1, nx.getUTCDate(), 0, 0, z.tz).ms;
        } catch (e) { start = null; }
      }
      if (start === null) { start = Date.UTC(y, mo, d) - z.off * 3600000; end = start + 86400000; }
      return { start: start, end: end, y: y, mo: mo, d: d };
    }
    function tms(t) { return t && t.date ? t.date.getTime() : null; }
    function sunTimes(start, end, ob) {
      var r = { rise: null, set: null, dawn: null, dusk: null, noon: null, noonAlt: null };
      function within(t) { return t !== null && t >= start && t < end ? t : null; }
      try { r.rise = within(tms(A.SearchRiseSet(A.Body.Sun, ob, +1, new Date(start), 1.05))); } catch (e) { /* none */ }
      try { r.set = within(tms(A.SearchRiseSet(A.Body.Sun, ob, -1, new Date(start), 1.05))); } catch (e) { /* none */ }
      try { r.dawn = within(tms(A.SearchAltitude(A.Body.Sun, ob, +1, new Date(start), 1.05, -6))); } catch (e) { /* none */ }
      try { r.dusk = within(tms(A.SearchAltitude(A.Body.Sun, ob, -1, new Date(start), 1.05, -6))); } catch (e) { /* none */ }
      try { var h = A.SearchHourAngle(A.Body.Sun, ob, 0, new Date(start), +1); if (h) { r.noon = within(tms(h.time)); r.noonAlt = h.hor.altitude; } } catch (e) { /* none */ }
      return r;
    }
    function daylightOf(st, start, end, ob) {
      if (st.rise !== null && st.set !== null && st.set > st.rise) return st.set - st.rise;
      var tot = 0, t;                                          // the Sun never rises or sets that day, or does only one of them: count the minutes it is up
      for (t = start; t < end; t += 600000) { var s = sky(t), aa = altAz(place.lat, place.lon, s.sun); if (aa.alt > -0.833) tot += 600000; }
      return tot;
    }
    /* ----- planetary hours ----- */
    function sunSearch(dir, from) { try { return tms(A.SearchRiseSet(A.Body.Sun, new A.Observer(place.lat, place.lon, 0), dir, new Date(from), 1.3)); } catch (e) { return null; } }
    function phDay(r, s, n) {                                   // one planetary day: sunrise r, sunset s, the next sunrise n; 12 day hours, then 12 night hours
      var wd = new Date(r + offAt(r) * 3600000).getUTCDay(), k0 = PH_CH.indexOf(PH_RULER[wd]), dl = (s - r) / 12, nl = (n - s) / 12, hrs = [], i, a, day;
      for (i = 0; i < 24; i++) { day = i < 12; a = day ? r + i * dl : s + (i - 12) * nl; hrs.push({ t0: a, t1: a + (day ? dl : nl), p: PH_CH[(k0 + i) % 7], n: i % 12 + 1, day: day }); }
      return { rise: r, set: s, next: n, wd: wd, ruler: PH_RULER[wd], hrs: hrs };
    }
    function lastBefore(dir, t) {                               // the last sunrise (dir +1) or sunset (dir -1) before t, found by stepping forward from a day and a quarter back, so a short polar-edge day is not skipped
      var H = 3600000, a = sunSearch(dir, t - 30 * H), b, g = 0;
      while (a !== null && g++ < 3) { b = sunSearch(dir, a + 60000); if (b !== null && b < t) a = b; else break; }
      return a !== null && a < t ? a : null;
    }
    function planetHours(st) {                                  // the planetary day of the dial's date, and the one before it (its night ends this morning)
      var r0 = st.rise, s0 = st.set, H = 3600000;
      if (r0 === null || s0 === null || s0 <= r0) return null;
      var r1 = sunSearch(+1, s0); if (r1 === null || r1 <= s0) return null;
      var sm = lastBefore(-1, r0); if (sm === null) return null;
      var rm = lastBefore(+1, sm); if (rm === null) return null;
      return { prev: phDay(rm, sm, r0), cur: phDay(r0, s0, r1) };
    }
    function phNow(ph, ms) {
      var all = ph.prev.hrs.concat(ph.cur.hrs), i;
      for (i = 0; i < all.length; i++) if (ms >= all[i].t0 && ms < all[i].t1) return { h: all[i], i: i, pd: i < 24 ? ph.prev : ph.cur };
      return null;
    }
    function ordn(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
    function hh(t) { return hm(t, offAt(t)); }
    function hlocal(t) { return (((t / 3600000 + offAt(t)) % 24) + 24) % 24; }
    function paintPH(ev, ms) {
      var ph = ev.ph, n = ph ? phNow(ph, ms) : null, pd, html, j;
      if (!ph) {
        setHTML("phnow", readNodes.phNow, "The Sun does not rise and set on every day around this date at the pin (polar day or polar night), so there are no planetary hours.");
        setHTML("phstrip", readNodes.phStrip, ""); setHTML("phlist", readNodes.phList, ""); return;
      }
      pd = n ? n.pd : ph.cur;
      if (n) html = "<b>Hour of " + NAMES[n.h.p] + "</b> &middot; the " + ordn(n.h.n) + " hour of the " + (n.h.day ? "day" : "night") + " &middot; " + hh(n.h.t0) + "&ndash;" + hh(n.h.t1) + '<span class="sc-sm">Traditionally: ' + PH_USE[n.h.p] + ".</span>";
      else html = "The planetary hours of " + PH_DAYNAME[pd.wd] + ".";
      html += '<span class="sc-phday">' + PH_DAYNAME[pd.wd] + " is the day of " + (pd.ruler === "sun" || pd.ruler === "moon" ? "the " : "") + NAMES[pd.ruler] + ": its hours run from sunrise to the next sunrise.</span>";
      setHTML("phnow", readNodes.phNow, html);
      function title(h) { return esc(NAMES[h.p] + ", " + ordn(h.n) + " hour of the " + (h.day ? "day" : "night") + ", " + hh(h.t0) + "–" + hh(h.t1)); }
      function cells(day) {
        var out = "";
        for (j = 0; j < 24; j++) {
          var h = pd.hrs[j]; if (h.day !== day) continue;
          out += '<span class="sc-phc' + (day ? "" : " is-night") + (h.t1 <= ms ? " is-past" : "") + (n && n.h === h ? " is-now" : "") + '" style="background:' + PH_COL[h.p] + '" title="' + title(h) + '"></span>';
        }
        return out;
      }
      setHTML("phstrip", readNodes.phStrip, '<div class="sc-phgrp"><div class="sc-phg">' + cells(true) + '</div><span class="sc-phcap">Day &middot; ' + hh(pd.rise) + " to " + hh(pd.set) + '</span></div><div class="sc-phgrp"><div class="sc-phg">' + cells(false) + '</div><span class="sc-phcap">Night &middot; ' + hh(pd.set) + " to " + hh(pd.next) + "</span></div>");
      function items(day) {
        var out = "";
        for (j = 0; j < 24; j++) {
          var h = pd.hrs[j]; if (h.day !== day) continue;
          out += '<li class="' + (h.t1 <= ms ? "is-past" : "") + (n && n.h === h ? " is-now" : "") + '"><i style="background:' + PH_COL[h.p] + '"></i><span>' + h.n + "</span><b>" + NAMES[h.p] + '</b><span class="t">' + hh(h.t0) + "&ndash;" + hh(h.t1) + "</span></li>";
        }
        return out;
      }
      setHTML("phlist", readNodes.phList, '<div><p class="sc-phcap">Day hours</p><ol>' + items(true) + '</ol></div><div><p class="sc-phcap">Night hours</p><ol>' + items(false) + "</ol></div>");
    }
    function paintHrs(ev, ms) {                                 // the ring on the round dial: the hours of the planetary days that touch this date, at their clock times
      if (!gHrs || !L) return;
      var ph = ev.ph, n = ph ? phNow(ph, ms) : null, key = ev.key + "|" + (ph ? 1 : 0) + "|" + (n ? n.i : -1) + "|" + (W ? 1 : 0) + "|" + L.RM + "|" + small();
      if (key === hrsKey) return;
      hrsKey = key; gHrs.innerHTML = "";
      if (!ph) return;
      var th = small() ? 36 : 28, rO = L.ring ? L.RM - 3 : L.RM - (small() ? 58 : 54), rI = rO - th, rM = (rO + rI) / 2, all = ph.prev.hrs.concat(ph.cur.hrs), nowArc = null;
      all.forEach(function (h) {
        var s0 = Math.max(h.t0, ev.start), s1 = Math.min(h.t1, ev.end); if (s1 <= s0) return;
        var a0 = 180 - hlocal(s0) * 15, a1 = a0 - (s1 - s0) / 3600000 * 15, col = PH_COL[h.p];
        var d = "M" + P(rO, a0) + "A" + f2(rO) + " " + f2(rO) + " 0 0 1 " + P(rO, a1) + "L" + P(rI, a1) + "A" + f2(rI) + " " + f2(rI) + " 0 0 0 " + P(rI, a0) + "Z";
        el("path", { d: d, fill: h.day ? "rgba(22,58,92,0.86)" : "rgba(5,16,30,0.88)", stroke: "rgba(201,165,90,0.75)", "stroke-width": "1.2" }, gHrs);
        el("path", { d: "M" + P(rO, a0) + "A" + f2(rO) + " " + f2(rO) + " 0 0 1 " + P(rO, a1) + "L" + P(rO - 5, a1) + "A" + f2(rO - 5) + " " + f2(rO - 5) + " 0 0 0 " + P(rO - 5, a0) + "Z", fill: col, opacity: "0.95" }, gHrs);
        if (n && n.h === h) nowArc = d;
        if (W && W.GLYPH && W.GLYPH[h.p] && (a0 - a1) * RAD * rM >= th * 0.85) {
          var gp = pol(rM - 2, (a0 + a1) / 2), g = el("g", { transform: "translate(" + f2(gp[0]) + " " + f2(gp[1]) + ") scale(" + f2(th * 0.0092) + ") translate(-50 -50)" }, gHrs);
          g.innerHTML = W.GLYPH[h.p](col);
        }
      });
      if (nowArc) el("path", { d: nowArc, fill: "rgba(255,255,255,0.1)", stroke: "#ffffff", "stroke-width": "2.8", "stroke-linejoin": "round" }, gHrs);
    }
    function events(ms) {
      var b = dayBounds(ms), key = b.start + "|" + place.lat.toFixed(2) + "|" + place.lon.toFixed(2) + "|" + (opt.utc ? "u" : "");
      if (evCache && evCache.key === key) return evCache;
      var ob = new A.Observer(place.lat, place.lon, 0), st = sunTimes(b.start, b.end, ob), ev = { key: key, start: b.start, end: b.end, st: st, moonrise: null, moonset: null, dl: null, dlDelta: null, polar: null };
      try { var mr = tms(A.SearchRiseSet(A.Body.Moon, ob, +1, new Date(b.start), 1.05)); ev.moonrise = mr !== null && mr >= b.start && mr < b.end ? mr : null; } catch (e) { /* none */ }
      try { var ms2 = tms(A.SearchRiseSet(A.Body.Moon, ob, -1, new Date(b.start), 1.05)); ev.moonset = ms2 !== null && ms2 >= b.start && ms2 < b.end ? ms2 : null; } catch (e) { /* none */ }
      ev.dl = daylightOf(st, b.start, b.end, ob);
      if (st.rise === null && st.set === null) ev.polar = ev.dl > 43200000 ? "day" : "night";
      try {
        var pstart = b.start - 86400000, pend = b.start, ps = sunTimes(pstart, pend, ob);
        if (st.rise !== null && st.set !== null && ps.rise !== null && ps.set !== null) ev.dlDelta = ev.dl - (ps.set - ps.rise);
      } catch (e) { /* none */ }
      try { ev.ph = planetHours(st); } catch (e) { ev.ph = null; }
      evCache = ev;
      return ev;
    }

    /* ----- the flat map: the same Earth as an ordinary world map, centred on the middle meridian of the zone the dial reads ----- */
    var FW = 2000, FRT = 80, FMH = 1000, FRB = 60, FH = FRT + FMH + FRB;
    var fS = { key: "", sKey: "", sprKey: "", px: 0, mapLc: null }, fe = {};
    function fx(lon, lc) { return ((((lon - (lc - 180)) % 360) + 360) % 360) / 360 * FW; }
    function fy(lat) { return FRT + (90 - lat) / 180 * FMH; }
    function lonLabel(v) { v = wrap180(v); var a = Math.round(Math.abs(v)); return a === 0 || a === 180 ? a + "°" : a + "°" + (v > 0 ? "E" : "W"); }

    function paintFlatMap(force) {
      var w = flatEl.clientWidth; if (!w) return;
      var dpr = Math.min(2.5, window.devicePixelRatio || 1), px = Math.max(480, Math.min(2880, Math.round(w * dpr))), lc = cur.flc === undefined ? 0 : cur.flc;
      if (!force && px === fS.px && lc === fS.mapLc) return;
      fS.px = px; fS.mapLc = lc;
      var cw = px, ch = Math.round(px / 2); cvFMap.width = cw; cvFMap.height = ch;
      var ctx = cvFMap.getContext("2d");
      if (!texCv) { var g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, "#1a5a86"); g.addColorStop(1, "#0b3158"); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); return; }
      ctx.imageSmoothingEnabled = true; if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
      var off = (((lc % 360) + 360) % 360) / 360 * cw;       // the texture starts at longitude -180, the canvas at lc - 180
      ctx.drawImage(texCv, 0, 0, texCv.width, texCv.height, -off, 0, cw, ch);
      ctx.drawImage(texCv, 0, 0, texCv.width, texCv.height, cw - off, 0, cw, ch);
    }
    function flatResize() {
      var w = flatEl.clientWidth; if (!w) return;
      var dpr = Math.min(2.5, window.devicePixelRatio || 1), pw = Math.max(480, Math.min(2880, Math.round(w * dpr)));
      if (cvFS.width !== pw) { cvFS.width = pw; cvFS.height = Math.round(pw / 2); }
      paintFlatMap(false); fS.key = ""; fS.sprKey = "";
    }

    function buildFlat(lc) {
      var sm = small(), W = FW, RT = FRT, MH = FMH, i, k, m, h, seg;
      fUnder.innerHTML = ""; fOver.innerHTML = "";
      /* under: the graticule (every 15 degrees, so that the meridians are the hours), the paths of the Sun and the Moon, the pin's parallel */
      var gg = el("g", null, fUnder);
      if (opt.grid) {
        var d = "";
        for (k = 1; k < 24; k++) { var xx = f2(k * W / 24); d += "M" + xx + " " + RT + "L" + xx + " " + (RT + MH); }
        for (var la = -75; la <= 75; la += 15) { if (la === 0) continue; var yy = f2(fy(la)); d += "M0 " + yy + "L" + W + " " + yy; }
        el("path", { d: d, fill: "none", stroke: "rgba(255,255,255,0.17)", "stroke-width": "1.6" }, gg);
        el("path", { d: "M0 " + f2(fy(0)) + "L" + W + " " + f2(fy(0)), fill: "none", stroke: "rgba(255,226,150,0.62)", "stroke-width": "2.6" }, gg);
        [23.44, -23.44, 66.56, -66.56].forEach(function (l2) { var y2 = f2(fy(l2)); el("path", { d: "M0 " + y2 + "L" + W + " " + y2, fill: "none", stroke: "rgba(255,226,150,0.4)", "stroke-width": "1.8", "stroke-dasharray": "10 10" }, gg); });
      }
      fe.sunPath = el("line", { x1: 0, x2: W, fill: "none", stroke: "rgba(255,214,96,0.85)", "stroke-width": "3", "stroke-dasharray": "3 14", "stroke-linecap": "round", display: "none" }, gg);
      fe.moonPath = el("line", { x1: 0, x2: W, fill: "none", stroke: "rgba(214,228,255,0.85)", "stroke-width": "3", "stroke-dasharray": "3 14", "stroke-linecap": "round", display: "none" }, gg);
      fe.par = el("line", { x1: 0, x2: W, stroke: "rgba(255,200,64,0.8)", "stroke-width": "2.2" }, gg);
      fe.ecT = ecTrackEls(gg, 7, 3.6); cur.ecf = "";

      /* over: the two rulers, the frame, the pin, the hour marker and the small clock */
      var go = el("g", null, fOver);
      el("rect", { x: 0, y: 0, width: W, height: RT, fill: "#12384f" }, go);
      el("rect", { x: 0, y: RT + MH, width: W, height: FRB, fill: "#12384f" }, go);
      el("rect", { x: 1.5, y: RT, width: W - 3, height: MH, fill: "none", stroke: "rgba(201,165,90,0.9)", "stroke-width": "3" }, go);
      var t5 = "", t15 = "", t60 = "";
      for (m = 0; m <= 288; m++) {                             // a tick every 5 minutes: hour 0 at the right edge, 12 in the middle, 24 at the left (the Sun walks west, to the left)
        var xh = f2(W * (288 - m) / 288), len = m % 12 === 0 ? 24 : m % 3 === 0 ? 15 : 8;
        seg = "M" + xh + " " + RT + "L" + xh + " " + (RT - len);
        if (m % 12 === 0) t60 += seg; else if (m % 3 === 0) t15 += seg; else t5 += seg;
      }
      el("path", { d: t5, fill: "none", stroke: "rgba(239,228,198,0.34)", "stroke-width": "1.4" }, go);
      el("path", { d: t15, fill: "none", stroke: "rgba(239,228,198,0.62)", "stroke-width": "1.8" }, go);
      el("path", { d: t60, fill: "none", stroke: "#efe4c6", "stroke-width": "3" }, go);
      for (h = 0; h <= 24; h++) {
        if (sm && h % 3 !== 0) continue;
        var tx = el("text", { x: f2(W * (24 - h) / 24), y: 32, "text-anchor": h === 24 ? "start" : h === 0 ? "end" : "middle", "dominant-baseline": "central", "font-family": SANS, "font-size": sm ? 46 : 34, "font-weight": 600, fill: "#efe4c6", "font-variant-numeric": "tabular-nums" }, go);
        if (h === 24) tx.setAttribute("x", 12); if (h === 0) tx.setAttribute("x", W - 12);
        tx.textContent = h;
      }
      var lt = "";
      for (k = 0; k <= 24; k++) { var xl = f2(k * W / 24); lt += "M" + xl + " " + (RT + MH) + "L" + xl + " " + (RT + MH + (k % 2 === 0 ? 18 : 10)); }
      el("path", { d: lt, fill: "none", stroke: "rgba(239,228,198,0.6)", "stroke-width": "2" }, go);
      for (k = 0; k <= 24; k += sm ? 4 : 2) {
        var lx = el("text", { x: f2(k * W / 24), y: RT + MH + 40, "text-anchor": k === 0 ? "start" : k === 24 ? "end" : "middle", "dominant-baseline": "central", "font-family": SANS, "font-size": sm ? 40 : 30, "font-weight": 500, fill: "#cdbf9b" }, go);
        if (k === 0) lx.setAttribute("x", 12); if (k === 24) lx.setAttribute("x", W - 12);
        lx.textContent = lonLabel(lc - 180 + k * 15);
      }
      /* the pin */
      fe.pin = el("g", null, fOver);
      el("circle", { r: 15, fill: "rgba(255,200,64,0.22)", stroke: "#ffc840", "stroke-width": "3" }, fe.pin); el("circle", { r: 5.5, fill: "#ffc840" }, fe.pin);
      fe.pinTxt = el("text", { x: 22, y: -16, fill: "#fff", "font-size": sm ? 44 : 32, "font-weight": 600, "font-family": SANS, "paint-order": "stroke", stroke: "rgba(4,12,24,0.9)", "stroke-width": "7", "stroke-linejoin": "round" }, fe.pin);
      /* the hour marker: where the Sun stands at the clock time of the zone (the gold hand of the round clock, opened out) */
      fe.hourMk = el("g", null, fOver);
      el("line", { x1: 0, y1: RT, x2: 0, y2: RT + MH, stroke: "rgba(255,210,63,0.5)", "stroke-width": "2.4", "stroke-dasharray": "14 10" }, fe.hourMk);
      el("path", { d: "M0 " + (RT + 12) + "L-17 " + (RT - 26) + "L17 " + (RT - 26) + "Z", fill: "#ffd23f", stroke: "#3a2a00", "stroke-width": "2", "stroke-linejoin": "round" }, fe.hourMk);
      /* the small clock, bottom left, with the three hands */
      var R = sm ? 178 : 126, dl = miniDial(fOver, R, 30 + R, RT + MH - R - 30, "f");
      fe.hM = dl.hM; fe.hH = dl.hH; fe.hS = dl.hS;
    }

    /* the Sun and the Moon drawn on the flat map: ctx with the map's top-left corner at (ox, oy), k pixels to a unit of the 2000-unit width; a body near an edge is drawn again on the other side */
    function flatSprites(ctx, k, ox, oy, sk, lc, illum, ec) {
      var s = small() ? 2.3 : 1.55;
      function at(lon, lat, fn, half) {
        var x = fx(lon, lc), y = fy(lat) - FRT, w = half * 2 * s * k;
        [-FW, 0, FW].forEach(function (dx) {
          var X = ox + (x + dx) * k; if (X + w / 2 < ox - 1 || X - w / 2 > ox + FW * k + 1) return;
          fn(X, oy + y * k, w);
        });
      }
      ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, FW * k, FMH * k); ctx.clip();
      at(sk.moon.lon, sk.moon.lat, function (X, Y, w) {
        var rg = ctx.createRadialGradient(X, Y, 0, X, Y, 0.4667 * w), lit = illum;
        rg.addColorStop(0, "rgba(206,224,255," + (0.55 * lit).toFixed(3) + ")"); rg.addColorStop(0.576, "rgba(170,200,255," + (0.2 * lit).toFixed(3) + ")"); rg.addColorStop(1, "rgba(170,200,255,0)");
        ctx.fillStyle = rg; ctx.fillRect(X - w / 2, Y - w / 2, w, w);
        ctx.drawImage(cvMoon, X - w / 2, Y - w / 2, w, w);
      }, MOON_HALF);
      at(sk.sun.lon, sk.sun.lat, function (X, Y, w) { ctx.globalAlpha = ec ? SUN_ECL : 1; ctx.drawImage(cvSunD, X - w / 2, Y - w / 2, w, w); ctx.globalAlpha = 1; }, SUN_HALF);
      if (ec && ec.hit) at(ec.hit.lon, ec.hit.lat, function (X, Y, w) {
        ctx.beginPath(); ctx.arc(X, Y, w / 2, 0, 6.2832); ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.fill(); ctx.lineWidth = Math.max(1.5, w * 0.09); ctx.strokeStyle = "#ffd23f"; ctx.stroke();
        ctx.beginPath(); ctx.arc(X, Y, w * 0.16, 0, 6.2832); ctx.fillStyle = "#000"; ctx.fill(); ctx.lineWidth = Math.max(1, w * 0.04); ctx.strokeStyle = "#fff"; ctx.stroke();
      }, 12);
      ctx.restore();
    }

    function flatDraw(ms, sk, z, lc, psi, illum, tl, mins, secs, force) {
      var W = FW, MH = FMH;
      var key = [opt.grid, small(), lc].join(",");
      if (key !== fS.key || !fe.pin) { buildFlat(lc); fS.key = key; force = true; }
      cur.flc = lc;
      if (fS.mapLc !== lc) paintFlatMap(true);
      var skey = sk.sun.lat.toFixed(2) + "," + sk.sun.lon.toFixed(2) + "," + sk.moon.lat.toFixed(1) + "," + sk.moon.lon.toFixed(1) + "," + illum.toFixed(2) + "," + opt.twi + "," + lc + curEcKey;
      if (skey !== fS.sKey || force) { fS.sKey = skey; drawShadeFlat(cvFShade, lc, sk.sun, sk.moon, illum, opt.twi, curEc); }
      var dx = wrap180(sk.sun.lon - sk.moon.lon) / 360 * W, dy = (sk.moon.lat - sk.sun.lat) / 180 * MH, chi = Math.atan2(dy, dx);
      var iDeg = DEG * Math.acos(Math.max(-1, Math.min(1, -Math.cos(psi * RAD)))), mk = Math.round(iDeg * 3) + "," + Math.round(chi * DEG * 1.5) + (curLec ? "," + curLec.key : "");
      if (mk !== cur.moonKey || force) { cur.moonKey = mk; paintMoon(cvMoon, iDeg, chi, curLec); }
      var sprKey = skey + "|" + mk + "|" + cvFS.width + "|" + small();
      if (sprKey !== fS.sprKey || force) { fS.sprKey = sprKey; var c2 = cvFS.getContext("2d"); c2.clearRect(0, 0, cvFS.width, cvFS.height); flatSprites(c2, cvFS.width / W, 0, 0, sk, lc, illum, curEc); }
      ecPaintTrack("f", lc);
      var px = fx(place.lon, lc), py = fy(place.lat), right = px > W - 360;
      fe.pin.setAttribute("transform", "translate(" + f2(px) + " " + f2(py) + ")");
      fe.pinTxt.setAttribute("text-anchor", right ? "end" : "start"); fe.pinTxt.setAttribute("x", right ? -22 : 22); fe.pinTxt.textContent = place.name;
      fe.par.setAttribute("y1", f2(py)); fe.par.setAttribute("y2", f2(py)); fe.par.setAttribute("display", opt.grid ? "" : "none");
      var tkey = sk.sun.lat.toFixed(1) + "," + sk.moon.lat.toFixed(1) + "," + opt.trk + "," + key;
      if (tkey !== cur.ftrackKey) {
        cur.ftrackKey = tkey;
        [[fe.sunPath, sk.sun.lat], [fe.moonPath, sk.moon.lat]].forEach(function (p) { p[0].setAttribute("display", opt.trk ? "" : "none"); p[0].setAttribute("y1", f2(fy(p[1]))); p[0].setAttribute("y2", f2(fy(p[1]))); });
      }
      fe.hourMk.setAttribute("transform", "translate(" + f2(W * (24 - tl) / 24) + " 0)");
      fe.hH.setAttribute("transform", "rotate(" + f2(tl * 15) + ")");
      fe.hM.setAttribute("transform", "rotate(" + f2(mins * 6) + ")");
      fe.hS.setAttribute("transform", "rotate(" + f2(secs * 6) + ")");
      fe.hS.setAttribute("display", Math.abs(clock.speed) > 600 ? "none" : "");
    }

    /* ----- the small 24-hour clock with the three hands, on the flat map and on the oval (idp keeps the gradient names apart) ----- */
    function miniDial(parent, R, cx, cy, idp, solid) {
      var gd = el("g", { transform: "translate(" + f2(cx) + " " + f2(cy) + ")" }, parent), defs = el("defs", null, gd), h, ids = uid + "-" + idp;
      var ga = el("linearGradient", { id: ids + "gh", x1: 0, y1: 1, x2: 0, y2: 0 }, defs);
      el("stop", { offset: "0", "stop-color": "#ffd23f", "stop-opacity": "0.62" }, ga); el("stop", { offset: "0.5", "stop-color": "#ffd23f", "stop-opacity": "0.26" }, ga); el("stop", { offset: "1", "stop-color": "#ffd23f", "stop-opacity": "0.05" }, ga);
      var gb = el("linearGradient", { id: ids + "gm", x1: 0, y1: 1, x2: 0, y2: 0 }, defs);
      el("stop", { offset: "0", "stop-color": "#7fe3ff", "stop-opacity": "0.62" }, gb); el("stop", { offset: "0.5", "stop-color": "#7fe3ff", "stop-opacity": "0.24" }, gb); el("stop", { offset: "1", "stop-color": "#7fe3ff", "stop-opacity": "0.04" }, gb);
      el("circle", { r: R, fill: solid ? "#061424" : "rgba(5,18,34,0.78)", stroke: "#c9a55a", "stroke-width": "3.2" }, gd);
      var dt = "";
      for (h = 0; h < 24; h++) { var aa = h * 15 * RAD, l1 = h % 6 === 0 ? 0.2 : 0.11; dt += "M" + f2(Math.sin(aa) * R * 0.96) + " " + f2(-Math.cos(aa) * R * 0.96) + "L" + f2(Math.sin(aa) * R * (0.96 - l1)) + " " + f2(-Math.cos(aa) * R * (0.96 - l1)); }
      el("path", { d: dt, fill: "none", stroke: "#efe4c6", "stroke-width": "2.4" }, gd);
      [["24", 0, -1], ["6", 1, 0], ["12", 0, 1], ["18", -1, 0]].forEach(function (n) {
        var t = el("text", { x: f2(n[1] * R * 0.58), y: f2(n[2] * R * 0.58), "text-anchor": "middle", "dominant-baseline": "central", "font-family": SANS, "font-size": R * 0.2, "font-weight": 600, fill: "#efe4c6" }, gd); t.textContent = n[0];
      });
      function kite(Lh, w, kk, tail) { return "M0 " + f2(-Lh) + "L" + f2(w) + " " + f2(-kk * Lh) + "L0 " + f2(tail) + "L" + f2(-w) + " " + f2(-kk * Lh) + "Z"; }
      var gh = el("g", { "class": "sc-hands" }, gd), r = {};
      r.hM = el("path", { d: kite(R * 0.84, R * 0.048, 0.2, R * 0.18), fill: "url(#" + ids + "gm)", stroke: "#7fe3ff", "stroke-width": "2.2", "stroke-linejoin": "round" }, gh);
      r.hH = el("path", { d: kite(R * 0.57, R * 0.075, 0.17, R * 0.17), fill: "url(#" + ids + "gh)", stroke: "#ffd23f", "stroke-width": "2.6", "stroke-linejoin": "round" }, gh);
      r.hS = el("g", null, gh);
      el("line", { x1: 0, y1: R * 0.18, x2: 0, y2: -(R * 0.93), stroke: "#ff5a4a", "stroke-width": "2.4", "stroke-linecap": "round" }, r.hS);
      el("circle", { r: R * 0.075, fill: "rgba(8,24,40,0.55)", stroke: "#ffd23f", "stroke-width": "2.6" }, gh); el("circle", { r: R * 0.03, fill: "#ff5a4a" }, gh);
      return r;
    }

    /* ----- the oval map: the same Earth, night, Sun, Moon and pin on an egg-shaped world map, centred on the middle meridian of the zone the dial reads ----- */
    var oS = { key: "", sKey: "", sprKey: "", px: 0, mapLc: null }, oe = {};

    function paintOvalMap(force) {                             // every pixel of the oval looked up in the picture of the Earth (the inverse of the projection), smoothly
      var w = ovalEl.clientWidth; if (!w) return;
      var dpr = Math.min(2.5, window.devicePixelRatio || 1), px = Math.max(480, Math.min(2400, Math.round(w * dpr))), lc = cur.olc === undefined ? 0 : cur.olc;
      if (!force && px === oS.px && lc === oS.mapLc) return;
      oS.px = px; oS.mapLc = lc;
      var cw = px, ch = Math.round(px / 2), ctx, i, j, k = 0;
      cvOMap.width = cw; cvOMap.height = ch; ctx = cvOMap.getContext("2d");
      if (!tex) {                                              // no picture: a plain sea
        var g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, "#1a5a86"); g.addColorStop(1, "#0b3158");
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cw / 2, ch / 2, cw / 2, ch / 2, 0, 0, 6.2832); ctx.fill(); return;
      }
      var out = ctx.createImageData(cw, ch), od = out.data, td = tex.d, tw = tex.w, th = tex.h;
      for (j = 0; j < ch; j++) {
        var Y = (1 - (j + 0.5) / ch * 2) * SQ2, YY = Y * Y;
        for (i = 0; i < cw; i++, k += 4) {
          var X = ((i + 0.5) / cw * 2 - 1) * 2 * SQ2, rr = X * X / 8 + YY / 2;
          if (rr > 1.004) { od[k + 3] = 0; continue; }
          var z2 = 1 - X * X / 16 - YY / 4; if (z2 < 0.5) z2 = 0.5;
          var z = Math.sqrt(z2), lat = Math.asin(Math.max(-1, Math.min(1, z * Y))) * DEG, lon = 2 * Math.atan2(z * X, 2 * (2 * z2 - 1)) * DEG + lc;
          var fy = (90 - lat) / 180 * th - 0.5, fx = (lon + 180) / 360 * tw - 0.5;
          var y0 = Math.floor(fy), x0 = Math.floor(fx), ty = fy - y0, tx = fx - x0, y1 = y0 + 1;
          if (y0 < 0) y0 = 0; if (y1 > th - 1) y1 = th - 1; if (y0 > th - 1) y0 = th - 1;
          var xa = ((x0 % tw) + tw) % tw, xb = (xa + 1) % tw, o00 = (y0 * tw + xa) * 4, o10 = (y0 * tw + xb) * 4, o01 = (y1 * tw + xa) * 4, o11 = (y1 * tw + xb) * 4;
          var w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
          od[k] = td[o00] * w00 + td[o10] * w10 + td[o01] * w01 + td[o11] * w11;
          od[k + 1] = td[o00 + 1] * w00 + td[o10 + 1] * w10 + td[o01 + 1] * w01 + td[o11 + 1] * w11;
          od[k + 2] = td[o00 + 2] * w00 + td[o10 + 2] * w10 + td[o01 + 2] * w01 + td[o11 + 2] * w11;
          od[k + 3] = rr > 0.97 ? Math.max(0, Math.min(1, (1 - Math.sqrt(rr)) * ch / 2 + 0.5)) * 255 : 255;
        }
      }
      ctx.putImageData(out, 0, 0);
    }
    function ovalResize() {
      var w = ovalEl.clientWidth; if (!w) return;
      var dpr = Math.min(2.5, window.devicePixelRatio || 1), pw = Math.max(480, Math.min(2400, Math.round(w * dpr)));
      if (cvOS.width !== pw) { cvOS.width = pw; cvOS.height = Math.round(pw / 2); }
      paintOvalMap(false); oS.key = ""; oS.sprKey = "";
    }

    function buildOval(lc) {
      var sm = small(), h, k, d, go, la;
      oUnder.innerHTML = ""; oOver.innerHTML = "";
      /* under: the graticule (a meridian every 15 degrees: the hours), the paths of the Sun and the Moon, the pin's parallel, then the hour numbers on the equator */
      var gg = el("g", null, oUnder);
      if (opt.grid) {
        d = "";
        for (k = -11; k <= 11; k++) d += ovalMeridian(k * 15, 3);
        for (la = -75; la <= 75; la += 15) { if (la !== 0) d += ovalParallel(la); }
        el("path", { d: d, fill: "none", stroke: "rgba(255,255,255,0.17)", "stroke-width": "1.6" }, gg);
        el("path", { d: ovalParallel(0), fill: "none", stroke: "rgba(255,226,150,0.62)", "stroke-width": "2.6" }, gg);
        [23.44, -23.44, 66.56, -66.56].forEach(function (l2) { el("path", { d: ovalParallel(l2), fill: "none", stroke: "rgba(255,226,150,0.4)", "stroke-width": "1.8", "stroke-dasharray": "10 10" }, gg); });
      }
      oe.sunPath = el("path", { fill: "none", stroke: "rgba(255,214,96,0.85)", "stroke-width": "3", "stroke-dasharray": "3 14", "stroke-linecap": "round", display: "none" }, gg);
      oe.moonPath = el("path", { fill: "none", stroke: "rgba(214,228,255,0.85)", "stroke-width": "3", "stroke-dasharray": "3 14", "stroke-linecap": "round", display: "none" }, gg);
      oe.par = el("path", { fill: "none", stroke: "rgba(255,200,64,0.8)", "stroke-width": "2.2" }, gg);
      oe.ecT = ecTrackEls(gg, 7, 3.6); cur.eco = "";
      var pw = sm ? 84 : 46, ph = sm ? 62 : 34, fs = sm ? 44 : 25, gp = el("g", null, oUnder);
      go = el("g", null, oOver);
      el("ellipse", { cx: OW / 2, cy: OH / 2, rx: OW / 2 - 1.5, ry: OH / 2 - 1.5, fill: "none", stroke: "rgba(201,165,90,0.9)", "stroke-width": "3" }, go);
      for (h = 0; h <= 24; h++) {                              // hour 12 in the middle, 24 on the left edge, 0 on the right: the Sun walks west, to the left; the two edge ones hang on the frame
        if (sm && h % 3 !== 0) continue;
        var ex = ham(0, (12 - h) * 15)[0], g1 = el("g", { transform: "translate(" + f2(ex) + " " + OH / 2 + ")" }, h === 0 || h === 24 ? go : gp);
        el("rect", { x: -pw / 2, y: -ph / 2, width: pw, height: ph, rx: ph / 2, fill: "rgba(10,36,56,0.9)", stroke: "rgba(201,165,90,0.85)", "stroke-width": "1.8" }, g1);
        var tx = el("text", { x: 0, y: 1, "text-anchor": "middle", "dominant-baseline": "central", "font-family": SANS, "font-size": fs, "font-weight": 600, fill: "#efe4c6", "font-variant-numeric": "tabular-nums" }, g1); tx.textContent = h;
      }
      if (!sm) for (k = -5; k <= 5; k++) {                     // the longitudes, under the hour numbers, every 30 degrees
        var lp = ham(0, k * 30), lt = el("text", { x: f2(lp[0]), y: OH / 2 + 40, "text-anchor": "middle", "dominant-baseline": "central", "font-family": SANS, "font-size": 21, "font-weight": 500, fill: "#e6dcc0", "paint-order": "stroke", stroke: "rgba(4,16,30,0.9)", "stroke-width": 5, "stroke-linejoin": "round" }, gp);
        lt.textContent = lonLabel(lc + k * 30);
      }
      /* over: the frame (above), the pin, the hour marker and the small clock in the corner */
      oe.pin = el("g", null, oOver);
      el("circle", { r: 15, fill: "rgba(255,200,64,0.22)", stroke: "#ffc840", "stroke-width": "3" }, oe.pin); el("circle", { r: 5.5, fill: "#ffc840" }, oe.pin);
      oe.pinTxt = el("text", { x: 22, y: -16, fill: "#fff", "font-size": sm ? 44 : 32, "font-weight": 600, "font-family": SANS, "paint-order": "stroke", stroke: "rgba(4,12,24,0.9)", "stroke-width": "7", "stroke-linejoin": "round" }, oe.pin);
      oe.hourMk = el("g", null, oOver);                        // the gold meridian: where the Sun stands at the clock time of the zone (the gold hand of the round clock, opened out)
      oe.hourLine = el("path", { fill: "none", stroke: "rgba(255,210,63,0.55)", "stroke-width": "2.6", "stroke-dasharray": "14 10" }, oe.hourMk);
      oe.hourTri = el("path", { d: "M0 0L-17 -38L17 -38Z", fill: "#ffd23f", stroke: "#3a2a00", "stroke-width": "2", "stroke-linejoin": "round" }, oe.hourMk);
      var R = sm ? 140 : 100, m = 10, dl = miniDial(oOver, R, m + R, OH - m - R, "o", true);
      oe.hM = dl.hM; oe.hH = dl.hH; oe.hS = dl.hS;
    }

    /* the Sun and the Moon drawn on the oval: ctx with the oval's top-left corner at (ox, oy), k pixels to a unit of the 2000-unit width; a body near the left or right edge is drawn again on the other side */
    function ovalSprites(ctx, k, ox, oy, sk, lc, illum, ec) {
      var s = small() ? 2.3 : 1.55;
      function at(lat, lon, fn, half) {
        var dl = wrap180(lon - lc), p = ham(lat, dl), w = half * 2 * s * k, shifts = [0];
        if (Math.abs(dl) > 135) shifts.push((dl > 0 ? -1 : 1) * OW * Math.cos(lat * RAD));
        shifts.forEach(function (dx) { fn(ox + (p[0] + dx) * k, oy + p[1] * k, w); });
      }
      ctx.save(); ctx.beginPath(); ctx.ellipse(ox + OW * k / 2, oy + OH * k / 2, OW * k / 2, OH * k / 2, 0, 0, 6.2832); ctx.clip();
      at(sk.moon.lat, sk.moon.lon, function (X, Y, w) {
        var rg = ctx.createRadialGradient(X, Y, 0, X, Y, 0.4667 * w), lit = illum;
        rg.addColorStop(0, "rgba(206,224,255," + (0.55 * lit).toFixed(3) + ")"); rg.addColorStop(0.576, "rgba(170,200,255," + (0.2 * lit).toFixed(3) + ")"); rg.addColorStop(1, "rgba(170,200,255,0)");
        ctx.fillStyle = rg; ctx.fillRect(X - w / 2, Y - w / 2, w, w);
        ctx.drawImage(cvMoon, X - w / 2, Y - w / 2, w, w);
      }, MOON_HALF);
      at(sk.sun.lat, sk.sun.lon, function (X, Y, w) { ctx.globalAlpha = ec ? SUN_ECL : 1; ctx.drawImage(cvSunD, X - w / 2, Y - w / 2, w, w); ctx.globalAlpha = 1; }, SUN_HALF);
      if (ec && ec.hit) at(ec.hit.lat, ec.hit.lon, function (X, Y, w) {
        ctx.beginPath(); ctx.arc(X, Y, w / 2, 0, 6.2832); ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.fill(); ctx.lineWidth = Math.max(1.5, w * 0.09); ctx.strokeStyle = "#ffd23f"; ctx.stroke();
        ctx.beginPath(); ctx.arc(X, Y, w * 0.16, 0, 6.2832); ctx.fillStyle = "#000"; ctx.fill(); ctx.lineWidth = Math.max(1, w * 0.04); ctx.strokeStyle = "#fff"; ctx.stroke();
      }, 12);
      ctx.restore();
    }

    function ovalDraw(ms, sk, z, lc, psi, illum, tl, mins, secs, force) {
      var key = [opt.grid, small(), lc].join(",");
      if (key !== oS.key || !oe.pin) { buildOval(lc); oS.key = key; force = true; cur.otrackKey = ""; cur.oparKey = ""; }
      cur.olc = lc;
      if (oS.mapLc !== lc) paintOvalMap(true);
      var skey = sk.sun.lat.toFixed(2) + "," + sk.sun.lon.toFixed(2) + "," + sk.moon.lat.toFixed(1) + "," + sk.moon.lon.toFixed(1) + "," + illum.toFixed(2) + "," + opt.twi + "," + lc + curEcKey;
      if (skey !== oS.sKey || force) { oS.sKey = skey; drawShadeOval(cvOShade, lc, sk.sun, sk.moon, illum, opt.twi, curEc); }
      var pm = ham(sk.moon.lat, wrap180(sk.moon.lon - lc)), ps = ham(sk.sun.lat, wrap180(sk.sun.lon - lc)), dx = ps[0] - pm[0], dy = ps[1] - pm[1];
      if (Math.abs(dx) > OW / 2) dx += (dx > 0 ? -1 : 1) * OW * Math.cos(sk.sun.lat * RAD);      // the Sun and the Moon on opposite edges: the Sun's copy on the near side
      var chi = Math.atan2(dy, dx), iDeg = DEG * Math.acos(Math.max(-1, Math.min(1, -Math.cos(psi * RAD)))), mk = Math.round(iDeg * 3) + "," + Math.round(chi * DEG * 1.5) + (curLec ? "," + curLec.key : "");
      if (mk !== cur.moonKey || force) { cur.moonKey = mk; paintMoon(cvMoon, iDeg, chi, curLec); }
      var sprKey = skey + "|" + mk + "|" + cvOS.width + "|" + small();
      if (sprKey !== oS.sprKey || force) { oS.sprKey = sprKey; var c2 = cvOS.getContext("2d"); c2.clearRect(0, 0, cvOS.width, cvOS.height); ovalSprites(c2, cvOS.width / OW, 0, 0, sk, lc, illum, curEc); }
      ecPaintTrack("o", lc);
      var pp = ham(place.lat, wrap180(place.lon - lc)), half = OW / 2 * Math.sqrt(Math.max(0, 1 - Math.pow((pp[1] - OH / 2) / (OH / 2), 2))), right = pp[0] + (small() ? 520 : 380) > OW / 2 + half;
      oe.pin.setAttribute("transform", "translate(" + f2(pp[0]) + " " + f2(pp[1]) + ")");
      oe.pinTxt.setAttribute("text-anchor", right ? "end" : "start"); oe.pinTxt.setAttribute("x", right ? -22 : 22); oe.pinTxt.textContent = place.name;
      var pkey = place.lat.toFixed(2) + "," + opt.grid;
      if (pkey !== cur.oparKey) { cur.oparKey = pkey; oe.par.setAttribute("d", ovalParallel(place.lat)); oe.par.setAttribute("display", opt.grid ? "" : "none"); }
      var tkey = sk.sun.lat.toFixed(1) + "," + sk.moon.lat.toFixed(1) + "," + opt.trk + "," + key;
      if (tkey !== cur.otrackKey) {
        cur.otrackKey = tkey;
        [[oe.sunPath, sk.sun.lat], [oe.moonPath, sk.moon.lat]].forEach(function (p) { p[0].setAttribute("display", opt.trk ? "" : "none"); if (opt.trk) p[0].setAttribute("d", ovalParallel(p[1])); });
      }
      var dlh = (12 - tl) * 15, hp = ham(0, dlh);
      oe.hourLine.setAttribute("d", ovalMeridian(dlh, 4)); oe.hourTri.setAttribute("transform", "translate(" + f2(hp[0]) + " " + (OH / 2 - (small() ? 46 : 30)) + ")");
      oe.hH.setAttribute("transform", "rotate(" + f2(tl * 15) + ")");
      oe.hM.setAttribute("transform", "rotate(" + f2(mins * 6) + ")");
      oe.hS.setAttribute("transform", "rotate(" + f2(secs * 6) + ")");
      oe.hS.setAttribute("display", Math.abs(clock.speed) > 600 ? "none" : "");
    }

    /* ----- per-instant drawing ----- */
    var cur = { lc: null, sunKey: "", moonKey: "", sp: "", phase: "", text: 0, aria: -1, pl: null, planetsAt: 0, retro: {}, evKey: "", read: {}, trackKey: "", ecr: "", ecf: "", eco: "", ecs: 0, sunOp: "" };
    var readNodes = { clock: q("[data-clock]"), date: q("[data-date]"), placename: q("[data-placename]"), zone: q("[data-zone]"), status: q("[data-status]"), ev: q("[data-ev]"), bar: q("[data-bar]"), barNow: q("[data-bar-now]"), nowRead: q("[data-now-read]"), play: q("[data-play]"), speed: q("[data-speed]"), when: q("[data-when]"), saveLab: q("[data-save-lab]"), phNow: q("[data-ph-now]"), phStrip: q("[data-ph-strip]"), phList: q("[data-ph-list]"), birth: q("[data-birth]"), birthT: q("[data-birth-t]"), birthReset: q("[data-birth-reset]"), birthBack: q("[data-birth-back]") };
    function setText(key, node, txt) { if (cur.read[key] !== txt) { cur.read[key] = txt; node.textContent = txt; } }
    function setHTML(key, node, html) { if (cur.read[key] !== html) { cur.read[key] = html; node.innerHTML = html; } }
    function setT(node, x, y, extra) { node.setAttribute("transform", "translate(" + f2(x) + " " + f2(y) + ")" + (extra || "")); }
    function place2(elm, x, y) { elm.style.left = f2(50 + x / 10) + "%"; elm.style.top = f2(50 + y / 10) + "%"; }

    function lonsAt(ms, sk) {
      var now = performance.now();
      if (!cur.pl || now - cur.planetsAt > 250 || Math.abs(ms - cur.pl.ms) > 3600000 * 6) {
        var o = { ms: ms };
        BODIES.forEach(function (k) {
          o[k] = k === "sun" ? sk.sunLon : k === "moon" ? sk.moonLon : E.lonOf(k, ms);
          if (k !== "sun" && k !== "moon" && k !== "node") cur.retro[k] = isFinite(o[k]) && E.speedOf(k, ms) < 0;
        });
        cur.pl = o; cur.planetsAt = now;
      } else { cur.pl.sun = sk.sunLon; cur.pl.moon = sk.moonLon; }
      return cur.pl;
    }

    function render(ms, force) {
      var flat = flatOn, oval = ovalOn;
      if (!flat && !oval && buildLayers()) { force = true; cur.lc = null; cur.sunKey = ""; cur.moonKey = ""; cur.trackKey = ""; }
      var sk = sky(ms), z = zoneAt(ms), lc = z.off * 15, RM = flat || oval ? 0 : L.RM, i;
      var psi = norm(sk.moonLon - sk.sunLon), illum0 = (1 - Math.cos(psi * RAD)) / 2;
      var tl = (((ms / 3600000 + z.off) % 24) + 24) % 24, mins = (tl % 1) * 60, secs = (mins % 1) * 60;
      if (reduce) secs = Math.floor(secs);
      curEc = opt.ecl ? ecAt(sk, oval ? lc : 0) : null; curLec = opt.ecl ? lunarEc(sk) : null; curEcKey = curEc ? "|E" + curEc.key : "";
      var illum = curLec && curLec.mag > 0 ? illum0 * (1 - 0.8 * Math.min(1, curLec.mag)) : illum0;        // inside the Earth's shadow the Moon gives much less light
      if (flat) flatDraw(ms, sk, z, lc, psi, illum, tl, mins, secs, force);
      else if (oval) ovalDraw(ms, sk, z, lc, psi, illum, tl, mins, secs, force);
      else {
      if (cur.lc !== lc) { cur.lc = lc; mapWrap.style.transform = "translate(-50%,-50%) rotate(" + f2(lc) + "deg)"; gGeo.setAttribute("transform", "rotate(" + f2(lc) + ")"); }

      /* the night, only when the Sun or the Moon has moved enough to show */
      var skey = sk.sun.lat.toFixed(2) + "," + sk.sun.lon.toFixed(2) + "," + sk.moon.lat.toFixed(1) + "," + sk.moon.lon.toFixed(1) + "," + illum.toFixed(2) + "," + opt.twi + curEcKey;
      if (skey !== cur.sunKey || force) { cur.sunKey = skey; drawShade(cvShade, sk.sun, sk.moon, illum, opt.twi, curEc); }

      /* the Sun and the Moon over the map */
      var sp = pol(rOf(sk.sun.lat), sk.sun.lon - lc), mp = pol(rOf(sk.moon.lat), sk.moon.lon - lc);
      place2(sunEl, sp[0], sp[1]); place2(moonEl, mp[0], mp[1]);
      var chi = Math.atan2(sp[1] - mp[1], sp[0] - mp[0]), iDeg = DEG * Math.acos(Math.max(-1, Math.min(1, -Math.cos(psi * RAD))));
      var mk = Math.round(iDeg * 3) + "," + Math.round(chi * DEG * 1.5) + (curLec ? "," + curLec.key : "");
      if (mk !== cur.moonKey || force) { cur.moonKey = mk; paintMoon(cvMoon, iDeg, chi, curLec); moonEl.style.setProperty("--lit", illum.toFixed(2)); }
      if (gEclM) {                                                // the middle of the Moon's shadow
        if (curEc && curEc.hit) { var ep = pol(rOf(curEc.hit.lat), curEc.hit.lon - lc); setT(gEclM, ep[0], ep[1]); gEclM.setAttribute("display", ""); } else gEclM.setAttribute("display", "none");
      }
      var so = curEc ? String(SUN_ECL) : ""; if (cur.sunOp !== so) { cur.sunOp = so; sunEl.style.opacity = so; }
      ecPaintTrack("r", 0);

      /* the pin, its parallel, and the paths of the Sun and the Moon */
      var pp = pol(rOf(place.lat), place.lon - lc);
      setT(gPin, pp[0], pp[1]); pinTxt.textContent = place.name;
      gParallel.setAttribute("r", f2(RM * (90 - place.lat) / COLAT)); gParallel.setAttribute("display", opt.grid && L.RM * (90 - place.lat) / COLAT <= RM ? "" : "none");
      var tkey = sk.sun.lat.toFixed(1) + "," + sk.moon.lat.toFixed(1) + "," + opt.trk;
      if (tkey !== cur.trackKey) {
        cur.trackKey = tkey;
        gSunPath.setAttribute("display", opt.trk ? "" : "none"); gMoonPath.setAttribute("display", opt.trk ? "" : "none");
        gSunPath.setAttribute("r", f2(RM * (90 - sk.sun.lat) / COLAT)); gMoonPath.setAttribute("r", f2(RM * (90 - sk.moon.lat) / COLAT));
      }

      /* the rings */
      if (L.ring) {
        var H = E.houses(ms, place.lat, place.lon), mc = H.mc, rho = (place.lon - lc) - mc;
        function at(Lg) { return norm(rho + Lg); }
        gZod.setAttribute("transform", "rotate(" + f2(-rho) + ")");
        for (var s = 0; s < 12; s++) { var sa = at(s * 30 + 15), gp = pol((L.RZ0 + L.RZ1) / 2, sa); signEls[s].setAttribute("transform", "translate(" + f2(gp[0]) + " " + f2(gp[1]) + ") rotate(" + f2(180 - sa) + ") scale(" + SG_SCALE + ") translate(-50 -50)"); }
        if (gHouse) {
          var cusps = H.cusps, cd = "", ad = "", angIdx = { 0: "AC", 3: "IC", 6: "DC", 9: "MC" };
          for (i = 0; i < 12; i++) {
            var seg = "M" + P(L.RZ1, at(cusps[i])) + "L" + P(L.RH1, at(cusps[i]));
            if (angIdx[i]) ad += seg; else cd += seg;
            var nxt = cusps[(i + 1) % 12], mid = cusps[i] + norm(nxt - cusps[i]) / 2, np = pol((L.RZ1 + L.RH1) / 2, at(mid));
            numEls[i].setAttribute("x", f2(np[0])); numEls[i].setAttribute("y", f2(np[1]));
            if (angIdx[i]) { var ap = pol((L.RZ1 + L.RH1) / 2, at(cusps[i])); setT(angEls[angIdx[i]], ap[0], ap[1]); }
          }
          cuspPath.setAttribute("d", cd); anglePath.setAttribute("d", ad);
          var m1 = pol(L.RB0 - 2, place.lon - lc), m2 = pol(L.RB0 - 2, place.lon - lc + 180);
          mcLine.setAttribute("x2", f2(m1[0])); mcLine.setAttribute("y2", f2(m1[1])); icLine.setAttribute("x2", f2(m2[0])); icLine.setAttribute("y2", f2(m2[1]));
        }
        if (gPl) {
          var lons = lonsAt(ms, sk), items = [];
          BODIES.forEach(function (k) { var ok = isFinite(lons[k]); plEls[k].g.setAttribute("display", ok ? "" : "none"); if (ok) items.push({ key: k, lon: lons[k], ang: at(lons[k]), w: 33 }); });
          W.spread(items);
          items.forEach(function (it) {
            var e = plEls[it.key], b = pol(L.RP, it.ang), tr = at(it.lon), rEnd = L.RH1 || L.RZ1;
            e.bead.setAttribute("transform", "translate(" + f2(b[0]) + " " + f2(b[1]) + ")");
            e.lead.setAttribute("d", "M" + P(L.RP - L.RPB, it.ang) + "L" + P(rEnd + 8, tr) + "L" + P(rEnd, tr));
            e.retro.setAttribute("display", cur.retro[it.key] === true ? "" : "none");
            e.title.textContent = NAMES[it.key] + " " + signText(it.lon) + (cur.retro[it.key] ? ", retrograde" : "");
          });
        }
      }

      /* the hands: the clock time of the zone */
      hHour.setAttribute("transform", "rotate(" + f2(tl * 15) + ")");
      hMin.setAttribute("transform", "rotate(" + f2(mins * 6) + ")");
      hSec.setAttribute("transform", "rotate(" + f2(secs * 6) + ")");
      hSec.setAttribute("display", Math.abs(clock.speed) > 600 ? "none" : "");
      }

      /* the words */
      var lh = Math.floor(tl), lm = Math.floor(mins), ls = Math.floor(secs), loc = new Date(ms + z.off * 3600000);
      readNodes.clock.innerHTML = two(lh) + ":" + two(lm) + '<span class="sc-sec">:' + two(ls) + "</span>";
      if (cur.read.clockT !== lh + ":" + lm + ":" + ls) cur.read.clockT = lh + ":" + lm + ":" + ls;
      setText("date", readNodes.date, DAYS[loc.getUTCDay()] + " " + loc.getUTCDate() + " " + MONTHS[loc.getUTCMonth()] + " " + loc.getUTCFullYear());
      setText("placename", readNodes.placename, place.name);
      setText("zone", readNodes.zone, z.label);
      var live = clock.isLive(), spd = Math.abs(clock.speed), spLab = "";
      for (i = 0; i < SPEEDS.length; i++) if (SPEEDS[i][0] === spd) spLab = SPEEDS[i][1];
      setText("status", readNodes.status, live ? "Live: the sky right now" : (clock.playing ? "Simulated: " + (spLab || "×" + spd) + (clock.speed < 0 ? ", backwards" : "") : "Simulated: paused"));
      readNodes.status.classList.toggle("is-sim", !live);
      setHTML("play", readNodes.play, clock.playing ? IC.pause : IC.play);
      readNodes.play.setAttribute("aria-label", clock.playing ? "Pause" : "Play");
      setText("speed", readNodes.speed, spLab || "×" + spd);
      if (document.activeElement !== readNodes.when && performance.now() - cur.text > 400) { var wl = new Date(ms + z.off * 3600000).toISOString().slice(0, 16); if (readNodes.when.value !== wl) readNodes.when.value = wl; }

      if (performance.now() - cur.text > 250 || force) {
        cur.text = performance.now();
        var ev = events(ms), ob = altAz(place.lat, place.lon, sk.sun), mo = altAz(place.lat, place.lon, sk.moon), st = ev.st;
        function row(k, label, t, extra) {
          var cls = t === null ? "is-none" : t < ms ? "is-past" : "";
          return '<div class="sc-evr ' + cls + '" data-k="' + k + '"><dt>' + label + "</dt><dd>" + (t === null ? "&ndash;" : hm(t, offAt(t))) + (extra || "") + "</dd></div>";
        }
        var evh = "", nextK = null, bestT = 1e20;
        [["dawn", st.dawn], ["rise", st.rise], ["noon", st.noon], ["set", st.set], ["dusk", st.dusk]].forEach(function (p) { if (p[1] !== null && p[1] >= ms && p[1] < bestT) { bestT = p[1]; nextK = p[0]; } });
        evh += row("dawn", "Dawn", st.dawn) + row("rise", "Sunrise", st.rise) + row("noon", "True noon", st.noon, st.noonAlt !== null ? ' <span class="sc-sm">' + (st.noonAlt >= 0 ? Math.round(st.noonAlt) + "° high" : Math.round(-st.noonAlt) + "° below the horizon") + "</span>" : "") + row("set", "Sunset", st.set) + row("dusk", "Dusk", st.dusk);
        var dlTxt = ev.polar === "day" ? "24:00 (the Sun does not set)" : ev.polar === "night" ? "0:00 (the Sun does not rise)" : dur(ev.dl);
        evh += '<div class="sc-evr sc-dl"><dt>Daylight hours</dt><dd>' + dlTxt + (ev.dlDelta !== null && Math.abs(ev.dlDelta) >= 30000 ? ' <span class="sc-sm">' + (ev.dlDelta > 0 ? "+" : "&minus;") + Math.round(Math.abs(ev.dlDelta) / 60000 * 10) / 10 + " min on yesterday</span>" : "") + "</dd></div>";
        setHTML("ev", readNodes.ev, evh);
        var nxEl = readNodes.ev.querySelector('[data-k="' + nextK + '"]'); readNodes.ev.querySelectorAll(".is-next").forEach(function (x) { x.classList.remove("is-next"); }); if (nxEl) nxEl.classList.add("is-next");
        /* the daylight bar: night, twilight, day, twilight, night over the local day, with a mark for now */
        var span = ev.end - ev.start, fr = function (t) { return Math.max(0, Math.min(100, (t - ev.start) / span * 100)); };
        var NIGHT = "#0b1a2c", TW = "#355a86", DAY = "#f0b94a", g2 = [];
        if (ev.polar === "day") g2 = [DAY + " 0%", DAY + " 100%"];
        else if (ev.polar === "night") g2 = [NIGHT + " 0%", NIGHT + " 100%"];
        else {
          var dn = st.dawn !== null ? fr(st.dawn) : (st.rise !== null ? fr(st.rise) : 0), sr = st.rise !== null ? fr(st.rise) : dn, ss = st.set !== null ? fr(st.set) : 100, du = st.dusk !== null ? fr(st.dusk) : ss;
          g2 = [NIGHT + " 0%", NIGHT + " " + f2(dn) + "%", TW + " " + f2((dn + sr) / 2) + "%", DAY + " " + f2(sr) + "%", DAY + " " + f2(ss) + "%", TW + " " + f2((ss + du) / 2) + "%", NIGHT + " " + f2(du) + "%", NIGHT + " 100%"];
        }
        readNodes.bar.style.background = "linear-gradient(90deg," + g2.join(",") + ")";
        readNodes.barNow.style.left = f2(fr(ms)) + "%";
        var phase = E.PHASES[(psi < 1.5 || psi > 358.5) ? 0 : Math.floor(((psi + 22.5) % 360) / 45)];
        function above(a) { return a.alt > -0.833 ? Math.round(a.alt) + "° high, " + COMPASS[Math.round(a.az / 22.5) % 16] : Math.abs(Math.round(a.alt)) + "° below the horizon"; }
        var nowh = '<p class="sc-line"><b>Sun</b> over ' + latText(sk.sun.lat) + " " + lonText(sk.sun.lon) + " &middot; at the pin " + above(ob) + "</p>" +
          '<p class="sc-line"><b>Moon</b> ' + phase + ", " + Math.round(illum0 * 100) + "% lit &middot; over " + latText(sk.moon.lat) + " " + lonText(sk.moon.lon) + " &middot; at the pin " + above(mo) + "</p>" +
          '<p class="sc-line sc-moonev"><b>Moonrise</b> ' + (ev.moonrise !== null ? hm(ev.moonrise, offAt(ev.moonrise)) : "&ndash;") + " &middot; <b>Moonset</b> " + (ev.moonset !== null ? hm(ev.moonset, offAt(ev.moonset)) : "&ndash;") + "</p>" +
          '<p class="sc-line sc-signs">Sun in ' + signText(sk.sunLon) + " &middot; Moon in " + signText(sk.moonLon) + "</p>";
        setHTML("nowread", readNodes.nowRead, nowh);
        if (birth) { var away = !(Math.abs(ms - birth.ms) < 90000 && !clock.playing); if (birth.away !== away) { birth.away = away; readNodes.birthReset.hidden = !away; } }
        paintPH(ev, ms); if (!flat && !oval) paintHrs(ev, ms);
      }
      var minute = Math.floor(ms / 60000);
      if (minute !== cur.aria) {
        cur.aria = minute;
        var lab = "Sun and Moon clock. " + DAYS[loc.getUTCDay()] + " " + loc.getUTCDate() + " " + MONTHS[loc.getUTCMonth()] + ", " + lh + ":" + two(lm) + " in " + place.name + ". The Sun is over " + latText(sk.sun.lat) + " " + lonText(sk.sun.lon) + ", the Moon over " + latText(sk.moon.lat) + " " + lonText(sk.moon.lon) + ".";
        stage.setAttribute("aria-label", lab); flatEl.setAttribute("aria-label", lab); ovalEl.setAttribute("aria-label", lab);
      }
      last.ms = ms; last.sk = sk; last.ill = illum;
      if (ecSel && performance.now() - cur.ecs > 200) { cur.ecs = performance.now(); ecSyncSlider(ms); }
    }
    var last = { ms: -1, sk: null, ill: null };

    /* ----- controls ----- */
    function speedIndex() { for (var i = 0; i < SPEEDS.length; i++) if (SPEEDS[i][0] === Math.abs(clock.speed)) return i; return 0; }
    function setSpeedIdx(i) { i = Math.max(0, Math.min(maxSpeed, i)); clock.setSpeed((clock.speed < 0 ? -1 : 1) * SPEEDS[i][0]); }
    q("[data-play]").addEventListener("click", function () { if (clock.playing) clock.pause(); else clock.play(); });
    q("[data-live]").addEventListener("click", function () { endBirth(); clock.live(); });
    q("[data-slow]").addEventListener("click", function () { setSpeedIdx(speedIndex() - 1); });
    q("[data-fast]").addEventListener("click", function () { setSpeedIdx(speedIndex() + 1); if (!clock.playing) clock.play(); });
    host.querySelectorAll("[data-step]").forEach(function (b) { b.addEventListener("click", function () { clock.set(clock.now() + parseInt(b.getAttribute("data-step"), 10)); }); });
    function go() {
      var v = readNodes.when.value; if (!v) return;
      var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v); if (!m) return;
      var z = zoneAt(clock.now()), t;
      if (z.tz && z.tz !== "UTC") { try { t = Astro.localToUtc(+m[1], +m[2], +m[3], +m[4], +m[5], z.tz).ms; } catch (e) { t = NaN; } }
      if (!isFinite(t)) t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - z.off * 3600000;
      if (isFinite(t)) clock.set(t);
    }
    q("[data-go]").addEventListener("click", go);
    readNodes.when.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } });
    readNodes.when.addEventListener("change", go);
    q("[data-event]").addEventListener("change", function (e) {
      var sel = e.target, v = sel.value, now = clock.now(), t = null, d0 = new Date(now), ob;
      try {
        if (v === "full") { var r1 = A.SearchMoonPhase(180, d0, 40); t = r1 && r1.date.getTime(); }
        else if (v === "new") { var r2 = A.SearchMoonPhase(0, d0, 40); t = r2 && r2.date.getTime(); }
        else if (v === "season") {
          var y = d0.getUTCFullYear(), c = [];
          [y, y + 1].forEach(function (yy) { var ss = A.Seasons(yy); [ss.mar_equinox, ss.jun_solstice, ss.sep_equinox, ss.dec_solstice].forEach(function (x) { c.push(x.date.getTime()); }); });
          c = c.filter(function (x) { return x > now + 1000; }).sort(function (a, b) { return a - b; }); t = c[0];
        } else if (v === "rise" || v === "set") { ob = new A.Observer(place.lat, place.lon, 0); var r3 = A.SearchRiseSet(A.Body.Sun, ob, v === "rise" ? +1 : -1, d0, 2); t = r3 && r3.date.getTime(); }
      } catch (err) { t = null; }
      sel.value = "";
      if (t) clock.set(t);
    });

    /* ----- eclipses: Previous / Next jump to the greatest eclipse, the card says what it is and what it looks like from the pin, the slider walks through it ----- */
    var ecN = { soon: q("[data-ecl-soon]"), card: q("[data-ecl-card]"), title: q("[data-ecl-title]"), body: q("[data-ecl-body]"), sl: q("[data-ecl-sl]"), sll: q("[data-ecl-sll]") };
    function ecDate(t) { var d = new Date(t + offAt(t) * 3600000); return DAYS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear(); }
    function ecClock(t, secs) { var d = new Date(t + offAt(t) * 3600000); return d.getUTCHours() + ":" + two(d.getUTCMinutes()) + (secs ? ":" + two(d.getUTCSeconds()) : ""); }
    function ecBuildTrack(e) {                                  // the line the middle of the shadow draws across the Earth (a central eclipse only), one point every 90 seconds
      var seg = null, t;
      e.track = [];
      if (e.body !== "solar") return;
      for (t = e.peak - e.win * 60000; t <= e.peak + e.win * 60000; t += 90000) {
        var h = ecAt(sky(t), 0), p = h && h.hit;
        if (p) { if (!seg) { seg = []; e.track.push(seg); } seg.push([p.lat, p.lon]); } else seg = null;
      }
    }
    function ecPaintTrack(which, lc) {
      var hold = which === "r" ? gEclT : which === "f" ? fe.ecT : oe.ecT;
      if (!hold) return;
      var on = ecSel && opt.ecl && ecSel.track && ecSel.track.length, key = (on ? ecSel.id : "") + "|" + lc, d = "";
      if (cur["ec" + which] === key) return;
      cur["ec" + which] = key;
      if (on) {
        if (which === "r") d = ecPathD(ecSel.track, function (la, lo) { return la < -59.5 ? null : pol(rOf(la), lo); }, function () { return false; });
        else if (which === "f") d = ecPathD(ecSel.track, function (la, lo) { return [fx(lo, lc), fy(la)]; }, function (a, b) { return Math.abs(a[0] - b[0]) > 400; });
        else d = ecPathD(ecSel.track, function (la, lo) { return ham(la, wrap180(lo - lc)); }, function (a, b) { return Math.abs(a[0] - b[0]) > 400; });
      }
      hold.base.setAttribute("d", d); hold.line.setAttribute("d", d);
    }
    function ecPaintCard() {
      var e = ecSel, h = [], pn = esc(place.name), sp = function (a, b) { return ecClock(e.peak - a * 60000) + " to " + ecClock(e.peak + b * 60000); };
      if (!e) return;
      ecN.title.textContent = ecName(e) + " \u00b7 " + ecDate(e.peak);
      h.push('<p class="sc-ecl-l"><b>Greatest eclipse</b> ' + ecClock(e.peak) + " (" + hm(e.peak, 0) + " UTC)" + (e.body === "solar" && typeof e.lat === "number" && isFinite(e.lat) ? ", over " + latText(e.lat) + " " + lonText(e.lon) : "") + ". Times are on the clock&rsquo;s zone: " + esc(zoneAt(e.peak).label) + ".</p>");
      if (e.body === "solar") {
        h.push('<p class="sc-ecl-l">' + (e.kind === "total" ? "The Moon covers the whole Sun along the gold line (a narrow path); the soft dark patch round it sees a partial eclipse."
          : e.kind === "annular" ? "The Moon is too far away to cover the whole Sun, so a bright ring is left along the gold line (" + Math.round((e.obsc || 0) * 100) + "% of the Sun covered at most); the soft dark patch round it sees a partial eclipse."
          : "The middle of the Moon&rsquo;s shadow passes " + Math.max(0, Math.round((e.dist || 0) - RE_KM)).toLocaleString("en-GB") + " km beyond the edge of the Earth, so nowhere sees the Sun covered completely: only a partial eclipse, in the dark patch.") + "</p>");
        var L = null;
        try { var L0 = A.SearchLocalSolarEclipse(new Date(e.peak - 2 * 86400000), new A.Observer(place.lat, place.lon, 0)); if (L0 && Math.abs(L0.peak.time.date.getTime() - e.peak) < 86400000) L = L0; } catch (err) { L = null; }
        if (!L) h.push('<p class="sc-ecl-l"><b>At ' + pn + '</b>: not seen from here.</p>');
        else {
          var pk = L.peak, pt = pk.time.date.getTime(), up = pk.altitude > 0, bg = L.partial_begin, en = L.partial_end, kd = L.kind;
          h.push('<p class="sc-ecl-l"><b>At ' + pn + '</b>: ' + (kd === "partial" ? "a partial eclipse" : kd === "total" ? "a total eclipse" : "an annular eclipse") + ", " + Math.round(L.obscuration * 100) + "% of the Sun covered at " + ecClock(pt) + (up ? " (the Sun " + Math.round(pk.altitude) + "&deg; high)" : ", when the Sun is below the horizon (not seen then)") +
            ". It begins " + ecClock(bg.time.date.getTime()) + (bg.altitude < 0 ? " (Sun below the horizon)" : "") + " and ends " + ecClock(en.time.date.getTime()) + (en.altitude < 0 ? " (Sun below the horizon)" : "") + ".</p>");
          if (L.total_begin && L.total_end) { var t1 = L.total_begin.time.date.getTime(), t2 = L.total_end.time.date.getTime(), dd = Math.round((t2 - t1) / 1000); h.push('<p class="sc-ecl-l"><b>' + (kd === "total" ? "Totality" : "The ring") + "</b> " + ecClock(t1, true) + " to " + ecClock(t2, true) + " (" + Math.floor(dd / 60) + " min " + two(dd % 60) + " s).</p>"); }
        }
      } else {
        h.push('<p class="sc-ecl-l">' + (e.kind === "total" ? "The whole Moon passes into the dark inner shadow of the Earth and turns copper-red."
          : e.kind === "partial" ? "Part of the Moon passes into the dark inner shadow of the Earth: a dark bite is seen on her."
          : "The Moon passes only through the faint outer shadow of the Earth, so the dimming is slight and hard to see.") + " It is seen from every place where the Moon is above the horizon.</p>");
        h.push('<p class="sc-ecl-l"><b>Outer shadow</b> ' + sp(e.sdPen, e.sdPen) + (e.sdPart > 0 ? "<br><b>Part in the dark shadow</b> " + sp(e.sdPart, e.sdPart) : "") + (e.sdTot > 0 ? "<br><b>All in the dark shadow</b> " + sp(e.sdTot, e.sdTot) : "") + "</p>");
        var aa = altAz(place.lat, place.lon, sky(e.peak).moon);
        h.push('<p class="sc-ecl-l"><b>At ' + pn + '</b>: ' + (aa.alt > 0 ? "the Moon is " + Math.round(aa.alt) + "&deg; high at the greatest eclipse." : "the Moon is below the horizon at the greatest eclipse (it is seen from the other side of the Earth).") + "</p>");
      }
      ecN.body.innerHTML = h.join("");
    }
    function ecSyncSlider(ms) {
      var e = ecSel;
      if (!e) return;
      var off = Math.round((ms - e.peak) / 60000), a = Math.abs(off);
      if (document.activeElement !== ecN.sl) ecN.sl.value = Math.max(-e.win, Math.min(e.win, off));
      setText("ecsl", ecN.sll, a <= e.win ? (off === 0 ? "At the greatest eclipse" : Math.floor(a / 60) + " h " + two(a % 60) + " min " + (off < 0 ? "before" : "after") + " the greatest eclipse") : (off < 0 ? "Before this eclipse" : "After this eclipse"));
    }
    function ecShow(e) {
      ecSel = e; ecBuildTrack(e);
      ecN.sl.min = -e.win; ecN.sl.max = e.win;
      ecN.card.hidden = false; ecN.soon.hidden = true;
      ecPaintCard();
      clock.set(e.peak); clock.pause();
      cur.ecr = cur.ecf = cur.eco = ""; cur.ecs = 0; cur.read.ecsl = "";
      ecSyncSlider(e.peak); clock.kick();
    }
    function ecGo(dir) {
      var base = clock.now(), e;
      if (ecSel && Math.abs(base - ecSel.peak) <= ecSel.win * 60000) base = ecSel.peak;
      e = ecNear(base, dir);
      if (e) ecShow(e); else { ecN.soon.hidden = false; ecN.soon.textContent = "No eclipse found in that direction."; }
    }
    function ecSoon() {
      var t = Date.now(), e = ecNear(t, 1), dd;
      if (!e || ecSel) return;
      dd = Math.round((e.peak - t) / 86400000);
      ecN.soon.innerHTML = "Next: <b>" + ecName(e) + "</b>, " + ecDate(e.peak) + " (" + (dd < 1 ? "today or tomorrow" : dd < 60 ? "in " + dd + " days" : "in " + Math.round(dd / 30.4) + " months") + ").";
    }
    q("[data-ecl-next]").addEventListener("click", function () { ecGo(1); });
    q("[data-ecl-prev]").addEventListener("click", function () { ecGo(-1); });
    q("[data-ecl-great]").addEventListener("click", function () { if (ecSel) { clock.set(ecSel.peak); clock.pause(); ecSyncSlider(ecSel.peak); } });
    q("[data-ecl-clear]").addEventListener("click", function () { ecSel = null; ecN.card.hidden = true; ecN.soon.hidden = false; cur.ecr = cur.ecf = cur.eco = ""; cur.read.ecsl = ""; ecSoon(); clock.kick(); });
    ecN.sl.addEventListener("input", function () { if (ecSel) { clock.pause(); clock.set(ecSel.peak + (+ecN.sl.value) * 60000); } });
    setTimeout(ecSoon, 900);

    var fs = { on: false, native: false, opener: null };
    /* the pin */
    var placeSel = q("[data-place]");
    function syncPlaceSelect() {
      var v = "__pin";
      if (place.tz && TZP[place.tz] && TZP[place.tz][0] + ", " + TZP[place.tz][1] === place.name) v = place.tz;
      Object.keys(EXTRA).forEach(function (k) { if (EXTRA[k][0] + ", " + EXTRA[k][1] === place.name) v = k; });
      placeSel.value = v;
    }
    function setPlace(p) { place = p; store("tc_astro_place", JSON.stringify(p)); if (birth) birth.pin = false; syncPlaceSelect(); evCache = null; cur.lc = null; if (ecSel) ecPaintCard(); clock.kick(); }
    /* ----- the sky at a birth: paused at that moment, the pin on the birth place (shown, not saved: the reader's own pin comes back with Back to now) ----- */
    var birth = null;
    function showBirth(b) {
      if (birth && birth.pin) { place = birth.prev; syncPlaceSelect(); evCache = null; cur.lc = null; }         /* a second birth opened over the first: start again from the reader's own pin */
      var tz = b.z, ymd = b.d.split("-").map(Number), hh = b.t ? parseInt(b.t, 10) : 12, mi = b.t ? parseInt(b.t.split(":")[1], 10) : 0, ms = NaN, notes = [], pin = null;
      try { ms = Astro.localToUtc(ymd[0], ymd[1], ymd[2], hh, mi, tz).ms; } catch (e) { ms = NaN; }
      readNodes.birth.hidden = false;
      readNodes.birthT.textContent = "";
      if (!isFinite(ms)) { readNodes.birthT.textContent = "The sky at that birth could not be worked out in this browser (its time zone was not recognised)."; readNodes.birthReset.hidden = true; birth = null; return; }
      if (!b.t) notes.push("The birth time is not known, so noon is shown.");
      if (b.p) pin = { name: b.p.n, lat: b.p.a, lon: b.p.o, tz: tz };
      else if (TZP[tz]) { pin = { name: TZP[tz][0] + ", " + TZP[tz][1], lat: TZP[tz][3], lon: TZP[tz][4], tz: tz }; notes.push("The birth place is not given, so the pin is on " + pin.name + ", a city of the same time zone."); }
      else notes.push("The birth place is not given, so the pin stays where it was.");
      var wd = new Date(Date.UTC(ymd[0], ymd[1] - 1, ymd[2])).getUTCDay();
      birth = { ms: ms, prev: place, pin: !!pin, away: false, who: b.n };
      if (pin) { place = pin; syncPlaceSelect(); evCache = null; cur.lc = null; }
      var strong = document.createElement("strong"); strong.textContent = b.n ? "Sky at the birth of " + b.n : "Sky at a birth";
      readNodes.birthT.appendChild(strong);
      readNodes.birthT.appendChild(document.createTextNode(" · " + DAYS[wd] + " " + ymd[2] + " " + MONTHS[ymd[1] - 1] + " " + ymd[0] + ", " + two(hh) + ":" + two(mi) + (b.p || pin ? " · " + place.name : "") + ". The clock is paused here."));
      if (notes.length) { var sm = document.createElement("span"); sm.className = "sc-birth-n"; sm.textContent = notes.join(" "); readNodes.birthT.appendChild(sm); }
      readNodes.birthReset.hidden = true;
      clock.set(ms); clock.pause(); clock.kick();
    }
    function endBirth() {
      readNodes.birth.hidden = true;
      if (!birth) return;
      if (birth.pin) { place = birth.prev; syncPlaceSelect(); evCache = null; cur.lc = null; if (ecSel) ecPaintCard(); }
      birth = null; readNodes.birth.hidden = true; clock.kick();
    }
    readNodes.birthBack.addEventListener("click", function () { endBirth(); clock.live(); });
    readNodes.birthReset.addEventListener("click", function () { if (birth) { clock.set(birth.ms); clock.pause(); } });
    function nearestZone(lat, lon) {                           // the time zone of the nearest known city, if one is within 1500 km
      var best = null, bd = 1e9;
      Object.keys(TZP).forEach(function (k) {
        var t = TZP[k], dl = (t[4] - lon) * RAD, la1 = lat * RAD, la2 = t[3] * RAD;
        var c = Math.acos(Math.max(-1, Math.min(1, Math.sin(la1) * Math.sin(la2) + Math.cos(la1) * Math.cos(la2) * Math.cos(dl)))) * 6371;
        if (c < bd) { bd = c; best = k; }
      });
      return bd < 1500 ? best : "";
    }
    syncPlaceSelect();
    placeSel.addEventListener("change", function () {
      var v = placeSel.value; if (v === "__pin") return;
      var x = EXTRA[v];
      if (x) { setPlace({ name: x[0] + ", " + x[1], lat: x[2], lon: x[3], tz: x[4] }); return; }
      var t = TZP[v]; if (t) setPlace({ name: t[0] + ", " + t[1], lat: t[3], lon: t[4], tz: v });
    });
    q("[data-here]").addEventListener("click", function () {
      if (!navigator.geolocation) return;
      var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* ignore */ }
      navigator.geolocation.getCurrentPosition(function (pos) { setPlace({ name: "Your location", lat: pos.coords.latitude, lon: pos.coords.longitude, tz: tz }); }, function () { /* declined */ }, { timeout: 8000 });
    });
    stage.addEventListener("click", function (ev) {
      if (fs.on) return;
      var r = stage.getBoundingClientRect(), k = 1000 / r.width, x = (ev.clientX - r.left - r.width / 2) * k, y = (ev.clientY - r.top - r.height / 2) * k, d = Math.sqrt(x * x + y * y);
      if (d > L.RM) return;
      var lat = 90 - COLAT * d / L.RM, lon = wrap180(Math.atan2(x, y) * DEG + cur.lc);
      setPlace({ name: latText(lat) + " " + lonText(lon), lat: Math.max(-89.5, Math.min(89.5, lat)), lon: lon, tz: nearestZone(lat, lon) });
    });

    flatEl.addEventListener("click", function (ev) {
      if (fs.on) return;
      var r = flatEl.getBoundingClientRect(), k = FW / r.width, x = (ev.clientX - r.left) * k, y = (ev.clientY - r.top) * k;
      if (y < FRT || y > FRT + FMH) return;
      var lat = 90 - (y - FRT) / FMH * 180, lon = wrap180((cur.flc || 0) - 180 + x / FW * 360);
      setPlace({ name: latText(lat) + " " + lonText(lon), lat: Math.max(-89.5, Math.min(89.5, lat)), lon: lon, tz: nearestZone(lat, lon) });
    });
    ovalEl.addEventListener("click", function (ev) {
      if (fs.on) return;
      var r = ovalEl.getBoundingClientRect(), k = OW / r.width, h = hamInv((ev.clientX - r.left) * k, (ev.clientY - r.top) * k);
      if (!h) return;
      var lat = h[0], lon = wrap180((cur.olc || 0) + h[1]);
      setPlace({ name: latText(lat) + " " + lonText(lon), lat: Math.max(-89.5, Math.min(89.5, lat)), lon: lon, tz: nearestZone(lat, lon) });
    });
    function viewNow() { return ovalOn ? "oval" : flatOn ? "flat" : "round"; }
    function setView(v) {
      flatOn = v === "flat"; ovalOn = v === "oval"; store("tc_sc_view", viewNow());
      host.classList.toggle("is-flat", flatOn || ovalOn); host.classList.toggle("is-oval", ovalOn);
      host.querySelectorAll("[data-view]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === viewNow() ? "true" : "false"); });
      cur.moonKey = ""; cur.sunKey = ""; cur.lc = null; fS.key = ""; fS.sKey = ""; fS.sprKey = ""; oS.key = ""; oS.sKey = ""; oS.sprKey = ""; staticKey = "";
      if (ovalOn) ovalResize(); else if (flatOn) flatResize(); else { buildLayers(); paintMap(false); }
      clock.kick();
    }
    host.querySelectorAll("[data-view]").forEach(function (b) { b.addEventListener("click", function () { var v = b.getAttribute("data-view"); if (v !== viewNow()) setView(v); }); });

    /* the ticks */
    function applyOpts() {
      host.querySelectorAll("[data-opt]").forEach(function (cb) { cb.checked = !!opt[cb.getAttribute("data-opt")]; });
      var zon = !!opt.zod; host.querySelectorAll(".sc-sub input").forEach(function (cb) { cb.disabled = !zon; cb.parentNode.classList.toggle("is-off", !zon); });
    }
    function ensureWheel() {
      if (window.TCWheel) { W = window.TCWheel; return Promise.resolve(); }
      if (wheelLoading) return wheelLoading;
      wheelLoading = new Promise(function (res) {
        var s = document.createElement("script"); s.src = (window.TC && window.TC.ROOT ? window.TC.ROOT : "") + "js/chartwheel.js";
        s.onload = function () { W = window.TCWheel || null; res(); }; s.onerror = function () { res(); }; document.head.appendChild(s);
      });
      return wheelLoading;
    }
    host.querySelectorAll("[data-opt]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var k = cb.getAttribute("data-opt"); opt[k] = cb.checked; store("tc_sc_" + k, cb.checked ? "1" : "0");
        applyOpts();
        var go2 = function () { staticKey = ""; cur.lc = null; cur.sunKey = ""; clock.kick(); };
        if (((k === "zod" && opt.zod) || (k === "hrs" && opt.hrs)) && !W) ensureWheel().then(go2); else go2();
      });
    });
    applyOpts();

    /* ----- full screen: the clock and the time on a dark screen, the screen kept on, Dim and Close ----- */
    var fsBar = q("[data-fs-bar]"), fsOpenB = q("[data-fs-open]"), fsAwakeB = q("[data-fs-awake]"), fsDimB = q("[data-fs-dim]"), fsCloseB = q("[data-fs-close]"), fsNote = q("[data-fs-note]");
    var fsViewRow = q(".sc-viewrow"), fsSide = q(".sc-side"), fsSaid = "", fsSaidT = 0;
    function fsNative() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
    function fsWake() { return window.TCWake || null; }
    function fsPaintNote() {
      var w = fsWake(), t = fsSaid;
      if (!t && w && w.has("sunclock")) { var st = w.state(); if (!st.holding) t = st.refused ? "The browser would not keep the screen on (battery saver?). The clock keeps running." : st.lost ? "The browser let the screen sleep (battery saver?). The clock keeps running." : ""; }
      fsNote.textContent = t;
      if (w) fsAwakeB.setAttribute("aria-pressed", w.has("sunclock") ? "true" : "false");
    }
    function fsSay(t) { fsSaid = t; clearTimeout(fsSaidT); fsSaidT = setTimeout(function () { fsSaid = ""; fsPaintNote(); }, 5000); fsPaintNote(); }
    function fsLayout() {                                       // the size of the map: as large as the screen allows beside or above the time
      if (!fs.on) return;
      var r = host.getBoundingClientRect(), cs = getComputedStyle(host), px = function (v) { return parseFloat(v) || 0; };
      var W = r.width - px(cs.paddingLeft) - px(cs.paddingRight), H = r.height - px(cs.paddingTop) - px(cs.paddingBottom) - fsBar.offsetHeight;
      var land = W > H * 1.15;
      host.classList.toggle("is-fs-land", land);
      var vr = fsViewRow.offsetHeight + px(getComputedStyle(fsViewRow).marginBottom);
      var aw = Math.max(120, W - (land ? fsSide.offsetWidth + 28 : 0)), ah = Math.max(120, H - vr - (land ? 0 : fsSide.offsetHeight + 12) - 6);
      host.style.setProperty("--fs-s", Math.floor(Math.min(aw, ah)) + "px");
      host.style.setProperty("--fs-flat", Math.floor(Math.min(aw, ah * 2000 / 1140)) + "px");
      host.style.setProperty("--fs-oval", Math.floor(Math.min(aw, ah * 2)) + "px");
    }
    function fsDimPaint() { var on = store("tc_sc_fsdim") === "1"; host.classList.toggle("is-dim", fs.on && on); fsDimB.setAttribute("aria-pressed", on ? "true" : "false"); }
    function fsOpen() {
      if (fs.on) return;
      fs.on = true; fs.opener = document.activeElement;
      host.classList.add("is-full"); document.documentElement.classList.add("sc-fs-lock");
      host.setAttribute("role", "dialog"); host.setAttribute("aria-modal", "true"); host.setAttribute("aria-label", "Sun and Moon clock, full screen");
      fsBar.hidden = false; fsDimPaint();
      var w = fsWake();
      fsAwakeB.hidden = !(w && w.supported());
      if (w && w.supported()) w.on("sunclock").then(function (ok) { if (!ok && fs.on) fsPaintNote(); });
      fsPaintNote(); fsLayout();
      try { var f = host.requestFullscreen || host.webkitRequestFullscreen, pr = f && f.call(host); fs.native = !!f; if (pr && pr.catch) pr.catch(function () { fs.native = false; }); } catch (e) { fs.native = false; }
      try { fsCloseB.focus(); } catch (e) { /* ignore */ }
      cur.lc = null; clock.kick();
      setTimeout(fsLayout, 60); setTimeout(fsLayout, 400);
    }
    function fsClose() {
      if (!fs.on) return;
      fs.on = false;
      host.classList.remove("is-full", "is-fs-land", "is-dim"); document.documentElement.classList.remove("sc-fs-lock");
      host.removeAttribute("role"); host.removeAttribute("aria-modal"); host.removeAttribute("aria-label");
      ["--fs-s", "--fs-flat", "--fs-oval"].forEach(function (n) { host.style.removeProperty(n); });
      fsBar.hidden = true; clearTimeout(fsSaidT); fsSaid = ""; fsNote.textContent = "";
      var w = fsWake(); if (w) w.off("sunclock");
      if (fsNative()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* ignore */ } }
      fs.native = false;
      try { if (fs.opener && fs.opener.focus) fs.opener.focus(); } catch (e) { /* ignore */ }
      fs.opener = null; cur.lc = null; clock.kick();
      setTimeout(onResize, 30);
    }
    fsOpenB.addEventListener("click", fsOpen);
    fsCloseB.addEventListener("click", fsClose);
    fsDimB.addEventListener("click", function () { store("tc_sc_fsdim", store("tc_sc_fsdim") === "1" ? "0" : "1"); fsDimPaint(); });
    fsAwakeB.addEventListener("click", function () {
      var w = fsWake(); if (!w) return;
      if (w.has("sunclock")) { w.off("sunclock"); fsSay("The screen may sleep again."); }
      else w.on("sunclock").then(function (ok) { fsSay(ok ? "The screen will stay on." : "The browser would not keep the screen on. Battery saver and low power mode often refuse; it may work once they are off."); });
      fsPaintNote();
    });
    if (fsWake()) fsWake().onChange(function () { if (fs.on) fsPaintNote(); });
    document.addEventListener("keydown", function (e) { if (fs.on && e.key === "Escape") { e.preventDefault(); fsClose(); } });
    function fsChanged() { if (fs.on && fs.native && !fsNative()) fsClose(); else if (fs.on) setTimeout(fsLayout, 60); }
    document.addEventListener("fullscreenchange", fsChanged); document.addEventListener("webkitfullscreenchange", fsChanged);
    window.addEventListener("resize", function () { if (fs.on) fsLayout(); });
    window.addEventListener("orientationchange", function () { if (fs.on) setTimeout(fsLayout, 200); });
    if ("ResizeObserver" in window) { var roFs = new ResizeObserver(function () { if (fs.on) fsLayout(); }); roFs.observe(host); roFs.observe(fsSide); }

    /* ----- Save as a picture: the date and time, the clock as it stands, and the pin ----- */
    var saveBusy = false;
    function setSave(t) { readNodes.saveLab.textContent = t; }
    function svgImage(svgEl, w, h, vb) {
      var clone = svgEl.cloneNode(true); if (vb) clone.setAttribute("viewBox", vb);
      clone.setAttribute("xmlns", NS); clone.setAttribute("width", w); clone.setAttribute("height", h || w); clone.removeAttribute("class"); clone.removeAttribute("aria-hidden"); clone.removeAttribute("focusable");
      clone.setAttribute("style", "overflow:visible");
      return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(clone)); });
    }
    /* the picture's own dress: a night sky in the site's indigo with a few stars, a gold frame, and round the clock a strong yellow outline with a finely graduated scale */
    function paintBackdrop(ctx, Wd, Ht, cx, cy, R) {
      var g = ctx.createLinearGradient(0, 0, 0, Ht); g.addColorStop(0, "#0c1a74"); g.addColorStop(0.5, "#08104a"); g.addColorStop(1, "#040835");
      ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Ht);
      var gl = ctx.createRadialGradient(cx, cy, R * 0.25, cx, cy, R * 1.7); gl.addColorStop(0, "rgba(74,104,236,0.46)"); gl.addColorStop(0.55, "rgba(44,64,180,0.17)"); gl.addColorStop(1, "rgba(8,16,74,0)");
      ctx.fillStyle = gl; ctx.fillRect(0, 0, Wd, Ht);
      var rr = rnd(2029), i, tints = ["255,255,255", "205,222,255", "255,236,190"];
      for (i = 0; i < 380; i++) {
        var x = rr() * Wd, y = rr() * Ht, r = 0.5 + 1.7 * Math.pow(rr(), 3), al = 0.22 + 0.68 * rr(), tt = tints[Math.floor(rr() * 3)];
        ctx.fillStyle = "rgba(" + tt + "," + al.toFixed(2) + ")"; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
      }
      for (i = 0; i < 9; i++) {                                   // a few bright ones with four points
        var bx = 70 + rr() * (Wd - 140), by = 70 + rr() * (Ht - 140), bl = 9 + 11 * rr();
        var bg = ctx.createRadialGradient(bx, by, 0, bx, by, bl); bg.addColorStop(0, "rgba(255,246,214,0.95)"); bg.addColorStop(1, "rgba(255,246,214,0)");
        ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, bl, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = "rgba(255,246,214,0.55)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bx - bl * 1.8, by); ctx.lineTo(bx + bl * 1.8, by); ctx.moveTo(bx, by - bl * 1.8); ctx.lineTo(bx, by + bl * 1.8); ctx.stroke();
      }
      var vg = ctx.createRadialGradient(Wd / 2, Ht / 2, Math.min(Wd, Ht) * 0.45, Wd / 2, Ht / 2, Math.max(Wd, Ht) * 0.78); vg.addColorStop(0, "rgba(0,0,16,0)"); vg.addColorStop(1, "rgba(0,0,16,0.5)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, Wd, Ht);
      ctx.strokeStyle = "rgba(240,208,137,0.92)"; ctx.lineWidth = 3; ctx.strokeRect(20, 20, Wd - 40, Ht - 40);
      ctx.strokeStyle = "rgba(240,208,137,0.42)"; ctx.lineWidth = 1.2; ctx.strokeRect(32, 32, Wd - 64, Ht - 64);
      ctx.fillStyle = "rgba(240,208,137,0.95)";
      [[20, 20], [Wd - 20, 20], [20, Ht - 20], [Wd - 20, Ht - 20]].forEach(function (c) { ctx.beginPath(); ctx.moveTo(c[0], c[1] - 11); ctx.lineTo(c[0] + 11, c[1]); ctx.lineTo(c[0], c[1] + 11); ctx.lineTo(c[0] - 11, c[1]); ctx.closePath(); ctx.fill(); });
    }
    function scaleClasses() {                                    // the five lengths of a ruler: the long ones, the half, the tens, the fives, the single marks
      return [{ len: 30, w: 3.4, a: 1 }, { len: 22, w: 2.6, a: 1 }, { len: 16, w: 1.9, a: 0.95 }, { len: 11, w: 1.5, a: 0.85 }, { len: 6, w: 1.1, a: 0.72 }].map(function (c) { c.p = new Path2D(); return c; });
    }
    function strokeScale(ctx, cls) {
      ctx.save(); ctx.lineCap = "butt";
      cls.forEach(function (c) { ctx.strokeStyle = "rgba(255,214,40," + c.a + ")"; ctx.lineWidth = c.w; ctx.stroke(c.p); });
      ctx.restore();
    }
    function yellowOutline(ctx, path, lw) {                      // the strong yellow line, with a soft glow
      ctx.save(); ctx.lineJoin = "round"; ctx.strokeStyle = YEL; ctx.lineWidth = lw;
      ctx.shadowColor = "rgba(255,205,0,0.75)"; ctx.shadowBlur = 26; ctx.stroke(path); ctx.shadowBlur = 0; ctx.stroke(path); ctx.restore();
    }
    function bezelFlat(ctx, x0, y0, w, h, lc, my, mh) {          // round the flat map: a mark for every degree of longitude along the top and bottom, every degree of latitude at the sides
      var d0 = 12, d1 = 64, cls = scaleClasses(), face = new Path2D(), pa = new Path2D(), pb = new Path2D(), lon, lat, x, y, c;
      face.rect(x0 - d1, y0 - d1, w + 2 * d1, h + 2 * d1); face.rect(x0 - d0, y0 - d0, w + 2 * d0, h + 2 * d0);
      ctx.fillStyle = "rgba(2,6,38,0.8)"; ctx.fill(face, "evenodd");
      for (lon = Math.ceil(lc - 180); lon <= Math.floor(lc + 180); lon++) {
        x = x0 + (lon - (lc - 180)) / 360 * w; c = ((lon % 15) + 15) % 15 === 0 ? 0 : ((lon % 5) + 5) % 5 === 0 ? 2 : 4;
        cls[c].p.moveTo(x, y0 - d1); cls[c].p.lineTo(x, y0 - d1 + cls[c].len); cls[c].p.moveTo(x, y0 + h + d1); cls[c].p.lineTo(x, y0 + h + d1 - cls[c].len);
      }
      for (lat = -90; lat <= 90; lat++) {
        y = my + (90 - lat) / 180 * mh; c = lat % 10 === 0 ? 0 : lat % 5 === 0 ? 2 : 4;
        cls[c].p.moveTo(x0 - d1, y); cls[c].p.lineTo(x0 - d1 + cls[c].len, y); cls[c].p.moveTo(x0 + w + d1, y); cls[c].p.lineTo(x0 + w + d1 - cls[c].len, y);
      }
      strokeScale(ctx, cls);
      pa.rect(x0 - d0, y0 - d0, w + 2 * d0, h + 2 * d0); pb.rect(x0 - d1, y0 - d1, w + 2 * d1, h + 2 * d1);
      yellowOutline(ctx, pa, 3.5); yellowOutline(ctx, pb, 11);
    }
    function bezelOval(ctx, ex, ey, a, b, d0, d1) {              // round the oval map: 720 marks at equal distances along the edge, a long one every 15 degrees
      var cls = scaleClasses(), face = new Path2D(), pa = new Path2D(), pb = new Path2D(), N = 4000, cum = [0], i, px = a, py = 0, j;
      function pt(t, d) { var nx = Math.cos(t) / a, ny = Math.sin(t) / b, nn = Math.sqrt(nx * nx + ny * ny); return [ex + a * Math.cos(t) + nx / nn * d, ey + b * Math.sin(t) + ny / nn * d]; }
      function ring(path, d, rev) { var n = 1440, k, q; for (k = 0; k <= n; k++) { q = pt((rev ? n - k : k) / n * 6.2832, d); if (k === 0) path.moveTo(q[0], q[1]); else path.lineTo(q[0], q[1]); } path.closePath(); }
      ring(face, d1, false); ring(face, d0, true);
      ctx.fillStyle = "rgba(2,6,38,0.8)"; ctx.fill(face, "evenodd");
      for (i = 1; i <= N; i++) { var t = i / N * 6.2832, x = a * Math.cos(t), y = b * Math.sin(t); cum.push(cum[i - 1] + Math.sqrt((x - px) * (x - px) + (y - py) * (y - py))); px = x; py = y; }
      var total = cum[N], nT = 720, at = 0;
      for (j = 0; j < nT; j++) {
        var want = j / nT * total; while (at < N - 1 && cum[at + 1] < want) at++;
        var fr = (want - cum[at]) / Math.max(1e-9, cum[at + 1] - cum[at]), tt = (at + fr) / N * 6.2832, c = j % 30 === 0 ? 0 : j % 10 === 0 ? 2 : j % 5 === 0 ? 3 : 4;
        var o = pt(tt, d1), n2 = pt(tt, d1 - cls[c].len); cls[c].p.moveTo(o[0], o[1]); cls[c].p.lineTo(n2[0], n2[1]);
      }
      strokeScale(ctx, cls);
      ring(pa, d0, false); ring(pb, d1, false);
      yellowOutline(ctx, pa, 3.5); yellowOutline(ctx, pb, 11);
    }
    function savePng() {
      if (saveBusy) return;
      saveBusy = true; setSave("Preparing…");
      var ms = last.ms >= 0 ? last.ms : clock.now(), z = zoneAt(ms), S = 1500, PX = 120, Wd = S + 2 * PX, TOP = 110, EXT = ovalOn ? 44 : 0, BODY = TOP + 200 + EXT;
      var BH = ovalOn ? Math.round(S * OH / OW) : flatOn ? Math.round(S * FH / FW) : S, Ht = BODY + BH + 175 + EXT;
      var loc = new Date(ms + z.off * 3600000), tl = (((ms / 3600000 + z.off) % 24) + 24) % 24;
      var cv = document.createElement("canvas"); cv.width = Wd; cv.height = Ht;
      var ctx = cv.getContext("2d"), cx = PX + S / 2, cy = BODY + S / 2, k = S / 1000;
      paintBackdrop(ctx, Wd, Ht, Wd / 2, BODY + BH / 2, S / 2);
      ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f6ecd0"; ctx.font = "600 60px " + SERIF; ctx.fillText(DAYS[loc.getUTCDay()] + " " + loc.getUTCDate() + " " + MONTHS[loc.getUTCMonth()] + " " + loc.getUTCFullYear(), Wd / 2, TOP);
      ctx.fillStyle = "#ffb02e"; ctx.font = "400 40px " + SANS; ctx.fillText(Math.floor(tl) + ":" + two(Math.floor((tl % 1) * 60)) + "   " + z.label, Wd / 2, TOP + 62);
      var ecL = ecSel && Math.abs(ms - ecSel.peak) <= ecSel.win * 60000 ? ecName(ecSel) + " \u00b7 greatest eclipse " + hm(ecSel.peak, 0) + " UTC" : curEc ? "Solar eclipse under way" : curLec ? "Lunar eclipse under way" : "";
      if (ecL) { ctx.fillStyle = "#ffd23f"; ctx.font = "400 34px " + SANS; ctx.fillText(ecL, Wd / 2, TOP + 118); }
      var body;
      if (!flatOn && !ovalOn) {
        var plate = ctx.createRadialGradient(cx, cy, 0, cx, cy, S / 2); plate.addColorStop(0, L.ring ? "#0d1866" : "#0d2a4a"); plate.addColorStop(1, L.ring ? "#050b33" : "#061424");
        ctx.fillStyle = plate; ctx.beginPath(); ctx.arc(cx, cy, S / 2, 0, 6.2832); ctx.fill();
        var mpx = L.RM * 2 * k;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(cur.lc * RAD); ctx.imageSmoothingEnabled = true; if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        ctx.beginPath(); ctx.arc(0, 0, mpx / 2, 0, 6.2832); ctx.clip();
        ctx.drawImage(cvMap, -mpx / 2, -mpx / 2, mpx, mpx); ctx.drawImage(cvShade, -mpx / 2, -mpx / 2, mpx, mpx); ctx.restore();
        var sprite = function (elm, canv, wUnits) {
          var left = parseFloat(elm.style.left), top = parseFloat(elm.style.top), px2 = cx + (left - 50) / 100 * S, py2 = cy + (top - 50) / 100 * S, w = wUnits * k;
          ctx.drawImage(canv, px2 - w / 2, py2 - w / 2, w, w);
        };
        body = Promise.all([svgImage(under, S), svgImage(over, S)]).then(function (im) {
          ctx.drawImage(im[0], PX, BODY, S, S);
          sprite(moonEl, cvMoon, MOON_HALF * 2);
          ctx.globalAlpha = curEc ? SUN_ECL : 1; sprite(sunEl, cvSunD, SUN_HALF * 2); ctx.globalAlpha = 1;
          ctx.drawImage(im[1], PX, BODY, S, S);
        });
      } else if (flatOn) {
        var y0 = BODY, kf = S / FW, my = y0 + FRT * kf, psi = norm(last.sk.moonLon - last.sk.sunLon), illum = last.ill != null ? last.ill : (1 - Math.cos(psi * RAD)) / 2;
        bezelFlat(ctx, PX, y0, S, BH, cur.flc || 0, my, FMH * kf);
        ctx.fillStyle = "#061424"; ctx.fillRect(PX, y0, S, BH);
        ctx.imageSmoothingEnabled = true; if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        ctx.drawImage(cvFMap, PX, my, S, FMH * kf); ctx.drawImage(cvFShade, PX, my, S, FMH * kf);
        body = Promise.all([svgImage(fUnder, S, BH), svgImage(fOver, S, BH)]).then(function (im) {
          ctx.drawImage(im[0], PX, y0, S, BH);
          flatSprites(ctx, kf, PX, my, last.sk, cur.flc || 0, illum, curEc);
          ctx.drawImage(im[1], PX, y0, S, BH);
        });
      } else {
        var y1 = BODY, ko = S / OW, psi2 = norm(last.sk.moonLon - last.sk.sunLon), illum2 = last.ill != null ? last.ill : (1 - Math.cos(psi2 * RAD)) / 2;
        bezelOval(ctx, PX + S / 2, y1 + BH / 2, S / 2, BH / 2, 44, 96);
        ctx.save(); ctx.beginPath(); ctx.ellipse(PX + S / 2, y1 + BH / 2, S / 2, BH / 2, 0, 0, 6.2832); ctx.clip();
        ctx.fillStyle = "#061424"; ctx.fillRect(PX, y1, S, BH);
        ctx.imageSmoothingEnabled = true; if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
        ctx.drawImage(cvOMap, PX, y1, S, BH); ctx.drawImage(cvOShade, PX, y1, S, BH);
        var pad = 40 * ko;                                        // the two hour numbers on the frame stand half outside the oval: give the top layer a little room
        body = Promise.all([svgImage(oUnder, S, BH), svgImage(oOver, S + 2 * pad, BH, "-40 0 " + (OW + 80) + " " + OH)]).then(function (im) {
          ctx.drawImage(im[0], PX, y1, S, BH);
          ovalSprites(ctx, ko, PX, y1, last.sk, cur.olc || 0, illum2, curEc);
          ctx.restore();
          ctx.drawImage(im[1], PX - pad, y1, S + 2 * pad, BH);
        });
      }
      body.then(function () {
        ctx.textAlign = "center"; ctx.fillStyle = "#c2cdf0"; ctx.font = "400 26px " + SANS; ctx.fillText("©TwelveCubed · Sun and Moon clock · pin: " + place.name, Wd / 2, Ht - 56);
        var u = new Date(ms), name = "twelvecubed-sun-moon-clock-" + u.getUTCFullYear() + "-" + two(u.getUTCMonth() + 1) + "-" + two(u.getUTCDate()) + "-" + two(u.getUTCHours()) + two(u.getUTCMinutes()) + "utc.png";
        cv.toBlob(function (b) {
          if (b) { var a = document.createElement("a"), url = URL.createObjectURL(b); a.href = url; a.download = name; a.style.display = "none"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000); setSave("Saved"); }
          else setSave("Could not save");
          saveBusy = false; setTimeout(function () { setSave("Save as a picture"); }, 2200);
        }, "image/png");
      }).catch(function () { saveBusy = false; setSave("Could not save"); setTimeout(function () { setSave("Save as a picture"); }, 2500); });
    }
    q("[data-save]").addEventListener("click", savePng);

    /* ----- the loop: only while the clock is on screen, and not faster than the picture changes ----- */
    var visible = true, lastDraw = 0, vS = true, vF = true, vO = true;
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.target === stage) vS = e.isIntersecting; else if (e.target === ovalEl) vO = e.isIntersecting; else vF = e.isIntersecting; }); visible = vS || vF || vO; if (visible) clock.kick(); }, { rootMargin: "200px" });
      io.observe(stage); io.observe(flatEl); io.observe(ovalEl);
    }
    clock.subs.push(function (ms, force) {
      if (!visible && !force) return;
      var now = performance.now(), sp = Math.abs(clock.speed);
      var gap = !clock.playing ? 0 : sp === 1 ? (reduce ? 900 : 40) : sp <= 60 ? 40 : 30;
      if (!force && now - lastDraw < gap) return;
      lastDraw = now;
      render(ms, !!force);
    });

    var boot = function () { buildLayers(); paintMap(true); if (ovalOn) ovalResize(); else if (flatOn) flatResize(); clock.kick(); };
    ((opt.zod || opt.hrs) && !W ? ensureWheel() : Promise.resolve()).then(function () { boot(); loadTexture(); });
    host.TCSunclock = { clock: clock, state: function () { return { place: place, opt: opt, layout: L, last: last }; }, setPlace: setPlace, showBirth: showBirth, eclipse: { go: ecGo, show: ecShow, sel: function () { return ecSel; }, near: ecNear, ec: function () { return curEc; }, lunar: function () { return curLec; } } };
  }

  window.TCSunclock = { mount: mount, _ec: { sky: sky, ecAt: ecAt, ecObs: ecObs, lunarEc: lunarEc } };
})();
