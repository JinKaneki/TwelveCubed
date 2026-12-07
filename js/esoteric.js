/* The esoteric lens: one tradition's way of reading the same sky, after Alice A. Bailey's Esoteric Astrology (published by the Lucis Trust).
   The rays and rulers are the ones commonly tabulated from that scheme (the table kept at astrolog.org); writers differ in places.
   Every sentence below is our own wording, short on purpose. It is a framework to reflect with, not a measurement and not a forecast.

   window.TCEso = {
     SIGN, PLANET, rayWords(rays), sign(name),
     sunSign(sign), cross(sign), sunHouse(n, text), moonPhase(phaseName), moonSign(sign), moonHouse(n, text),
     relation(light, lightSign, moonSign, dist) -> [lead, rest], touch(body, aspect, light, lightSign, retro, special) -> string,
     quiet(), solar(), NOTE, LUCIS
   }
   Signs are written as in TC.SIGNS ("Aries" ... "Pisces"); lights are "sun", "moon", "rising"; bodies are the ten planet keys. */
(function () {
  "use strict";

  var LUCIS = "https://www.lucistrust.org/";

  /* the twelve signs: rays, the stage of the three crosses, the rulers (usual, esoteric, hierarchical), and one line in our own words */
  var SIGN = {
    Aries:       { rays: [1, 7],    cross: "cardinal", ruler: { exo: ["Mars"],             eso: ["Mercury"],         hier: ["Uranus"] },
                   key: "the first impulse of a cycle, the soul's wish to take form and begin" },
    Taurus:      { rays: [4],       cross: "fixed",    ruler: { exo: ["Venus"],            eso: ["Vulcan"],          hier: ["Vulcan"] },
                   key: "desire turned toward the light, wanting slowly becoming seeing" },
    Gemini:      { rays: [2],       cross: "mutable",  ruler: { exo: ["Mercury"],          eso: ["Venus"],           hier: ["Earth"] },
                   key: "the pairs, self and other, soul and form, learning that they belong in relation" },
    Cancer:      { rays: [3, 7],    cross: "cardinal", ruler: { exo: ["Moon"],             eso: ["Neptune"],         hier: ["Neptune"] },
                   key: "the gateway into form, where the one is born into the many and learns to belong" },
    Leo:         { rays: [1, 5],    cross: "fixed",    ruler: { exo: ["Sun"],              eso: ["Sun", "Neptune"],  hier: ["Sun", "Uranus"] },
                   key: "the self coming to a centre, with individuality, the heart and the choice to give light away" },
    Virgo:       { rays: [2, 6],    cross: "mutable",  ruler: { exo: ["Mercury"],          eso: ["Moon", "Vulcan"],  hier: ["Jupiter"] },
                   key: "the hidden seed kept safe, the form that shelters and feeds what is not yet visible" },
    Libra:       { rays: [3],       cross: "cardinal", ruler: { exo: ["Venus"],            eso: ["Uranus"],          hier: ["Saturn"] },
                   key: "the balance, weighing the opposites until a choice can be made" },
    Scorpio:     { rays: [4],       cross: "fixed",    ruler: { exo: ["Mars", "Pluto"],    eso: ["Mars"],            hier: ["Mercury"] },
                   key: "the testing ground, where the personality is tried and the struggle makes a disciple" },
    Sagittarius: { rays: [4, 5, 6], cross: "mutable",  ruler: { exo: ["Jupiter"],          eso: ["Earth"],           hier: ["Mars"] },
                   key: "the arrow's aim, one-pointed effort along the path" },
    Capricorn:   { rays: [1, 3, 7], cross: "cardinal", ruler: { exo: ["Saturn"],           eso: ["Saturn"],          hier: ["Venus"] },
                   key: "the mountain, the door to the larger initiations and the will to climb with the world on your back" },
    Aquarius:    { rays: [5],       cross: "fixed",    ruler: { exo: ["Saturn", "Uranus"], eso: ["Jupiter"],         hier: ["Moon", "Vulcan"] },
                   key: "the water-bearer, the self poured out for the many, service as a way of living" },
    Pisces:      { rays: [2, 6],    cross: "mutable",  ruler: { exo: ["Jupiter", "Neptune"], eso: ["Pluto"],         hier: ["Pluto"] },
                   key: "the end that holds a beginning, the form let go, the helper and the sufferer in one" }
  };

  var CROSS = {
    cardinal: "Cardinal signs belong to what the tradition calls the cross of the initiate: the one who begins things.",
    fixed:    "Fixed signs belong to the cross of the disciple: the one who has chosen a work and stays with it.",
    mutable:  "Mutable signs belong to the cross of the personality: a changeable, many-sided life of choices."
  };

  /* the planets: the ray each carries in the table above, and a phrase of our own; "bad" is the kind of distortion we match it to (a loose, labelled simplification) */
  var PLANET = {
    sun:     { name: "Sun",     ray: 2, role: "the life behind the form, the light the day is lived in",                      bad: "" },
    moon:    { name: "Moon",    ray: 4, role: "the form-nature, made of habit, memory and the feeling-body",                  bad: "glamour" },
    mercury: { name: "Mercury", ray: 4, role: "the go-between of soul and personality, the mind as a bridge",                 bad: "illusion" },
    venus:   { name: "Venus",   ray: 5, role: "love working through the mind, attraction that wants to understand",           bad: "glamour" },
    mars:    { name: "Mars",    ray: 6, role: "the driving wish, devotion and desire at full strength",                        bad: "glamour" },
    jupiter: { name: "Jupiter", ray: 2, role: "the widening of love and understanding",                                        bad: "illusion" },
    saturn:  { name: "Saturn",  ray: 3, role: "the teacher of limits, where the form is tested and the door is kept",         bad: "maya" },
    uranus:  { name: "Uranus",  ray: 7, role: "the breaker and builder of order, the new pattern behind the old one",          bad: "illusion" },
    neptune: { name: "Neptune", ray: 6, role: "the mystic's longing, and the mist that comes with it",                         bad: "glamour" },
    pluto:   { name: "Pluto",   ray: 1, role: "the power that ends what is finished so that something can begin",             bad: "maya" }
  };
  var BAD = {
    glamour:  "Watch for glamour here: the pull of a feeling that colours what you see.",
    illusion: "Watch for illusion here: a thought convincing enough to hide the thing it describes.",
    maya:     "Watch for maya here: the weight of habit and matter, which makes what can change feel fixed."
  };

  var LROLE = { sun: "the personality's way", moon: "the form-nature", rising: "the door of the soul's purpose" };
  var LNAME = { sun: "Sun", moon: "Moon", rising: "Rising" };

  function rayWords(rays) {
    var a = rays.slice();
    if (a.length === 1) return "ray " + a[0];
    return "rays " + a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  }
  function sign(name) { return SIGN[name] || null; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function ordinal(n) { return n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"); }

  function sunSign(s) {
    var g = SIGN[s]; if (!g) return "";
    return "The Sun is in " + s + ", which carries " + rayWords(g.rays) + ": " + g.key + ".";
  }
  function cross(s) { var g = SIGN[s]; return g ? CROSS[g.cross] : ""; }
  function sunHouse(n, text) {
    return n ? "In your " + ordinal(n) + " house (" + text + "): where the month's ray is being put to work in your life."
             : "Add your Rising to see where in your life the month's ray is being put to work.";
  }

  function moonPhase(name) {
    if (/^New/i.test(name)) return "A new moon: the form is dark and quiet. The tradition treats it as a time to set an intention rather than to push.";
    if (/^Full/i.test(name)) return "A full moon: the month's peak of light in the form, when what has been building can be seen.";
    if (/^Waxing|^First/i.test(name)) return "A waxing moon: the light in the form is building toward the full. A time to build.";
    return "A waning moon: the light is being taken in. A time to digest what the month showed you, and to give some of it away.";
  }
  function moonSign(s) {
    var g = SIGN[s]; if (!g) return "";
    return "The Moon stands for the form-nature: habit, memory and the feeling-body. For about two days it takes on " + s + " (" + rayWords(g.rays) + "): " + g.key + ".";
  }
  function moonHouse(n, text) {
    return n ? "In your " + ordinal(n) + " house (" + text + "): where the form-nature looks for rest or expression today." : "";
  }

  /* today's Moon against one of the three lights, by sign */
  var REL = [
    "stand in the same sign: the form is on its own ground, and the two share every ray",
    "stand in neighbouring signs: different rays, little in common today, so the work is translation",
    "make a sextile: a door between two rays, open if you use it",
    "make a square: two rays pull toward different tasks",
    "make a trine: the two rays run in one current",
    "make a quincunx: an awkward angle, two rays with nothing in common to lean on",
    "stand in opposition: two rays face each other, each showing what the other leaves out"
  ];
  function relation(light, lightSign, moonSign, dist) {
    var a = SIGN[lightSign], b = SIGN[moonSign], shared = [], rest;
    if (a && b) shared = a.rays.filter(function (r) { return b.rays.indexOf(r) >= 0; });
    rest = ", " + LROLE[light] + ", and today's Moon in " + moonSign + " " + REL[dist] + "." +
      (dist !== 0 && shared.length ? " Both carry " + rayWords(shared) + "." : "");
    return ["Your " + LNAME[light] + " in " + lightSign, rest];
  }

  /* a planet touching one of the lights */
  var ASP = {
    conjunction: function (P, L) { return P + " stands on " + L + ": the work of the two is one task today."; },
    sextile:     function (P, L) { return P + " opens a door to " + L + ": an easy chance that asks to be used on purpose."; },
    square:      function (P, L) { return P + " presses on " + L + ". The tradition reads this kind of friction as the place where the teaching happens, so ask what it wants built."; },
    trine:       function (P, L) { return P + " flows into " + L + " without effort. Ease is easy to waste, so use it on purpose."; },
    opposition:  function (P, L) { return P + " faces " + L + " across the sky: two ends of one tension. The task is to hold both and find the middle."; }
  };
  function rulerLine(P, s, label) {
    var g = SIGN[s]; if (!g) return "";
    var out = [], N = label || P, ex = g.ruler.exo.indexOf(P) >= 0, es = g.ruler.eso.indexOf(P) >= 0;
    if (ex && es) out.push(N + " is both the usual and the esoteric ruler of " + s + ": the sign's own planet, and the one the tradition links with its inner purpose.");
    else if (es) out.push(N + " is the esoteric ruler of " + s + ", the planet the tradition links with that sign's inner purpose, so this touch speaks to the sign's deeper task.");
    else if (ex) out.push(N + " is the usual ruler of " + s + ", so this touch comes from the sign's own planet.");
    else if (g.ruler.hier.indexOf(P) >= 0) out.push(N + " is listed as the hierarchical ruler of " + s + ": the sign's place in the wider pattern.");
    return out.join(" ");
  }
  function touch(body, aspect, light, lightSign, retro, special) {
    var pl = PLANET[body]; if (!pl) return "";
    if (special === "sun-sun") return "The Sun is back on your own Sun: the personality's light is renewed for another year. The tradition keeps it as a day to ask what the year is for.";
    if (special === "moon-moon") return "The Moon is back on your own Moon, as she is about every four weeks: the form-nature comes round to its birth place, so habit and memory feel close and a little raw.";
    var L = "your " + LNAME[light] + " (" + LROLE[light] + ")", parts = [];
    var Pn = (body === "sun" || body === "moon") ? "The " + pl.name : pl.name;
    parts.push((ASP[aspect] || ASP.conjunction)(Pn, L));
    parts.push(Pn + " carries ray " + pl.ray + ": " + pl.role + ".");
    var r = rulerLine(pl.name, lightSign, Pn); if (r) parts.push(r);
    if (pl.bad) parts.push(BAD[pl.bad]);
    if (retro) parts.push("It is retrograde, so the work turns inward and back over old ground.");
    return parts.join(" ");
  }

  function quiet() { return "No planet is within orb of your known lights. In the tradition a quiet sky is a rest from outside pressure: the work comes from within, at your own pace."; }
  function solar() { return "On that day the Sun stands on the exact degree it held at your birth: the personality's light renewed for the year. The tradition keeps it as a day to ask what the coming year is for."; }

  var NOTE = "The esoteric lens follows the rays and rulers as they are commonly tabulated from Alice A. Bailey's Esoteric Astrology; writers differ in places. The glamour, illusion and maya notes match planets to those three words loosely, which is our own simplification. The source is at lucistrust.org.";

  /* ---------- the ray tally: one way to look ----------
     For each light (a sign) it counts the rays the sign carries, and the ray of every planet that rules the sign (the usual, the esoteric and the hierarchical ruler
     together, each planet once). Only planets that have a ray in the table above are counted: Vulcan and Earth also rule some signs but have none here, so they are
     left out and the text says so. It counts what the table repeats. It does not find anyone's soul ray or personality ray, which the tradition says come from
     long observation, not from arithmetic. */
  var RAY_NAME = { 1: "Will or Power", 2: "Love-Wisdom", 3: "Active Intelligence", 4: "Harmony through Conflict", 5: "Concrete Knowledge", 6: "Devotion", 7: "Ceremonial Order" };
  var TALLY_NOTE = "This is one way to look, not a result. It counts how often each ray comes up for these signs and the planets that rule them, in the table we use. The tradition itself says that a person's soul ray and personality ray are not found by counting, and another table, or another way of weighing the signs, would give a different picture.";
  function tally(lights) {                        /* lights: [{ label: "Sun", sign: "Aries" }, ...] */
    var rows = [], per = [], skipped = [], n, top = 0;
    for (n = 1; n <= 7; n++) rows.push({ ray: n, name: RAY_NAME[n], sign: 0, ruler: 0, total: 0 });
    (lights || []).forEach(function (L) {
      var g = SIGN[L.sign]; if (!g) return;
      var line = { label: L.label || "", sign: L.sign, rays: g.rays.slice(), rulers: [] }, seen = {};
      g.rays.forEach(function (r) { rows[r - 1].sign++; });
      ["exo", "eso", "hier"].forEach(function (k) { g.ruler[k].forEach(function (p) { seen[p] = 1; }); });
      Object.keys(seen).forEach(function (p) {
        var pl = PLANET[p.toLowerCase()];
        if (pl) { rows[pl.ray - 1].ruler++; line.rulers.push({ name: p, ray: pl.ray }); }
        else if (skipped.indexOf(p) < 0) skipped.push(p);
      });
      per.push(line);
    });
    rows.forEach(function (r) { r.total = r.sign + r.ruler; if (r.total > top) top = r.total; });
    return {
      rows: rows, per: per, max: top, skipped: skipped,
      top: rows.filter(function (r) { return top > 0 && r.total === top; }).map(function (r) { return r.ray; }),
      none: rows.filter(function (r) { return r.total === 0; }).map(function (r) { return r.ray; })
    };
  }
  function listOf(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function tallyLines(t) {                        /* the result in two or three plain sentences */
    var out = [], tm = t.max === 1 ? "once" : t.max === 2 ? "twice" : t.max + " times";
    if (!t.max) return out;
    if (t.top.length === 1) out.push("Counting this way, ray " + t.top[0] + " (" + RAY_NAME[t.top[0]] + ") comes up most often: " + tm + ".");
    else out.push("Counting this way, " + rayWords(t.top) + " (" + listOf(t.top.map(function (r) { return RAY_NAME[r]; })) + ") tie for most: " + tm + " each.");
    out.push(t.none.length ? "Nothing here touches " + rayWords(t.none) + "." : "Every one of the seven rays comes up at least once.");
    if (t.skipped.length) out.push(listOf(t.skipped) + (t.skipped.length === 1 ? " also rules" : " also rule") + " some of these signs but has no ray in our table, so " + (t.skipped.length === 1 ? "it is" : "they are") + " left out of the count.");
    return out;
  }
  function tallyDetail(t) {                       /* one line per light: where its count came from */
    return t.per.map(function (p) {
      return (p.label ? p.label + " in " : "") + p.sign + ": " + rayWords(p.rays) + " from the sign" +
        (p.rulers.length ? "; " + listOf(p.rulers.map(function (r) { return r.name + " (ray " + r.ray + ")"; })) + " as ruler" + (p.rulers.length > 1 ? "s" : "") : "") + ".";
    });
  }

  window.TCEso = {
    SIGN: SIGN, PLANET: PLANET, CROSS: CROSS, LROLE: LROLE, LNAME: LNAME,
    rayWords: rayWords, sign: sign, sunSign: sunSign, cross: cross, sunHouse: sunHouse,
    moonPhase: moonPhase, moonSign: moonSign, moonHouse: moonHouse, relation: relation, touch: touch, rulerLine: rulerLine,
    quiet: quiet, solar: solar, NOTE: NOTE, LUCIS: LUCIS, cap: cap,
    RAY_NAME: RAY_NAME, TALLY_NOTE: TALLY_NOTE, tally: tally, tallyLines: tallyLines, tallyDetail: tallyDetail
  };
})();
