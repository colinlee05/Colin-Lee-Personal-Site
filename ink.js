/* Technical-ink plate. Landmarks, the tower, and the vehicle are drawn once.
   The mission changes transforms, effect opacity, and plume dash offset. */
(function (global) {
  var NS = "http://www.w3.org/2000/svg";
  var INK = "#f4f1ea";

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    if (attrs) {
      for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }

  function n(v) {
    return (Math.round(v * 100) / 100).toString();
  }

  function path(parent, d, sw) {
    return el("path", { d: d, "stroke-width": sw || null }, parent);
  }

  function line(parent, x1, y1, x2, y2, sw) {
    return path(parent, "M" + n(x1) + " " + n(y1) + "L" + n(x2) + " " + n(y2), sw);
  }

  function rect(parent, x, y, w, h, sw) {
    return el("rect", { x: n(x), y: n(y), width: n(w), height: n(h), "stroke-width": sw || null }, parent);
  }

  function circ(parent, cx, cy, r, sw) {
    return el("circle", { cx: n(cx), cy: n(cy), r: n(r), "stroke-width": sw || null }, parent);
  }

  function ellipse(parent, cx, cy, rx, ry, sw) {
    return el("ellipse", { cx: n(cx), cy: n(cy), rx: n(rx), ry: n(ry), "stroke-width": sw || null }, parent);
  }

  function group(parent, id, sw) {
    return el("g", { id: id || null, fill: "none", stroke: "currentColor", "stroke-width": sw, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent);
  }

  function poly(parent, pts, sw) {
    var d = "";
    for (var i = 0; i < pts.length; i++) {
      d += (i ? "L" : "M") + n(pts[i][0]) + " " + n(pts[i][1]);
    }
    d += "Z";
    return path(parent, d, sw);
  }

  /* ---------- metrics: one source for drawing and motion ---------- */

  function desk() {
    var W = 1440, H = 900, ground = 806;
    var rocketW = 38;
    var shipH = rocketW * 52 / 9;
    var boostH = rocketW * 71 / 9;
    var towerW = 64;
    var towerH = towerW * 9;
    var towerX = 736;
    var towerTop = ground - towerH;
    var rocketCx = towerX + towerW + 148;
    var bellBottom = ground - 50;
    var restBoostY = bellBottom - boostH / 2;
    var restShipY = restBoostY - boostH / 2 - shipH / 2;
    var armThick = 26;
    var gapOpen = armThick + 18;
    var gapClosed = 0;
    var pinBoost = boostH * 0.105;
    var pinShip = shipH * 0.30;
    var catchBoostTop = towerTop + towerH * 0.06;
    var catchBoostY = catchBoostTop + boostH / 2;
    var noseClear = towerTop + 14;
    var caughtShipY = noseClear + shipH / 2;
    var boostTop = restBoostY - boostH / 2;
    if (caughtShipY + shipH / 2 > boostTop - 10) caughtShipY = boostTop - 10 - shipH / 2;
    var carriageShip = caughtShipY - shipH / 2 + pinShip;
    return {
      mobile: false, w: W, h: H, ground: ground,
      towerX: towerX, towerW: towerW, towerH: towerH, towerTop: towerTop, towerDepth: 18, towerDy: 6,
      shipH: shipH, boostH: boostH, rocketW: rocketW, rocketCx: rocketCx,
      restBoostY: restBoostY, restShipY: restShipY,
      catchBoostY: catchBoostY, caughtShipY: caughtShipY, shipCatchCarriage: carriageShip,
      pinBoost: pinBoost, pinShip: pinShip,
      armThick: armThick, gapOpen: gapOpen, gapClosed: gapClosed,
      armAnchor: towerX + towerW,
      armLen: rocketCx - rocketW * 0.5 - 2 - (towerX + towerW),
      carriageRest: restBoostY - boostH / 2 + pinBoost,
      house: { x: 18, w: 196, h: 132 },
      stadium: { x: 228, w: 348, h: 196 },
      memorial: { x: 590, w: 48, h: 248 },
      badges: { x: 648, y: ground - 86, w: 78, h: 82 },
      computer: { x: 1168, w: 156, h: 108 },
      jet: { x: 292, y: 102, w: 268, h: 86 },
      earth: { x: 1148, y: 228, r: 40, orbitRx: 108, orbitRy: 92 },
      linkY: Math.max(56, towerTop - towerW * 2.55),
      orbitScale: 0.3,
      moon: { x: 1336, y: 96, r: 16 },
      dish: null,
      dockY: null,
      footerY: ground + 16
    };
  }

  function phone() {
    var W = 390, H = 844, ground = 636;
    var rocketW = 26;
    var shipH = rocketW * 52 / 9;
    var boostH = rocketW * 71 / 9;
    var towerW = 34;
    var towerH = Math.min(towerW * 9, 348);
    var towerX = 156;
    var towerTop = ground - towerH;
    var rocketCx = towerX + towerW + 58;
    var bellBottom = ground - 42;
    var restBoostY = bellBottom - boostH / 2;
    var restShipY = restBoostY - boostH / 2 - shipH / 2;
    var armThick = 14;
    var gapOpen = armThick + 12;
    var gapClosed = 0;
    var pinBoost = boostH * 0.105;
    var pinShip = shipH * 0.30;
    var catchBoostY = towerTop + 16 + boostH / 2;
    var noseClear = towerTop + 10;
    var caughtShipY = noseClear + shipH / 2;
    var boostTop = restBoostY - boostH / 2;
    if (caughtShipY + shipH / 2 > boostTop - 6) caughtShipY = boostTop - 6 - shipH / 2;
    var carriageShip = caughtShipY - shipH / 2 + pinShip;
    return {
      mobile: true, w: W, h: H, ground: ground,
      towerX: towerX, towerW: towerW, towerH: towerH, towerTop: towerTop, towerDepth: 9, towerDy: 3,
      shipH: shipH, boostH: boostH, rocketW: rocketW, rocketCx: rocketCx,
      restBoostY: restBoostY, restShipY: restShipY,
      catchBoostY: catchBoostY, caughtShipY: caughtShipY, shipCatchCarriage: carriageShip,
      pinBoost: pinBoost, pinShip: pinShip,
      armThick: armThick, gapOpen: gapOpen, gapClosed: gapClosed,
      armAnchor: towerX + towerW,
      armLen: rocketCx - rocketW * 0.5 - 1.5 - (towerX + towerW),
      carriageRest: restBoostY - boostH / 2 + pinBoost,
      house: { x: 2, w: 50, h: 44 },
      stadium: { x: 78, w: 74, h: 58 },
      memorial: { x: 54, w: 20, h: 78 },
      badges: { x: 0, y: 0, w: 0, h: 0 },
      computer: { x: 322, w: 60, h: 48 },
      jet: { x: 10, y: 168, w: 108, h: 32 },
      earth: { x: 300, y: 206, r: 18, orbitRx: 56, orbitRy: 44 },
      linkY: Math.max(78, towerTop - towerW * 2.7),
      orbitScale: 0.32,
      moon: { x: 352, y: 96, r: 9 },
      dish: null,
      dockY: ground + 22,
      footerY: ground + 8
    };
  }

  function ink(m) {
    return m.mobile
      ? { o: 1.08, m: 0.72, f: 0.42 }
      : { o: 1.38, m: 0.86, f: 0.5 };
  }

  function ogiveSide(L, R, steps) {
    var rho = (R * R + L * L) / (2 * R);
    var pts = [];
    var i, x, rad;
    for (i = 0; i <= steps; i++) {
      x = (L * i) / steps;
      rad = Math.sqrt(Math.max(0, rho * rho - (L - x) * (L - x))) + R - rho;
      pts.push([rad, x]);
    }
    return pts;
  }

  function bellMouth(g, x, throat, rw, rh, sw) {
    var rim = throat + rh;
    path(g, "M" + n(x - rw * 0.42) + " " + n(throat) +
      "C" + n(x - rw * 0.7) + " " + n(throat + rh * 0.25) + " " + n(x - rw) + " " + n(throat + rh * 0.62) + " " + n(x - rw) + " " + n(rim) +
      "L" + n(x + rw) + " " + n(rim) +
      "C" + n(x + rw) + " " + n(throat + rh * 0.62) + " " + n(x + rw * 0.7) + " " + n(throat + rh * 0.25) + " " + n(x + rw * 0.42) + " " + n(throat), sw);
    ellipse(g, x, rim, rw, Math.max(0.7, rw * 0.32), sw);
  }

  function flame(g, d, sw, dash) {
    var p = path(g, d, sw);
    p.setAttribute("class", "flame");
    p.setAttribute("stroke-dasharray", dash);
    return p;
  }

  function drawPlume(g, w, len, S) {
    var core = Math.max(2.4, S.o * 1.85);
    var streak = Math.max(1.45, S.m * 1.7);
    var fans = [-0.28, -0.14, 0, 0.14, 0.28];
    var i, x, reach, side, spread, x0, x1;
    for (i = 0; i < fans.length; i++) {
      x = fans[i] * w * 0.38;
      reach = len * (0.96 - Math.abs(fans[i]) * 0.48);
      flame(g, "M" + n(x * 0.15) + " 0L" + n(x * 0.55) + " " + n(reach), core, "12 1.8");
    }
    for (i = 0; i < 10; i++) {
      side = i % 2 ? 1 : -1;
      spread = 0.16 + (i % 4) * 0.07;
      x0 = side * w * (0.03 + (i % 3) * 0.025);
      x1 = side * w * spread;
      reach = len * (0.42 + (i % 4) * 0.11);
      flame(g, "M" + n(x0) + " 0Q" + n(x1 * 0.42) + " " + n(reach * 0.38) + " " + n(x1) + " " + n(reach), streak, (3.2 + (i % 3)) + " " + (1.7 + (i % 2)));
    }
  }

  function shipFlap(g, rootX, y, w, h, side, spanK, chordK, sweepK, sw) {
    var span = w * spanK;
    var chord = h * chordK;
    var sweep = h * sweepK;
    poly(g, [
      [rootX, y],
      [rootX + side * span * 0.55, y + sweep * 0.25],
      [rootX + side * span, y + sweep],
      [rootX + side * span * 0.82, y + sweep + chord],
      [rootX + side * span * 0.08, y + chord * 0.92]
    ], sw);
    line(g, rootX + side * span * 0.18, y + chord * 0.28, rootX + side * span * 0.72, y + sweep + chord * 0.35, sw);
  }

  function drawShip(parent, m) {
    var S = ink(m);
    var w = m.rocketW, h = m.shipH, R = w / 2;
    var g = group(parent, "ship", S.o);
    var tip = -h / 2;
    var noseL = h * (15.8 / 52);
    var shoulder = tip + noseL;
    var skirt = h / 2 - h * (5.2 / 52);
    var side = ogiveSide(noseL, R, m.mobile ? 14 : 22);
    var right = side.map(function (p) { return [p[0], tip + p[1]]; });
    right.push([R, skirt]);
    right.push([R * 0.9, h / 2 - h * 0.008]);
    var left = right.map(function (p) { return [-p[0], p[1]]; }).reverse();
    var hull = poly(g, right.concat(left), S.o);
    hull.setAttribute("fill", "#13121a");
    line(g, -R, shoulder, R, shoulder, S.m);
    line(g, -R * 0.9, skirt, R * 0.9, skirt, S.m);
    var seams = m.mobile ? 6 : 10;
    var i, y, x;
    for (i = 1; i < seams; i++) {
      y = shoulder + (skirt - shoulder) * i / seams;
      line(g, -R + 0.6, y, R - 0.6, y, S.f);
    }
    var tile = -R * 0.06;
    line(g, tile, shoulder + 1.5, tile, skirt - 1.5, S.m);
    var cols = m.mobile ? 2 : 3;
    for (i = 1; i <= cols; i++) {
      x = -R * 0.78 + (tile + R * 0.78) * i / (cols + 1);
      line(g, x, shoulder + 2, x, skirt - 2, S.f);
    }
    ellipse(g, 0, tip + noseL * 0.46, R * 0.34, noseL * 0.11, S.f);
    line(g, R * 0.48, shoulder + 3, R * 0.48, skirt - 2, S.f);
    shipFlap(g, R, shoulder - h * 0.01, w, h, 1, 0.62, 0.055, 0.034, S.o);
    shipFlap(g, R, skirt - h * 0.18, w, h, 1, 0.86, 0.09, 0.058, S.o);
    var door = group(g, "door", S.m);
    var dw = w * 0.26, dh = h * 0.055;
    rect(door, 0, 0, dw, dh, S.m);
    line(door, dw * 0.08, 0, dw * 0.08, dh, S.f);
    door.setAttribute("data-x", n(R * 0.22));
    door.setAttribute("data-y", n(shoulder + (skirt - shoulder) * 0.42));
    var eng = group(g, null, S.m);
    var yEng = skirt;
    var eLen = h * 0.07;
    var slots = [
      [-0.78, 0.22, 1], [-0.46, 0.13, 0.7], [-0.16, 0.12, 0.62],
      [0.16, 0.12, 0.62], [0.46, 0.13, 0.7], [0.78, 0.22, 1]
    ];
    for (i = 0; i < slots.length; i++) {
      var spec = slots[i];
      bellMouth(eng, spec[0] * R, yEng + (1 - spec[2]) * eLen * 0.35, spec[1] * R, eLen * spec[2], S.m);
    }
    var plume = group(g, "plume-ship", S.f);
    drawPlume(plume, w * 1.35, Math.min(52, h * 0.26), S);
    plume.setAttribute("opacity", "0");
    plume.setAttribute("data-y", n(h / 2));
    return g;
  }

  function gridFin(g, x, y, fw, fh, S, mobile) {
    rect(g, x, y, fw, fh, S.m);
    var rows = mobile ? 3 : 4;
    var cols = mobile ? 2 : 3;
    var i;
    for (i = 1; i < rows; i++) line(g, x + 1, y + fh * i / rows, x + fw - 1, y + fh * i / rows, S.f);
    for (i = 1; i < cols; i++) line(g, x + fw * i / cols, y + 1, x + fw * i / cols, y + fh - 1, S.f);
  }

  function drawBooster(parent, m) {
    var S = ink(m);
    var w = m.rocketW, h = m.boostH, R = w / 2;
    var g = group(parent, "booster", S.o);
    var top = -h / 2;
    var ringH = Math.max(6, h * (2.2 / 71));
    var bodyTop = top + ringH;
    var skirt = h / 2 - h * (6.5 / 71);
    var ring = rect(g, -R * 1.12, top, R * 2.24, ringH, S.o);
    ring.setAttribute("fill", "#13121a");
    var slots = m.mobile ? 6 : 9, i, sx;
    for (i = 0; i < slots; i++) {
      sx = -R * 0.9 + (R * 1.8) * i / (slots - 1);
      line(g, sx, top + 1.2, sx, top + ringH - 1.2, S.f);
    }
    var barrel = rect(g, -R, bodyTop, w, skirt - bodyTop, S.o);
    barrel.setAttribute("fill", "#13121a");
    var seams = m.mobile ? 8 : 13;
    for (i = 1; i < seams; i++) {
      var yy = bodyTop + (skirt - bodyTop) * i / seams;
      line(g, -R + 0.5, yy, R - 0.5, yy, S.f);
    }
    line(g, -R * 0.62, bodyTop + h * 0.08, -R * 0.62, skirt - 2, S.m);
    line(g, R * 0.62, bodyTop + h * 0.08, R * 0.62, skirt - 2, S.m);
    line(g, -R * 0.28, bodyTop + 2, -R * 0.28, skirt, S.f);
    gridFin(g, -R + 1.2, bodyTop + h * 0.01, w * 0.34, h * 0.05, S, m.mobile);
    gridFin(g, R - w * 0.02, bodyTop + h * 0.008, w * 0.58, h * 0.064, S, m.mobile);
    var eng = group(g, null, S.m);
    var eLen = h * 0.055;
    var outer = m.mobile ? 7 : 10;
    var midN = m.mobile ? 4 : 6;
    for (i = 0; i < midN; i++) {
      sx = -R * 0.62 + (R * 1.24) * i / Math.max(1, midN - 1);
      bellMouth(eng, sx, skirt + eLen * 0.22, R * 0.11, eLen * 0.62, S.f);
    }
    bellMouth(eng, 0, skirt + eLen * 0.08, R * 0.16, eLen * 0.78, S.m);
    for (i = 0; i < outer; i++) {
      sx = -R * 0.92 + (R * 1.84) * i / (outer - 1);
      bellMouth(eng, sx, skirt, R * (m.mobile ? 0.13 : 0.11), eLen, S.m);
    }
    var plume = group(g, "plume-boost", S.f);
    drawPlume(plume, w * 1.7, Math.min(64, h * 0.22), S);
    plume.setAttribute("opacity", "0");
    plume.setAttribute("data-y", n(h / 2));
    return g;
  }

  function drawTower(parent, m) {
    var S = ink(m);
    var x = m.towerX, y = m.towerTop, w = m.towerW, h = m.towerH;
    var dx = m.towerDepth, dy = m.towerDy;
    var g = group(parent, "tower", S.o);
    var bays = 9;
    var bayH = h / bays;
    var i, yy;
    line(g, x, y, x, y + h, S.o);
    line(g, x + w, y, x + w, y + h, S.o);
    line(g, x + dx, y + dy, x + dx, y + h + dy, S.m);
    line(g, x + w + dx, y + dy, x + w + dx, y + h + dy, S.m);
    for (i = 0; i <= bays; i++) {
      yy = y + i * bayH;
      line(g, x, yy, x + w, yy, S.m);
      line(g, x + dx, yy + dy, x + w + dx, yy + dy, S.f);
      line(g, x + w, yy, x + w + dx, yy + dy, S.f);
      line(g, x, yy, x + dx, yy + dy, S.f);
      if (i === bays) continue;
      line(g, x, yy, x + w, yy + bayH, S.m);
      line(g, x + w, yy, x, yy + bayH, S.m);
      if (i % 2 === 0) line(g, x + w, yy, x + w + dx, yy + dy + bayH, S.f);
      else line(g, x + w + dx, yy + dy, x + w, yy + bayH, S.f);
    }
    var foot = Math.max(5, w * 0.18);
    line(g, x - foot, y + h, x + w + dx + foot * 0.6, y + h + dy, S.o);
    line(g, x - foot, y + h, x - foot, y + h + 4, S.m);
    line(g, x + w + dx + foot * 0.6, y + h + dy, x + w + dx + foot * 0.6, y + h + dy + 4, S.m);
    crown(g, x, y, w, dx, dy, m, S);
    return g;
  }

  function crown(g, x, y, w, dx, dy, m, S) {
    var over = Math.max(7, w * 0.22);
    var py = y - Math.max(5, w * 0.1);
    var x0 = x - over, x1 = x + w + over;
    line(g, x0, py, x1, py, S.o);
    line(g, x0 + dx, py + dy, x1 + dx, py + dy, S.m);
    line(g, x0, py, x0 + dx, py + dy, S.m);
    line(g, x1, py, x1 + dx, py + dy, S.m);
    line(g, x0, py + Math.max(3, w * 0.06), x1, py + Math.max(3, w * 0.06), S.f);
    var rail = Math.max(9, w * 0.2);
    line(g, x0 + 2, py - rail, x1 - 2, py - rail, S.m);
    var posts = m.mobile ? 3 : 5, i;
    for (i = 0; i <= posts; i++) {
      var px = x0 + 2 + (x1 - x0 - 4) * i / posts;
      line(g, px, py, px, py - rail, S.f);
    }
    var jx = x1 - w * 0.15;
    line(g, jx, py - rail, jx + w * 0.85, py - rail - w * 0.35, S.m);
    line(g, jx, py - rail * 0.4, jx + w * 0.7, py - rail - w * 0.22, S.f);
    line(g, jx + w * 0.2, py - rail, jx + w * 0.55, py - rail * 0.35, S.f);
    var mx = x + w * 0.38 + dx * 0.3;
    var mast = m.mobile ? w * 1.35 : w * 1.85;
    var tip = py - rail - mast;
    line(g, mx, py - rail, mx, tip, S.o);
    line(g, mx - w * 0.22, tip + mast * 0.22, mx + w * 0.22, tip + mast * 0.22, S.m);
    line(g, mx - w * 0.12, tip + mast * 0.22, mx - w * 0.12, tip + mast * 0.22 + w * 0.08, S.f);
    line(g, mx + w * 0.12, tip + mast * 0.22, mx + w * 0.12, tip + mast * 0.22 + w * 0.08, S.f);
    line(g, mx, py - rail, x0 + 6, py, S.f);
    line(g, mx, py - rail, x1 - 6, py, S.f);
    circ(g, mx, tip, m.mobile ? 1.1 : 1.5, S.m);
  }

  function drawArms(farParent, nearParent, m) {
    var S = ink(m);
    var far = group(farParent, "arm-far", S.o);
    var near = group(nearParent, "arm-near", S.o);
    arm(far, m.armLen * 0.98, m.armThick, m, S);
    arm(near, m.armLen, m.armThick, m, S);
    var collar = group(nearParent, "collar", S.o);
    collarPath(collar, m, S);
    return { far: far, near: near, collar: collar };
  }

  function arm(g, len, thick, m, S) {
    var tip = thick * 0.58;
    path(g, "M0 0L" + n(len) + " 0L" + n(len) + " " + n(tip) + "L0 " + n(thick) + "Z", S.o);
    var bays = m.mobile ? 4 : 7, i, u, x, yb, u2, x2, yb2;
    for (i = 0; i <= bays; i++) {
      u = i / bays;
      x = len * u;
      yb = thick + (tip - thick) * u;
      line(g, x, 0.6, x, yb - 0.6, S.f);
      if (i === bays) continue;
      u2 = (i + 1) / bays;
      x2 = len * u2;
      yb2 = thick + (tip - thick) * u2;
      line(g, x + 0.4, 1, x2 - 0.4, yb2 - 1, S.f);
      line(g, x + 0.4, yb - 1, x2 - 0.4, 1, S.f);
    }
    line(g, thick * 0.45, thick * 0.34, len - tip * 0.45, tip * 0.42, S.f);
    line(g, len * 0.5, 0, len, 0, S.o);
    var teeth = m.mobile ? 4 : 6;
    var tooth = Math.max(2.2, thick * 0.18);
    for (i = 0; i < teeth; i++) {
      u = 0.58 + 0.38 * i / Math.max(1, teeth - 1);
      line(g, len * u, 0, len * u, tooth, S.o);
    }
  }

  function drawCatchPins(parent, id, m, h, pin) {
    var S = ink(m);
    var g = group(parent, id, S.o);
    var R = m.rocketW / 2;
    var lug = Math.max(3.5, m.rocketW * 0.2);
    var rail = -h / 2 + pin;
    rect(g, -R - lug * 0.78, rail - lug * 0.58, lug, lug * 0.58, S.o);
    rect(g, R - lug * 0.22, rail - lug * 0.58, lug, lug * 0.58, S.m);
    return g;
  }

  function drawHotstage(parent, m) {
    var S = ink(m);
    var g = group(parent, "hotstage", S.f);
    var r = m.rocketW * 0.55;
    var i, side, reach, bow;
    for (i = 0; i < 7; i++) {
      side = (i % 2 ? 1 : -1) * (0.2 + (i % 4) * 0.18);
      reach = r * (0.7 + (i % 3) * 0.35);
      bow = side * r * 1.1;
      flame(g, "M" + n(side * r * 0.15) + " 0C" + n(bow) + " " + n(-reach * 0.25) + " " + n(bow * 0.7) + " " + n(-reach * 0.7) + " " + n(side * r * 0.25) + " " + n(-reach), S.f, (2.5 + i % 3) + " " + (2 + i % 2));
    }
    g.setAttribute("opacity", "0");
    return g;
  }

  function collarPath(g, m, S) {
    var x = m.towerX - m.towerW * 0.12;
    var w = m.towerW + m.towerDepth + m.towerW * 0.28;
    var t = m.armThick * 1.05;
    rect(g, x, -t / 2, w, t, S.o);
    line(g, x + 2, -t / 2 + t * 0.18, x + w - 2, -t / 2 + t * 0.18, S.f);
    line(g, x + 2, t / 2 - t * 0.18, x + w - 2, t / 2 - t * 0.18, S.f);
    line(g, x + w * 0.22, -t / 2, x + w * 0.22, t / 2, S.f);
    line(g, x + w * 0.78, -t / 2, x + w * 0.78, t / 2, S.f);
  }

  function drawQD(parent, m) {
    var S = ink(m);
    var hx = m.towerX + m.towerW * 0.72;
    var hy = m.restShipY - m.shipH * 0.02;
    var tx = m.rocketCx - m.rocketW * 0.5;
    var ty = hy + m.shipH * 0.06;
    var len = Math.hypot(tx - hx, ty - hy);
    var ang = Math.atan2(ty - hy, tx - hx) * 180 / Math.PI;
    var g = group(parent, "qd", S.m);
    var hh = Math.max(4.5, m.rocketW * 0.22);
    line(g, 0, -hh, len, -hh * 0.5, S.o);
    line(g, 0, hh, len, hh * 0.5, S.o);
    line(g, 0, -hh, 0, hh, S.m);
    var nBay = m.mobile ? 3 : 5, i;
    for (i = 0; i <= nBay; i++) {
      var x = (len * i) / nBay;
      var yy = hh * (1 - 0.5 * i / nBay);
      line(g, x, -yy, x, yy, S.f);
      if (i === nBay) continue;
      var x2 = (len * (i + 1)) / nBay;
      var y2 = hh * (1 - 0.5 * (i + 1) / nBay);
      if (i % 2 === 0) line(g, x, -yy, x2, y2, S.f);
      else line(g, x, yy, x2, -y2, S.f);
    }
    rect(g, len - 1.5, -hh * 0.65, Math.max(4, hh), hh * 1.3, S.m);
    g.setAttribute("data-len", n(len));
    g.setAttribute("data-rest", n(ang));
    g.setAttribute("data-hx", n(hx));
    g.setAttribute("data-hy", n(hy));
    return g;
  }

  function drawOLM(parent, m) {
    var S = ink(m);
    var cx = m.rocketCx, ground = m.ground;
    var rx = m.rocketW * (m.mobile ? 1.25 : 1.72);
    var ry = Math.max(5, m.rocketW * (m.mobile ? 0.28 : 0.34));
    var deck = ground - (m.mobile ? 40 : 66);
    var g = group(parent, "olm", S.o);
    var legs = [-0.95, -0.55, -0.18, 0.18, 0.55, 0.95];
    var i, t, x1, x2;
    var tops = [], feet = [];
    for (i = 0; i < legs.length; i++) {
      t = legs[i];
      x1 = cx + t * rx * 0.92;
      x2 = cx + t * rx * (m.mobile ? 1.15 : 1.28);
      tops.push(x1);
      feet.push(x2);
      line(g, x1, deck + ry * 0.2, x2, ground, S.o);
    }
    var midY = deck + (ground - deck) * 0.55;
    line(g, feet[0] + (tops[0] - feet[0]) * 0.45, midY, feet[5] + (tops[5] - feet[5]) * 0.45, midY, S.m);
    var pairs = m.mobile ? [0, 2, 3] : [0, 1, 2, 3, 4];
    for (i = 0; i < pairs.length; i++) {
      var a = pairs[i], b = a + 1;
      var ay = deck + ry * 0.35, by = ground - 1;
      line(g, tops[a], ay, feet[b], by, S.f);
      line(g, tops[b], ay, feet[a], by, S.f);
    }
    ellipse(g, cx, deck + ry * 0.55, rx, ry, S.m);
    ellipse(g, cx, deck, rx, ry, S.o);
    ellipse(g, cx, deck, rx * 0.55, ry * 0.55, S.m);
    line(g, cx - rx, deck, cx - rx, deck + ry * 0.55, S.m);
    line(g, cx + rx, deck, cx + rx, deck + ry * 0.55, S.m);
    var clamps = m.mobile ? 4 : 8;
    for (i = 0; i < clamps; i++) {
      var ang = -0.85 + 1.7 * i / (clamps - 1);
      var hx = cx + Math.sin(ang) * rx * 0.82;
      var hy = deck - ry * 0.2;
      var c = Math.max(2.2, m.rocketW * 0.07);
      line(g, hx - c, hy - c * 1.5, hx - c, hy, S.m);
      line(g, hx + c, hy - c * 1.5, hx + c, hy, S.m);
      line(g, hx - c, hy - c * 1.5, hx + c, hy - c * 1.5, S.m);
    }
    var qdLen = m.rocketW * (m.mobile ? 0.45 : 0.7);
    line(g, cx - rx * 0.2, deck - ry * 0.1, cx - rx * 0.2 - qdLen, deck - ry * 1.3, S.m);
    line(g, cx - rx * 0.05, deck, cx - rx * 0.05 - qdLen * 0.8, deck - ry * 1.05, S.f);
    var plateW = rx * 1.85;
    var plateTop = deck + (ground - deck) * 0.38;
    var plateH = m.mobile ? 9 : 14;
    var trenchW = plateW * 1.28;
    rect(g, cx - trenchW / 2, ground - (m.mobile ? 5 : 7), trenchW, m.mobile ? 5 : 7, S.o);
    line(g, cx - trenchW * 0.28, ground - 1, cx - plateW * 0.22, plateTop + plateH, S.f);
    line(g, cx + trenchW * 0.28, ground - 1, cx + plateW * 0.22, plateTop + plateH, S.f);
    line(g, cx - trenchW * 0.08, ground - 1, cx, plateTop + plateH * 0.55, S.f);
    line(g, cx + trenchW * 0.08, ground - 1, cx, plateTop + plateH * 0.55, S.f);
    rect(g, cx - plateW / 2, plateTop, plateW, plateH, S.o);
    var channels = m.mobile ? 3 : 6;
    for (i = 1; i < channels; i++) {
      var cy = plateTop + plateH * i / channels;
      line(g, cx - plateW / 2 + 2, cy, cx + plateW / 2 - 2, cy, S.f);
    }
    var manX = cx - plateW / 2 - m.rocketW * 0.42;
    line(g, manX, ground, manX, plateTop + plateH * 0.45, S.m);
    line(g, manX - (m.mobile ? 10 : 22), ground, manX, ground, S.m);
    line(g, manX, plateTop + plateH * 0.45, cx - plateW / 2, plateTop + plateH * 0.45, S.m);
    line(g, cx + plateW / 2, plateTop + plateH * 0.7, cx + plateW / 2 + m.rocketW * 0.28, ground, S.f);
    var drops = m.mobile ? 3 : 5;
    for (i = 0; i < drops; i++) {
      var dx = cx - plateW * 0.32 + plateW * 0.16 * i;
      line(g, dx, plateTop, dx, deck + ry * 0.45, S.f);
    }
    var spray = group(g, "deluge", S.m);
    var jets = m.mobile ? 7 : 11;
    for (i = 0; i < jets; i++) {
      var sx = cx - plateW * 0.36 + plateW * 0.72 * i / (jets - 1);
      var spread = (i / (jets - 1) - 0.5) * (m.mobile ? 36 : 64);
      var rise = (m.mobile ? 18 : 28) + (i % 3) * 6;
      var a = path(spray, "M" + n(sx) + " " + n(Math.min(plateTop + plateH, ground - 8)) +
        "C" + n(sx + spread * 0.25) + " " + n(ground - rise * 0.35) +
        " " + n(sx + spread * 0.7) + " " + n(ground - rise) +
        " " + n(sx + spread) + " " + n(ground - rise * 0.45), S.m);
      a.setAttribute("class", "spray");
      a.setAttribute("stroke-dasharray", (2.2 + i % 3) + " " + (1.8 + i % 2));
    }
    var puffs = m.mobile ? 5 : 8;
    for (i = 0; i < puffs; i++) {
      var px = cx - plateW * 0.7 + plateW * 1.4 * i / (puffs - 1);
      var pw = (m.mobile ? 10 : 16) + (i % 3) * 6;
      var ph = (m.mobile ? 12 : 18) + (i % 4) * 7;
      var puff = path(spray, "M" + n(px - pw) + " " + n(ground - 1) +
        "Q" + n(px - pw * 0.2) + " " + n(ground - ph) + " " + n(px + pw * 0.15) + " " + n(ground - ph * 0.72) +
        "Q" + n(px + pw * 0.55) + " " + n(ground - ph * 1.15) + " " + n(px + pw) + " " + n(ground - 1), S.m);
      puff.setAttribute("class", "spray");
      puff.setAttribute("stroke-dasharray", "3 1.6");
    }
    spray.setAttribute("opacity", "0");
    var steam = group(g, "steam", S.f);
    var puffs = m.mobile ? 5 : 8;
    for (i = 0; i < puffs; i++) {
      var px = cx - trenchW * 0.38 + trenchW * 0.76 * i / (puffs - 1);
      var rise = (m.mobile ? 16 : 28) + (i % 3) * 4;
      var bow = (i % 2 ? 6 : -6);
      var st = path(steam, "M" + n(px) + " " + n(ground - 2) + "C" + n(px + bow) + " " + n(ground - rise * 0.45) + " " + n(px - bow * 0.4) + " " + n(ground - rise * 0.75) + " " + n(px + bow * 0.2) + " " + n(ground - rise), S.f);
      st.setAttribute("class", "steam");
      st.setAttribute("stroke-dasharray", "1.5 3.2");
    }
    steam.setAttribute("opacity", "0");
    return g;
  }

  function shutter(g, x, y, w, h, S) {
    rect(g, x, y, w, h, S.m);
    line(g, x + w * 0.5, y, x + w * 0.5, y + h, S.f);
    var i, rows = 3;
    for (i = 1; i < rows; i++) line(g, x, y + h * i / rows, x + w, y + h * i / rows, S.f);
  }

  function drawHouse(parent, m) {
    var S = ink(m);
    var b = m.house;
    var g = group(parent, "house", S.o);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(m.ground - b.h) + ")");
    var w = b.w, h = b.h, i;
    var porch = h * 0.74;
    var eave = h * 0.42;
    var fasciaH = Math.max(2.2, h * 0.045);
    var fasciaTop = eave - fasciaH;
    var roofL = w * 0.03;
    var roofR = w * 0.9;
    var ridgeL = w * 0.24;
    var ridgeR = w * 0.66;
    var ridgeY = h * 0.08;
    var piers = m.mobile ? [0.12, 0.4, 0.68] : [0.08, 0.26, 0.44, 0.62, 0.8];
    for (i = 0; i < piers.length; i++) {
      rect(g, w * piers[i], porch, Math.max(1.4, w * 0.028), h - porch, S.m);
      if (i < piers.length - 1) {
        var ax = w * piers[i] + w * 0.04;
        var aw = w * (piers[i + 1] - piers[i]) - w * 0.05;
        if (aw > 4) {
          path(g, "M" + n(ax) + " " + n(h - 0.4) + "L" + n(ax) + " " + n(porch + (h - porch) * 0.42) +
            "Q" + n(ax + aw / 2) + " " + n(porch + 1) + " " + n(ax + aw) + " " + n(porch + (h - porch) * 0.42) +
            "L" + n(ax + aw) + " " + n(h - 0.4), S.f);
        }
      }
    }
    rect(g, roofL, eave, roofR - roofL, porch - eave, S.o);
    var cols = m.mobile ? [0.12, 0.4, 0.68] : [0.1, 0.24, 0.38, 0.52, 0.66, 0.8];
    for (i = 0; i < cols.length; i++) line(g, w * cols[i], fasciaTop + fasciaH, w * cols[i], porch, S.o);
    line(g, roofL, porch, roofR, porch, S.m);
    rect(g, roofL - w * 0.015, fasciaTop, (roofR - roofL) + w * 0.03, fasciaH, S.o);
    var doorW = w * 0.1, doorH = (porch - eave) * 0.72;
    rect(g, w * 0.4, porch - doorH, doorW, doorH, S.m);
    path(g, "M" + n(w * 0.4) + " " + n(porch - doorH) +
      "Q" + n(w * 0.4 + doorW / 2) + " " + n(porch - doorH - doorH * 0.22) + " " + n(w * 0.4 + doorW) + " " + n(porch - doorH), S.f);
    shutter(g, w * 0.16, eave + (porch - eave) * 0.18, w * 0.12, (porch - eave) * 0.42, S);
    if (!m.mobile) shutter(g, w * 0.58, eave + (porch - eave) * 0.18, w * 0.12, (porch - eave) * 0.42, S);
    var winY = eave + h * 0.06;
    shutter(g, w * 0.18, winY, w * 0.11, h * 0.12, S);
    if (!m.mobile) {
      shutter(g, w * 0.36, winY, w * 0.11, h * 0.12, S);
      shutter(g, w * 0.54, winY, w * 0.11, h * 0.12, S);
      for (i = 0; i < 4; i++) {
        var bx = w * (0.18 + i * 0.16);
        line(g, bx, fasciaTop + fasciaH, bx - w * 0.025, porch * 0.98, S.f);
      }
    }
    var roof = "M" + n(roofL - w * 0.02) + " " + n(eave) +
      "L" + n(roofL - w * 0.02) + " " + n(fasciaTop) +
      "L" + n(ridgeL) + " " + n(ridgeY) +
      "L" + n(ridgeR) + " " + n(ridgeY) +
      "L" + n(roofR + w * 0.02) + " " + n(fasciaTop) +
      "L" + n(roofR + w * 0.02) + " " + n(eave) + "Z";
    path(g, roof, S.o);
    var clipId = "roof-" + (m.mobile ? "m" : "d");
    var defs = el("defs", null, g);
    var cp = el("clipPath", { id: clipId }, defs);
    el("path", { d: roof }, cp);
    var shingles = group(g, null, S.f);
    shingles.setAttribute("clip-path", "url(#" + clipId + ")");
    var rows = m.mobile ? 3 : 7;
    for (i = 1; i <= rows; i++) {
      var y = ridgeY + (fasciaTop - ridgeY) * i / (rows + 1);
      line(shingles, roofL, y, roofR, y, S.f);
    }
    line(g, ridgeL, ridgeY, ridgeR, ridgeY, S.f);
    var dish = group(g, "dish", S.m);
    var dx = m.mobile ? w * 0.58 : Math.min(w * 0.96, roofR + 8);
    var pole = m.mobile ? h * 0.42 : h * 0.5;
    line(dish, dx - (m.mobile ? 3 : 6), h, dx + (m.mobile ? 3 : 6), h, S.o);
    rect(dish, dx - (m.mobile ? 2 : 4), h - (m.mobile ? 2 : 3), m.mobile ? 4 : 8, m.mobile ? 2 : 3, S.m);
    line(dish, dx, h, dx, h - pole, S.o);
    line(dish, dx - (m.mobile ? 3 : 6), h, dx, h - pole * 0.28, S.f);
    line(dish, dx + (m.mobile ? 3 : 6), h, dx, h - pole * 0.28, S.f);
    var face = el("g", { transform: "translate(" + n(dx + (m.mobile ? 5 : 12)) + " " + n(h - pole - (m.mobile ? 1 : 2)) + ") rotate(-48)" }, dish);
    rect(face, m.mobile ? -7 : -14, m.mobile ? -3.5 : -7, m.mobile ? 14 : 28, m.mobile ? 7 : 14, S.o);
    line(face, m.mobile ? -7 : -14, 0, m.mobile ? 7 : 14, 0, S.f);
    line(face, 0, m.mobile ? -3.5 : -7, 0, m.mobile ? 3.5 : 7, S.f);
    m.dish = { x: b.x + dx + (m.mobile ? 6 : 14), y: m.ground - pole - (m.mobile ? 2 : 4) };
    return g;
  }

  function drawStadium(parent, m) {
    var S = ink(m);
    var b = m.stadium;
    var g = group(parent, "stadium", S.o);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(m.ground - b.h) + ")");
    var w = b.w, h = b.h, i;
    var cx = w * 0.5;
    var rx = w * 0.46;
    var ry = h * 0.28;
    var cy = h - ry;
    var clipId = "bowl-" + (m.mobile ? "m" : "d");
    var defs = el("defs", null, g);
    var cp = el("clipPath", { id: clipId }, defs);
    el("ellipse", { cx: n(cx), cy: n(cy), rx: n(rx - 0.6), ry: n(ry - 0.4) }, cp);
    ellipse(g, cx, cy, rx, ry, S.o);
    var wall = group(g, null, S.f);
    wall.setAttribute("clip-path", "url(#" + clipId + ")");
    var ribs = m.mobile ? 5 : 11;
    for (i = 1; i < ribs; i++) {
      var x = cx - rx * 0.82 + (rx * 1.64) * i / ribs;
      line(wall, x, cy + ry * 0.15, x, cy + ry * 0.92, S.f);
    }
    var seats = group(g, null, S.f);
    seats.setAttribute("clip-path", "url(#" + clipId + ")");
    var rings = m.mobile ? 3 : 5;
    for (i = 1; i <= rings; i++) {
      var k = 1 - i * 0.13;
      ellipse(seats, cx, cy + ry * 0.04, rx * k, ry * k, S.f);
    }
    var fNear = cy + ry * 0.22;
    var fFar = cy - ry * 0.28;
    var fNW = rx * 0.55;
    var fFW = rx * 0.32;
    path(g, "M" + n(cx - fNW) + " " + n(fNear) + "L" + n(cx + fNW) + " " + n(fNear) +
      "L" + n(cx + fFW) + " " + n(fFar) + "L" + n(cx - fFW) + " " + n(fFar) + "Z", S.m);
    var yards = m.mobile ? 4 : 7;
    for (i = 1; i < yards; i++) {
      var u = i / yards;
      var yy = fNear + (fFar - fNear) * u;
      var half = fNW + (fFW - fNW) * u;
      line(g, cx - half, yy, cx + half, yy, S.f);
    }
    line(g, cx, fNear, cx, fFar, S.f);
    goal(g, cx, fFar, w * 0.55, h * 0.4, 1, S, m);
    goal(g, cx, fNear, w * 0.55, h * 0.4, -1, S, m);
    function rimPoint(a, extra) {
      var c = Math.cos(a);
      var s = Math.sin(a);
      var nx = c / rx;
      var ny = s / ry;
      var len = Math.hypot(nx, ny) || 1;
      return [cx + c * rx + nx / len * extra, cy + s * ry + ny / len * extra];
    }
    function deckBand(a0, a1, width, sw, bays) {
      var steps = 18;
      var d = "";
      var i, p;
      for (i = 0; i <= steps; i++) {
        p = rimPoint(a0 + (a1 - a0) * i / steps, width);
        d += (i ? "L" : "M") + n(p[0]) + " " + n(p[1]);
      }
      for (i = steps; i >= 0; i--) {
        p = rimPoint(a0 + (a1 - a0) * i / steps, 0);
        d += "L" + n(p[0]) + " " + n(p[1]);
      }
      path(g, d + "Z", sw);
      if (!bays) return;
      var k;
      for (k = 1; k < bays; k++) {
        var a = a0 + (a1 - a0) * k / bays;
        var inner = rimPoint(a, 0);
        var outer = rimPoint(a, width);
        line(g, inner[0], inner[1], outer[0], outer[1], S.f);
      }
    }
    var deckW = m.mobile ? Math.max(3.2, rx * 0.1) : Math.max(7, rx * 0.09);
    deckBand(Math.PI * 0.92, Math.PI * 1.42, deckW, S.o, m.mobile ? 4 : 7);
    deckBand(-0.5, Math.PI * 0.08, deckW * 0.85, S.m, m.mobile ? 3 : 5);
    var lamps = m.mobile ? [-2.2, -1.15, -0.15, 0.85] : [-2.45, -1.9, -1.2, -0.55, 0.15, 0.9];
    for (i = 0; i < lamps.length; i++) {
      var foot = rimPoint(lamps[i], 0);
      var mast = m.mobile ? 14 : 26;
      lampBank(g, foot[0], foot[1] - mast, foot[1], S, m);
    }
    return g;
  }

  function lampBank(g, x, top, foot, S, m) {
    line(g, x, foot, x, top, S.m);
    var arm = m.mobile ? 5 : 10;
    rect(g, x - arm, top, arm * 2, m.mobile ? 3.5 : 5.5, S.m);
    line(g, x - arm, top + (m.mobile ? 1.6 : 2.6), x + arm, top + (m.mobile ? 1.6 : 2.6), S.f);
    var dots = m.mobile ? 3 : 5, i;
    for (i = 0; i < dots; i++) circ(g, x - arm + (arm * 2) * (i + 0.5) / dots, top + (m.mobile ? 1.6 : 2.6), m.mobile ? 0.6 : 0.9, S.f);
  }

  function goal(g, x, y, w, h, dir, S, m) {
    var hw = w * (m.mobile ? 0.045 : 0.055);
    var ph = h * (m.mobile ? 0.08 : 0.1);
    line(g, x - hw, y, x - hw, y - ph, S.m);
    line(g, x + hw, y, x + hw, y - ph, S.m);
    line(g, x - hw, y - ph, x + hw, y - ph, S.m);
    if (dir < 0) line(g, x, y, x, y + h * 0.03, S.f);
  }

  function drawMemorial(parent, m) {
    var S = ink(m);
    var b = m.memorial;
    var g = group(parent, "memorial", S.o);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(m.ground - b.h) + ")");
    var w = b.w, h = b.h;
    var apex = h * 0.035;
    var cornice = h * 0.16;
    var belfryTop = h * 0.18;
    var belfryBot = h * 0.34;
    var railBot = h * 0.39;
    var clockY = h * 0.5;
    var clockR = w * 0.2;
    var shaftL = w * 0.22;
    var shaftR = w * 0.78;
    rect(g, w * 0.02, h * 0.94, w * 0.96, h * 0.06, S.o);
    rect(g, w * 0.08, h * 0.88, w * 0.84, h * 0.06, S.o);
    rect(g, w * 0.14, h * 0.84, w * 0.72, h * 0.04, S.m);
    line(g, shaftL, cornice, shaftL, h * 0.88, S.o);
    line(g, shaftR, cornice, shaftR, h * 0.88, S.o);
    line(g, shaftL + w * 0.08, cornice, shaftL + w * 0.08, h * 0.84, S.m);
    line(g, shaftR - w * 0.08, cornice, shaftR - w * 0.08, h * 0.84, S.m);
    if (!m.mobile) {
      line(g, shaftR, cornice, w * 0.96, cornice + h * 0.012, S.m);
      line(g, w * 0.96, cornice + h * 0.012, w * 0.96, h * 0.94, S.m);
      line(g, shaftR, h * 0.88, w * 0.92, h * 0.94, S.f);
    }
    var step = m.mobile ? 5.5 : 6.2;
    var y;
    for (y = railBot + 3; y < h * 0.82; y += step) {
      if (Math.abs(y - clockY) < clockR + 1.5) continue;
      line(g, shaftL + w * 0.09, y, shaftR - w * 0.09, y, S.f);
    }
    var aw = (shaftR - shaftL) * 0.36;
    arch(g, shaftL + w * 0.04, belfryTop, belfryBot, aw, S.o);
    arch(g, shaftL + (shaftR - shaftL) * 0.52, belfryTop, belfryBot, aw, S.o);
    line(g, shaftL, railBot - h * 0.012, shaftR, railBot - h * 0.012, S.m);
    line(g, shaftL, railBot, shaftR, railBot, S.o);
    var posts = m.mobile ? 3 : 5, k;
    for (k = 0; k <= posts; k++) {
      var px = shaftL + (shaftR - shaftL) * k / posts;
      line(g, px, belfryBot, px, railBot, S.f);
    }
    circ(g, w * 0.5, clockY, clockR, S.o);
    circ(g, w * 0.5, clockY, clockR * 0.12, S.f);
    for (k = 0; k < 12; k++) {
      var a = (k / 12) * Math.PI * 2 - Math.PI / 2;
      var inner = clockR * (k % 3 === 0 ? 0.55 : 0.74);
      line(g, w * 0.5 + Math.cos(a) * inner, clockY + Math.sin(a) * inner, w * 0.5 + Math.cos(a) * clockR * 0.9, clockY + Math.sin(a) * clockR * 0.9, k % 3 === 0 ? S.m : S.f);
    }
    line(g, w * 0.5, clockY, w * 0.5 + clockR * 0.38, clockY - clockR * 0.48, S.m);
    line(g, w * 0.5, clockY, w * 0.5 - clockR * 0.08, clockY + clockR * 0.58, S.m);
    rect(g, w * 0.1, cornice, w * 0.8, h * 0.028, S.o);
    path(g, "M" + n(w * 0.5) + " " + n(apex) + "L" + n(w * 0.08) + " " + n(cornice) + "L" + n(w * 0.92) + " " + n(cornice) + "Z", S.o);
    line(g, w * 0.5, apex, w * 0.5, apex - h * 0.028, S.o);
    circ(g, w * 0.5, apex - h * 0.03, Math.max(0.8, w * 0.035), S.m);
    line(g, w * 0.3, cornice - h * 0.02, w * 0.7, cornice - h * 0.045, S.f);
    return g;
  }

  function arch(g, x, top, bot, aw, sw) {
    var r = aw / 2;
    var spring = top + r * 0.95;
    if (spring > bot - 1) spring = (top + bot) / 2;
    path(g, "M" + n(x) + " " + n(bot) +
      "L" + n(x) + " " + n(spring) +
      "A" + n(r) + " " + n(r) + " 0 0 1 " + n(x + aw) + " " + n(spring) +
      "L" + n(x + aw) + " " + n(bot), sw);
  }

  function drawBadges(parent, m) {
    var g = group(parent, "badges", ink(m).m);
    if (m.mobile || !m.badges.w) return g;
    var S = ink(m);
    var b = m.badges;
    rect(g, b.x, b.y, b.w, b.h, S.m);
    var names = ["AWS", "SAFe", "Gem", "N+"];
    var i;
    for (i = 0; i < 4; i++) {
      var col = i % 2, row = (i / 2) | 0;
      var cx = b.x + b.w * (0.28 + col * 0.44);
      var cy = b.y + b.h * (0.24 + row * 0.48);
      var r = Math.min(b.w, b.h) * 0.16;
      circ(g, cx, cy - 4, r, S.m);
      badgeIcon(g, i, cx, cy - 4, r * 0.62, S);
      var label = el("text", {
        x: n(cx), y: n(cy + r + 7),
        fill: "currentColor", stroke: "none",
        "text-anchor": "middle",
        "font-family": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
        "font-size": "8"
      }, g);
      label.textContent = names[i];
    }
    return g;
  }

  function badgeIcon(g, kind, cx, cy, s, S) {
    if (kind === 0) {
      path(g, "M" + n(cx - s) + " " + n(cy + s * 0.15) +
        "C" + n(cx - s) + " " + n(cy - s * 0.7) + " " + n(cx) + " " + n(cy - s * 0.9) + " " + n(cx + s * 0.15) + " " + n(cy - s * 0.2) +
        "C" + n(cx + s * 0.45) + " " + n(cy - s) + " " + n(cx + s) + " " + n(cy - s * 0.2) + " " + n(cx + s * 0.7) + " " + n(cy + s * 0.15), S.f);
    } else if (kind === 1) {
      circ(g, cx, cy, s * 0.55, S.f);
      line(g, cx - s * 0.15, cy + s * 0.15, cx + s * 0.05, cy - s * 0.25, S.f);
      line(g, cx + s * 0.05, cy - s * 0.25, cx + s * 0.28, cy + s * 0.2, S.f);
    } else if (kind === 2) {
      path(g, "M" + n(cx) + " " + n(cy - s) + "L" + n(cx + s * 0.28) + " " + n(cy - s * 0.15) +
        "L" + n(cx + s) + " " + n(cy - s * 0.1) + "L" + n(cx + s * 0.45) + " " + n(cy + s * 0.25) +
        "L" + n(cx + s * 0.55) + " " + n(cy + s) + "L" + n(cx) + " " + n(cy + s * 0.4) +
        "L" + n(cx - s * 0.55) + " " + n(cy + s) + "L" + n(cx - s * 0.45) + " " + n(cy + s * 0.25) +
        "L" + n(cx - s) + " " + n(cy - s * 0.1) + "L" + n(cx - s * 0.28) + " " + n(cy - s * 0.15) + "Z", S.f);
    } else {
      circ(g, cx - s * 0.4, cy, s * 0.22, S.f);
      circ(g, cx + s * 0.35, cy - s * 0.38, s * 0.22, S.f);
      circ(g, cx + s * 0.35, cy + s * 0.38, s * 0.22, S.f);
      line(g, cx - s * 0.2, cy, cx + s * 0.15, cy - s * 0.25, S.f);
      line(g, cx - s * 0.2, cy, cx + s * 0.15, cy + s * 0.25, S.f);
    }
  }

  function drawComputer(parent, m) {
    var S = ink(m);
    var b = m.computer;
    var g = group(parent, "computer", S.o);
    var x = b.x, base = m.ground, w = b.w, h = b.h;
    var screenTop = base - h;
    var bezel = h * 0.62;
    rect(g, x, screenTop, w * 0.78, bezel, S.o);
    rect(g, x + w * 0.045, screenTop + h * 0.055, w * 0.69, bezel * 0.74, S.m);
    var standTop = screenTop + bezel;
    path(g, "M" + n(x + w * 0.28) + " " + n(standTop) + "L" + n(x + w * 0.5) + " " + n(standTop) +
      "L" + n(x + w * 0.58) + " " + n(base - h * 0.16) + "L" + n(x + w * 0.2) + " " + n(base - h * 0.16) + "Z", S.m);
    rect(g, x + w * 0.08, base - h * 0.14, w * 0.7, h * 0.09, S.m);
    var keys = m.mobile ? 5 : 9, i;
    for (i = 0; i < keys; i++) rect(g, x + w * 0.11 + i * (w * 0.055), base - h * 0.11, w * 0.032, h * 0.04, S.f);
    if (!m.mobile) {
      rect(g, x + w * 0.82, base - h * 0.42, w * 0.14, h * 0.16, S.m);
      line(g, x + w * 0.84, base - h * 0.34, x + w * 0.94, base - h * 0.34, S.f);
    }
    var text = el("text", {
      x: n(x + w * 0.08), y: n(screenTop + h * 0.28),
      fill: "currentColor", stroke: "none",
      "font-family": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      "font-size": n(Math.max(6.5, w * 0.07))
    }, g);
    text.textContent = "pad:~$";
    return g;
  }

  function drawJet(parent, m) {
    var S = ink(m);
    var b = m.jet;
    var g = group(parent, "jet", S.o);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(b.y) + ")");
    var w = b.w, h = b.h, i;
    path(g, "M" + n(w * 0.06) + " " + n(h * 0.46) +
      "C" + n(w * 0.05) + " " + n(h * 0.3) + " " + n(w * 0.12) + " " + n(h * 0.22) + " " + n(w * 0.2) + " " + n(h * 0.2) +
      "L" + n(w * 0.68) + " " + n(h * 0.16) +
      "C" + n(w * 0.78) + " " + n(h * 0.15) + " " + n(w * 0.84) + " " + n(h * 0.22) + " " + n(w * 0.88) + " " + n(h * 0.32) +
      "L" + n(w * 0.96) + " " + n(h * 0.3) +
      "L" + n(w * 0.975) + " " + n(h * 0.42) +
      "L" + n(w * 0.9) + " " + n(h * 0.46) +
      "C" + n(w * 0.86) + " " + n(h * 0.58) + " " + n(w * 0.76) + " " + n(h * 0.62) + " " + n(w * 0.66) + " " + n(h * 0.6) +
      "L" + n(w * 0.22) + " " + n(h * 0.64) +
      "C" + n(w * 0.1) + " " + n(h * 0.64) + " " + n(w * 0.05) + " " + n(h * 0.56) + " " + n(w * 0.06) + " " + n(h * 0.46) + "Z", S.o);
    path(g, "M" + n(w * 0.72) + " " + n(h * 0.2) + "L" + n(w * 0.8) + " " + n(h * 0.02) +
      "L" + n(w * 0.9) + " " + n(h * 0.015) + "L" + n(w * 0.93) + " " + n(h * 0.08) + "L" + n(w * 0.88) + " " + n(h * 0.22), S.o);
    line(g, w * 0.8, h * 0.08, w * 0.9, h * 0.06, S.f);
    path(g, "M" + n(w * 0.78) + " " + n(h * 0.38) + "L" + n(w * 0.98) + " " + n(h * 0.32) +
      "L" + n(w * 0.99) + " " + n(h * 0.42) + "L" + n(w * 0.82) + " " + n(h * 0.48) + "Z", S.m);
    path(g, "M" + n(w * 0.32) + " " + n(h * 0.56) + "L" + n(w * 0.52) + " " + n(h * 0.52) +
      "L" + n(w * 0.66) + " " + n(h * 0.86) + "L" + n(w * 0.7) + " " + n(h * 0.78) +
      "L" + n(w * 0.62) + " " + n(h * 0.7) + "L" + n(w * 0.46) + " " + n(h * 0.62) + "Z", S.o);
    line(g, w * 0.66, h * 0.86, w * 0.7, h * 0.7, S.m);
    line(g, w * 0.68, h * 0.78, w * 0.74, h * 0.62, S.m);
    ellipse(g, w * 0.42, h * 0.74, w * 0.075, h * 0.11, S.o);
    ellipse(g, w * 0.355, h * 0.74, w * 0.018, h * 0.055, S.m);
    ellipse(g, w * 0.5, h * 0.7, w * 0.045, h * 0.07, S.f);
    line(g, w * 0.4, h * 0.58, w * 0.42, h * 0.64, S.f);
    var wins = m.mobile ? 8 : 16;
    for (i = 0; i < wins; i++) {
      rect(g, w * 0.22 + i * (w * 0.026), h * 0.32, Math.max(1.2, w * 0.012), h * 0.07, S.f);
    }
    rect(g, w * 0.2, h * 0.28, w * 0.028, h * 0.2, S.m);
    rect(g, w * 0.55, h * 0.26, w * 0.022, h * 0.16, S.f);
    path(g, "M" + n(w * 0.09) + " " + n(h * 0.34) + "L" + n(w * 0.14) + " " + n(h * 0.28) +
      "L" + n(w * 0.155) + " " + n(h * 0.3) + "L" + n(w * 0.15) + " " + n(h * 0.38) + "L" + n(w * 0.1) + " " + n(h * 0.42) + "Z", S.m);
    m.jetAnchor = { x: b.x + w * 0.55, y: b.y + h * 0.62 };
    return g;
  }

  function drawEarth(parent, m) {
    var S = ink(m);
    var e = m.earth;
    var g = group(parent, "earth", S.m);
    var r = e.r;
    circ(g, 0, 0, r, S.o);
    var spin = el("g", { id: "earth-spin" }, g);
    var mer = [-0.72, -0.38, 0, 0.38, 0.72];
    var i;
    for (i = 0; i < mer.length; i++) ellipse(spin, 0, 0, Math.abs(mer[i]) * r || r * 0.04, r, S.f);
    ellipse(spin, 0, 0, r, r * 0.16, S.f);
    ellipse(spin, 0, -r * 0.42, r * 0.9, r * 0.12, S.f);
    ellipse(spin, 0, r * 0.45, r * 0.88, r * 0.11, S.f);
    var clipId = "earth-clip";
    var defs = el("defs", null, g);
    var cp = el("clipPath", { id: clipId }, defs);
    el("circle", { cx: "0", cy: "0", r: n(r - 0.8) }, cp);
    var coast = group(spin, null, S.m);
    coast.setAttribute("clip-path", "url(#" + clipId + ")");
    path(coast, "M" + n(-r * 0.2) + " " + n(-r * 0.72) +
      "C" + n(r * 0.05) + " " + n(-r * 0.82) + " " + n(r * 0.32) + " " + n(-r * 0.5) + " " + n(r * 0.22) + " " + n(-r * 0.22) +
      "C" + n(r * 0.38) + " " + n(-r * 0.02) + " " + n(r * 0.16) + " " + n(r * 0.12) + " " + n(r * 0.02) + " " + n(r * 0.06) +
      "C" + n(r * 0.14) + " " + n(r * 0.2) + " " + n(-r * 0.02) + " " + n(r * 0.28) + " " + n(-r * 0.16) + " " + n(r * 0.22) +
      "C" + n(-r * 0.32) + " " + n(r * 0.38) + " " + n(-r * 0.5) + " " + n(r * 0.12) + " " + n(-r * 0.4) + " " + n(-r * 0.08) +
      "C" + n(-r * 0.55) + " " + n(-r * 0.28) + " " + n(-r * 0.38) + " " + n(-r * 0.58) + " " + n(-r * 0.2) + " " + n(-r * 0.72) + "Z", S.m);
    path(coast, "M" + n(-r * 0.02) + " " + n(r * 0.32) +
      "C" + n(r * 0.12) + " " + n(r * 0.4) + " " + n(r * 0.16) + " " + n(r * 0.62) + " " + n(r * 0.04) + " " + n(r * 0.78) +
      "C" + n(-r * 0.08) + " " + n(r * 0.66) + " " + n(-r * 0.16) + " " + n(r * 0.42) + " " + n(-r * 0.02) + " " + n(r * 0.32) + "Z", S.f);
    path(coast, "M" + n(r * 0.32) + " " + n(-r * 0.18) +
      "C" + n(r * 0.52) + " " + n(-r * 0.02) + " " + n(r * 0.48) + " " + n(r * 0.32) + " " + n(r * 0.28) + " " + n(r * 0.4) +
      "C" + n(r * 0.18) + " " + n(r * 0.16) + " " + n(r * 0.22) + " " + n(-r * 0.12) + " " + n(r * 0.32) + " " + n(-r * 0.18) + "Z", S.f);
    g.setAttribute("opacity", "0");
    g.setAttribute("transform", "translate(" + n(e.x) + " " + n(e.y) + ")");
    return g;
  }

  function satBody(parent, x, y, sc, S) {
    var bw = 11 * sc, bh = 4.2 * sc, wing = 15 * sc;
    var g = el("g", { transform: "translate(" + n(x) + " " + n(y) + ")" }, parent);
    rect(g, -bw / 2, -bh / 2, bw, bh, S.m);
    line(g, -bw / 2, 0, bw / 2, 0, S.f);
    var left = el("g", { class: "wing wing-l" }, g);
    rect(left, -bw / 2 - wing, -bh * 0.38, wing, bh * 0.76, S.m);
    line(left, -bw / 2 - wing * 0.66, -bh * 0.38, -bw / 2 - wing * 0.66, bh * 0.38, S.f);
    line(left, -bw / 2 - wing * 0.33, -bh * 0.38, -bw / 2 - wing * 0.33, bh * 0.38, S.f);
    var right = el("g", { class: "wing wing-r" }, g);
    rect(right, bw / 2, -bh * 0.38, wing, bh * 0.76, S.m);
    line(right, bw / 2 + wing * 0.33, -bh * 0.38, bw / 2 + wing * 0.33, bh * 0.38, S.f);
    line(right, bw / 2 + wing * 0.66, -bh * 0.38, bw / 2 + wing * 0.66, bh * 0.38, S.f);
    return g;
  }

  function drawSats(parent, m) {
    var S = ink(m);
    var g = el("g", { id: "sats" }, parent);
    var i;
    for (i = 0; i < 4; i++) {
      var s = satBody(g, 0, 0, m.mobile ? 0.7 : 1, S);
      s.setAttribute("id", "sat-" + i);
      s.setAttribute("opacity", "0");
    }
    var con = group(parent, "constellation", S.m);
    var e = m.earth;
    var spots = [
      [e.x - e.orbitRx * 0.15, e.y - e.orbitRy - (m.mobile ? 12 : 18)],
      [e.x + e.orbitRx * 0.45, e.y - e.r - (m.mobile ? 8 : 14)],
      [e.x - e.orbitRx * 0.7, e.y - e.r * 0.15]
    ];
    m.satSlots = [
      { x: e.x - e.orbitRx * 0.1, y: e.y + e.orbitRy + (m.mobile ? 12 : 20) },
      { x: e.x + e.orbitRx * 0.3, y: e.y + e.orbitRy * 0.1 },
      { x: e.x - e.orbitRx * 0.45, y: e.y - e.orbitRy * 0.45 },
      { x: e.x + e.orbitRx * 0.05, y: e.y - e.orbitRy - (m.mobile ? 6 : 10) }
    ];
    for (i = 0; i < spots.length; i++) satBody(con, spots[i][0], spots[i][1], m.mobile ? 0.55 : 0.75, S);
    return g;
  }

  function crownTipY(m) {
    var py = m.towerTop - Math.max(5, m.towerW * 0.1);
    var rail = Math.max(9, m.towerW * 0.2);
    var mast = m.mobile ? m.towerW * 1.35 : m.towerW * 1.85;
    return py - rail - mast;
  }

  function drawCloud(parent, m) {
    var g = group(parent, "pad-cloud", m.mobile ? 1.15 : 1.65);
    var cx = m.rocketCx;
    var ground = m.ground;
    var count = m.mobile ? 10 : 16;
    var i, side, reach, rise, x0, x1, puff, wisp;
    for (i = 0; i < count; i++) {
      side = i % 2 ? 1 : -1;
      reach = (m.mobile ? 14 : 24) + (i % 5) * (m.mobile ? 6 : 11);
      rise = (m.mobile ? 12 : 20) + (i % 4) * (m.mobile ? 5 : 9);
      x0 = cx + side * ((i % 4) * (m.mobile ? 3 : 5));
      x1 = cx + side * reach;
      puff = path(g, "M" + n(x0) + " " + n(ground - 1.5) +
        "Q" + n(x0 + side * reach * 0.45) + " " + n(ground - rise) +
        " " + n(x1) + " " + n(ground - 2), m.mobile ? 1.15 : 1.7);
      puff.setAttribute("class", "flame");
      puff.setAttribute("stroke-dasharray", (3.4 + i % 3) + " " + (1.6 + i % 2));
      wisp = path(g, "M" + n(x0 + side * 3) + " " + n(ground - 1.5) +
        "Q" + n(x0 + side * reach * 0.55) + " " + n(ground - rise * 1.05) +
        " " + n(x0 + side * reach * 0.95) + " " + n(ground - rise * 1.45), m.mobile ? 0.9 : 1.25);
      wisp.setAttribute("class", "flame");
      wisp.setAttribute("stroke-dasharray", "2.8 2.1");
    }
    g.setAttribute("opacity", "0");
    return g;
  }

  function drawLinks(parent, m) {
    var g = el("g", { id: "links", fill: "none", stroke: "currentColor", "stroke-width": m.mobile ? 0.95 : 1.05, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent);
    var e = m.earth;
    var from = { x: e.x, y: e.y - e.r - 6 };
    var dish = m.dish || { x: m.house.x + m.house.w, y: m.ground - 20 };
    var tip = crownTipY(m);
    var band = tip - (m.mobile ? 16 : 18);
    var clearL = m.towerX - m.towerW * 0.55;
    var clearR = m.towerX + m.towerW + m.towerDepth + m.towerW * 0.72;
    var jetMeet = m.jet.y + m.jet.h * 0.42;
    var underJet = m.jet.y + m.jet.h + (m.mobile ? 14 : 22);
    var aboveTower = Math.min(underJet, m.towerTop - (m.mobile ? 12 : 18));
    if (aboveTower < band + 28) aboveTower = band + 36;
    var home = path(g, "M" + n(from.x) + " " + n(from.y) +
      "L" + n(from.x) + " " + n(band) +
      "L" + n(clearR) + " " + n(band) +
      "L" + n(clearL) + " " + n(band) +
      "L" + n(clearL) + " " + n(aboveTower) +
      "L" + n(dish.x) + " " + n(aboveTower) +
      "L" + n(dish.x) + " " + n(dish.y));
    home.setAttribute("id", "link-home");
    if (!m.mobile) {
      var air = path(g, "M" + n(from.x + 16) + " " + n(from.y) +
        "L" + n(from.x + 16) + " " + n(band + 8) +
        "L" + n(clearL - 8) + " " + n(band + 8) +
        "L" + n(clearL - 8) + " " + n(jetMeet) +
        "L" + n(m.jet.x + m.jet.w) + " " + n(jetMeet));
      air.setAttribute("id", "link-jet");
    }
    g.setAttribute("opacity", "0");
    return g;
  }


  /* ---------- sky ---------- */

  var STARS = [
    [6.752, -16.72, -1.46], [5.242, 45.998, 0.03], [14.261, 19.182, 0.03],
    [4.598, 16.509, 0.08], [7.655, 5.225, 0.34], [5.919, 7.407, 0.42],
    [1.628, -57.237, 0.46], [14.845, -60.373, 0.61], [13.42, -11.161, 0.77],
    [7.576, 31.888, 0.08], [5.278, -8.202, 0.13], [6.399, -52.696, -0.74],
    [18.615, 38.783, 0.03], [20.691, 45.28, 1.25], [2.53, 89.264, 2.02],
    [0.139, 29.09, 2.06], [3.405, 49.861, 1.79], [5.438, -0.299, 1.64],
    [6.977, -28.972, 1.5], [7.755, 28.026, 1.14], [8.375, -59.51, 1.86],
    [10.14, 11.967, 1.35], [11.062, 61.751, 1.79], [12.443, -63.099, 1.25],
    [13.792, -47.288, 1.91], [16.49, -26.432, 1.06], [18.402, -34.384, 1.85],
    [19.846, 8.868, 0.76], [22.137, -46.961, 1.16], [22.961, -29.622, 1.16],
    [4.498, -17.822, 2.04], [5.603, -1.202, 1.69], [6.629, -43.432, 1.86],
    [12.519, -57.113, 1.33], [16.808, -34.293, 1.92], [4.952, 33.166, 1.65]
  ];

  function daysSinceJ2000(ms) {
    return (ms - Date.UTC(2000, 0, 1, 12, 0, 0)) / 86400000;
  }

  function lstDegrees(ms) {
    var d = daysSinceJ2000(ms);
    var gmst = (280.46061837 + 360.98564736629 * d) % 360;
    if (gmst < 0) gmst += 360;
    return (gmst + -91.18 + 360) % 360;
  }

  function altAz(raHours, decDeg, lst) {
    var ha = ((lst - raHours * 15) * Math.PI) / 180;
    var dec = (decDeg * Math.PI) / 180;
    var lat = (30.41 * Math.PI) / 180;
    var sinAlt = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha);
    var alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
    var az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(ha));
    return { alt: (alt * 180) / Math.PI, az: ((az * 180) / Math.PI + 360) % 360 };
  }

  function projectStar(alt, az, m) {
    if (alt < 6) return null;
    var rel = ((az - 180 + 540) % 360) - 180;
    if (Math.abs(rel) > 130) return null;
    return {
      x: m.w * 0.5 + (rel / 130) * (m.w * 0.46),
      y: m.ground - (Math.min(alt, 80) / 80) * (m.ground - 36) * 0.92
    };
  }

  function moonAge(ms) {
    var age = (daysSinceJ2000(ms) - 5.597661) % 29.530588853;
    if (age < 0) age += 29.530588853;
    return age / 29.530588853;
  }

  function drawSky(parent, m) {
    var g = el("g", { id: "sky" }, parent);
    var ms = Date.now();
    var lst = lstDegrees(ms);
    var boxes = [
      { x: 0, y: 0, w: m.mobile ? 200 : 460, h: m.mobile ? 86 : 96 },
      { x: m.w - (m.mobile ? 150 : 280), y: 0, w: m.mobile ? 150 : 280, h: 70 },
      { x: m.towerX - 8, y: m.towerTop - (m.mobile ? 50 : 90), w: m.towerW + m.towerDepth + 20, h: m.towerH + 100 },
      { x: m.rocketCx - m.rocketW, y: m.restShipY - m.shipH / 2 - 10, w: m.rocketW * 2.4, h: m.shipH + m.boostH + 30 },
      { x: m.house.x, y: m.ground - m.house.h, w: m.house.w + 20, h: m.house.h },
      { x: m.stadium.x, y: m.ground - m.stadium.h, w: m.stadium.w, h: m.stadium.h },
      { x: m.memorial.x, y: m.ground - m.memorial.h, w: m.memorial.w + 10, h: m.memorial.h },
      { x: m.jet.x - 6, y: m.jet.y - 6, w: m.jet.w + 12, h: m.jet.h + 28 },
      { x: m.moon.x - m.moon.r - 8, y: m.moon.y - m.moon.r - 8, w: m.moon.r * 2 + 16, h: m.moon.r * 2 + 16 }
    ];
    function blocked(x, y) {
      if (y > m.ground - 8 || x < 6 || x > m.w - 6 || y < 8) return true;
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i];
        if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true;
      }
      return false;
    }
    var i, star, pos, mag, rad;
    for (i = 0; i < STARS.length; i++) {
      star = STARS[i];
      pos = projectStar(altAz(star[0], star[1], lst).alt, altAz(star[0], star[1], lst).az, m);
      if (!pos || blocked(pos.x, pos.y)) continue;
      mag = star[2];
      rad = mag < 0.2 ? 1.7 : mag < 1.2 ? 1.25 : mag < 2 ? 0.95 : 0.7;
      el("circle", {
        cx: n(pos.x), cy: n(pos.y), r: n(rad),
        fill: INK, stroke: "none", opacity: mag < 1 ? "0.95" : "0.62"
      }, g);
    }
    var rng = 0x51ed;
    function rnd() {
      rng = (rng + 0x6d2b79f5) | 0;
      var t = Math.imul(rng ^ (rng >>> 15), 1 | rng);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var extra = m.mobile ? 28 : 48;
    for (i = 0; i < extra; i++) {
      var x = 10 + rnd() * (m.w - 20);
      var y = 16 + rnd() * (m.ground * 0.72);
      if (blocked(x, y)) continue;
      el("circle", {
        cx: n(x), cy: n(y), r: rnd() > 0.9 ? "1.15" : "0.6",
        fill: INK, stroke: "none", opacity: n(0.28 + rnd() * 0.35)
      }, g);
    }
    drawMoon(g, m, moonAge(ms));
    return g;
  }

  function drawMoon(g, m, phase) {
    var c = m.moon;
    var r = c.r;
    circ(el("g", { fill: "none", stroke: INK, "stroke-width": m.mobile ? 1 : 1.2 }, g), c.x, c.y, r);
    var limb = Math.cos(phase * Math.PI * 2);
    var rx = Math.max(0.8, Math.abs(limb) * r);
    var sweep = phase < 0.5 ? 1 : 0;
    path(el("g", { fill: "none", stroke: INK, "stroke-width": 0.8, opacity: "0.85" }, g),
      "M" + n(c.x) + " " + n(c.y - r) +
      "A" + n(rx) + " " + n(r) + " 0 0 " + sweep + " " + n(c.x) + " " + n(c.y + r));
    circ(el("g", { fill: "none", stroke: INK, "stroke-width": 0.6, opacity: "0.55" }, g), c.x - r * 0.25, c.y + r * 0.1, r * 0.16);
    circ(el("g", { fill: "none", stroke: INK, "stroke-width": 0.6, opacity: "0.45" }, g), c.x + r * 0.22, c.y - r * 0.18, r * 0.1);
  }

  function drawGround(parent, m) {
    var g = group(parent, "ground", m.mobile ? 1.15 : 1.35);
    line(g, 18, m.ground, m.w - 18, m.ground);
    return g;
  }

  function build(svg, mobile) {
    var m = mobile ? phone() : desk();
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute("viewBox", "0 0 " + m.w + " " + m.h);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    var defs = el("defs", null, svg);
    var clip = el("clipPath", { id: "arm-clip", clipPathUnits: "userSpaceOnUse" }, defs);
    el("rect", { x: n(m.towerX - m.towerW * 0.35), y: "-600", width: "2200", height: "3200" }, clip);
    var groundClip = el("clipPath", { id: "above-ground", clipPathUnits: "userSpaceOnUse" }, defs);
    el("rect", { x: "-500", y: "-900", width: "4200", height: n(m.ground + 900) }, groundClip);
    var root = el("g", { id: "plate" }, svg);
    drawSky(root, m);
    drawEarth(root, m);
    drawJet(root, m);
    drawGround(root, m);
    drawHouse(root, m);
    drawStadium(root, m);
    drawMemorial(root, m);
    drawBadges(root, m);
    var farHold = el("g", { id: "far-hold", "clip-path": "url(#arm-clip)" }, root);
    drawTower(root, m);
    drawOLM(root, m);
    drawQD(root, m);
    drawBooster(root, m);
    drawShip(root, m);
    drawHotstage(root, m);
    var nearHold = el("g", { id: "near-hold", "clip-path": "url(#arm-clip)" }, root);
    drawArms(farHold, nearHold, m);
    drawCatchPins(root, "pins-ship", m, m.shipH, m.pinShip);
    drawCatchPins(root, "pins-boost", m, m.boostH, m.pinBoost);
    drawComputer(root, m);
    drawSats(root, m);
    drawCloud(root, m);
    drawLinks(root, m);
    el("g", { id: "leaders", fill: "none", stroke: "currentColor", "stroke-width": "0.9", "stroke-linecap": "round", opacity: "0.75" }, root);
    var exhaust = el("g", { id: "exhaust", "clip-path": "url(#above-ground)" }, root);
    ["plume-ship", "plume-boost", "hotstage", "deluge", "steam", "pad-cloud"].forEach(function (id) {
      var node = svg.getElementById(id);
      if (node) exhaust.appendChild(node);
    });
    m.qdRest = parseFloat(svg.getElementById("qd").getAttribute("data-rest"));
    m.qdHinge = {
      x: parseFloat(svg.getElementById("qd").getAttribute("data-hx")),
      y: parseFloat(svg.getElementById("qd").getAttribute("data-hy"))
    };
    return m;
  }

  global.Ink = { build: build, desk: desk, phone: phone };
})(window);
