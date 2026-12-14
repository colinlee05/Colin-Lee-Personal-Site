/* Technical-ink plate. Every landmark, the tower, and the vehicle are drawn once.
   The mission only changes transforms and the opacity of effects. */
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
    var armThick = 28;
    var gapOpen = rocketW * 0.55 + armThick * 0.55 + 30;
    var gapClosed = rocketW * 0.5 + armThick * 0.42;
    var pinBoost = boostH * 0.105;
    var pinShip = shipH * 0.30;
    var catchBoostTop = towerTop + towerH * 0.06;
    var catchBoostY = catchBoostTop + boostH / 2;
    var carriageShip = towerTop + towerH * 0.16;
    var caughtShipY = carriageShip - shipH / 2 + pinShip;
    var boostTop = restBoostY - boostH / 2;
    if (caughtShipY + shipH / 2 > boostTop - 8) {
      caughtShipY = boostTop - 8 - shipH / 2;
      carriageShip = caughtShipY - shipH / 2 + pinShip;
    }
    return {
      mobile: false, w: W, h: H, ground: ground,
      towerX: towerX, towerW: towerW, towerH: towerH, towerTop: towerTop, towerDepth: 18, towerDy: 6,
      shipH: shipH, boostH: boostH, rocketW: rocketW, rocketCx: rocketCx,
      restBoostY: restBoostY, restShipY: restShipY,
      catchBoostY: catchBoostY, caughtShipY: caughtShipY, shipCatchCarriage: carriageShip,
      pinBoost: pinBoost, pinShip: pinShip,
      armThick: armThick, gapOpen: gapOpen, gapClosed: gapClosed,
      armAnchor: towerX + towerW,
      armLen: rocketCx + rocketW * 0.72 - (towerX + towerW),
      carriageRest: restBoostY - boostH * 0.28,
      house: { x: 18, w: 196, h: 132 },
      stadium: { x: 228, w: 348, h: 196 },
      memorial: { x: 590, w: 48, h: 248 },
      badges: { x: 648, y: ground - 86, w: 78, h: 82 },
      computer: { x: 1168, w: 156, h: 108 },
      jet: { x: 292, y: 102, w: 268, h: 86 },
      earth: { x: 1164, y: 176, r: 48, orbitRx: 82, orbitRy: 52 },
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
    var armThick = 15;
    var gapOpen = rocketW * 0.55 + armThick * 0.5 + 14;
    var gapClosed = rocketW * 0.48 + armThick * 0.4;
    var pinBoost = boostH * 0.105;
    var pinShip = shipH * 0.30;
    var catchBoostY = towerTop + 16 + boostH / 2;
    var carriageShip = towerTop + 14 + gapOpen + armThick * 0.5;
    var caughtShipY = carriageShip - shipH / 2 + pinShip;
    var boostTop = restBoostY - boostH / 2;
    if (caughtShipY + shipH / 2 > boostTop - 5) {
      caughtShipY = boostTop - 5 - shipH / 2;
      carriageShip = caughtShipY - shipH / 2 + pinShip;
    }
    return {
      mobile: true, w: W, h: H, ground: ground,
      towerX: towerX, towerW: towerW, towerH: towerH, towerTop: towerTop, towerDepth: 9, towerDy: 3,
      shipH: shipH, boostH: boostH, rocketW: rocketW, rocketCx: rocketCx,
      restBoostY: restBoostY, restShipY: restShipY,
      catchBoostY: catchBoostY, caughtShipY: caughtShipY, shipCatchCarriage: carriageShip,
      pinBoost: pinBoost, pinShip: pinShip,
      armThick: armThick, gapOpen: gapOpen, gapClosed: gapClosed,
      armAnchor: towerX + towerW,
      armLen: rocketCx + rocketW * 0.7 - (towerX + towerW),
      carriageRest: restBoostY - boostH * 0.26,
      house: { x: 2, w: 50, h: 44 },
      stadium: { x: 78, w: 74, h: 58 },
      memorial: { x: 54, w: 20, h: 78 },
      badges: { x: 0, y: 0, w: 0, h: 0 },
      computer: { x: 322, w: 60, h: 48 },
      jet: { x: 8, y: 88, w: 132, h: 44 },
      earth: { x: 248, y: 168, r: 32, orbitRx: 56, orbitRy: 36 },
      moon: { x: 348, y: 102, r: 10 },
      dish: null,
      dockY: ground + 78,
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

  function drawPlume(g, w, len, S) {
    var xs = [-0.42, -0.3, -0.18, -0.08, 0, 0.08, 0.18, 0.3, 0.42];
    var i, x, reach, bow;
    for (i = 0; i < xs.length; i++) {
      x = xs[i] * w;
      reach = len * (0.55 + (1 - Math.abs(xs[i]) * 1.6) * 0.5);
      bow = (1 - Math.abs(xs[i])) * w * 0.16;
      path(g, "M" + n(x) + " 0C" + n(x + bow) + " " + n(reach * 0.28) + " " + n(x * 0.35) + " " + n(reach * 0.7) + " " + n(x * 0.12) + " " + n(reach), S.f);
    }
    path(g, "M" + n(-w * 0.08) + " 0C" + n(-w * 0.02) + " " + n(len * 0.2) + " 0 " + n(len * 0.45) + " 0 " + n(len * 0.62), S.m);
    path(g, "M" + n(w * 0.08) + " 0C" + n(w * 0.02) + " " + n(len * 0.2) + " 0 " + n(len * 0.45) + " 0 " + n(len * 0.62), S.m);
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
    var far = group(g, null, S.m);
    far.setAttribute("opacity", "0.62");
    shipFlap(far, R, shoulder - h * 0.012, w, h, 1, 0.34, 0.045, 0.028, S.m);
    shipFlap(far, R, skirt - h * 0.16, w, h, 1, 0.48, 0.07, 0.05, S.m);
    poly(g, right.concat(left), S.o);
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
    shipFlap(g, -R, shoulder - h * 0.01, w, h, -1, 0.5, 0.05, 0.032, S.o);
    shipFlap(g, -R, skirt - h * 0.18, w, h, -1, 0.72, 0.085, 0.055, S.o);
    var lug = Math.max(2, w * 0.09);
    rect(g, -R - lug * 0.25, -h / 2 + m.pinShip - lug * 0.3, lug, lug * 0.62, S.m);
    rect(g, R - lug * 0.75, -h / 2 + m.pinShip - lug * 0.3, lug, lug * 0.62, S.m);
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
    drawPlume(plume, w * 0.85, h * 0.26, S);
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
    var far = group(g, null, S.m);
    far.setAttribute("opacity", "0.55");
    gridFin(far, R * 0.05, bodyTop + h * 0.012, w * 0.42, h * 0.055, S, m.mobile);
    rect(g, -R * 1.12, top, R * 2.24, ringH, S.o);
    var slots = m.mobile ? 6 : 9, i, sx;
    for (i = 0; i < slots; i++) {
      sx = -R * 0.9 + (R * 1.8) * i / (slots - 1);
      line(g, sx, top + 1.2, sx, top + ringH - 1.2, S.f);
    }
    rect(g, -R, bodyTop, w, skirt - bodyTop, S.o);
    var seams = m.mobile ? 8 : 13;
    for (i = 1; i < seams; i++) {
      var yy = bodyTop + (skirt - bodyTop) * i / seams;
      line(g, -R + 0.5, yy, R - 0.5, yy, S.f);
    }
    line(g, -R * 0.62, bodyTop + h * 0.08, -R * 0.62, skirt - 2, S.m);
    line(g, R * 0.62, bodyTop + h * 0.08, R * 0.62, skirt - 2, S.m);
    line(g, -R * 0.28, bodyTop + 2, -R * 0.28, skirt, S.f);
    gridFin(g, -R - w * 0.08, bodyTop + h * 0.008, w * 0.55, h * 0.062, S, m.mobile);
    gridFin(g, R - w * 0.02, bodyTop + h * 0.012, w * 0.46, h * 0.055, S, m.mobile);
    var lug = Math.max(2.2, w * 0.1);
    var pinY = top + m.pinBoost;
    rect(g, -R - lug * 0.2, pinY, lug, lug * 0.45, S.m);
    rect(g, R - lug * 0.8, pinY, lug, lug * 0.45, S.m);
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
    drawPlume(plume, w * 1.05, h * 0.22, S);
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
    arm(far, m.armLen * 0.97, m.armThick, -1, m, S);
    arm(near, m.armLen, m.armThick, 1, m, S);
    var collar = group(nearParent, "collar", S.o);
    collarPath(collar, m, S);
    return { far: far, near: near, collar: collar };
  }

  function arm(g, len, thick, side, m, S) {
    var tipT = thick * 0.58;
    var y0 = -thick / 2, y1 = thick / 2;
    var z0 = -tipT / 2, z1 = tipT / 2;
    path(g, "M0 " + n(y0) + "L" + n(len) + " " + n(z0) + "L" + n(len) + " " + n(z1) + "L0 " + n(y1) + "Z", S.o);
    path(g, "M" + n(thick * 0.35) + " " + n(y0 + thick * 0.16) +
      "L" + n(len - tipT * 0.35) + " " + n(z0 + tipT * 0.2) +
      "L" + n(len - tipT * 0.35) + " " + n(z1 - tipT * 0.2) +
      "L" + n(thick * 0.35) + " " + n(y1 - thick * 0.16) + "Z", S.f);
    var bays = m.mobile ? 3 : 5, i;
    for (i = 0; i < bays; i++) {
      var x0 = len * i / bays;
      var x1 = len * (i + 1) / bays;
      var a0 = y0 + (z0 - y0) * (i / bays);
      var a1 = y0 + (z0 - y0) * ((i + 1) / bays);
      var b0 = y1 + (z1 - y1) * (i / bays);
      var b1 = y1 + (z1 - y1) * ((i + 1) / bays);
      if (i % 2 === 0) line(g, x0, a0, x1, b1, S.f);
      else line(g, x0, b0, x1, a1, S.f);
    }
    var inner0 = side > 0 ? y0 : y1;
    var inner1 = side > 0 ? z0 : z1;
    var dir = side > 0 ? -1 : 1;
    line(g, len * 0.42, inner0 + (inner1 - inner0) * 0.42, len - 2, inner1, S.m);
    var teeth = m.mobile ? 3 : 5;
    var tooth = Math.max(2.4, thick * 0.22);
    for (i = 0; i < teeth; i++) {
      var u = 0.55 + 0.38 * i / Math.max(1, teeth - 1);
      var tx = len * u;
      var ty = inner0 + (inner1 - inner0) * u;
      line(g, tx, ty, tx, ty + dir * tooth, S.m);
    }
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
    for (i = 0; i < legs.length; i++) {
      t = legs[i];
      x1 = cx + t * rx * 0.92;
      x2 = cx + t * rx * (m.mobile ? 1.08 : 1.16);
      line(g, x1, deck + ry * 0.2, x2, ground, S.o);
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
    var plateW = rx * 1.7;
    var plateTop = deck + (ground - deck) * 0.42;
    var plateH = m.mobile ? 8 : 12;
    rect(g, cx - plateW / 2, plateTop, plateW, plateH, S.o);
    var channels = m.mobile ? 4 : 7;
    for (i = 1; i < channels; i++) {
      var cy = plateTop + plateH * i / channels;
      line(g, cx - plateW / 2 + 2, cy, cx + plateW / 2 - 2, cy, S.f);
    }
    var manX = cx - plateW / 2 - m.rocketW * 0.35;
    line(g, manX, ground, manX, plateTop + plateH * 0.5, S.m);
    line(g, manX - (m.mobile ? 8 : 16), ground, manX, ground, S.m);
    line(g, manX, plateTop + plateH * 0.5, cx - plateW / 2, plateTop + plateH * 0.5, S.m);
    var drops = m.mobile ? 2 : 3;
    for (i = 0; i < drops; i++) {
      var dx = cx - plateW * 0.28 + plateW * 0.22 * i;
      line(g, dx, plateTop, dx, deck + ry * 0.4, S.f);
    }
    var spray = group(g, "deluge", S.f);
    var jets = m.mobile ? 7 : 11;
    for (i = 0; i < jets; i++) {
      var sx = cx - plateW * 0.42 + plateW * 0.84 * i / (jets - 1);
      var spread = (i / (jets - 1) - 0.5) * (m.mobile ? 10 : 18);
      line(spray, sx, plateTop + plateH, sx + spread, ground + (m.mobile ? 6 : 10), S.f);
      line(spray, sx, plateTop + plateH, sx + spread * 0.4, ground + 4, S.f);
    }
    spray.setAttribute("opacity", "0");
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
    var eave = h * 0.3;
    var g2 = h * 0.46;
    var g1 = h * 0.68;
    var pier = h * 0.88;
    var piers = [0.08, 0.28, 0.5, 0.72, 0.9];
    for (i = 0; i < piers.length; i++) {
      rect(g, w * piers[i], pier, Math.max(1.5, w * 0.028), h - pier, S.m);
      if (i < piers.length - 1 && !m.mobile) {
        var ax = w * piers[i] + w * 0.03;
        var aw = w * (piers[i + 1] - piers[i]) - w * 0.04;
        path(g, "M" + n(ax) + " " + n(h - 0.4) + "L" + n(ax) + " " + n(pier + (h - pier) * 0.45) +
          "Q" + n(ax + aw / 2) + " " + n(pier + 1) + " " + n(ax + aw) + " " + n(pier + (h - pier) * 0.45) +
          "L" + n(ax + aw) + " " + n(h - 0.4), S.f);
      }
    }
    rect(g, w * 0.1, g1, w * 0.7, pier - g1, S.m);
    var doorW = w * 0.11, doorH = (pier - g1) * 0.82;
    rect(g, w * 0.38, pier - doorH, doorW, doorH, S.m);
    path(g, "M" + n(w * 0.38) + " " + n(pier - doorH) +
      "Q" + n(w * 0.38 + doorW / 2) + " " + n(pier - doorH - doorH * 0.18) + " " + n(w * 0.38 + doorW) + " " + n(pier - doorH), S.f);
    shutter(g, w * 0.16, g1 + (pier - g1) * 0.16, w * 0.13, (pier - g1) * 0.5, S);
    shutter(g, w * 0.56, g1 + (pier - g1) * 0.16, w * 0.13, (pier - g1) * 0.5, S);
    var cols = m.mobile ? [0.1, 0.38, 0.66] : [0.1, 0.26, 0.42, 0.58, 0.74];
    for (i = 0; i < cols.length; i++) line(g, w * cols[i], g2, w * cols[i], h - 0.6, S.o);
    line(g, w * 0.06, g2, w * 0.86, g2, S.m);
    line(g, w * 0.06, g2 + Math.max(2, h * 0.025), w * 0.86, g2 + Math.max(2, h * 0.025), S.f);
    line(g, w * 0.06, g1, w * 0.86, g1, S.m);
    if (!m.mobile) {
      for (i = 0; i < 5; i++) {
        var bx = w * (0.14 + i * 0.14);
        line(g, bx, eave, bx - w * 0.03, g2, S.f);
      }
    }
    shutter(g, w * 0.16, g2 + h * 0.05, w * 0.12, h * 0.11, S);
    shutter(g, w * 0.36, g2 + h * 0.05, w * 0.12, h * 0.11, S);
    if (!m.mobile) shutter(g, w * 0.56, g2 + h * 0.05, w * 0.12, h * 0.11, S);
    path(g, "M" + n(w * 0.02) + " " + n(eave) +
      "L" + n(w * 0.16) + " " + n(h * 0.08) +
      "L" + n(w * 0.62) + " " + n(h * 0.08) +
      "L" + n(w * 0.86) + " " + n(eave) +
      "L" + n(w * 0.78) + " " + n(eave) +
      "L" + n(w * 0.58) + " " + n(h * 0.14) +
      "L" + n(w * 0.2) + " " + n(h * 0.14) +
      "L" + n(w * 0.1) + " " + n(eave) + "Z", S.o);
    line(g, w * 0.16, h * 0.08, w * 0.62, h * 0.08, S.f);
    var dish = group(g, "dish", S.m);
    var dx = w * 0.9;
    var pole = m.mobile ? 18 : 36;
    line(dish, dx, h, dx, h - pole, S.o);
    line(dish, dx - (m.mobile ? 4 : 7), h, dx, h - pole * 0.35, S.f);
    var face = el("g", { transform: "translate(" + n(dx + (m.mobile ? 7 : 16)) + " " + n(h - pole - (m.mobile ? 2 : 4)) + ") rotate(-52)" }, dish);
    rect(face, m.mobile ? -8 : -16, m.mobile ? -4.5 : -8, m.mobile ? 16 : 32, m.mobile ? 9 : 16, S.o);
    line(face, m.mobile ? -8 : -16, 0, m.mobile ? 8 : 16, 0, S.f);
    m.dish = { x: b.x + dx + (m.mobile ? 8 : 18), y: m.ground - b.h + h - pole };
    return g;
  }

  function drawStadium(parent, m) {
    var S = ink(m);
    var b = m.stadium;
    var g = group(parent, "stadium", S.o);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(m.ground - b.h) + ")");
    var w = b.w, h = b.h;
    var cx = w * 0.5, cy = h * 0.72, rx = w * 0.46, ry = h * 0.2;
    var clipId = "bowl-clip";
    var defs = el("defs", null, g);
    var cp = el("clipPath", { id: clipId }, defs);
    el("ellipse", { cx: n(cx), cy: n(cy), rx: n(rx - 1), ry: n(ry - 0.6) }, cp);
    ellipse(g, cx, cy, rx, ry, S.o);
    var seats = group(g, null, S.f);
    seats.setAttribute("clip-path", "url(#" + clipId + ")");
    var rings = m.mobile ? 3 : 6, i;
    for (i = 1; i <= rings; i++) {
      var k = 0.9 - i * (0.5 / (rings + 1));
      ellipse(seats, cx, cy + ry * 0.02, rx * k, ry * (k * 0.92), S.f);
    }
    ellipse(g, cx, cy + ry * 0.04, rx * 0.34, ry * 0.32, S.m);
    line(g, cx - rx * 0.22, cy + ry * 0.04, cx + rx * 0.22, cy + ry * 0.04, S.f);
    var westX = cx - rx * 0.72, westW = rx * 1.15, westTop = cy - ry * 0.15 - h * 0.22;
    rect(g, westX, westTop, westW, cy - westTop, S.o);
    line(g, westX - w * 0.02, westTop, westX + westW + w * 0.02, westTop, S.o);
    if (!m.mobile) {
      for (i = 0; i < 6; i++) rect(g, westX + westW * (0.08 + i * 0.14), westTop + h * 0.05, westW * 0.09, h * 0.07, S.f);
    } else {
      line(g, westX + 3, westTop + h * 0.08, westX + westW - 3, westTop + h * 0.08, S.f);
    }
    var eastX = cx - rx * 0.2, eastW = rx * 0.95, eastTop = cy - ry * 1.15 - h * 0.12;
    rect(g, eastX, eastTop, eastW, (cy - ry * 0.85) - eastTop, S.m);
    line(g, eastX - 2, eastTop, eastX + eastW + 2, eastTop, S.m);
    var southX = cx - rx * 0.95, southW = rx * 0.42;
    rect(g, southX, cy - ry * 0.2, southW, ry * 0.85, S.m);
    line(g, southX - 2, cy - ry * 0.35, southX + southW, cy - ry * 0.35, S.f);
    lampBank(g, cx - rx * 0.92, h * 0.04, cy - ry * 0.2, S, m);
    lampBank(g, cx + rx * 0.9, h * 0.06, cy - ry * 0.35, S, m);
    if (!m.mobile) {
      lampBank(g, cx - rx * 0.15, h * 0.02, westTop, S, m);
      lampBank(g, cx + rx * 0.55, eastTop - h * 0.02, eastTop, S, m);
    }
    line(g, cx - rx, cy, cx - rx * 0.15, h, S.f);
    line(g, cx + rx, cy, cx + rx * 0.2, h, S.f);
    return g;
  }

  function lampBank(g, x, top, foot, S, m) {
    line(g, x, foot, x, top, S.m);
    var arm = m.mobile ? 6 : 11;
    rect(g, x - arm, top, arm * 2, m.mobile ? 4 : 6, S.m);
    line(g, x - arm, top + (m.mobile ? 2 : 3), x + arm, top + (m.mobile ? 2 : 3), S.f);
    var dots = m.mobile ? 3 : 5, i;
    for (i = 0; i < dots; i++) circ(g, x - arm + (arm * 2) * (i + 0.5) / dots, top + (m.mobile ? 2 : 3), m.mobile ? 0.7 : 1, S.f);
  }

  function drawMemorial(parent, m) {
    var S = ink(m);
    var b = m.memorial;
    var g = group(parent, "memorial", S.o);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(m.ground - b.h) + ")");
    var w = b.w, h = b.h;
    var shaftL = w * 0.24, shaftR = w * 0.76;
    var roofBase = h * 0.16;
    var belfryBot = h * 0.32;
    var clockY = h * 0.42;
    var clockR = w * 0.2;
    var portico = h * 0.86;
    path(g, "M" + n(w * 0.5) + " " + n(h * 0.012) + "L" + n(w * 0.06) + " " + n(roofBase) + "L" + n(w * 0.94) + " " + n(roofBase) + "Z", S.o);
    line(g, w * 0.5, h * 0.012, w * 0.5, 0, S.m);
    line(g, w * 0.14, roofBase, w * 0.86, roofBase, S.f);
    line(g, shaftL, roofBase, shaftL, h, S.o);
    line(g, shaftR, roofBase, shaftR, h, S.o);
    if (!m.mobile) {
      line(g, shaftR, roofBase, w * 0.98, roofBase + h * 0.012, S.m);
      line(g, w * 0.98, roofBase + h * 0.012, w * 0.98, h, S.m);
      line(g, shaftR, h, w * 0.98, h, S.f);
    }
    arch(g, shaftL + w * 0.05, roofBase + h * 0.012, belfryBot, (shaftR - shaftL) * 0.4, S.m);
    arch(g, shaftL + (shaftR - shaftL) * 0.5, roofBase + h * 0.012, belfryBot, (shaftR - shaftL) * 0.4, S.m);
    circ(g, w * 0.5, clockY, clockR, S.o);
    var k, a;
    for (k = 0; k < 12; k++) {
      a = (k / 12) * Math.PI * 2 - Math.PI / 2;
      var inner = clockR * (k % 3 === 0 ? 0.62 : 0.78);
      line(g, w * 0.5 + Math.cos(a) * inner, clockY + Math.sin(a) * inner, w * 0.5 + Math.cos(a) * clockR * 0.92, clockY + Math.sin(a) * clockR * 0.92, S.f);
    }
    line(g, w * 0.5, clockY, w * 0.5 + clockR * 0.42, clockY - clockR * 0.5, S.m);
    line(g, w * 0.5, clockY, w * 0.5 - clockR * 0.12, clockY + clockR * 0.62, S.m);
    var step = m.mobile ? 5 : 6.5;
    var y;
    for (y = belfryBot + 4; y < portico - 2; y += step) {
      if (Math.abs(y - clockY) < clockR + 2) continue;
      line(g, shaftL + 1.5, y, shaftR - 1.5, y, S.f);
    }
    rect(g, w * 0.04, portico, w * 0.92, h * 0.045, S.m);
    var cols = m.mobile ? 2 : 3;
    for (k = 0; k <= cols; k++) {
      var cx = w * (0.14 + 0.72 * k / cols);
      line(g, cx, portico + h * 0.045, cx, h, S.m);
    }
    rect(g, w * 0.4, portico + h * 0.02, w * 0.2, h - portico - h * 0.02, S.f);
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
    var mer = [-0.72, -0.38, 0, 0.38, 0.72];
    var i;
    for (i = 0; i < mer.length; i++) ellipse(g, 0, 0, Math.abs(mer[i]) * r || r * 0.04, r, S.f);
    ellipse(g, 0, 0, r, r * 0.16, S.f);
    ellipse(g, 0, -r * 0.42, r * 0.9, r * 0.12, S.f);
    ellipse(g, 0, r * 0.45, r * 0.88, r * 0.11, S.f);
    var clipId = "earth-clip";
    var defs = el("defs", null, g);
    var cp = el("clipPath", { id: clipId }, defs);
    el("circle", { cx: "0", cy: "0", r: n(r - 0.8) }, cp);
    var coast = group(g, null, S.m);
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

  function drawLinks(parent, m) {
    var g = el("g", { id: "links", fill: "none", stroke: "currentColor", "stroke-width": m.mobile ? 0.8 : 0.95, "stroke-linecap": "round" }, parent);
    var e = m.earth;
    var from = { x: e.x - e.r * 0.15, y: e.y - e.r * 0.1 };
    var dish = m.dish || { x: m.house.x + m.house.w, y: m.ground - 20 };
    var jet = m.jetAnchor || { x: m.jet.x + m.jet.w * 0.5, y: m.jet.y + m.jet.h };
    var sky = m.mobile ? 72 : 52;
    var a = path(g, "M" + n(from.x) + " " + n(from.y) + "C" + n(from.x) + " " + n(sky) + " " + n(dish.x) + " " + n(sky) + " " + n(dish.x) + " " + n(dish.y));
    var b = path(g, "M" + n(from.x + 4) + " " + n(from.y - 3) + "C" + n(from.x) + " " + n(sky + 14) + " " + n(jet.x) + " " + n(sky + 14) + " " + n(jet.x) + " " + n(jet.y));
    a.setAttribute("id", "link-home");
    b.setAttribute("id", "link-jet");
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
    var root = el("g", { id: "plate" }, svg);
    drawSky(root, m);
    drawEarth(root, m);
    drawJet(root, m);
    drawGround(root, m);
    drawHouse(root, m);
    drawStadium(root, m);
    drawMemorial(root, m);
    drawBadges(root, m);
    var farHold = el("g", { id: "far-hold" }, root);
    drawTower(root, m);
    drawOLM(root, m);
    drawQD(root, m);
    drawBooster(root, m);
    drawShip(root, m);
    var nearHold = el("g", { id: "near-hold" }, root);
    drawArms(farHold, nearHold, m);
    drawComputer(root, m);
    drawSats(root, m);
    drawLinks(root, m);
    el("g", { id: "leaders", fill: "none", stroke: "currentColor", "stroke-width": "0.9", "stroke-linecap": "round", opacity: "0.75" }, root);
    m.qdRest = parseFloat(svg.getElementById("qd").getAttribute("data-rest"));
    m.qdHinge = {
      x: parseFloat(svg.getElementById("qd").getAttribute("data-hx")),
      y: parseFloat(svg.getElementById("qd").getAttribute("data-hy"))
    };
    return m;
  }

  global.Ink = { build: build, desk: desk, phone: phone };
})(window);
