/* The My Chart card: one shareable picture (1080 x 1350, a PNG) of a person's three lights with the written portrait's title and
   essence, the TwelveCubed mark at the top. It is drawn on a canvas in the browser; nothing is uploaded and no birth date or place is put on it.

   window.TCCard.make({ name, chosen: {sun, moon, rising} })  -> Promise<Blob>
   window.TCCard.save(opts)                                   -> Promise (saves the PNG: a "save as" prompt where the browser has one)
   Needs window.TC (tc.js) and window.TC_GLYPHS (glyphs.js). The portrait title and essence come from TC_DATA, which every page already has. */
(function () {
  "use strict";
  var TC = window.TC;
  var W = 1080, H = 1350;
  var COL = { fire: "#f2764d", earth: "#d9b65c", air: "#94cdf0", water: "#62c8a8" };
  var LIGHT = { sun: "SUN", moon: "MOON", rising: "RISING" };
  var DISPLAY = "'IM Fell English', 'Iowan Old Style', Palatino, Georgia, serif", TEXT = "Literata, Georgia, serif";
  /* The mark is drawn here as vector paths (the same shapes as img/logo-on-dark.svg) instead of being loaded as a picture:
     a page opened straight from a file (file://) makes the browser treat a loaded SVG as foreign and refuse to save the canvas. */
  var MARK = [
    ["M-160.79 0L-216.79 -96.99A237.5 237.5 0 0 0 -216.79 96.99Z", "#ff7f27"], ["M160.79 0L216.79 -96.99A237.5 237.5 0 0 1 216.79 96.99Z", "#22b14c"],
    ["M0 -222.5L-48.06 -139.25L48.06 -139.25Z", "#73fbfd"], ["M-192.69 111.25L-96.56 111.25L-144.63 28Z", "#3f48cc"],
    ["M192.69 111.25L144.63 28L96.56 111.25Z", "#fff200"], ["M0 222.5L48.06 139.25L-48.06 139.25Z", "#ed1c24"],
    ["M-192.69 -111.25L-144.63 -28L-96.56 -111.25Z", "#3282f6"], ["M192.69 -111.25L96.56 -111.25L144.63 -28Z", "#b5e61d"]
  ];
  var MARK_STARS = ["M0 -278.5L-241.19 139.25L241.19 139.25ZM0 -222.5L-192.69 111.25L192.69 111.25Z", "M0 278.5L241.19 -139.25L-241.19 -139.25ZM0 222.5L192.69 -111.25L-192.69 -111.25Z"];
  var MARK_HEX = "M128.46 0L64.23 -111.25L-64.23 -111.25L-128.46 0L-64.23 111.25L64.23 111.25Z";
  function drawMark(ctx, cx, cy, size) {
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(size / 570, size / 570);
    ctx.fillStyle = "#00a2e8"; ctx.beginPath(); ctx.arc(0, 0, 237.5, 0, Math.PI * 2); ctx.fill();
    MARK.forEach(function (m) { ctx.fillStyle = m[1]; ctx.fill(new Path2D(m[0])); });
    ctx.fillStyle = "#ffffff"; MARK_STARS.forEach(function (d) { ctx.fill(new Path2D(d), "evenodd"); });
    ctx.lineWidth = 28; ctx.strokeStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, 251.5, 0, Math.PI * 2); ctx.stroke();
    var hex = new Path2D(MARK_HEX);
    ctx.fillStyle = "#ffffff"; ctx.fill(hex); ctx.lineWidth = 1.2; ctx.strokeStyle = "#7a8a96"; ctx.stroke(hex);
    ctx.fillStyle = "#000000"; ctx.beginPath(); ctx.arc(0, 0, 73.5, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 7.5; ctx.strokeStyle = "#fff200"; ctx.beginPath(); ctx.arc(0, 0, 77.25, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(["400 80px 'IM Fell English'", "italic 400 80px 'IM Fell English'", "400 34px Literata", "italic 400 34px Literata"]
      .map(function (f) { return document.fonts.load(f, "Sun Moon Rising Aries Twelve signs"); })).catch(function () { return 0; });
  }
  function spaced(ctx, px) { if ("letterSpacing" in ctx) ctx.letterSpacing = px + "px"; }
  function wrap(ctx, text, maxW, maxLines) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = words[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + "…").width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last.replace(/[\s,;:.]+$/, "") + "…";
    }
    return lines;
  }
  function glyphAt(ctx, sign, cx, cy, size, color) {
    var d = window.TC_GLYPHS && window.TC_GLYPHS[sign];
    if (!d) return;
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 100, size / 100);
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
    ctx.restore();
  }

  function content(o) {
    var ch = o.chosen || {}, keys = ["sun", "moon", "rising"].filter(function (k) { return ch[k]; });
    var all3 = keys.length === 3, title = "", essence = "";
    if (all3) { title = TC.titleOf(ch.sun, ch.moon, ch.rising) || ""; essence = TC.essenceOf(ch.sun, ch.moon, ch.rising) || ""; }
    return { keys: keys, all3: all3, title: title, essence: essence, ch: ch };
  }

  function draw(canvas, o) {
    var c = content(o), ch = c.ch;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0b1466"); g.addColorStop(1, "#050b33");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 2;
    [330, 430, 530, 630].forEach(function (r, i) {
      ctx.strokeStyle = "rgba(234,241,238," + (0.07 - i * 0.012) + ")";
      ctx.beginPath(); ctx.arc(W / 2, 560, r, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";

    /* the mark and the name of the site */
    drawMark(ctx, W / 2, 142, 160);
    ctx.fillStyle = "#eaf1ee"; ctx.font = "400 46px " + DISPLAY; spaced(ctx, 1);
    ctx.fillText("TwelveCubed", W / 2, 292);
    var name = String(o.name || "").trim();
    ctx.font = name ? "italic 400 52px " + DISPLAY : "400 24px " + TEXT;
    ctx.fillStyle = name ? "#ffa31a" : "#b1bcd9";
    spaced(ctx, name ? 0 : 7);
    ctx.fillText(name ? name : "MY CHART", W / 2, name ? 372 : 366);
    spaced(ctx, 0);

    /* the lights */
    var n = c.keys.length, xs = n === 3 ? [200, 540, 880] : n === 2 ? [360, 720] : [540];
    c.keys.forEach(function (k, i) {
      var sign = ch[k], col = COL[TC.element(sign)], x = xs[i], y = 520;
      ctx.lineWidth = 4; ctx.strokeStyle = col;
      ctx.beginPath(); ctx.arc(x, y, 78, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(234,241,238,0.25)";
      ctx.beginPath(); ctx.arc(x, y, 90, 0, Math.PI * 2); ctx.stroke();
      glyphAt(ctx, sign, x, y, 84, col);
      ctx.fillStyle = "#b1bcd9"; ctx.font = "600 24px " + TEXT; spaced(ctx, 6);
      ctx.fillText(LIGHT[k], x + 3, 656); spaced(ctx, 0);
      ctx.fillStyle = "#eaf1ee"; ctx.font = "400 50px " + DISPLAY;
      ctx.fillText(sign, x, 716);
    });

    /* the portrait */
    if (c.title) {
      ctx.font = "italic 400 76px " + DISPLAY;
      var tl = wrap(ctx, c.title, 900, 2);
      ctx.font = "400 33px " + TEXT;
      var el = wrap(ctx, c.essence, 840, 6);
      var blockH = tl.length * 82 + 30 + el.length * 50, y = 985 - blockH / 2 + 56;      /* the block sits in the middle of the space between the lights and the foot */
      ctx.fillStyle = "#ffa31a"; ctx.font = "italic 400 76px " + DISPLAY;
      tl.forEach(function (ln, i) { ctx.fillText(ln, W / 2, y + i * 82); });
      y += tl.length * 82 + 30;
      ctx.fillStyle = "#eaf1ee"; ctx.font = "400 33px " + TEXT;
      el.forEach(function (ln, i) { ctx.fillText(ln, W / 2, y + i * 50); });
    } else {
      ctx.fillStyle = "#b1bcd9"; ctx.font = "italic 400 36px " + DISPLAY;
      wrap(ctx, c.all3 ? "The full portrait for this combination is still being written."
                       : "Three lights make a portrait: add the Rising sign, which needs the birth time and place.", 780, 3)
        .forEach(function (ln, i) { ctx.fillText(ln, W / 2, 870 + i * 52); });
    }

    /* the foot */
    ctx.strokeStyle = "rgba(255,163,26,0.55)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2 - 60, 1226); ctx.lineTo(W / 2 + 60, 1226); ctx.stroke();
    ctx.fillStyle = "#ffa31a"; ctx.font = "italic 400 36px " + DISPLAY;
    ctx.fillText("Twelve signs, three lights, one of you.", W / 2, 1276);
    ctx.fillStyle = "#8e9bc4"; ctx.font = "400 25px " + TEXT; spaced(ctx, 1);
    ctx.fillText("jinkaneki.github.io/TwelveCubed", W / 2, 1316); spaced(ctx, 0);
    return canvas;
  }

  function make(o) {
    return fonts().then(function () {
      var canvas = document.createElement("canvas");
      draw(canvas, o);
      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (b) { if (b) resolve(b); else reject(new Error("no picture")); }, "image/png");
      });
    });
  }

  function fileName(o) {
    var ch = o.chosen || {}, bits = ["sun", "moon", "rising"].filter(function (k) { return ch[k]; }).map(function (k) { return TC.slug(ch[k]); });
    return "twelve-cubed-chart-" + (bits.join("-") || "card") + ".png";
  }
  function save(o) {
    return make(o).then(function (blob) {
      var name = fileName(o), url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = name; a.style.display = "none";
      document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 4000);
      return name;
    });
  }

  window.TCCard = { make: make, save: save, draw: draw, drawMark: drawMark };
})();
