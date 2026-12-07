/* The esoteric sign notes: a closed drop-down "The esoteric lens" on the reading pages (Sun, Moon, Rising), the pair pages (two lights) and the sign pages
   (one sign in its three roles). It is added by this script (loaded by js/chrome.js together with js/esoteric.js), so the 1,728 portraits and the other
   static pages are not touched, and nothing here replaces or shortens them: the portraits stay exactly as written.

   The notes are our own words, short on purpose, after Alice A. Bailey's Esoteric Astrology (Lucis Trust). In that tradition the Sun sign is read as the
   personality's way, the Moon sign as the form-nature, the Rising sign as the door of the soul's purpose. A framework to reflect with, not a measurement and
   not a forecast. The rays and rulers come from js/esoteric.js.

   Lens switch: if the reader chose "Esoteric" on My sky today (localStorage tc_lens), the drop-down starts open; otherwise it is closed. */
(function () {
  "use strict";
  var body = document.body;
  if (!body) return;
  var kind = /\bpage-read\b/.test(body.className) ? "read" : /\bpage-pair\b/.test(body.className) ? "pair" : /\bpage-sign\b/.test(body.className) ? "sign" : "";
  if (!kind || document.getElementById("esoteric-lens")) return;

  var SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  var ELEMENT = { Aries: "fire", Leo: "fire", Sagittarius: "fire", Taurus: "earth", Virgo: "earth", Capricorn: "earth", Gemini: "air", Libra: "air", Aquarius: "air", Cancer: "water", Scorpio: "water", Pisces: "water" };
  var WHAT = { sun: "Sun", moon: "Moon", rising: "Rising" };

  /* thirty-six short notes: each sign as the Sun (the personality's way), as the Moon (the form-nature), as the Rising (the door of the soul's purpose) */
  var NOTES = {
    Aries: {
      sun: "The personality learns by starting. It wants the first move, the open road, the thing nobody has tried yet. The tradition finds the first impulse of the whole zodiac in this sign, so the lesson is about where the impulse comes from: a restless self that has to be first, or a purpose that is simply ready. Watch for speed taken as direction.",
      moon: "The form-nature is quick and quickly roused. Habit here means reacting before reflecting, and the feeling-body takes a spark for a mandate. What it needs is somewhere for the heat to go: movement, a task, a clear yes or no. Refined, the same reflex becomes courage on behalf of others, the readiness to go first when someone has to.",
      rising: "Read as the door of the soul's purpose, Aries asks what you are here to begin. The life faces forward and has to start things that do not exist yet. The question to carry is less \"how do I win\" than \"what wants to begin through me\", and whether you can start it and then let it be the work instead of the credit."
    },
    Taurus: {
      sun: "Here the personality is held by what it wants: comfort, beauty, ownership, a fixed place. The tradition does not scold the wanting. It treats the bull's desire as strength that has not yet found its true object, and sets Taurus as the sign where the same steadiness is turned toward what lasts. Stubbornness is the shadow. Seeing clearly is the light it works toward.",
      moon: "The form-nature wants the familiar: the same chair, the same meal, a body that is fed and warm. Memory lives in the senses, so a smell can reopen a whole year. The pattern is loyal and slow to change, which is both its gift and its trap. It settles with rhythm and touch, and grows by trading the merely comfortable for the real, one choice at a time.",
      rising: "As the door of the soul's purpose, Taurus asks what you are here to value and to make solid in the world. The tradition ties this sign to illumination reached through desire: wanting something so steadily that the wanting itself becomes clear. The question is what, out of everything you could have, you would still choose to keep."
    },
    Gemini: {
      sun: "The personality learns through the pair: this and that, me and you, the question and its answer. Gemini carries the lesson of relation, so the mind here is a go-between, quick to see both sides and sometimes unable to settle in either. The hope the tradition holds for it is a mind that can keep the two together instead of switching for lack of a place to stand.",
      moon: "The form-nature is restless and verbal: it feels by talking, thinking, messaging, changing the subject. Memory comes as stories and scraps rather than one line. The pattern needs variety and company, and it frays when too many doors are open at once. Refined, it becomes a gift for translation, carrying a feeling across a gap in words the other side can use.",
      rising: "Read as the soul's purpose, Gemini points at relation itself: the work of linking, of standing between two things and helping each hear the other. The tradition sees the pair here as the soul and the personality, learning that they are two and can still act as one. Ask who or what you are being asked to connect."
    },
    Cancer: {
      sun: "The personality gathers round belonging: family, home, the people it feels responsible for. Cancer is read as a gateway, the point where one life is drawn into the company of many, so this Sun learns through attachment and care, and through the question of where its own edge ends and the group's begins. The shadow is clinging, a self that exists only inside a shelter.",
      moon: "The Moon rules Cancer in the usual scheme, so the form-nature is at home here and at its most tidal: moods that rise and fall with the day, a memory that keeps everything, a strong instinct to protect. It needs a safe place and tends to guard it so well that it forgets to open the door. Refined, it is the power to nourish without needing to be needed.",
      rising: "As the door of the soul's purpose, Cancer asks what you are here to shelter and who you are here to belong with. The tradition places the soul's entry into form in this sign, a birth into a family and a crowd. The question is whether your care can grow outward from the home, so that belonging becomes something you give as well as something you need."
    },
    Leo: {
      sun: "This is the personality at full stretch: a self that wants to be seen, to lead, to give from the heart and be known for it. The tradition treats Leo as the sign where the individual first becomes fully self-aware, which is why pride arrives together with warmth. The lesson is to move from being the centre of the room to being a source of light that does not depend on the audience.",
      moon: "The form-nature wants warmth, praise and play, and it feels a particular sting when it is overlooked. Habit is generous, theatrical and loyal, with a need to be loved out loud. It grows when it learns to give the applause as well as take it, and to hear a quiet room as rest instead of a slight.",
      rising: "Read as the soul's purpose, Leo asks what you are here to stand behind in public, and how to be a centre without being the whole. The tradition links the sign with the heart as a source and with the choice to give light away. The question to carry: when you are at the front, who is the light for?"
    },
    Virgo: {
      sun: "The personality works through service, detail and care for what is small. Virgo is read as the sign of the hidden seed, the form that shelters something unfinished, so patience and attention are the real gifts. The shadow is criticism turned on oneself or on others, the idea that nothing is ready until it is perfect. The learning is to serve whatever is growing inside the work, not only the checklist.",
      moon: "The form-nature sorts, tidies and notices: what is out of place, what needs mending, what the body is trying to say. Anxiety can pass for diligence. It needs useful tasks and a little order around it, and it eases when it is allowed to be good enough. Refined, it becomes quiet competence, the steady help nobody thanks because it never fails.",
      rising: "As the door of the soul's purpose, Virgo asks what you are here to tend. The tradition sees a hidden life being carried, something real and not yet visible, with a purpose that works through humility and skill rather than display. A question for the life: what are you keeping safe long enough for it to be born?"
    },
    Libra: {
      sun: "The personality learns in the balance: fairness, partnership, the careful weighing of one thing against another. The tradition finds this sign at the point where the scales could tip either way, which is why it matters so much that a choice is finally made. The shadow is endless weighing, a self that waits for the world to agree before it moves. The task is to choose, and to accept what the choice costs.",
      moon: "The form-nature wants harmony and feels strained by open conflict, so it learns early to read a room and smooth it. Habit is courtesy and a pleasing surface, with the real feeling saved for later. It needs peace, beauty and honest company, and it grows when it can say \"I disagree\" and stay in the room.",
      rising: "Read as the soul's purpose, Libra asks what you are here to balance, between people, between ideas, between an old order and a new one. The tradition places a threshold in this sign where a decision becomes possible and carries weight. Ask what you are being asked to set right, and whether you can act before the balance is perfect."
    },
    Scorpio: {
      sun: "The personality is tried here, in desire, in power, in what it fears to lose. The tradition calls Scorpio the testing ground, the sign where struggle itself makes a disciple. So this Sun is intense by training: it goes beneath the surface, wants the truth and will pay for it. The shadow is control and secrecy. The lesson is to let something die without turning hard.",
      moon: "The form-nature feels deeply and shows little. Memory is long and exact, and it keeps its accounts in private. It needs trust that is earned slowly and some way to move strong feeling through the body rather than store it. Refined, the same depth gives a person who can stay with grief, fear or anger in someone else and not look away.",
      rising: "As the door of the soul's purpose, Scorpio asks what you are here to go through. The tradition sees purpose forged in difficulty: a life that meets power, loss and temptation face to face. The question is not how to avoid the fire but what it is meant to burn away, and what you will do with what remains."
    },
    Sagittarius: {
      sun: "The personality is drawn toward a horizon: a belief, a journey, a cause worth the effort. The tradition reads the archer as one-pointed, someone who aims and does not stop to hedge, which is both the power and the risk. The shadow is zeal, a conviction that has stopped listening. The lesson is to keep the aim and the openness at the same time.",
      moon: "The form-nature needs air, movement and meaning. It feels trapped by small rooms and small talk, and restless when it cannot see where things are going. Habit is optimism, which can skip over the present moment. Refined, it becomes a faith that does not have to argue: the steadiness of someone who knows the road is long.",
      rising: "Read as the soul's purpose, Sagittarius asks what you are here to aim at. The tradition sees the disciple's path in this sign, a straight line toward a goal beyond oneself, with mind, devotion and effort all pulling one way. The question: what would you point your life at if nobody could tell you it was too far?"
    },
    Capricorn: {
      sun: "The personality climbs. It wants structure, responsibility and a place in the world it has earned. The tradition treats Capricorn as a door to the larger initiations, so ambition here is meant to turn, over time, from private success to service of something bigger. The shadow is coldness and a fear of resting. The lesson is that the mountain is for the people at its foot.",
      moon: "The form-nature is controlled and slow to show need. It learned early to be responsible, and habit is duty, restraint, an old tiredness behind a steady face. It needs real structure and permission to be soft. Refined, it becomes dependable in the deepest sense: the one others lean on without noticing the cost.",
      rising: "As the door of the soul's purpose, Capricorn asks what you are here to build and carry. The tradition links the sign with the will that climbs alone, and with the moment when the climber turns to bring others up. The question is what weight you are willing to hold, and for whom."
    },
    Aquarius: {
      sun: "The personality wants to be free, original and useful to many. Aquarius is the water-bearer in the tradition: the self poured out into a group, a friendship, a cause. So this Sun learns by belonging to something larger than itself, and by the distance that service sometimes needs. The shadow is detachment, caring more for the idea of people than for the person in front of you.",
      moon: "The form-nature feels at a slight distance, watching its own moods like weather. It needs space, ideas and friends who do not ask it to be sentimental. Habit is cool humour and independence, with a tenderness that comes out sideways. Refined, it becomes a steady goodwill that does not depend on being close.",
      rising: "Read as the soul's purpose, Aquarius asks what you are here to give to the many. The tradition ties the sign to service as a way of life, with the self as a channel for something shared. The question to carry: what could you pour out that would still be there for people you will never meet?"
    },
    Pisces: {
      sun: "The personality is porous. It feels the mood of the room, the pain of a stranger, the pull of something larger than the day. Pisces is an ending that holds a beginning, so this Sun learns through letting go, through compassion, and through the risk of drowning in other people's feeling. The shadow is escape. The lesson is to stay present and still give.",
      moon: "The form-nature absorbs everything and finds it hard to tell what is its own. Memory is dreamlike, mood is tidal, and the body asks for rest, water and quiet more often than it gets them. It needs gentle boundaries and some art or prayer to carry what words cannot. Refined, it becomes real mercy.",
      rising: "As the door of the soul's purpose, Pisces asks what you are here to release and to heal. The tradition sees the saviour and the sufferer as one figure in this sign, a life that serves by being open and by finishing things well. The question: what, in you or around you, is ready to be let go so that something new can begin?"
    }
  };

  var STAGE = {
    cardinal: "the cross of the initiate, which the tradition ties to beginnings and to opening doors",
    fixed: "the cross of the disciple, which the tradition ties to choosing one work and staying with it",
    mutable: "the cross of the personality, which the tradition ties to a changeable life of many choices"
  };
  var LEDE = "Short notes in our own words, after Alice A. Bailey's Esoteric Astrology (Lucis Trust). In that tradition the Sun sign is read as the personality's way, the Moon as the form-nature and the Rising as the door of the soul's purpose. It is one tradition's framework, not a measurement, and a reflection, not a forecast.";

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function list(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function lensOn() { try { return localStorage.getItem("tc_lens") === "eso"; } catch (e) { return false; } }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = (body.getAttribute("data-root") || "") + src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("could not load " + src)); };
      document.head.appendChild(s);
    });
  }

  /* the lights on this page: [{ light, sign }] from the list of lights in the page head, or the one sign of a sign page */
  function lightsOnPage() {
    var out = [];
    if (kind === "sign") {
      var sp = document.querySelector(".sign-head h1 span"), name = sp ? sp.textContent.trim() : "";
      if (SIGNS.indexOf(name) < 0) return out;
      return [{ light: "sun", sign: name }, { light: "moon", sign: name }, { light: "rising", sign: name }];
    }
    Array.prototype.forEach.call(document.querySelectorAll("ul.lights > li.light"), function (li) {
      var w = li.querySelector(".what"), a = li.querySelector("a span"), key = w ? w.textContent.trim().toLowerCase() : "", sign = a ? a.textContent.trim() : "";
      if (WHAT[key] && SIGNS.indexOf(sign) >= 0) out.push({ light: key, sign: sign });
    });
    return out;
  }

  var RAY_FILE = { 1: "ray-1-will-power", 2: "ray-2-love-wisdom", 3: "ray-3-active-intelligence", 4: "ray-4-harmony-through-conflict", 5: "ray-5-concrete-knowledge", 6: "ray-6-devotion", 7: "ray-7-ceremonial-order" };
  var LABOUR = {                                    /* the labour of each sign, as the pages in petals/twelve-labours are named */
    Aries: ["labour-1-aries-man-eating-mares", "the Man-Eating Mares"], Taurus: ["labour-2-taurus-cretan-bull", "the Cretan Bull"], Gemini: ["labour-3-gemini-golden-apples", "the Golden Apples"],
    Cancer: ["labour-4-cancer-the-hind", "the Doe"], Leo: ["labour-5-leo-nemean-lion", "the Nemean Lion"], Virgo: ["labour-6-virgo-girdle-of-hippolyte", "the Girdle of Hippolyte"],
    Libra: ["labour-7-libra-erymanthian-boar", "the Erymanthian Boar"], Scorpio: ["labour-8-scorpio-lernaean-hydra", "the Lernaean Hydra"], Sagittarius: ["labour-9-sagittarius-stymphalian-birds", "the Stymphalian Birds"],
    Capricorn: ["labour-10-capricorn-cerberus", "Cerberus"], Aquarius: ["labour-11-aquarius-augean-stables", "the Augean Stables"], Pisces: ["labour-12-pisces-red-cattle-of-geryon", "the Red Cattle of Geryon"]
  };
  function rayLinks(rays) {                         /* "rays 1 and 7", each number linking to its page in 144,000 Petals */
    var root = body.getAttribute("data-root") || "";
    var a = rays.map(function (n) { return '<a href="' + root + "petals/seven-rays/" + RAY_FILE[n] + '.html">' + n + "</a>"; });
    return (rays.length > 1 ? "Rays " : "Ray ") + (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
  }
  function factsHtml(E, sign) {
    var g = E.SIGN[sign], r = g.ruler;
    function names(a) { return esc(a.join(" and ")); }
    var root = body.getAttribute("data-root") || "", lab = LABOUR[sign];
    return rayLinks(g.rays) + " \u00b7 " + g.cross + " cross \u00b7 " + names(r.exo) + " (usual), " + names(r.eso) + " (esoteric), " + names(r.hier) + " (hierarchical)" +
      ' \u00b7 Labour of Hercules: <a href="' + root + "petals/twelve-labours/" + lab[0] + '.html">' + esc(lab[1]) + "</a>";
  }

  function noteHtml(E, L, withRole) {
    var role = E.LROLE[L.light];
    return '<div class="eso-n"><h3><svg class="gl ' + ELEMENT[L.sign] + '" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#g-' + L.sign.toLowerCase() + '"/></svg>' +
      "<span>" + (kind === "sign" ? esc(L.sign) + " as the " + WHAT[L.light] : esc(WHAT[L.light]) + " in " + esc(L.sign)) + "</span>" +
      (withRole === false ? "" : ' <em class="eso-r">' + esc(role) + "</em>") + "</h3>" +
      '<p class="eso-f">' + factsHtml(E, L.sign) + "</p><p>" + esc(NOTES[L.sign][L.light]) + "</p></div>";
  }

  /* what the lights share, said carefully: the crosses and the rays of the signs (not a finding of anyone's own ray) */
  function sharedHtml(E, lights) {
    if (lights.length < 2) return "";
    var by = {}, parts = [], order = ["cardinal", "fixed", "mutable"], text = "";
    lights.forEach(function (L) { var c = E.SIGN[L.sign].cross; (by[c] = by[c] || []).push(WHAT[L.light]); });
    var kinds = order.filter(function (c) { return by[c]; });
    if (kinds.length === 1) {
      var c0 = kinds[0];
      text = (lights.length === 3 ? "All three lights" : "Both lights") + " sit on the " + c0 + " cross, " + STAGE[c0] + ". The signs agree about the stage of the work.";
    } else {
      kinds.forEach(function (c) { parts.push(list(by[c]) + (by[c].length > 1 ? " are" : " is") + " on the " + c + " cross"); });
      text = E.cap(list(parts)) + ". The tradition reads the three crosses as stages of one work, so lights on different crosses are at different stages: personality, form and purpose do not move at the same pace, which is ordinary and often where the growth is.";
    }
    var seen = {}, rays = [];
    lights.forEach(function (L) { E.SIGN[L.sign].rays.forEach(function (r) { (seen[r] = seen[r] || []).push(WHAT[L.light]); }); });
    var groups = {}, gorder = [];                                   /* rays carried by the same set of lights are said together: "rays 1 and 7 (Sun, Moon and Rising)" */
    Object.keys(seen).sort().forEach(function (r) {
      if (seen[r].length < 2) return;
      var k = seen[r].join("|");
      if (!groups[k]) { groups[k] = { lights: seen[r], rays: [] }; gorder.push(k); }
      groups[k].rays.push(r);
    });
    gorder.forEach(function (k) { rays.push(E.rayWords(groups[k].rays.map(Number)) + " (" + list(groups[k].lights) + ")"); });
    var rtext = rays.length ? " The rays that more than one of these signs carry: " + list(rays) + ". These are the rays of the signs; this is not a finding of your own ray, which writers in the tradition approach in different ways and which we do not claim to work out." : "";
    return '<p class="eso-x">' + esc(text + rtext) + "</p>";
  }

  /* the ray tally (js/esoteric.js tally): bars for the seven rays, the part from the signs and the part from the planets that rule them; "one way to look", not a finding of anyone's ray */
  function tallyHtml(E, lights) {
    var t = E.tally(lights.map(function (L) { return { label: WHAT[L.light], sign: L.sign }; })), root = body.getAttribute("data-root") || "";
    if (!t.max) return "";
    function w(v) { return (100 * v / t.max).toFixed(1); }
    var items = t.rows.map(function (r) {
      var label = "Ray " + r.ray + ", " + r.name + ": " + r.total + (r.total ? " (" + r.sign + " from the signs, " + r.ruler + " from the rulers)" : "");
      return '<li' + (t.top.indexOf(r.ray) >= 0 ? ' class="top"' : "") + '><a class="eso-rn" href="' + root + "petals/seven-rays/" + RAY_FILE[r.ray] + '.html">Ray ' + r.ray + '</a><span class="eso-rname">' + esc(r.name) + "</span>" +
        '<span class="eso-bar" role="img" aria-label="' + esc(label) + '"><i class="s" style="width:' + w(r.sign) + '%"></i><i class="r" style="width:' + w(r.ruler) + '%"></i></span><b aria-hidden="true">' + r.total + "</b></li>";
    }).join("");
    return '<div class="eso-tally"><h3>The rays these signs touch <em>one way to look</em></h3>' +
      '<p class="eso-x">Each bar counts how often a ray comes up for the signs above: the rays the sign itself carries (solid) and the rays of the planets that rule it (lighter).</p>' +
      '<ul class="eso-bars">' + items + "</ul>" +
      '<p class="eso-x">' + esc(E.tallyLines(t).join(" ")) + "</p>" +
      '<details class="eso-how"><summary>How this was counted</summary><ul class="eso-det">' + E.tallyDetail(t).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" +
      '<p class="eso-fine">' + esc("Each sign counts the rays it carries once, and each planet that rules it (the usual, the esoteric and the hierarchical ruler together) once. " + E.TALLY_NOTE) + "</p></details></div>";
  }

  function build(E) {
    var lights = lightsOnPage();
    if (!lights.length) return;
    var anchor = kind === "read" ? (document.querySelector("section.fields") || document.querySelector(".reading-head")) :
      kind === "pair" ? document.querySelector("section.pair-text") : document.querySelector("section.meanings");
    if (!anchor || !anchor.parentNode) return;

    var names = list(lights.map(function (L) { return WHAT[L.light]; }));
    var summary = kind === "sign" ? "The esoteric lens: " + lights[0].sign + " as Sun, Moon and Rising" : names + ", read esoterically";
    var lede = LEDE + (kind === "read" ? " The portrait above stays as it is." : kind === "pair" ? " The reading above stays as it is." : "");
    var inner = "<summary><span>" + esc(summary) + "</span></summary>" +
      '<p class="eso-lede">' + esc(lede) + ' <a href="' + E.LUCIS + '" rel="noopener" target="_blank">Read the source at Lucis Trust</a>.</p>' +
      lights.map(function (L) { return noteHtml(E, L, kind !== "sign"); }).join("") +
      (kind === "sign" ? "" : sharedHtml(E, lights) + tallyHtml(E, lights)) +
      '<p class="eso-fine">' + esc("The rays and rulers are as commonly tabulated from that scheme; writers differ in places.") + "</p>";
    var det = document.createElement("details");
    det.className = "eso-notes"; det.id = "esoteric-lens"; det.innerHTML = inner;
    if (lensOn() || location.hash === "#esoteric-lens") det.open = true;
    var sec = document.createElement("section");
    sec.className = "eso-sec" + (kind === "sign" ? "" : " field");
    if (kind !== "sign") { var h = document.createElement("h2"); h.textContent = "The esoteric lens"; sec.appendChild(h); }
    else sec.setAttribute("aria-label", "The esoteric lens");
    sec.appendChild(det);
    anchor.parentNode.insertBefore(sec, anchor.nextSibling);
    if (location.hash === "#esoteric-lens" && sec.scrollIntoView) sec.scrollIntoView();
  }

  (window.TCEso ? Promise.resolve() : loadScript("js/esoteric.js")).then(function () { build(window.TCEso); }).catch(function () { /* the notes are an extra: the page stands without them */ });
})();
