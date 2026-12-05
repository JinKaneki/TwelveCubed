/* The festival moon: the full moon, named the way the esoteric tradition (after Alice A. Bailey, kept by Lucis Trust) names it.

   Lucis Trust keeps twelve spiritual festivals, one at each full moon, and calls each by a sign: Easter is the Aries full moon, Wesak the Taurus full
   moon, the Festival of Goodwill the Gemini full moon. The sign in that name is the sign the SUN is in, not the sign the Moon is in. (Their Taurus full moon of
   23 April 2024 had the Sun at 4 degrees of Taurus and the Moon at 4 degrees of Scorpio.) So at the Taurus full moon an ordinary almanac says
   "full moon in Scorpio". Both are given wherever this is shown, and the page says which is which.

   Our own words, nothing quoted. A framework to reflect with, not a forecast. The times come from astronomy-engine through js/ephem.js.

   Browser:  window.TCFestival   (needs window.Astronomy and window.TCEphem)
   Node:     require("./festival.js")(require("../vendor/astronomy.browser.min.js"), require("./ephem.js")(Astronomy, require("./astro.js")(Astronomy)))   (tests)

   at(ms)            -> { ms, key, sun:{sign,deg}, moon:{sign,deg}, fest }   the full moon at that instant (key = the Sun's sign = the tradition's name for it)
   around(nowMs)     -> { kept, next }   kept = a full moon within the last 40 hours (the festival is still being kept), next = the next one
   headline(info)    -> "The full moon of Taurus: Wesak"      label(info) -> "the full moon of Taurus (Wesak)"
   signsLine(info)   -> "With the Sun in Taurus and the Moon in Scorpio, the tradition calls it the Taurus full moon."
   festivalLine(info), twinLine(info), labourLine(info) -> short sentences (twinLine is "" unless two full moons fall in one sign); labour(info, root) -> { n, title, phrase, href }
   NOTE              -> the one honest paragraph about the naming                                                                          */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory;
  else root.TCFestival = factory(root.Astronomy, root.TCEphem);
})(typeof self !== "undefined" ? self : this, function (Astronomy, E) {
  "use strict";

  var HOUR = 3600000, KEEP = 40 * HOUR;

  /* the three great festivals, as Lucis Trust names them; the other nine full moons are festivals too, but we do not give them names we have not seen */
  var GREAT = {
    Aries: { name: "Easter",
      line: "This is the Easter festival, the great spring festival of the Christian West. The Western church also reckons Easter from the first full moon after the March equinox, which is the Aries full moon." },
    Taurus: { name: "Wesak",
      line: "This is Wesak, the Festival of the Buddha, kept at the Taurus full moon, which falls between about 20 April and 20 May." },
    Gemini: { name: "the Festival of Goodwill",
      line: "This is the Festival of Goodwill, also called the Festival of Humanity or the Festival of the Christ, kept at the Gemini full moon, which falls between about 21 May and 20 June." }
  };
  var OTHER = "This is one of the twelve full-moon festivals of the year. Easter (Aries), Wesak (Taurus) and the Festival of Goodwill (Gemini) are the three great ones.";

  /* the labour of each sign (petals/twelve-labours) and what it trains: a way into the month, in our words */
  var LAB = {
    Aries: [1, "labour-1-aries-man-eating-mares", "the Man-Eating Mares", "taking charge of raw instinct"],
    Taurus: [2, "labour-2-taurus-cretan-bull", "the Cretan Bull", "turning desire toward a higher aim"],
    Gemini: [3, "labour-3-gemini-golden-apples", "the Golden Apples", "discerning between two goods"],
    Cancer: [4, "labour-4-cancer-the-hind", "the Doe", "patience with the shy and sacred"],
    Leo: [5, "labour-5-leo-nemean-lion", "the Nemean Lion", "facing the proud self directly"],
    Virgo: [6, "labour-6-virgo-girdle-of-hippolyte", "the Girdle of Hippolyte", "seeing the gift before the fear"],
    Libra: [7, "labour-7-libra-erymanthian-boar", "the Erymanthian Boar", "measure and balance"],
    Scorpio: [8, "labour-8-scorpio-lernaean-hydra", "the Lernaean Hydra", "going to the root of what multiplies"],
    Sagittarius: [9, "labour-9-sagittarius-stymphalian-birds", "the Stymphalian Birds", "one-pointed aim"],
    Capricorn: [10, "labour-10-capricorn-cerberus", "Cerberus", "meeting what lies beneath"],
    Aquarius: [11, "labour-11-aquarius-augean-stables", "the Augean Stables", "service by right flow"],
    Pisces: [12, "labour-12-pisces-red-cattle-of-geryon", "the Red Cattle of Geryon", "finishing and bringing through"]
  };

  var NOTE = "Lucis Trust names each full moon by the sign the Sun is in, not the sign the Moon is in, so at the Taurus full moon the Moon is in Scorpio. " +
    "We read that from their own dates (their Taurus full moon of 23 April 2024 fell with the Sun in Taurus and the Moon in Scorpio); they do not spell it out on the pages we found. " +
    "The festivals are named by the zodiac and not by the season, so they fall at the same moment everywhere on Earth (the local date may differ by a day), spring in the north and autumn in the south. Now and then two full moons fall in one sign (and rarely none), so twelve a year is only approximate. A framework to reflect with, not a forecast.";

  function sunSign(ms) { return E.split(E.lonOf("sun", ms)).sign; }
  function twinOf(ms, sign) {                      /* the full moon before or after this one falls with the Sun in the same sign (the sign lasts a little longer than a lunar month) */
    var DAY = 86400000, f;
    try { f = Astronomy.SearchMoonPhase(180, new Date(ms - 2 * DAY), -35); if (f && sunSign(f.date.getTime()) === sign) return true; } catch (e) { /* none */ }
    try { f = Astronomy.SearchMoonPhase(180, new Date(ms + 2 * DAY), 35); if (f && sunSign(f.date.getTime()) === sign) return true; } catch (e) { /* none */ }
    return false;
  }
  function at(ms) {
    var s = E.split(E.lonOf("sun", ms)), m = E.split(E.lonOf("moon", ms));
    return { ms: ms, key: s.sign, sun: { sign: s.sign, deg: s.deg }, moon: { sign: m.sign, deg: m.deg }, fest: GREAT[s.sign] || null, twin: twinOf(ms, s.sign) };
  }

  function around(now) {
    var kept = null, next = null, f;
    try { f = Astronomy.SearchMoonPhase(180, new Date(now), -KEEP / 86400000); if (f && now - f.date.getTime() <= KEEP) kept = at(f.date.getTime()); } catch (e) { /* none */ }
    try { f = Astronomy.SearchMoonPhase(180, new Date(now), 40); if (f) next = at(f.date.getTime()); } catch (e) { /* none */ }
    return { kept: kept, next: next };
  }

  function headline(i) { return "The full moon of " + i.key + (i.fest ? ": " + i.fest.name : ""); }
  function label(i) { return "the full moon of " + i.key + (i.fest ? " (" + i.fest.name + ")" : ""); }
  function signsLine(i) { return "With the Sun in " + i.sun.sign + " and the Moon in " + i.moon.sign + ", the tradition calls it the " + i.key + " full moon."; }
  function festivalLine(i) { return i.fest ? i.fest.line : OTHER; }
  function twinLine(i) {                            /* "" when there is nothing to add */
    return i.twin ? "Another full moon near this one also falls with the Sun in " + i.key + ", so by this rule there are two. Lucis Trust keeps one festival for the sign: their calendar says which." : "";
  }
  function labour(i, rootPath) {
    var l = LAB[i.key];
    return { n: l[0], title: l[2], phrase: l[3], href: (rootPath || "") + "petals/twelve-labours/" + l[1] + ".html" };
  }
  function labourLine(i) {
    var l = labour(i);
    return "The labour of " + i.key + " is " + l.title + ", and it trains " + l.phrase + ": a way into the month.";
  }

  return { at: at, around: around, headline: headline, label: label, signsLine: signsLine, festivalLine: festivalLine, twinLine: twinLine, labourLine: labourLine, labour: labour, NOTE: NOTE, GREAT: GREAT, LAB: LAB };
});
