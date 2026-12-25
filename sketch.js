/* Stippled night sketches of the real landmarks.
   Drawn from public reference photos, then rebuilt as original canvas drawings.
   Coordinates are pixels. y is the ground line. s scales the sketch. */
(function (global) {
  var INK = "#f4f1e8";
  var SKY = "#1c1a21";

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function inside(pts, x, y) {
    var c = false;
    var i;
    var j;
    for (i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var yi = pts[i][1];
      var yj = pts[j][1];
      if ((yi > y) !== (yj > y)) {
        var xi = pts[i][0];
        var xj = pts[j][0];
        if (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
    }
    return c;
  }

  function spray(ctx, x, y, rng, alpha, size) {
    ctx.globalAlpha = alpha * (0.55 + rng() * 0.45);
    var s = size || (rng() > 0.92 ? 1.7 : 1.15);
    ctx.fillRect(x, y, s, s);
  }

  function stippleLine(ctx, x0, y0, x1, y1, rng, spacing, band, alpha) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.hypot(dx, dy) || 1;
    var steps = Math.max(1, Math.ceil(len / (spacing || 1.7)));
    var nx = -dy / len;
    var ny = dx / len;
    var s;
    ctx.fillStyle = INK;
    for (s = 0; s <= steps; s++) {
      var t = s / steps;
      var j = (rng() - 0.5) * (band || 0.8);
      spray(ctx, x0 + dx * t + nx * j, y0 + dy * t + ny * j, rng, alpha == null ? 0.9 : alpha);
    }
  }

  function stipplePoly(ctx, pts, rng, opt) {
    opt = opt || {};
    var i;
    ctx.save();
    ctx.fillStyle = INK;
    if (opt.wash) {
      ctx.globalAlpha = opt.wash;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fill();
    }
    for (i = 0; i < pts.length; i++) {
      var a = pts[i];
      var b = pts[(i + 1) % pts.length];
      stippleLine(ctx, a[0], a[1], b[0], b[1], rng, opt.spacing || 1.55, opt.band || 1.15, opt.edge == null ? 0.95 : opt.edge);
    }
    if (opt.density) {
      var minX = Infinity;
      var minY = Infinity;
      var maxX = -Infinity;
      var maxY = -Infinity;
      for (i = 0; i < pts.length; i++) {
        if (pts[i][0] < minX) minX = pts[i][0];
        if (pts[i][1] < minY) minY = pts[i][1];
        if (pts[i][0] > maxX) maxX = pts[i][0];
        if (pts[i][1] > maxY) maxY = pts[i][1];
      }
      var area = Math.max(1, (maxX - minX) * (maxY - minY));
      var target = area * opt.density;
      var made = 0;
      var guard = 0;
      while (made < target && guard < target * 16) {
        guard++;
        var x = minX + rng() * (maxX - minX);
        var y = minY + rng() * (maxY - minY);
        if (!inside(pts, x, y)) continue;
        spray(ctx, x, y, rng, opt.fill == null ? 0.55 : opt.fill, 1.05);
        made++;
      }
    }
    ctx.restore();
  }

  function rect(x, y, w, h) {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }

  function column(ctx, cx, top, bot, w, rng) {
    stipplePoly(ctx, [
      [cx - w * 0.38, bot],
      [cx + w * 0.38, bot],
      [cx + w * 0.28, top + 2],
      [cx - w * 0.28, top + 2]
    ], rng, { wash: 0.12, density: 0.08, fill: 0.7, edge: 0.95 });
    stippleLine(ctx, cx - w * 0.12, top + 4, cx - w * 0.14, bot - 2, rng, 1.35, 0.12, 0.42);
    stippleLine(ctx, cx + w * 0.12, top + 4, cx + w * 0.14, bot - 2, rng, 1.35, 0.12, 0.42);
    stippleLine(ctx, cx - w * 0.58, top + 2, cx + w * 0.58, top + 2, rng, 1.2, 0.25, 0.95);
    stippleLine(ctx, cx - w * 0.52, top, cx + w * 0.52, top, rng, 1.2, 0.25, 0.9);
    stippleLine(ctx, cx - w * 0.48, bot, cx + w * 0.48, bot, rng, 1.2, 0.25, 0.85);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.8, 0.95);
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(cx - w * 0.42, top + 1.1, w * 0.2, 0.15, Math.PI * 1.55);
    ctx.arc(cx + w * 0.42, top + 1.1, w * 0.2, Math.PI * 1.45, Math.PI * 0.85, true);
    ctx.stroke();
  }

  function board(ctx, x, y, w, h, rng) {
    stipplePoly(ctx, rect(x, y, w, h), rng, { wash: 0.08, density: 0.045, fill: 0.55, edge: 0.9 });
    var row;
    for (row = 1; row <= 3; row++) {
      var yy = y + (h * row) / 4;
      stippleLine(ctx, x + 1.2, yy, x + w - 1.2, yy, rng, 1.45, 0.18, 0.55);
    }
    stippleLine(ctx, x + 1.4, y + 1.4, x + w - 1.4, y + h - 1.4, rng, 1.5, 0.16, 0.42);
  }

  /* Raised New Orleans house after 8th Ward Villere Street:
     rusticated basement with a center boarded bay, split stairs that
     climb the stone cheeks, a full gallery on four Ionic columns,
     boarded openings, a side wing, and a pediment with an arched louver. */
  function home(ctx, x, y, s) {
    var rng = mulberry32((Math.round(x * 13 + y * 7) ^ 0x484f4d45) >>> 0);
    var w = 128 * s;
    var left = x - w / 2;
    var right = left + w;
    var baseH = 40 * s;
    var porchH = 36 * s;
    var wallH = 11 * s;
    var baseTop = y - baseH;
    var porch = baseTop - porchH;
    var eave = porch - wallH;
    ctx.save();
    ctx.fillStyle = SKY;
    ctx.globalAlpha = 0.94;
    ctx.fillRect(left - 16 * s, eave - 48 * s, w + 42 * s, y - (eave - 48 * s) + 2 * s);
    ctx.fillStyle = INK;
    ctx.globalAlpha = 1;

    stipplePoly(ctx, [
      [left + 1.5 * s, y],
      [right - 1.5 * s, y],
      [right - 3 * s, baseTop],
      [left + 3 * s, baseTop]
    ], rng, { wash: 0.3, density: 0.09, fill: 0.88, edge: 1 });
    var course;
    for (course = 0; course < 8; course++) {
      var yy = baseTop + 1.4 * s + course * (baseH / 8.15);
      var stagger = (course % 2) * 7.2 * s;
      var bx;
      stippleLine(ctx, left + 4.5 * s, yy + 3.8 * s, right - 4.5 * s, yy + 3.8 * s, rng, 1.08, 0.1, 0.62);
      for (bx = left + 5 * s + stagger; bx < right - 12 * s; bx += 14.4 * s) {
        if (bx > x - 22 * s && bx < x + 20 * s && course > 0) continue;
        stipplePoly(ctx, rect(bx, yy, 12.6 * s, 3.6 * s), rng, { wash: 0.14, density: 0.07, fill: 0.8, edge: 0.9 });
      }
    }
    board(ctx, x - 20 * s, y - 28 * s, 40 * s, 28 * s, rng);
    stippleLine(ctx, x, y - 28 * s, x, y, rng, 1.25, 0.16, 0.9);
    stipplePoly(ctx, rect(x - 21.5 * s, y - 29.6 * s, 43 * s, 2.4 * s), rng, { wash: 0.18, density: 0.09, fill: 0.84, edge: 0.98 });

    function stair(side) {
      var outer = side < 0 ? left - 10.5 * s : right + 10.5 * s;
      var inner = side < 0 ? x - 21.4 * s : x + 21.4 * s;
      var cheek = side < 0 ? left + 8.4 * s : right - 8.4 * s;
      var land = side < 0 ? x - 18.2 * s : x + 18.2 * s;
      stipplePoly(ctx, [
        [outer, y],
        [inner, baseTop + 0.4 * s],
        [land, baseTop + 0.4 * s],
        [cheek, y]
      ], rng, { wash: 0.28, density: 0.11, fill: 0.94, edge: 1 });
      var step;
      for (step = 1; step <= 12; step++) {
        var t = step / 13;
        var yTread = y - baseH * t;
        var xOut = outer + (inner - outer) * t;
        var xIn = cheek + (land - cheek) * t;
        stippleLine(ctx, xOut, yTread, xIn, yTread, rng, 0.88, 0.06, 1);
        stippleLine(ctx, xOut, yTread, xOut + (side < 0 ? 1.4 : -1.4) * s, yTread + 1.5 * s, rng, 0.9, 0.05, 0.7);
      }
      stippleLine(ctx, outer, y, inner, baseTop, rng, 0.95, 0.08, 1);
      stippleLine(ctx, cheek, y, land, baseTop, rng, 0.95, 0.08, 0.96);
      stippleLine(ctx, outer + (side < 0 ? 0.8 : -0.8) * s, y - 9.4 * s, inner + (side < 0 ? 0.4 : -0.4) * s, baseTop - 8.4 * s, rng, 0.95, 0.08, 0.98);
      var post;
      for (post = 1; post <= 8; post++) {
        var pt = post / 9;
        var px = outer + (inner - outer) * pt;
        var py = y - baseH * pt;
        stippleLine(ctx, px, py, px, py - 9.2 * s, rng, 0.95, 0.07, 0.94);
      }
      stipplePoly(ctx, rect(land - 3.4 * s, baseTop - 10.2 * s, 6.8 * s, 10.6 * s), rng, { wash: 0.26, density: 0.12, fill: 0.94, edge: 1 });
    }
    stair(-1);
    stair(1);

    stipplePoly(ctx, rect(left + 2.4 * s, porch, w - 4.8 * s, porchH), rng, { wash: 0.045, density: 0.02, fill: 0.3, edge: 0.88 });
    var cols = [-48, -24, 24, 48];
    var c;
    for (c = 0; c < cols.length; c++) {
      column(ctx, x + cols[c] * s, porch + 3.6 * s, baseTop, 7.4 * s, rng);
      stipplePoly(ctx, [
        [x + cols[c] * s - 5.2 * s, porch + 4 * s],
        [x + cols[c] * s + 5.2 * s, porch + 4 * s],
        [x + cols[c] * s + 3.8 * s, porch + 1.6 * s],
        [x + cols[c] * s - 3.8 * s, porch + 1.6 * s]
      ], rng, { wash: 0.2, density: 0.12, fill: 0.86, edge: 0.98 });
      stippleLine(ctx, x + cols[c] * s - 5.6 * s, porch + 1.15 * s, x + cols[c] * s + 5.6 * s, porch + 1.15 * s, rng, 1.02, 0.12, 0.97);
      ctx.globalAlpha = 0.94;
      ctx.beginPath();
      ctx.arc(x + cols[c] * s - 3.6 * s, porch + 2.65 * s, 1.35 * s, 0, Math.PI * 2);
      ctx.arc(x + cols[c] * s + 3.6 * s, porch + 2.65 * s, 1.35 * s, 0, Math.PI * 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.85, 1 * s);
      ctx.stroke();
    }
    column(ctx, right + 9 * s, porch + 4.4 * s, baseTop + 1 * s, 5.8 * s, rng);
    stippleLine(ctx, left + 6 * s, porch + porchH * 0.38, right - 6 * s, porch + porchH * 0.38, rng, 1.15, 0.18, 0.94);
    var bal;
    for (bal = 0; bal < 20; bal++) {
      var balX = left + 9 * s + bal * 5.5 * s;
      stippleLine(ctx, balX, porch + porchH * 0.38, balX, baseTop - 1 * s, rng, 1.25, 0.14, 0.8);
    }
    board(ctx, left + 11 * s, porch + 5.4 * s, 14 * s, 20 * s, rng);
    board(ctx, x - 8.5 * s, porch + 4.4 * s, 17 * s, 22 * s, rng);
    board(ctx, right - 28 * s, porch + 5.4 * s, 14 * s, 20 * s, rng);

    stipplePoly(ctx, rect(left + 4 * s, eave, w - 8 * s, wallH), rng, { wash: 0.08, density: 0.036, fill: 0.5, edge: 0.92 });
    var clap;
    for (clap = 1; clap <= 3; clap++) {
      stippleLine(ctx, left + 6 * s, eave + clap * 2.7 * s, right - 6 * s, eave + clap * 2.7 * s, rng, 1.6, 0.14, 0.42);
    }
    stipplePoly(ctx, [
      [right - 0.4 * s, eave + 3.4 * s],
      [right + 20 * s, eave + 5 * s],
      [right + 22 * s, eave - 8 * s],
      [right + 6 * s, eave - 14 * s],
      [right - 0.4 * s, eave - 2.6 * s]
    ], rng, { wash: 0.12, density: 0.05, fill: 0.58, edge: 0.96 });
    stipplePoly(ctx, [
      [left - 9 * s, eave + 1.6 * s],
      [left + 11 * s, eave - 16 * s],
      [right - 11 * s, eave - 16 * s],
      [right + 9 * s, eave + 1.6 * s],
      [right - 1 * s, eave + 3.8 * s],
      [left + 1 * s, eave + 3.8 * s]
    ], rng, { wash: 0.15, density: 0.062, fill: 0.64, edge: 1 });
    stipplePoly(ctx, [
      [x - 30 * s, eave],
      [x, eave - 38 * s],
      [x + 30 * s, eave],
      [x + 23 * s, eave + 2.6 * s],
      [x - 23 * s, eave + 2.6 * s]
    ], rng, { wash: 0.14, density: 0.055, fill: 0.6, edge: 1 });
    stippleLine(ctx, x - 25 * s, eave + 0.6 * s, x + 25 * s, eave + 0.6 * s, rng, 1.05, 0.14, 0.94);
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, eave - 7.6 * s);
    ctx.lineTo(x - 8 * s, eave - 14.6 * s);
    ctx.quadraticCurveTo(x, eave - 24.8 * s, x + 8 * s, eave - 14.6 * s);
    ctx.lineTo(x + 8 * s, eave - 7.6 * s);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.globalAlpha = 0.96;
    ctx.stroke();
    var louver;
    for (louver = 0; louver < 6; louver++) {
      stippleLine(ctx, x - 5.8 * s, eave - 9.8 * s - louver * 2.05 * s, x + 5.8 * s, eave - 9.8 * s - louver * 2.05 * s, rng, 1.05, 0.09, 0.74);
    }
    stippleLine(ctx, x, eave - 38 * s, x, eave - 43.4 * s, rng, 1.0, 0.1, 0.95);
    stipplePoly(ctx, [
      [x - 1.7 * s, eave - 43.4 * s],
      [x + 1.7 * s, eave - 43.4 * s],
      [x, eave - 46.6 * s]
    ], rng, { wash: 0.16, density: 0.1, edge: 0.95 });
    stippleLine(ctx, left - 7 * s, eave + 1.6 * s, right + 7 * s, eave + 1.6 * s, rng, 1.1, 0.22, 0.97);
    ctx.restore();
  }

  /* Tiger Stadium as the real bowl: an elliptical rim sitting on the ground,
     three seating decks stepping down to the field, the west facade band with
     TIGER STADIUM, numbered gates, side ramps, and four lamp-grid masts. */
  function stadium(ctx, x, y, s) {
    var rng = mulberry32((Math.round(x * 11 + y * 5) ^ 0x71ce) >>> 0);
    var rx = 128 * s;
    var ry = 40 * s;
    var wall = 86 * s;
    var rimY = y - wall;
    var nearY = y - 16 * s;
    ctx.save();
    ctx.fillStyle = INK;

    function ellipse(cx, cy, erx, ery, a0, a1) {
      var pts = [];
      var n = 28;
      var i;
      for (i = 0; i <= n; i++) {
        var a = a0 + (a1 - a0) * (i / n);
        pts.push([cx + Math.cos(a) * erx, cy + Math.sin(a) * ery]);
      }
      return pts;
    }

    function strokePts(pts, spacing, alpha) {
      var i;
      for (i = 1; i < pts.length; i++) {
        stippleLine(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], rng, spacing, 0.7, alpha);
      }
    }

    ctx.fillStyle = SKY;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(x, rimY, rx + 3 * s, ry + 3 * s, 0, Math.PI, 0, true);
    ctx.lineTo(x + rx + 3 * s, nearY);
    ctx.ellipse(x, nearY, rx + 3 * s, ry * 0.78, 0, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = INK;

    var outer = ellipse(x, rimY, rx, ry, Math.PI, Math.PI * 2);
    var nearRim = ellipse(x, nearY, rx * 0.99, ry * 0.78, 0, Math.PI);
    var base = ellipse(x, y - 2 * s, rx * 0.98, ry * 0.62, 0, Math.PI);
    strokePts(outer, 1.25, 0.98);
    strokePts(nearRim, 1.3, 0.96);
    strokePts(base, 1.4, 0.9);
    stippleLine(ctx, x - rx, rimY, x - rx * 0.99, nearY, rng, 1.25, 0.8, 0.95);
    stippleLine(ctx, x + rx, rimY, x + rx * 0.99, nearY, rng, 1.25, 0.8, 0.95);

    var rib;
    for (rib = -4; rib <= 4; rib++) {
      if (rib === 0) continue;
      var topX = x + rib * rx * 0.18;
      var botX = x + rib * rx * 0.16;
      stippleLine(ctx, topX, rimY + ry * 0.22, botX, nearY - 2 * s, rng, 1.45, 0.55, 0.58);
    }

    var deck;
    for (deck = 0; deck < 4; deck++) {
      var t = deck / 4;
      var erx = rx * (0.92 - t * 0.18);
      var ery = ry * (0.7 - t * 0.1);
      var ey = rimY + 12 * s + deck * 13 * s;
      strokePts(ellipse(x, ey, erx, ery, Math.PI * 1.02, Math.PI * 1.98), 1.2, 0.92);
      strokePts(ellipse(x, ey + 4.2 * s, erx * 0.97, ery * 0.9, Math.PI * 1.06, Math.PI * 1.94), 1.35, 0.5);
    }

    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.ellipse(x, rimY + 52 * s, rx * 0.38, ry * 0.28, 0, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.8, 1.05 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, rimY + 52 * s, rx * 0.16, ry * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();

    var bandTop = y - 16 * s;
    stipplePoly(ctx, [
      [x - rx * 0.92, bandTop],
      [x + rx * 0.92, bandTop],
      [x + rx * 0.96, y - 1 * s],
      [x - rx * 0.96, y - 1 * s]
    ], rng, { wash: 0.16, density: 0.04, fill: 0.7, edge: 0.96 });

    if (s >= 0.32) {
      ctx.globalAlpha = 1;
      ctx.font = "500 " + Math.max(6.4, 8.4 * s) + "px IBM Plex Mono, ui-monospace, monospace";
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var letters = "TIGER STADIUM";
      var span = rx * 1.35;
      var i;
      for (i = 0; i < letters.length; i++) {
        if (letters[i] === " ") continue;
        ctx.fillText(letters[i], x - span / 2 + (span * i) / (letters.length - 1), bandTop + 7.2 * s);
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    }

    var gates = [-0.55, -0.2, 0.18, 0.52];
    var g;
    for (g = 0; g < gates.length; g++) {
      var gx = x + gates[g] * rx;
      stipplePoly(ctx, [
        [gx - 5.2 * s, y - 13 * s],
        [gx + 5.2 * s, y - 13 * s],
        [gx + 5.2 * s, y - 1 * s],
        [gx - 5.2 * s, y - 1 * s]
      ], rng, { wash: 0.04, density: 0.02, edge: 0.94 });
      ctx.beginPath();
      ctx.arc(gx, y - 13 * s, 5.2 * s, Math.PI, 0);
      ctx.strokeStyle = INK;
      ctx.globalAlpha = 0.94;
      ctx.lineWidth = Math.max(0.8, 1 * s);
      ctx.stroke();
    }

    function ramp(side) {
      var x0 = x + side * rx * 0.78;
      var steps;
      for (steps = 0; steps < 5; steps++) {
        var yy = y - 4 * s - steps * 6.2 * s;
        var inward = side * (8 * s + steps * 3.2 * s);
        stippleLine(ctx, x0, yy, x0 - inward, yy - 2.2 * s, rng, 1.2, 0.6, 0.9);
      }
    }
    ramp(-1);
    ramp(1);

    function light(mx) {
      stippleLine(ctx, mx, rimY - 2 * s, mx, rimY - 38 * s, rng, 1.05, 0.5, 0.98);
      var bankW = 13 * s;
      var bankH = 18 * s;
      var bx = mx - bankW / 2;
      var by = rimY - 58 * s;
      stipplePoly(ctx, [
        [bx, by], [bx + bankW, by], [bx + bankW, by + bankH], [bx, by + bankH]
      ], rng, { wash: 0.08, density: 0.03, fill: 0.4, edge: 1 });
      var row;
      var col;
      for (row = 0; row < 5; row++) {
        for (col = 0; col < 3; col++) {
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = INK;
          ctx.fillRect(bx + 1.6 * s + col * 3.4 * s, by + 1.8 * s + row * 3.1 * s, Math.max(1, 1.5 * s), Math.max(1, 1.5 * s));
        }
      }
    }
    light(x - rx * 0.72);
    light(x - rx * 0.28);
    light(x + rx * 0.28);
    light(x + rx * 0.72);
    ctx.restore();
  }



  /* LSU Memorial Tower after the 2007 Parade Ground elevation:
     wide classical base, four columns, flanking wings, MEMORIAL TOWER lintel,
     tall shaft with three slit windows, clock in a square panel, paired
     belfry arches, octagonal lantern, dome, finial, and corner urns. */
  function memorial(ctx, x, y, s) {
    var rng = mulberry32((Math.round(x * 17 + y * 3) ^ 0x4d454d) >>> 0);
    var shaftW = 26 * s;
    var baseW = 128 * s;
    var h = 292 * s;
    var top = y - h;
    var shaftBot = y - 78 * s;
    ctx.save();
    ctx.fillStyle = SKY;
    ctx.globalAlpha = 1;
    ctx.fillRect(x - baseW / 2 - 4 * s, y - 80 * s, baseW + 8 * s, 80 * s);
    ctx.fillRect(x - shaftW / 2 - 3 * s, top + 18 * s, shaftW + 6 * s, (y - 78 * s) - (top + 18 * s));
    ctx.fillRect(x - 20 * s, top - 6 * s, 40 * s, 36 * s);
    ctx.fillStyle = INK;
    ctx.globalAlpha = 1;

    stipplePoly(ctx, rect(x - baseW / 2 - 22 * s, y - 8 * s, baseW + 44 * s, 8 * s), rng, { wash: 0.12, density: 0.055, fill: 0.58 });
    stippleLine(ctx, x - baseW / 2 - 24 * s, y, x + baseW / 2 + 24 * s, y, rng, 1.2, 0.22, 0.9);
    stippleLine(ctx, x - baseW / 2 - 22 * s, y - 2.6 * s, x + baseW / 2 + 22 * s, y - 2.6 * s, rng, 1.2, 0.18, 0.76);
    stippleLine(ctx, x - baseW / 2 - 20 * s, y - 5.2 * s, x + baseW / 2 + 20 * s, y - 5.2 * s, rng, 1.2, 0.16, 0.68);
    stippleLine(ctx, x - baseW / 2 - 18 * s, y - 7.6 * s, x + baseW / 2 + 18 * s, y - 7.6 * s, rng, 1.2, 0.14, 0.6);
    stipplePoly(ctx, rect(x - baseW / 2 - 26 * s, y - 46 * s, 32 * s, 34 * s), rng, { wash: 0.1, density: 0.045, fill: 0.54, edge: 0.94 });
    stipplePoly(ctx, rect(x + baseW / 2 - 6 * s, y - 46 * s, 32 * s, 34 * s), rng, { wash: 0.1, density: 0.045, fill: 0.54, edge: 0.94 });
    stipplePoly(ctx, rect(x - baseW / 2 - 18 * s, y - 38 * s, 10 * s, 16 * s), rng, { wash: 0.03, density: 0.02, edge: 0.8 });
    stipplePoly(ctx, rect(x + baseW / 2 + 8 * s, y - 38 * s, 10 * s, 16 * s), rng, { wash: 0.03, density: 0.02, edge: 0.8 });
    stipplePoly(ctx, [
      [x - baseW / 2, y - 10 * s],
      [x + baseW / 2, y - 10 * s],
      [x + baseW / 2 - 1.6 * s, y - 66 * s],
      [x - baseW / 2 + 1.6 * s, y - 66 * s]
    ], rng, { wash: 0.14, density: 0.052, fill: 0.62, edge: 0.98 });
    var cols = [-32, -14, 14, 32];
    var col;
    for (col = 0; col < cols.length; col++) {
      column(ctx, x + cols[col] * s, y - 62 * s, y - 14 * s, 7.6 * s, rng);
    }
    stipplePoly(ctx, rect(x - 12 * s, y - 50 * s, 24 * s, 36 * s), rng, { wash: 0.03, density: 0.02, edge: 0.88 });
    stippleLine(ctx, x - baseW / 2 - 2 * s, y - 68 * s, x + baseW / 2 + 2 * s, y - 68 * s, rng, 1.12, 0.18, 0.95);
    stippleLine(ctx, x - baseW / 2, y - 73 * s, x + baseW / 2, y - 73 * s, rng, 1.12, 0.16, 0.92);
    if (s >= 0.4) {
      ctx.globalAlpha = 0.9;
      ctx.font = Math.max(4.8, 5.2 * s) + "px IBM Plex Mono, ui-monospace, monospace";
      ctx.fillStyle = INK;
      var name = "MEMORIAL TOWER";
      ctx.fillText(name, x - ctx.measureText(name).width / 2, y - 69.2 * s);
    }

    stipplePoly(ctx, [
      [x - shaftW / 2 - 1.2 * s, shaftBot],
      [x + shaftW / 2 + 1.2 * s, shaftBot],
      [x + shaftW / 2, top + 68 * s],
      [x - shaftW / 2, top + 68 * s]
    ], rng, { wash: 0.13, density: 0.05, fill: 0.64, edge: 1 });
    stipplePoly(ctx, rect(x - 1.45 * s, y - 112 * s, 2.9 * s, 22 * s), rng, { wash: 0.05, density: 0.03, edge: 0.9 });
    stipplePoly(ctx, rect(x - 1.45 * s, y - 154 * s, 2.9 * s, 22 * s), rng, { wash: 0.05, density: 0.03, edge: 0.9 });
    stipplePoly(ctx, rect(x - 1.45 * s, y - 196 * s, 2.9 * s, 22 * s), rng, { wash: 0.05, density: 0.03, edge: 0.9 });
    stippleLine(ctx, x - shaftW / 2 - 4.2 * s, top + 68 * s, x + shaftW / 2 + 4.2 * s, top + 68 * s, rng, 1.15, 0.24, 0.96);
    stippleLine(ctx, x - shaftW / 2 - 3 * s, shaftBot, x + shaftW / 2 + 3 * s, shaftBot, rng, 1.15, 0.24, 0.92);

    var clockY = top + 98 * s;
    stipplePoly(ctx, rect(x - 16.6 * s, clockY - 16.6 * s, 33.2 * s, 33.2 * s), rng, { wash: 0.1, density: 0.04, edge: 0.96 });
    var boss;
    for (boss = 0; boss < 4; boss++) {
      var bx = x + (boss % 2 ? 13.4 : -13.4) * s;
      var by = clockY + (boss < 2 ? -13.4 : 13.4) * s;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(bx, by, 2 * s, 0, Math.PI * 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.9, 1 * s);
      ctx.stroke();
    }
    var r = 13.6 * s;
    ctx.globalAlpha = 0.96;
    ctx.beginPath();
    ctx.arc(x, clockY, r, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1, 1.25 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, clockY, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    var tick;
    for (tick = 0; tick < 12; tick++) {
      var a = (tick / 12) * Math.PI * 2 - Math.PI / 2;
      var longTick = tick % 3 === 0;
      stippleLine(
        ctx,
        x + Math.cos(a) * r * (longTick ? 0.58 : 0.74),
        clockY + Math.sin(a) * r * (longTick ? 0.58 : 0.74),
        x + Math.cos(a) * r * 0.94,
        clockY + Math.sin(a) * r * 0.94,
        rng, 1.05, 0.1, 0.9
      );
    }
    stippleLine(ctx, x, clockY, x + r * 0.08, clockY - r * 0.52, rng, 1.05, 0.1, 0.98);
    stippleLine(ctx, x, clockY, x + r * 0.5, clockY + r * 0.16, rng, 1.05, 0.1, 0.98);

    stipplePoly(ctx, rect(x - shaftW / 2 - 5.2 * s, top + 24 * s, shaftW + 10.4 * s, 42 * s), rng, { wash: 0.08, density: 0.032, edge: 0.94 });
    function arch(ax) {
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.moveTo(ax - 5 * s, top + 62 * s);
      ctx.lineTo(ax - 5 * s, top + 42.2 * s);
      ctx.quadraticCurveTo(ax, top + 31.4 * s, ax + 5 * s, top + 42.2 * s);
      ctx.lineTo(ax + 5 * s, top + 62 * s);
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1, 1.15 * s);
      ctx.stroke();
    }
    arch(x - 6.2 * s);
    arch(x + 6.2 * s);
    stippleLine(ctx, x, top + 35.4 * s, x, top + 62 * s, rng, 1.08, 0.14, 0.94);

    stipplePoly(ctx, [
      [x - 14.2 * s, top + 26 * s],
      [x + 14.2 * s, top + 26 * s],
      [x + 12.2 * s, top + 14.2 * s],
      [x - 12.2 * s, top + 14.2 * s]
    ], rng, { wash: 0.09, density: 0.042, edge: 0.92 });
    var win;
    for (win = -1; win <= 1; win++) {
      stipplePoly(ctx, rect(x + win * 6 * s - 1.7 * s, top + 16.2 * s, 3.4 * s, 7 * s), rng, { wash: 0.04, density: 0.03, edge: 0.8 });
    }
    ctx.beginPath();
    ctx.arc(x, top + 14.2 * s, 12.4 * s, Math.PI, 0);
    ctx.stroke();
    stipplePoly(ctx, [
      [x - 2.4 * s, top + 2.4 * s],
      [x + 2.4 * s, top + 2.4 * s],
      [x + 1.5 * s, top - 1.8 * s],
      [x - 1.5 * s, top - 1.8 * s]
    ], rng, { wash: 0.12, density: 0.08, edge: 0.92 });
    stippleLine(ctx, x, top - 1.8 * s, x, top - 9.2 * s, rng, 1.02, 0.14, 0.96);
    stipplePoly(ctx, [
      [x - 18.4 * s, top + 25 * s],
      [x - 14 * s, top + 25 * s],
      [x - 14.4 * s, top + 17.4 * s],
      [x - 18 * s, top + 17.4 * s]
    ], rng, { wash: 0.1, density: 0.08, edge: 0.9 });
    stipplePoly(ctx, [
      [x + 14 * s, top + 25 * s],
      [x + 18.4 * s, top + 25 * s],
      [x + 18 * s, top + 17.4 * s],
      [x + 14.4 * s, top + 17.4 * s]
    ], rng, { wash: 0.1, density: 0.08, edge: 0.9 });
    ctx.restore();
  }

  /* Starlink Standard after the kickstand photo: a long rectangular slab in
     three-quarter view, blank face, thin near edge, kickstand under the
     raised end, and a cable leaving the near corner. */
  function dish(ctx, x, y, s) {
    var rng = mulberry32((Math.round(x * 19 + y) ^ 0xd15) >>> 0);
    ctx.save();
    ctx.fillStyle = SKY;
    ctx.globalAlpha = 0.98;
    ctx.beginPath();
    ctx.moveTo(x - 90 * s, y + 3 * s);
    ctx.lineTo(x - 72 * s, y - 10 * s);
    ctx.lineTo(x - 64 * s, y - 50 * s);
    ctx.lineTo(x + 58 * s, y - 44 * s);
    ctx.lineTo(x + 64 * s, y - 8 * s);
    ctx.lineTo(x + 48 * s, y + 3 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = INK;

    ctx.beginPath();
    ctx.moveTo(x - 52 * s, y - 6.2 * s);
    ctx.quadraticCurveTo(x - 68 * s, y + 3.2 * s, x - 86 * s, y - 0.4 * s);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.05, 1.35 * s);
    ctx.globalAlpha = 0.96;
    ctx.stroke();

    stippleLine(ctx, x + 18 * s, y - 0.6 * s, x + 28 * s, y - 24 * s, rng, 0.9, 0.07, 1);
    stippleLine(ctx, x + 28 * s, y - 24 * s, x + 40 * s, y - 0.5 * s, rng, 0.9, 0.07, 0.98);
    stippleLine(ctx, x + 22 * s, y - 0.6 * s, x + 36 * s, y - 0.5 * s, rng, 0.9, 0.07, 0.92);
    stippleLine(ctx, x + 28 * s, y - 24 * s, x + 31 * s, y - 30 * s, rng, 0.9, 0.07, 0.96);

    var panel = [
      [x - 58 * s, y - 9.2 * s],
      [x + 54 * s, y - 4.6 * s],
      [x + 42 * s, y - 38.5 * s],
      [x - 46 * s, y - 44.2 * s]
    ];
    stipplePoly(ctx, panel, rng, { wash: 0.5, density: 0.085, fill: 0.98, edge: 1 });
    stipplePoly(ctx, [
      [x - 52.5 * s, y - 13.4 * s],
      [x + 48.2 * s, y - 9.2 * s],
      [x + 38.4 * s, y - 34.2 * s],
      [x - 41.6 * s, y - 39.4 * s]
    ], rng, { wash: 0.04, density: 0.01, fill: 0.16, edge: 0.78 });
    stipplePoly(ctx, [
      [x - 58 * s, y - 9.2 * s],
      [x + 54 * s, y - 4.6 * s],
      [x + 54.6 * s, y - 1.6 * s],
      [x - 57.4 * s, y - 5.8 * s]
    ], rng, { wash: 0.34, density: 0.09, fill: 0.92, edge: 1 });
    stippleLine(ctx, x - 46 * s, y - 44.2 * s, x + 42 * s, y - 38.5 * s, rng, 0.95, 0.08, 1);
    ctx.restore();
  }

  /* Boeing 737-800 side elevation after the SunExpress and UIA photos:
     blunt radome, raked 737 windshield, window row, CFM56 nacelle with a
     flattened inlet, swept wing, blended winglet, and conventional tail. */
  function jet(ctx, x, y, w, h) {
    var rng = mulberry32(0x373337);
    ctx.save();
    ctx.fillStyle = INK;
    function px(u, v) { return [x + u * w, y + v * h]; }
    var fuse = [
      px(0.000, 0.492), px(0.018, 0.468), px(0.042, 0.448), px(0.074, 0.432),
      px(0.118, 0.418), px(0.176, 0.408), px(0.28, 0.402), px(0.46, 0.398),
      px(0.64, 0.400), px(0.76, 0.408), px(0.828, 0.422), px(0.852, 0.392),
      px(0.868, 0.292), px(0.886, 0.168), px(0.908, 0.062), px(0.936, 0.028),
      px(0.958, 0.078), px(0.948, 0.188), px(0.934, 0.318), px(0.918, 0.430),
      px(0.892, 0.508), px(0.842, 0.548), px(0.70, 0.562), px(0.48, 0.568),
      px(0.28, 0.564), px(0.156, 0.552), px(0.078, 0.534), px(0.028, 0.514)
    ];
    stipplePoly(ctx, fuse, rng, { wash: 0.12, density: 0.026, fill: 0.55, edge: 0.98 });

    var wing = [px(0.352, 0.548), px(0.548, 0.742), px(0.628, 0.756), px(0.492, 0.556)];
    stipplePoly(ctx, wing, rng, { wash: 0.09, density: 0.032, edge: 0.96 });
    stipplePoly(ctx, [
      px(0.612, 0.748), px(0.622, 0.628), px(0.634, 0.508), px(0.658, 0.492),
      px(0.666, 0.548), px(0.652, 0.668), px(0.636, 0.762)
    ], rng, { wash: 0.14, density: 0.06, edge: 0.98 });

    stipplePoly(ctx, [
      px(0.292, 0.572), px(0.322, 0.538), px(0.478, 0.542), px(0.528, 0.582),
      px(0.516, 0.638), px(0.476, 0.678), px(0.332, 0.686), px(0.294, 0.646)
    ], rng, { wash: 0.18, density: 0.07, fill: 0.76, edge: 0.98 });
    ctx.beginPath();
    ctx.ellipse(px(0.318, 0.612)[0], px(0.318, 0.612)[1], Math.max(3.2, w * 0.024), Math.max(3.4, h * 0.058), 0, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.94;
    ctx.lineWidth = Math.max(1, h * 0.014);
    ctx.stroke();
    stippleLine(ctx, px(0.338, 0.678)[0], px(0.338, 0.678)[1], px(0.498, 0.658)[0], px(0.498, 0.658)[1], rng, 1.05, 0.08, 0.96);
    stippleLine(ctx, px(0.348, 0.548)[0], px(0.348, 0.548)[1], px(0.418, 0.528)[0], px(0.418, 0.528)[1], rng, 1.08, 0.08, 0.84);

    stipplePoly(ctx, [
      px(0.812, 0.428), px(0.868, 0.392), px(0.918, 0.404), px(0.888, 0.448)
    ], rng, { wash: 0.08, density: 0.034, edge: 0.9 });
    stipplePoly(ctx, [
      px(0.868, 0.318), px(0.978, 0.292), px(0.992, 0.322), px(0.902, 0.368)
    ], rng, { wash: 0.09, density: 0.036, edge: 0.92 });

    var i;
    for (i = 0; i < 30; i++) {
      var u = 0.168 + i * 0.0204;
      if (u > 0.418 && u < 0.468) continue;
      if (u > 0.79) continue;
      var p = px(u, 0.438);
      stipplePoly(ctx, rect(p[0], p[1], Math.max(1.3, w * 0.008), Math.max(2.2, h * 0.046)), rng, { wash: 0.05, density: 0.04, edge: 0.82 });
    }
    stipplePoly(ctx, [
      px(0.046, 0.456), px(0.068, 0.432), px(0.102, 0.424), px(0.124, 0.446), px(0.062, 0.468)
    ], rng, { wash: 0.06, density: 0.04, edge: 0.92 });
    stipplePoly(ctx, [
      px(0.092, 0.444), px(0.112, 0.422), px(0.138, 0.424), px(0.142, 0.446)
    ], rng, { wash: 0.05, density: 0.035, edge: 0.86 });
    stipplePoly(ctx, [
      px(0.124, 0.438), px(0.142, 0.422), px(0.160, 0.426), px(0.154, 0.448)
    ], rng, { wash: 0.05, density: 0.03, edge: 0.82 });
    stipplePoly(ctx, [
      px(0.148, 0.436), px(0.162, 0.424), px(0.174, 0.430), px(0.168, 0.448)
    ], rng, { wash: 0.04, density: 0.03, edge: 0.78 });
    stipplePoly(ctx, rect(px(0.142, 0.478)[0], px(0.142, 0.478)[1], w * 0.016, h * 0.078), rng, { wash: 0.04, density: 0.03, edge: 0.82 });
    stipplePoly(ctx, rect(px(0.792, 0.478)[0], px(0.792, 0.478)[1], w * 0.015, h * 0.074), rng, { wash: 0.04, density: 0.03, edge: 0.82 });

    stippleLine(ctx, px(0.078, 0.548)[0], px(0.078, 0.548)[1], px(0.078, 0.598)[0], px(0.078, 0.598)[1], rng, 0.9, 0.06, 0.96);
    ctx.beginPath();
    ctx.arc(px(0.078, 0.612)[0], px(0.078, 0.612)[1], Math.max(2.2, h * 0.026), 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = Math.max(1, h * 0.012);
    ctx.stroke();
    stippleLine(ctx, px(0.468, 0.562)[0], px(0.468, 0.562)[1], px(0.468, 0.628)[0], px(0.468, 0.628)[1], rng, 0.9, 0.06, 0.96);
    ctx.beginPath();
    ctx.arc(px(0.456, 0.646)[0], px(0.456, 0.646)[1], Math.max(2.4, h * 0.03), 0, Math.PI * 2);
    ctx.arc(px(0.482, 0.646)[0], px(0.482, 0.646)[1], Math.max(2.4, h * 0.03), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return true;
  }

  global.Sketch = {
    home: home,
    stadium: stadium,
    memorial: memorial,
    dish: dish,
    jet: jet,
    stippleLine: stippleLine,
    stipplePoly: stipplePoly
  };
})(window);
