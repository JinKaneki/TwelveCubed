/* Saving pictures. Two jobs, both made in the browser on a canvas (nothing is uploaded, no birth date, time or place is written on them):

   window.TCSave.sky("ring" | "full", sectionElement)  -> Promise<file name>
       My sky today on the chart finder page. "ring" is the wheel alone (the ring of signs, today's planets outside, your lights inside);
       "full" is the wheel with all the words of the section under it. The picture takes the plate the page has now: the dark blue ground
       in dark mode, the pale ground in light mode.
   window.TCSave.clock(clockModeElement)               -> Promise<file name>
       The Clock mode screen as it looks at that moment (dial, time, date), with the address of the site as a quiet last line.

   The wheel and the dial are drawn as SVG on the page. To put them on a canvas they are copied with every style written in (so they look exactly as
   on screen, in whichever theme), turned into an image and drawn. The fonts are put into the copy as well, so the small numbers keep their lettering.
   Loaded when a save button is pressed (js/mysky.js and js/daily.js load it), so it costs nothing until then. */
(function () {
  "use strict";
  var TC = window.TC || {};
  var NS = "http://www.w3.org/2000/svg";
  var ADDRESS = "jinkaneki.github.io/TwelveCubed";
  var DISPLAY = "'IM Fell English', 'Iowan Old Style', Palatino, Georgia, serif", TEXT = "Literata, Georgia, serif";
  var ROOT = (TC.ROOT !== undefined ? TC.ROOT : (document.body && document.body.getAttribute("data-root"))) || "";

  /* ---------- small helpers ---------- */
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function stamp(d, withTime) { return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + (withTime ? "-" + pad2(d.getHours()) + pad2(d.getMinutes()) : ""); }
  function ls(ctx, px) { if ("letterSpacing" in ctx) ctx.letterSpacing = px + "px"; }
  function num(v, f) { var n = parseFloat(v); return isNaN(n) ? f : n; }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrapPlain(ctx, text, maxW) {
    var words = String(text).trim().split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines;
  }
  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var t = "Sun Moon Rising Aries 0123456789 Twelve";
    return Promise.all(["400 30px 'IM Fell English'", "italic 400 30px 'IM Fell English'", "400 30px Literata", "700 30px Literata", "italic 400 30px Literata"]
      .map(function (f) { return document.fonts.load(f, t); })).catch(function () { return 0; });
  }
  function loadImage(url) {
    return new Promise(function (resolve) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = url;
    });
  }
  function toBlob(canvas) {
    return new Promise(function (resolve, reject) {
      try { canvas.toBlob(function (b) { if (b) resolve(b); else reject(new Error("no picture")); }, "image/png"); } catch (e) { reject(e); }
    });
  }
  function deliver(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; a.style.display = "none";
    document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 4000);
    return name;
  }

  /* the plate: read live from the page, so the picture is whatever the page is now (dark or light) */
  function palette() {
    var cs = getComputedStyle(document.documentElement), light = document.documentElement.getAttribute("data-theme") === "light";
    function v(n, f) { var x = (cs.getPropertyValue(n) || "").trim(); return x || f; }
    return {
      light: light,
      top: v("--ground", light ? "#eef1f8" : "#08104a"), bot: v("--ground-deep", light ? "#e1e6f2" : "#050b33"),
      ink: v("--paper", light ? "#08104a" : "#eaf1ee"), dim: v("--paper-dim", light ? "#474f84" : "#b1bcd9"), faint: v("--paper-faint", light ? "#6c7599" : "#8e9bc4"),
      rota: v("--rota", "#ffa31a"), rotaInk: v("--rota-ink", light ? "#ad6100" : "#ffa31a"),
      rule: v("--rule", light ? "rgba(8,16,74,0.18)" : "rgba(234,241,238,0.18)"), ruleStrong: v("--rule-strong", light ? "rgba(8,16,74,0.42)" : "rgba(234,241,238,0.42)"),
      wash: v("--wash-faint", light ? "rgba(8,16,74,0.035)" : "rgba(234,241,238,0.045)")
    };
  }
  function plate(ctx, w, h, P) {
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, P.top); g.addColorStop(1, P.bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  /* ---------- SVG on the page -> an image (every style written in, so it looks as it does on screen) ---------- */
  var PROPS = ["fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-dashoffset", "stroke-linecap", "stroke-linejoin",
    "opacity", "color", "font-family", "font-size", "font-weight", "font-style", "letter-spacing", "text-anchor", "dominant-baseline", "paint-order", "visibility", "display", "filter", "mix-blend-mode"];
  var SKIP = { defs: 1, lineargradient: 1, radialgradient: 1, stop: 1, clippath: 1, mask: 1, title: 1, desc: 1, style: 1, symbol: 1, pattern: 1, filter: 1, marker: 1 };
  function fixUrl(v) { return v.indexOf("url(") < 0 ? v : v.replace(/url\(\s*["']?[^"')]*(#[^"')]+)["']?\s*\)/g, "url($1)"); }
  function styleOf(el) {
    var cs = getComputedStyle(el), out = "", i, v;
    for (i = 0; i < PROPS.length; i++) { v = cs.getPropertyValue(PROPS[i]); if (v) out += PROPS[i] + ":" + fixUrl(v) + ";"; }
    return out;
  }
  function useToGroup(s, d) {                    /* a <use> of a symbol in the page's glyph sprite becomes the symbol's own drawing, placed the same way */
    var ref = (s.getAttribute("href") || s.getAttribute("xlink:href") || "").replace(/^#/, ""), sym = ref && document.getElementById(ref), g = document.createElementNS(NS, "g");
    g.setAttribute("style", styleOf(s));
    if (sym) {
      var vb = (sym.getAttribute("viewBox") || "0 0 100 100").split(/[\s,]+/).map(Number), x = num(s.getAttribute("x"), 0), y = num(s.getAttribute("y"), 0);
      var w = num(s.getAttribute("width"), vb[2]), h = num(s.getAttribute("height"), vb[3]);
      g.setAttribute("transform", "translate(" + x + " " + y + ") scale(" + (w / vb[2]) + " " + (h / vb[3]) + ") translate(" + (-vb[0]) + " " + (-vb[1]) + ")");
      g.innerHTML = sym.innerHTML;
    }
    return g;
  }
  function bake(src, dst) {
    var sk = src.children, dk = dst.children, i, s, d, tag;
    for (i = 0; i < sk.length; i++) {
      s = sk[i]; d = dk[i]; tag = s.tagName.toLowerCase();
      if (tag === "use") { dst.replaceChild(useToGroup(s, d), d); continue; }
      if (SKIP[tag]) continue;
      d.setAttribute("style", styleOf(s));
      if (s.children.length) bake(s, d);
    }
  }
  var fontCache = {};
  function b64(buf) { var b = new Uint8Array(buf), s = "", i; for (i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
  function fontFace(family, style, file) {
    if (!fontCache[file]) {
      fontCache[file] = (window.fetch ? fetch(ROOT + "fonts/" + file) : Promise.reject(new Error("no fetch"))).then(function (r) { if (!r.ok) throw new Error("font"); return r.arrayBuffer(); }).then(b64).catch(function () { return null; });
    }
    return fontCache[file].then(function (d) {
      return d ? '@font-face{font-family:"' + family + '";font-style:' + style + ";font-weight:" + (family === "Literata" ? "200 900" : "400") + ";src:url(data:font/woff2;base64," + d + ') format("woff2");}' : "";
    });
  }
  function fontCss(svg) {
    var seen = {}, texts = svg.querySelectorAll("text"), jobs = [], i, cs, it;
    for (i = 0; i < texts.length; i++) {
      cs = getComputedStyle(texts[i]); it = cs.fontStyle === "italic" ? "italic" : "normal";
      if (/Literata/.test(cs.fontFamily)) seen["L" + it] = 1;
      if (/IM Fell/.test(cs.fontFamily)) seen["F" + it] = 1;
    }
    if (seen.Lnormal) jobs.push(fontFace("Literata", "normal", "literata-latin-wght-normal.woff2"));
    if (seen.Litalic) jobs.push(fontFace("Literata", "italic", "literata-latin-wght-italic.woff2"));
    if (seen.Fnormal) jobs.push(fontFace("IM Fell English", "normal", "im-fell-english-latin-400-normal.woff2"));
    if (seen.Fitalic) jobs.push(fontFace("IM Fell English", "italic", "im-fell-english-latin-400-italic.woff2"));
    return Promise.all(jobs).then(function (a) { return a.join(""); });
  }
  function svgImage(svg, w, h) {
    return fontCss(svg).then(function (css) {
      var c = svg.cloneNode(true);
      bake(svg, c);
      c.setAttribute("xmlns", NS); c.setAttribute("width", Math.round(w)); c.setAttribute("height", Math.round(h));
      c.removeAttribute("class"); c.removeAttribute("style"); c.removeAttribute("role"); c.removeAttribute("aria-label");
      if (!c.getAttribute("viewBox")) { var bb = svg.getBoundingClientRect(); c.setAttribute("viewBox", "0 0 " + bb.width + " " + bb.height); }
      if (css) { var st = document.createElementNS(NS, "style"); st.textContent = css; c.insertBefore(st, c.firstChild); }
      return loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)));
    });
  }

  /* ---------- text laid out on a canvas: runs of plain, bold, small-caps and quiet type that wrap together ---------- */
  function kindFont(k, size) {
    return k === "b" ? "700 " + size + "px " + TEXT : k === "a" ? "small-caps 400 " + size + "px " + TEXT : k === "h" ? "400 " + Math.round(size * 0.86) + "px " + TEXT : "400 " + size + "px " + TEXT;
  }
  function kindColor(k, P) { return k === "a" ? P.rotaInk : k === "h" ? P.dim : P.ink; }
  function runsOf(el, base) {
    var out = [];
    (function walk(n, kind) {
      Array.prototype.forEach.call(n.childNodes, function (c) {
        if (c.nodeType === 3) out.push({ t: c.nodeValue, k: kind });
        else if (c.nodeType === 1) {
          var tag = c.tagName.toLowerCase(), k = kind;
          if (tag === "svg" || c.classList.contains("gl")) return;
          if (tag === "strong" || tag === "b") k = "b"; else if (c.classList.contains("ms-asp")) k = "a"; else if (c.classList.contains("hint")) k = "h";
          walk(c, k);
        }
      });
    })(el, base || "n");
    return out;
  }
  function richLines(ctx, runs, size, maxW) {
    var toks = [], sp = false, groups = [], lines = [], cur = null, spW;
    runs.forEach(function (r) {
      String(r.t).split(/(\s+)/).forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) sp = toks.length > 0; else { toks.push({ w: p, k: r.k, sp: sp }); sp = false; }
      });
    });
    toks.forEach(function (t) { if (t.sp || !groups.length) groups.push([t]); else groups[groups.length - 1].push(t); });
    ctx.font = kindFont("n", size); spW = ctx.measureText(" ").width;
    groups.forEach(function (g) { g.w = 0; g.forEach(function (t) { ctx.font = kindFont(t.k, size); t.mw = ctx.measureText(t.w).width; g.w += t.mw; }); });
    groups.forEach(function (g) {
      if (cur && cur.w + spW + g.w <= maxW) { cur.g.push(g); cur.w += spW + g.w; } else { cur = { g: [g], w: g.w }; lines.push(cur); }
    });
    return { lines: lines, spW: spW, size: size };
  }
  function richDraw(ctx, L, x, y, lh, P) {
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    L.lines.forEach(function (ln, i) {
      var cx = x, by = y + i * lh + Math.round(lh * 0.5 + L.size * 0.34);
      ln.g.forEach(function (g, gi) {
        if (gi) cx += L.spW;
        g.forEach(function (t) { ctx.font = kindFont(t.k, L.size); ctx.fillStyle = kindColor(t.k, P); ctx.fillText(t.w, cx, by); cx += t.mw; });
      });
    });
  }
  function glyphOf(el) {                         /* the sign a glyph in the page shows, and its colour there */
    var use = el && el.querySelector && el.querySelector("use"), m = use && /#g-([a-z]+)/.exec(use.getAttribute("href") || ""), sign = null, cs;
    if (m && TC.SIGNS) TC.SIGNS.forEach(function (s) { if (TC.slug(s) === m[1]) sign = s; });
    cs = getComputedStyle(el);
    return { sign: sign, color: cs.fill && cs.fill !== "none" ? cs.fill : cs.color };
  }
  function glyphAt(ctx, g, cx, cy, size) {
    var d = g.sign && window.TC_GLYPHS && window.TC_GLYPHS[g.sign];
    if (!d) return;
    ctx.save(); ctx.translate(cx - size / 2, cy - size / 2); ctx.scale(size / 100, size / 100); ctx.fillStyle = g.color; ctx.fill(new Path2D(d)); ctx.restore();
  }
  function dashOf(s) { return (s && s !== "none" ? s.split(/[\s,]+/).map(function (v) { return parseFloat(v); }).filter(function (v) { return !isNaN(v); }) : []); }

  /* the aspect key under the wheel, drawn with the same colours and dashes as the lines of the wheel */
  function keyItems(sec, wheelSvg) {
    var items = [], lis = sec.querySelectorAll(".msw-key li");
    Array.prototype.forEach.call(lis, function (li) {
      var p = li.querySelector("path"), cls = p ? (p.getAttribute("class") || "") : "", m = /msw-a-(\w+)/.exec(cls), probe, cs, o;
      if (!m) return;
      probe = document.createElementNS(NS, "path"); probe.setAttribute("class", "msw-ch msw-a-" + m[1]); probe.setAttribute("d", "M0 0");
      wheelSvg.appendChild(probe); cs = getComputedStyle(probe);
      o = { name: li.textContent.trim(), color: cs.stroke, dash: dashOf(cs.strokeDasharray) };
      wheelSvg.removeChild(probe); items.push(o);
    });
    return items;
  }
  function drawKey(ctx, items, cx, y, P, W, maxW) {      /* centred rows; returns the height used */
    var size = 24, lineW = 46, gap = 11, between = 34, rowH = 40;
    ctx.font = "400 " + size + "px " + TEXT; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ls(ctx, 0);
    var ws = items.map(function (it) { return lineW + gap + ctx.measureText(it.name).width; }), rows = [], cur = [], cw = 0;
    items.forEach(function (it, i) { if (cur.length && cw + between + ws[i] > maxW) { rows.push({ a: cur, w: cw }); cur = []; cw = 0; } cw += (cur.length ? between : 0) + ws[i]; cur.push(i); });
    if (cur.length) rows.push({ a: cur, w: cw });
    rows.forEach(function (r, ri) {
      var x = cx - r.w / 2, yy = y + ri * rowH;
      r.a.forEach(function (i) {
        var it = items[i];
        ctx.save(); ctx.strokeStyle = it.color; ctx.lineWidth = 4.6; ctx.lineCap = "round"; ctx.setLineDash(it.dash.map(function (v) { return v * 1.9; }));
        ctx.beginPath(); ctx.moveTo(x + 3, yy - 8); ctx.lineTo(x + lineW - 3, yy - 8); ctx.stroke(); ctx.restore();
        ctx.fillStyle = P.dim; ctx.fillText(it.name, x + lineW + gap, yy);
        x += ws[i] + between;
      });
    });
    return rows.length * rowH;
  }
  function cardMark(ctx, x, y, size) { if (window.TCCard && window.TCCard.drawMark) window.TCCard.drawMark(ctx, x, y, size); }

  function skyMoment(sec) {
    var fig = sec.querySelector(".ms-viz"), at = fig && Number(fig.getAttribute("data-at"));
    return new Date(at || Date.now());
  }
  function skyLine(d) {
    return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + ", " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  function whoName(sec) {
    var t = "", one = sec.querySelector(".ms-one strong"), sel = sec.querySelector("[data-ms-who]");
    if (one) t = one.textContent;
    if (sel && sel.selectedOptions && sel.selectedOptions[0]) t = sel.selectedOptions[0].text;
    t = t.replace(/\s*\(this chart\)\s*$/i, "").trim();
    return /^this chart$/i.test(t) ? "" : t;
  }
  function finish(canvas, name) { return toBlob(canvas).then(function (b) { return deliver(b, name); }); }
  function newCanvas(w, h, S) {
    var c = document.createElement("canvas"); c.width = Math.round(w * S); c.height = Math.round(h * S);
    var ctx = c.getContext("2d", { alpha: false }); ctx.setTransform(S, 0, 0, S, 0, 0);
    return { c: c, ctx: ctx };
  }

  /* ---------- My sky today: the wheel alone ---------- */
  function ring(sec) {
    var body = sec.querySelector(".ms-body"), svg = body && body.querySelector(".msw");
    if (!svg) return Promise.reject(new Error("no wheel"));
    var P = palette(), S = 1.5, W = 1200, WS = 1088;
    return fonts().then(function () { return svgImage(svg, WS * S, WS * S); }).then(function (img) {
      if (!img) throw new Error("wheel");
      var items = keyItems(sec, svg), meas = document.createElement("canvas").getContext("2d"), keyH, y = 52 + WS;
      meas.font = "400 24px " + TEXT;
      var kh = (function () { var n = 1, w = 0; items.forEach(function (it, i) { var iw = 57 + meas.measureText(it.name).width; if (w && w + 34 + iw > W - 140) { n++; w = 0; } w += (w ? 34 : 0) + iw; }); return n * 40; })();
      var H = y + 30 + (items.length ? kh + 26 : 0) + 124;
      var cv = newCanvas(W, H, S), ctx = cv.ctx;
      plate(ctx, W, H, P);
      ctx.drawImage(img, (W - WS) / 2, 52, WS, WS);
      y += 52;
      if (items.length) { keyH = drawKey(ctx, items, W / 2, y, P, W, W - 140); y += keyH + 18; }
      ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.fillStyle = P.dim; ctx.font = "400 25px " + TEXT; ls(ctx, 0.4); ctx.fillText("The sky of " + skyLine(skyMoment(sec)), W / 2, y + 30);
      ctx.fillStyle = P.faint; ctx.font = "400 23px " + TEXT; ls(ctx, 1); ctx.fillText(ADDRESS, W / 2, y + 70); ls(ctx, 0);
      return finish(cv.c, "twelve-cubed-my-sky-wheel-" + stamp(new Date(), true) + ".png");
    });
  }

  /* ---------- My sky today: the wheel and every word of the section (the "Born ..." line is the one thing left out) ---------- */
  function full(sec) {
    var body = sec.querySelector(".ms-body");
    if (!body || !body.children.length) return Promise.reject(new Error("nothing to save"));
    var P = palette(), W = 1080, M = 72, CW = W - 2 * M, WS = 860, svg = body.querySelector(".msw");
    return fonts().then(function () { return svg ? svgImage(svg, WS * 1.5, WS * 1.5) : null; }).then(function (img) {
      var meas = document.createElement("canvas").getContext("2d"), ops = [], y = 0;
      function op(f) { ops.push(f); }
      function para(el, base, size, lh, x, w, gapAfter) {
        var L = richLines(meas, runsOf(el, base), size, w), yy = y;
        op(function (ctx) { richDraw(ctx, L, x, yy, lh, P); });
        y += L.lines.length * lh + (gapAfter || 0);
        return L.lines.length * lh;
      }
      function textAt(str, font, color, x, by, align, spacing) {
        op(function (ctx) { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic"; ls(ctx, spacing || 0); ctx.fillText(str, x, by); ls(ctx, 0); });
      }
      function hline(yy, x1, x2, color, lw) { op(function (ctx) { ctx.strokeStyle = color; ctx.lineWidth = lw || 1.5; ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x2, yy); ctx.stroke(); }); }

      /* the head */
      y = 52; var ym = y; op(function (ctx) { cardMark(ctx, W / 2, ym + 52, 104); });
      y += 104 + 30; textAt("My sky today", "400 58px " + DISPLAY, P.ink, W / 2, y + 40, "center"); y += 74;
      var nm = whoName(sec);
      if (nm) { textAt(nm, "italic 400 44px " + DISPLAY, P.rotaInk, W / 2, y + 28, "center"); y += 54; }
      var esoPic = sec.getAttribute("data-lens") === "eso";
      if (esoPic) { textAt("The esoteric lens", "italic 400 32px " + DISPLAY, P.dim, W / 2, y + 22, "center"); y += 48; }
      textAt(skyLine(skyMoment(sec)), "400 26px " + TEXT, P.dim, W / 2, y + 22, "center", 0.3); y += 44;
      var lede = sec.querySelector(".ms-lede");
      if (lede) {
        meas.font = "italic 400 25px " + TEXT;
        var ll = wrapPlain(meas, lede.textContent, CW - 60), yl = y;
        op(function (ctx) { ctx.font = "italic 400 25px " + TEXT; ctx.fillStyle = P.dim; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ll.forEach(function (s, i) { ctx.fillText(s, W / 2, yl + 24 + i * 36); }); });
        y += ll.length * 36 + 8;
      }
      y += 14;

      Array.prototype.forEach.call(body.children, function (el) {
        var cls = el.classList;
        if (cls.contains("ms-born")) return;                                   /* the birth date, time and place stay off the picture */
        if (cls.contains("ms-viz")) {
          if (img) { var yi = y; op(function (ctx) { ctx.drawImage(img, (W - WS) / 2, yi, WS, WS); }); y += WS + 18; }
          var items = keyItems(sec, svg), cap = el.querySelector("figcaption");
          if (items.length) { var yk = y + 22; op(function (ctx) { drawKey(ctx, items, W / 2, yk, P, W, CW); }); var rows = 1, w = 0; meas.font = "400 24px " + TEXT; items.forEach(function (it) { var iw = 57 + meas.measureText(it.name).width; if (w && w + 34 + iw > CW) { rows++; w = 0; } w += (w ? 34 : 0) + iw; }); y += rows * 40 + 14; }
          if (cap) {
            meas.font = "italic 400 23px " + TEXT;
            var cl = wrapPlain(meas, cap.textContent, WS), yc = y;
            op(function (ctx) { ctx.font = "italic 400 23px " + TEXT; ctx.fillStyle = P.dim; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.globalAlpha = 0.95; cl.forEach(function (s, i) { ctx.fillText(s, W / 2, yc + 20 + i * 32); }); ctx.globalAlpha = 1; });
            y += cl.length * 32 + 12;
          }
          y += 20; return;
        }
        if (cls.contains("ms-now")) {
          var cards = Array.prototype.slice.call(el.querySelectorAll(".ms-card")), cw = (CW - 24) / 2, pad = 26, inW = cw - 2 * pad, data = [], hMax = 0;
          cards.forEach(function (cd) {
            var big = cd.querySelector(".ms-big"), sp = big ? big.querySelectorAll("span") : [], lines = Array.prototype.map.call(cd.querySelectorAll(".ms-line"), function (p) { return richLines(meas, runsOf(p, "n"), 26, inW); });
            var hh = pad + 40 + 62 + lines.reduce(function (a, L) { return a + L.lines.length * 38 + 6; }, 0) + pad - 6;
            data.push({ title: cd.querySelector("h3").textContent, glyph: big ? glyphOf(big.querySelector(".gl")) : null, sign: sp[0] ? sp[0].textContent : "", deg: sp[1] ? sp[1].textContent : "", lines: lines, h: hh });
            hMax = Math.max(hMax, hh);
          });
          var y0 = y;
          data.forEach(function (d, i) {
            var x0 = M + i * (cw + 24);
            op(function (ctx) {
              ctx.fillStyle = P.wash; rr(ctx, x0, y0, cw, hMax, 14); ctx.fill(); ctx.strokeStyle = P.rule; ctx.lineWidth = 1.5; rr(ctx, x0, y0, cw, hMax, 14); ctx.stroke();
              ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
              ctx.font = "italic 400 31px " + DISPLAY; ctx.fillStyle = P.dim; ctx.fillText(d.title, x0 + pad, y0 + pad + 30);
              var by = y0 + pad + 40 + 46;
              if (d.glyph) glyphAt(ctx, d.glyph, x0 + pad + 22, by - 15, 44);
              ctx.font = "400 44px " + DISPLAY; ctx.fillStyle = P.ink; ctx.fillText(d.sign, x0 + pad + 56, by);
              var sw = ctx.measureText(d.sign).width; ctx.font = "400 22px " + TEXT; ctx.fillStyle = P.dim; ctx.fillText(d.deg, x0 + pad + 56 + sw + 14, by);
              var ty = y0 + pad + 40 + 62;
              d.lines.forEach(function (L) { richDraw(ctx, L, x0 + pad, ty, 38, P); ty += L.lines.length * 38 + 6; });
            });
          });
          y += hMax + 26; return;
        }
        if (cls.contains("ms-h3")) {
          y += 18; hline(y, M, W - M, P.rule, 1.5); y += 44;
          textAt(el.textContent, "italic 400 34px " + DISPLAY, P.dim, M, y, "left"); y += 30; return;
        }
        if (cls.contains("ms-rel")) {
          Array.prototype.forEach.call(el.children, function (li) {
            var g = glyphOf(li.querySelector(".gl")), L = richLines(meas, runsOf(li, "n"), 27, CW - 58), yy = y;
            op(function (ctx) { glyphAt(ctx, g, M + 18, yy + 21, 36); richDraw(ctx, L, M + 58, yy, 40, P); });
            y += L.lines.length * 40 + 18;
          });
          return;
        }
        if (cls.contains("ms-touch")) {
          Array.prototype.forEach.call(el.children, function (li) {
            var y0 = y, t = li.querySelector(".ms-t"), s = li.querySelector(".ms-s"), m = li.querySelector(".ms-m");
            if (t) para(t, "n", 30, 42, M + 26, CW - 26, 4);
            if (s) para(s, "n", 27, 40, M + 26, CW - 26, 6);
            if (m) para(m, "h", 26, 34, M + 26, CW - 26, 0);
            var y1 = y; op(function (ctx) { ctx.fillStyle = P.rota; rr(ctx, M, y0 + 4, 6, y1 - y0 - 8, 3); ctx.fill(); });
            y += 30;
          });
          return;
        }
        if (cls.contains("ms-quiet") || cls.contains("ms-line")) { para(el, "n", 27, 40, M, CW, 14); return; }
        if (cls.contains("ms-miss")) { y += 10; para(el, "h", 26, 36, M, CW, 14); return; }
      });

      /* the foot: a short rule, and the address, quietly */
      y += 18; var yf = y;
      op(function (ctx) { ctx.strokeStyle = P.rota; ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 60, yf); ctx.lineTo(W / 2 + 60, yf); ctx.stroke(); ctx.globalAlpha = 1; });
      textAt(ADDRESS, "400 24px " + TEXT, P.faint, W / 2, yf + 50, "center", 1);
      var H = Math.ceil(yf + 50 + 56), S = Math.min(1.5, Math.sqrt(15e6 / (W * H)));
      var cv = newCanvas(W, H, S), ctx = cv.ctx;
      plate(ctx, W, H, P);
      ops.forEach(function (f) { ctx.save(); f(ctx); ctx.restore(); });
      return finish(cv.c, "twelve-cubed-my-sky-" + (esoPic ? "esoteric-" : "") + stamp(new Date(), true) + ".png");
    });
  }

  function sky(kind, sec) { return kind === "ring" ? ring(sec) : full(sec); }

  /* ---------- Clock mode: the screen as it is, with the address as a quiet last line ---------- */
  function shadowOf(str) {                       /* the first shadow of a computed text-shadow */
    var m = str && /(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/.exec(str);
    return m ? { color: m[1], x: parseFloat(m[2]), y: parseFloat(m[3]), blur: parseFloat(m[4]) } : null;
  }
  function clockPicture(root, noPhotos) {
    var R = root.getBoundingClientRect(), W = Math.round(R.width), H0 = Math.round(R.height);
    var S = Math.max(1, Math.min(3, 2400 / Math.max(W, H0))), dim = root.classList.contains("is-dim"), rcs = getComputedStyle(root);
    function rel(el) { var r = el.getBoundingClientRect(); return { x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height }; }
    var stageEl = root.querySelector("[data-stage]"), stage = stageEl && stageEl.getBoundingClientRect().width > 0 ? stageEl : null;      /* hidden with the Celestial clock button: left out */
    var dialSvg = stage && stage.querySelector("svg"), timeEl = root.querySelector("[data-cm-time]"), anEl = root.querySelector("[data-cm-analog]");
    var cleanEl = root.querySelector("[data-cm-clean]"), cleanSvg = cleanEl && !cleanEl.hidden ? cleanEl.querySelector("svg") : null;
    var natEl = root.querySelector("[data-cm-naut]"), natSvg = natEl && !natEl.hidden ? natEl.querySelector("svg") : null, bellsEl = natSvg ? natEl.querySelector("[data-cm-bells]") : null;
    var showTime = timeEl && !timeEl.hidden, showAn = anEl && !anEl.hidden && anEl.querySelector(".an-face");
    var bgUrl = null, bgShade = 0, m;
    if (!noPhotos && root.getAttribute("data-bg") !== "oled") {
      m = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(rcs.backgroundImage || ""); bgUrl = m ? m[1] : null;
      m = /rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*([\d.]+)\s*\)/.exec(rcs.backgroundImage || ""); bgShade = m ? parseFloat(m[1]) : 0;
    }
    var faceBefore = showAn && !noPhotos ? /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(getComputedStyle(showAn, "::before").backgroundImage || "") : null;
    var signs = showTime ? Array.prototype.slice.call(timeEl.querySelectorAll(".cm-slot")) : [];
    return fonts().then(function () {
      return Promise.all([
        bgUrl ? loadImage(bgUrl) : null,
        dialSvg ? svgImage(dialSvg, rel(dialSvg).w * S, rel(dialSvg).h * S) : null,
        Promise.all(signs.map(function (sl) { var sv = sl.querySelector(".cm-sign svg"), r = sv && rel(sv); return sv ? svgImage(sv, r.w * S, r.h * S) : null; })),
        showAn ? svgImage(showAn.querySelector("svg"), rel(showAn.querySelector("svg")).w * S, rel(showAn.querySelector("svg")).h * S) : null,
        faceBefore ? loadImage(faceBefore[1]) : null,
        cleanSvg ? svgImage(cleanSvg, rel(cleanSvg).w * S, rel(cleanSvg).h * S) : null,
        natSvg ? svgImage(natSvg, rel(natSvg).w * S, rel(natSvg).h * S) : null
      ]);
    }).then(function (a) {
      var bgImg = a[0], dialImg = a[1], signImgs = a[2], faceImg = a[3], buddha = a[4], cleanImg = a[5], natImg = a[6];
      var date = root.querySelector("[data-cm-date]"), note = root.querySelector("[data-cm-note]");
      var dr = date ? rel(date) : null, nr = note && note.textContent.trim() ? rel(note) : null;
      var dcs = date ? getComputedStyle(date) : null, fs = dcs ? num(dcs.fontSize, 14) : 14;
      var afs = Math.max(11, Math.round(fs * 0.85)), lowest = Math.max(dr ? dr.y + dr.h : 0, nr ? nr.y + nr.h : 0, 0);
      var addrY = lowest + afs * 1.5, H = Math.max(H0, Math.ceil(addrY + afs * 1.1));    /* a little strip is added if the screen leaves no room under the date */
      var cv = newCanvas(W, H, S), ctx = cv.ctx;
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      if (bgImg) {
        var sc = Math.max(W / bgImg.width, H / bgImg.height), dw = bgImg.width * sc, dh = bgImg.height * sc, pp = (rcs.backgroundPosition || "50% 50%").split(/\s+/);
        var px = num(pp[0], 50) / 100, py = num(pp[1], 50) / 100;
        ctx.drawImage(bgImg, (W - dw) * px, (H - dh) * py, dw, dh);
        ctx.fillStyle = "rgba(0,0,0," + bgShade + ")"; ctx.fillRect(0, 0, W, H);
      }
      /* everything the Dim button dims goes on one layer, which is darkened as a whole */
      var lay = document.createElement("canvas"); lay.width = cv.c.width; lay.height = cv.c.height;
      var lx = lay.getContext("2d"); lx.setTransform(S, 0, 0, S, 0, 0);

      if (stage) {                                                          /* the celestial clock */
        var sr = rel(stage), scs = getComputedStyle(stage), cx = sr.x + sr.w / 2, cy = sr.y + sr.h / 2, stops = [], re = /rgb\(([^)]+)\)\s*([\d.]+)%/g, mm;
        while ((mm = re.exec(scs.backgroundImage || ""))) stops.push({ c: "rgb(" + mm[1] + ")", p: parseFloat(mm[2]) / 100 });
        var gr = lx.createRadialGradient(cx, cy, 0, cx, cy, sr.w * 0.7071);
        if (stops.length) stops.forEach(function (s) { gr.addColorStop(Math.min(1, s.p), s.c); }); else { gr.addColorStop(0, "#0d2a4a"); gr.addColorStop(1, "#061424"); }
        lx.save(); lx.beginPath(); lx.arc(cx, cy, sr.w / 2, 0, Math.PI * 2); lx.fillStyle = gr; lx.fill(); lx.restore();
        Array.prototype.forEach.call(stage.querySelectorAll("canvas"), function (c) { var r = rel(c); try { lx.drawImage(c, r.x, r.y, r.w, r.h); } catch (e) { /* a canvas that cannot be read is left out */ } });
        if (dialImg) { var dr2 = rel(dialSvg); lx.drawImage(dialImg, dr2.x, dr2.y, dr2.w, dr2.h); }
      }
      if (showTime) {                                                       /* the Cistercian time, the numbers, the dots between */
        signs.forEach(function (sl, i) {
          var sv = sl.querySelector(".cm-sign svg"), glow = (getComputedStyle(sv).filter || "").match(/rgba?\([^)]*\)/), col = glow ? glow[0] : "rgba(255,170,40,0.8)";
          if (signImgs[i] && sv) {
            var r = rel(sv);
            lx.save(); lx.shadowColor = col; lx.shadowBlur = 15 * S; lx.drawImage(signImgs[i], r.x, r.y, r.w, r.h); lx.shadowBlur = 4 * S; lx.drawImage(signImgs[i], r.x, r.y, r.w, r.h); lx.restore();
            lx.drawImage(signImgs[i], r.x, r.y, r.w, r.h);
          }
          var nm = sl.querySelector(".cm-num"); if (nm) drawText(lx, nm, 1);
        });
        Array.prototype.forEach.call(timeEl.querySelectorAll(".cm-sep"), function (sp) {
          var r = rel(sp), cs = getComputedStyle(sp);
          lx.save(); lx.fillStyle = cs.backgroundColor; lx.shadowColor = "rgba(255,170,40,0.8)"; lx.shadowBlur = 8 * S; lx.beginPath(); lx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, Math.PI * 2); lx.fill(); lx.restore();
        });
      }
      if (showAn) {                                                         /* the analog face */
        var fr = rel(showAn), rad = num(getComputedStyle(showAn).borderTopLeftRadius, 16);
        lx.save(); lx.shadowColor = "rgba(255,150,40,0.22)"; lx.shadowBlur = 36 * S; lx.fillStyle = "#050505"; rr(lx, fr.x, fr.y, fr.w, fr.h, rad); lx.fill(); lx.restore();
        lx.save(); rr(lx, fr.x, fr.y, fr.w, fr.h, rad); lx.clip(); lx.fillStyle = "#050505"; lx.fillRect(fr.x, fr.y, fr.w, fr.h);
        if (buddha) lx.drawImage(buddha, fr.x, fr.y, fr.h * buddha.width / buddha.height, fr.h);
        if (faceImg) { var svr = rel(showAn.querySelector("svg")); lx.drawImage(faceImg, svr.x, svr.y, svr.w, svr.h); }
        lx.restore();
        lx.strokeStyle = "rgba(255,163,26,0.6)"; lx.lineWidth = 1; rr(lx, fr.x - 0.5, fr.y - 0.5, fr.w + 1, fr.h + 1, rad + 0.5); lx.stroke();
      }
      if (cleanImg) {                                                       /* the clean analog face: no plaque, only a soft shadow under the ticks, numbers and hands */
        var cr = rel(cleanSvg);
        lx.save(); lx.shadowColor = "rgba(0,0,0,0.85)"; lx.shadowBlur = 5 * S; lx.shadowOffsetY = 1 * S; lx.drawImage(cleanImg, cr.x, cr.y, cr.w, cr.h); lx.restore();
        lx.drawImage(cleanImg, cr.x, cr.y, cr.w, cr.h);
      }
      if (natImg) {                                                         /* the nautical clock: glass, with a soft shadow under it, and the ship's bells under that */
        var nr2 = rel(natSvg);
        lx.save(); lx.shadowColor = "rgba(0,0,0,0.7)"; lx.shadowBlur = 7 * S; lx.shadowOffsetY = 3 * S; lx.drawImage(natImg, nr2.x, nr2.y, nr2.w, nr2.h); lx.restore();
        lx.save(); lx.shadowColor = "rgba(255,150,40,0.14)"; lx.shadowBlur = 18 * S; lx.drawImage(natImg, nr2.x, nr2.y, nr2.w, nr2.h); lx.restore();
        lx.drawImage(natImg, nr2.x, nr2.y, nr2.w, nr2.h);
        if (bellsEl) drawText(lx, bellsEl, 1);
      }
      if (date) drawText(lx, date, 1);
      if (dim) { lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = "source-atop"; lx.fillStyle = "rgba(0,0,0,0.5)"; lx.fillRect(0, 0, lay.width, lay.height); lx.globalCompositeOperation = "source-over"; }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(lay, 0, 0); ctx.restore();
      if (nr) drawText(ctx, note, 1);

      /* the address: the last line, quiet */
      ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "400 " + afs + "px " + TEXT; ls(ctx, 1);
      ctx.fillStyle = "rgba(255,163,26,0.55)"; if (bgImg) { ctx.shadowColor = "rgba(0,0,0,0.9)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 1; }
      ctx.fillText(ADDRESS, W / 2, addrY); ctx.restore();
      return cv.c;
    });

    function drawText(ctx, el, alpha) {                                    /* one element's words, set as on screen (centred, wrapped to its width) */
      var cs = getComputedStyle(el), r = rel(el), txt = el.textContent.replace(/\s+/g, " ").trim();
      if (!txt) return;
      var size = num(cs.fontSize, 14), lh = num(cs.lineHeight, size * 1.3), sh = shadowOf(cs.textShadow);
      ctx.save();
      ctx.font = (cs.fontStyle === "italic" ? "italic " : "") + (cs.fontWeight || 400) + " " + size + "px " + cs.fontFamily;
      ctx.fillStyle = cs.color; ctx.globalAlpha = alpha; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ls(ctx, num(cs.letterSpacing, 0));
      if (sh) { ctx.shadowColor = sh.color; ctx.shadowBlur = sh.blur * S; ctx.shadowOffsetX = sh.x; ctx.shadowOffsetY = sh.y; }
      var lines = wrapPlain(ctx, txt, Math.max(r.w, 10) + 2), top = r.y + (r.h - lines.length * lh) / 2;
      lines.forEach(function (s, i) { ctx.fillText(s, r.x + r.w / 2, top + i * lh + lh / 2); });
      ctx.restore();
    }
  }
  function clock(root) {
    if (!root) return Promise.reject(new Error("no clock"));
    return clockPicture(root, false).then(function (c) {
      return toBlob(c).catch(function () { return clockPicture(root, true).then(toBlob); });   /* a page opened from a file refuses pictures drawn from other files: try again without them */
    }).then(function (b) { return deliver(b, "twelve-cubed-clock-" + stamp(new Date(), true) + ".png"); });
  }

  window.TCSave = { sky: sky, clock: clock, deliver: deliver };
})();
