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
    var W = 1440, H = 900, ground = 798;
    var towerW = 70, towerH = 598, towerX = 804;
    var towerTop = ground - towerH;
    var shipH = 226, boostH = 308, rocketW = 50;
    var rocketCx = towerX + towerW + 118;
    var bellBottom = ground - 50;
    var restBoostY = bellBottom - boostH / 2;
    var restShipY = restBoostY - boostH / 2 - shipH / 2;
    var armThick = 32;
    var gapOpen = rocketW * 0.5 + armThick * 0.5 + 36;
    var gapClosed = rocketW * 0.5 + armThick * 0.5 - 0.5;
    var pinBoost = boostH * 0.16;
    var pinShip = shipH * 0.34;
    var catchBoostTop = towerTop + 36;
    var catchBoostY = catchBoostTop + boostH / 2;
    var carriageShip = towerTop + 28 + gapOpen + armThick * 0.5;
    var caughtShipY = carriageShip - shipH / 2 + pinShip;
    var boostTop = restBoostY - boostH / 2;
    if (caughtShipY + shipH / 2 > boostTop - 10) {
      caughtShipY = boostTop - 10 - shipH / 2;
      carriageShip = caughtShipY - shipH / 2 + pinShip;
    }
    return {
      mobile: false, w: W, h: H, ground: ground,
      towerX: towerX, towerW: towerW, towerH: towerH, towerTop: towerTop, towerDepth: 16, towerDy: 5,
      shipH: shipH, boostH: boostH, rocketW: rocketW, rocketCx: rocketCx,
      restBoostY: restBoostY, restShipY: restShipY,
      catchBoostY: catchBoostY, caughtShipY: caughtShipY, shipCatchCarriage: carriageShip,
      pinBoost: pinBoost, pinShip: pinShip,
      armThick: armThick, gapOpen: gapOpen, gapClosed: gapClosed,
      armAnchor: towerX + towerW,
      armLen: rocketCx + rocketW * 0.85 - (towerX + towerW),
      carriageRest: restBoostY - boostH / 2 + boostH * 0.22,
      house: { x: 28, w: 200, h: 124 },
      stadium: { x: 258, w: 292, h: 150 },
      memorial: { x: 576, w: 74, h: 210 },
      badges: { x: 668, y: ground - 62, w: 116, h: 54 },
      computer: { x: 1204, w: 148, h: 102 },
      jet: { x: 196, y: 112, w: 236, h: 78 },
      earth: { x: 1110, y: 250, r: 58, orbitRx: 100, orbitRy: 64 },
      moon: { x: 1268, y: 132, r: 18 },
      dish: null,
      dockY: null,
      footerY: ground + 18
    };
  }

  function phone() {
    var W = 390, H = 844, ground = 632;
    var towerW = 30, towerH = 392, towerX = 164;
    var towerTop = ground - towerH;
    var shipH = 150, boostH = 204, rocketW = 34;
    var rocketCx = towerX + towerW + 62;
    var bellBottom = ground - 46;
    var restBoostY = bellBottom - boostH / 2;
    var restShipY = restBoostY - boostH / 2 - shipH / 2;
    var armThick = 16;
    var gapOpen = rocketW * 0.5 + armThick * 0.5 + 18;
    var gapClosed = rocketW * 0.5 + armThick * 0.5 - 0.4;
    var pinBoost = boostH * 0.16;
    var pinShip = shipH * 0.34;
    var catchBoostY = towerTop + 22 + boostH / 2;
    var carriageShip = towerTop + 18 + gapOpen + armThick * 0.5;
    var caughtShipY = carriageShip - shipH / 2 + pinShip;
    var boostTop = restBoostY - boostH / 2;
    if (caughtShipY + shipH / 2 > boostTop - 6) {
      caughtShipY = boostTop - 6 - shipH / 2;
      carriageShip = caughtShipY - shipH / 2 + pinShip;
    }
    return {
      mobile: true, w: W, h: H, ground: ground,
      towerX: towerX, towerW: towerW, towerH: towerH, towerTop: towerTop, towerDepth: 8, towerDy: 3,
      shipH: shipH, boostH: boostH, rocketW: rocketW, rocketCx: rocketCx,
      restBoostY: restBoostY, restShipY: restShipY,
      catchBoostY: catchBoostY, caughtShipY: caughtShipY, shipCatchCarriage: carriageShip,
      pinBoost: pinBoost, pinShip: pinShip,
      armThick: armThick, gapOpen: gapOpen, gapClosed: gapClosed,
      armAnchor: towerX + towerW,
      armLen: rocketCx + rocketW * 0.9 - (towerX + towerW),
      carriageRest: restBoostY - boostH / 2 + boostH * 0.2,
      house: { x: 2, w: 46, h: 40 },
      stadium: { x: 78, w: 70, h: 46 },
      memorial: { x: 52, w: 22, h: 62 },
      badges: { x: 6, y: ground - 112, w: 86, h: 26 },
      computer: { x: 324, w: 60, h: 48 },
      jet: { x: 10, y: 92, w: 128, h: 42 },
      earth: { x: 214, y: 176, r: 36, orbitRx: 64, orbitRy: 40 },
      moon: { x: 336, y: 108, r: 11 },
      dish: null,
      dockY: ground + 78,
      footerY: ground + 10
    };
  }

  /* ---------- vehicle ---------- */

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

  function drawShip(parent, m) {
    var w = m.rocketW, h = m.shipH;
    var R = w / 2;
    var g = group(parent, "ship", m.mobile ? 1.2 : 1.45);
    var noseL = h * 0.33;
    var tip = -h / 2;
    var side = ogiveSide(noseL, R, 18);
    var skirt = h / 2 - h * 0.055;
    var right = side.map(function (p) { return [p[0], tip + p[1]]; });
    right.push([R * 0.96, skirt]);
    right.push([R * 0.9, h / 2 - h * 0.012]);
    var left = right.map(function (p) { return [-p[0], p[1]]; }).reverse();
    var pts = right.concat(left);
    var far = group(g, null, m.mobile ? 0.9 : 1.05);
    far.setAttribute("opacity", "0.85");
    flap(far, R, tip + noseL, w, h, 1, 0.72);
    flap(far, R, h * 0.16, w, h, 1, 0.78);
    poly(g, pts);
    line(g, -R, tip + noseL, R, tip + noseL);
    line(g, -R * 0.96, skirt, R * 0.96, skirt);
    var tiles = group(g, null, m.mobile ? 0.6 : 0.7);
    tiles.setAttribute("opacity", "0.7");
    var i, y;
    for (i = 1; i <= 5; i++) {
      y = tip + noseL + (skirt - (tip + noseL)) * i / 6;
      line(tiles, -R + 1.2, y, -0.8, y);
    }
    line(g, R * 0.42, tip + noseL + 4, R * 0.42, skirt - 2, m.mobile ? 0.7 : 0.8);
    flap(g, -R, tip + noseL, w, h, -1, 1);
    flap(g, -R, h * 0.16, w, h, -1, 1.15);
    circ(g, -R, tip + noseL + h * 0.045, Math.max(1.1, w * 0.035));
    circ(g, -R, h * 0.16 + h * 0.07, Math.max(1.1, w * 0.035));
    bells(g, R, h / 2 - h * 0.07, h * 0.07, false);
    var lug = Math.max(2.2, w * 0.07);
    rect(g, -R - lug * 0.2, -h / 2 + m.pinShip - lug * 0.35, lug, lug * 0.7);
    rect(g, R - lug * 0.8, -h / 2 + m.pinShip - lug * 0.35, lug, lug * 0.7);
    var door = group(g, "door", m.mobile ? 1 : 1.15);
    var dx = R * 0.15, dy = h * 0.02;
    rect(door, 0, 0, w * 0.22, h * 0.07);
    door.setAttribute("data-hx", "0");
    door.setAttribute("data-hy", "0");
    door.setAttribute("data-x", n(dx));
    door.setAttribute("data-y", n(dy));
    var plume = group(g, "plume-ship", m.mobile ? 0.9 : 1);
    drawPlume(plume, w * 0.7, h * 0.22);
    plume.setAttribute("opacity", "0");
    plume.setAttribute("data-y", n(h / 2));
    return g;
  }

  function flap(g, rootX, y, w, h, side, scale) {
    var reach = w * 0.62 * scale;
    var drop = h * 0.085 * scale;
    var back = h * 0.055 * scale;
    poly(g, [
      [rootX, y],
      [rootX + side * reach, y + drop * 0.35],
      [rootX + side * reach * 0.82, y + drop + back],
      [rootX, y + back * 1.15]
    ]);
  }

  function bells(g, R, yTop, len, many) {
    var count = many ? 7 : 3;
    var i, x, rw, rh, throat, rim;
    for (i = 0; i < count; i++) {
      x = -R + (count === 1 ? R : (2 * R) * i / (count - 1));
      rw = many ? R * 0.16 : (i === 1 ? R * 0.22 : R * 0.34);
      rh = many ? len * 0.85 : (i === 1 ? len * 0.72 : len);
      throat = yTop + (many ? 0 : (i === 1 ? len * 0.22 : 0));
      rim = throat + rh;
      path(g, "M" + n(x - rw * 0.35) + " " + n(throat) +
        "Q" + n(x - rw) + " " + n(throat + rh * 0.55) + " " + n(x - rw) + " " + n(rim) +
        "L" + n(x + rw) + " " + n(rim) +
        "Q" + n(x + rw) + " " + n(throat + rh * 0.55) + " " + n(x + rw * 0.35) + " " + n(throat));
      ellipse(g, x, rim, rw, Math.max(0.8, rw * 0.28));
    }
  }

  function drawPlume(g, w, len) {
    var xs = [-0.34, -0.17, 0, 0.17, 0.34];
    var i, x, bend;
    for (i = 0; i < xs.length; i++) {
      x = xs[i] * w;
      bend = (1 - Math.abs(xs[i])) * w * 0.22;
      path(g, "M" + n(x) + " 0C" + n(x + bend) + " " + n(len * 0.35) + " " + n(x * 0.45) + " " + n(len * 0.7) + " " + n(x * 0.2) + " " + n(len));
    }
  }

  function drawBooster(parent, m) {
    var w = m.rocketW, h = m.boostH;
    var R = w / 2;
    var g = group(parent, "booster", m.mobile ? 1.2 : 1.45);
    var ringH = Math.max(7, h * 0.045);
    var top = -h / 2;
    var bodyTop = top + ringH;
    var skirt = h / 2 - h * 0.09;
    var far = group(g, null, m.mobile ? 0.85 : 1);
    far.setAttribute("opacity", "0.8");
    gridFin(far, R * 0.15, bodyTop + 2, w * 0.55, h * 0.07);
    rect(g, -R * 1.08, top, R * 2.16, ringH);
    var slots = 5, i;
    for (i = 0; i < slots; i++) {
      var sx = -R * 0.75 + (R * 1.5) * i / (slots - 1);
      line(g, sx, top + 1.4, sx, top + ringH - 1.4, m.mobile ? 0.7 : 0.8);
    }
    rect(g, -R, bodyTop, w, skirt - bodyTop);
    line(g, -R, bodyTop + h * 0.11, R, bodyTop + h * 0.11, m.mobile ? 0.7 : 0.85);
    line(g, -R, skirt, R, skirt, m.mobile ? 0.7 : 0.85);
    line(g, -R * 0.45, bodyTop + 3, -R * 0.45, skirt - 2, m.mobile ? 0.65 : 0.75);
    gridFin(g, -R - w * 0.02, bodyTop + 2, w * 0.62, h * 0.075);
    var lug = Math.max(2, w * 0.08);
    rect(g, -R - lug * 0.15, top + m.pinBoost - lug * 0.2, lug, lug * 0.55);
    rect(g, R - lug * 0.85, top + m.pinBoost - lug * 0.2, lug, lug * 0.55);
    bells(g, R * 0.92, skirt, h * 0.085, true);
    var plume = group(g, "plume-boost", m.mobile ? 0.9 : 1);
    drawPlume(plume, w * 0.95, h * 0.2);
    plume.setAttribute("opacity", "0");
    plume.setAttribute("data-y", n(h / 2 - h * 0.01));
    return g;
  }

  function gridFin(g, x, y, fw, fh) {
    rect(g, x, y, fw, fh);
    var inset = Math.max(1.2, fw * 0.12);
    line(g, x + inset, y + fh * 0.33, x + fw - inset, y + fh * 0.33);
    line(g, x + inset, y + fh * 0.66, x + fw - inset, y + fh * 0.66);
    line(g, x + fw * 0.5, y + inset * 0.4, x + fw * 0.5, y + fh - inset * 0.4);
  }

  /* ---------- tower, arms, mount ---------- */

  function drawTower(parent, m) {
    var x = m.towerX, y = m.towerTop, w = m.towerW, h = m.towerH;
    var dx = m.towerDepth, dy = m.towerDy;
    var sw = m.mobile ? 1.05 : 1.25;
    var g = group(parent, "tower", sw);
    var bays = m.mobile ? 7 : 8;
    var bayH = h / bays;
    var i, yy;
    line(g, x, y, x, y + h);
    line(g, x + w, y, x + w, y + h);
    line(g, x + dx, y + dy, x + dx, y + h + dy);
    line(g, x + w + dx, y + dy, x + w + dx, y + h + dy);
    for (i = 0; i <= bays; i++) {
      yy = y + i * bayH;
      line(g, x, yy, x + w, yy);
      line(g, x + dx, yy + dy, x + w + dx, yy + dy);
      line(g, x + w, yy, x + w + dx, yy + dy);
      line(g, x, yy, x + dx, yy + dy);
      if (i === bays) continue;
      if (i % 2 === 0) line(g, x, yy, x + w, yy + bayH);
      else line(g, x + w, yy, x, yy + bayH);
      if (i % 2 === 0) line(g, x + w, yy, x + w + dx, yy + dy + bayH);
      else line(g, x + w + dx, yy + dy, x + w, yy + bayH);
    }
    var foot = Math.max(6, w * 0.16);
    line(g, x - foot, y + h, x + w + dx + foot, y + h + dy);
    line(g, x - foot, y + h, x - foot + dx * 0.3, y + h + 5);
    line(g, x + w + dx + foot, y + h + dy, x + w + dx + foot - dx * 0.2, y + h + dy + 5);
    crown(g, x, y, w, dx, dy, m);
    return g;
  }

  function crown(g, x, y, w, dx, dy, m) {
    var over = Math.max(6, w * 0.18);
    var py = y - Math.max(4, w * 0.08);
    var x0 = x - over, x1 = x + w + over;
    line(g, x0, py, x1, py);
    line(g, x0 + dx, py + dy, x1 + dx, py + dy);
    line(g, x0, py, x0 + dx, py + dy);
    line(g, x1, py, x1 + dx, py + dy);
    var rail = Math.max(8, w * 0.16);
    line(g, x0 + 2, py - rail, x1 - 2, py - rail);
    var posts = 4, i;
    for (i = 0; i <= posts; i++) {
      var px = x0 + 2 + (x1 - x0 - 4) * i / posts;
      line(g, px, py, px, py - rail);
    }
    var mx = x + w / 2 + dx / 2;
    var mast = m.mobile ? w * 1.5 : w * 1.7;
    var tip = py - rail - mast;
    line(g, mx, py - rail, mx, tip);
    line(g, mx - w * 0.16, tip + mast * 0.18, mx + w * 0.16, tip + mast * 0.18);
    line(g, mx, py - rail - 2, x0 + 4, py);
    line(g, mx, py - rail - 2, x1 - 4, py);
    circ(g, mx, tip, m.mobile ? 1.2 : 1.6);
  }

  function drawArms(farParent, nearParent, m) {
    var sw = m.mobile ? 1.15 : 1.4;
    var far = group(farParent, "arm-far", sw);
    var near = group(nearParent, "arm-near", sw);
    arm(far, m.armLen * 0.96, m.armThick, -1, m);
    arm(near, m.armLen, m.armThick, 1, m);
    var collar = group(nearParent, "collar", sw);
    collarPath(collar, m);
    return { far: far, near: near, collar: collar };
  }

  function arm(g, len, thick, side, m) {
    var y = -thick / 2;
    rect(g, 0, y, len, thick);
    var flange = thick * 0.18;
    line(g, thick * 0.4, y + flange, len - thick * 0.45, y + flange, m.mobile ? 0.7 : 0.85);
    line(g, thick * 0.4, y + thick - flange, len - thick * 0.45, y + thick - flange, m.mobile ? 0.7 : 0.85);
    var ribs = m.mobile ? 3 : 4, i;
    for (i = 1; i <= ribs; i++) {
      var x = (len * i) / (ribs + 1);
      line(g, x, y + flange, x, y + thick - flange, m.mobile ? 0.7 : 0.85);
    }
    var inner = side > 0 ? y : y + thick;
    var dir = side > 0 ? -1 : 1;
    var tooth = Math.max(3.5, thick * 0.28);
    var start = len * 0.58;
    var count = m.mobile ? 3 : 4;
    var step = (len * 0.28) / count;
    for (i = 0; i < count; i++) {
      var tx = start + i * step;
      line(g, tx, inner, tx, inner + dir * tooth);
      line(g, tx, inner + dir * tooth, tx + step * 0.62, inner + dir * tooth);
      line(g, tx + step * 0.62, inner + dir * tooth, tx + step * 0.62, inner);
    }
  }

  function collarPath(g, m) {
    var x = m.towerX - 4, w = m.towerW + m.towerDepth + 8;
    var t = m.armThick * 0.85;
    rect(g, x, -t / 2, w, t);
    line(g, x, -t / 2 + 2, x + w, -t / 2 + 2, 0.7);
    line(g, x, t / 2 - 2, x + w, t / 2 - 2, 0.7);
  }

  function drawQD(parent, m) {
    var hx = m.armAnchor - m.towerW * 0.15;
    var hy = m.restShipY + m.shipH * 0.02;
    var tx = m.rocketCx - m.rocketW * 0.5;
    var ty = hy + m.shipH * 0.04;
    var len = Math.hypot(tx - hx, ty - hy);
    var ang = Math.atan2(ty - hy, tx - hx) * 180 / Math.PI;
    var g = group(parent, "qd", m.mobile ? 1 : 1.15);
    var hh = Math.max(5, m.rocketW * 0.2);
    line(g, 0, -hh, len, -hh * 0.55);
    line(g, 0, hh, len, hh * 0.55);
    line(g, 0, -hh, 0, hh);
    var nBay = m.mobile ? 3 : 4, i;
    for (i = 0; i <= nBay; i++) {
      var x = (len * i) / nBay;
      var yy = hh * (1 - 0.45 * i / nBay);
      line(g, x, -yy, x, yy, 0.8);
      if (i === nBay) continue;
      var x2 = (len * (i + 1)) / nBay;
      var y2 = hh * (1 - 0.45 * (i + 1) / nBay);
      if (i % 2 === 0) line(g, x, -yy, x2, y2, 0.8);
      else line(g, x, yy, x2, -y2, 0.8);
    }
    rect(g, len - 1, -hh * 0.7, Math.max(5, hh * 1.1), hh * 1.4);
    g.setAttribute("data-len", n(len));
    g.setAttribute("data-rest", n(ang));
    g.setAttribute("data-hx", n(hx));
    g.setAttribute("data-hy", n(hy));
    return g;
  }

  function drawOLM(parent, m) {
    var cx = m.rocketCx, ground = m.ground;
    var rx = m.rocketW * (m.mobile ? 1.12 : 1.55), ry = Math.max(5, m.rocketW * (m.mobile ? 0.26 : 0.3));
    var deck = ground - (m.mobile ? 34 : 48);
    var sw = m.mobile ? 1.1 : 1.3;
    var g = group(parent, "olm", sw);
    ellipse(g, cx, deck + ry * 0.45, rx, ry);
    ellipse(g, cx, deck, rx, ry);
    ellipse(g, cx, deck, rx * 0.48, ry * 0.48);
    line(g, cx - rx, deck, cx - rx, deck + ry * 0.45);
    line(g, cx + rx, deck, cx + rx, deck + ry * 0.45);
    var ts = [-0.92, -0.48, 0.48, 0.92], i;
    for (i = 0; i < ts.length; i++) {
      var t = ts[i];
      line(g, cx + t * rx, deck + 2, cx + t * rx * (m.mobile ? 1.05 : 1.1), ground);
    }
    var clamps = [-0.62, -0.22, 0.22, 0.62];
    for (i = 0; i < clamps.length; i++) {
      var x = cx + clamps[i] * rx * 0.92;
      var y = deck - ry * 0.15;
      var c = Math.max(3, m.rocketW * 0.1);
      line(g, x - c, y - c * 1.3, x - c, y);
      line(g, x + c, y - c * 1.3, x + c, y);
      line(g, x - c, y - c * 1.3, x + c, y - c * 1.3);
    }
    var plateW = rx * 1.35, plateH = m.mobile ? 9 : 14;
    var py = ground - plateH - 2;
    rect(g, cx - plateW / 2, py, plateW, plateH);
    var holes = m.mobile ? 4 : 5;
    for (i = 0; i < holes; i++) {
      circ(g, cx - plateW * 0.34 + (plateW * 0.68) * i / (holes - 1), py + plateH / 2, m.mobile ? 1.1 : 1.6, 0.8);
    }
    var manY = py + plateH * 0.5;
    line(g, cx - rx * 1.35, ground, cx - rx * 1.35, manY);
    line(g, cx - rx * 1.35, manY, cx - plateW / 2, manY);
    var risers = m.mobile ? 2 : 3;
    for (i = 0; i < risers; i++) {
      var rxr = cx - plateW * 0.22 + (plateW * 0.44) * i / Math.max(1, risers - 1);
      line(g, rxr, py, rxr, deck + ry * 0.3, 0.9);
    }
    var spray = group(g, "deluge", sw);
    for (i = 0; i < holes; i++) {
      var sx = cx - plateW * 0.34 + (plateW * 0.68) * i / (holes - 1);
      line(spray, sx, py + plateH, sx, ground + 1);
      line(spray, sx, py + plateH, sx - 3, ground + 1, 0.7);
      line(spray, sx, py + plateH, sx + 3, ground + 1, 0.7);
    }
    spray.setAttribute("opacity", "0");
    return g;
  }

  /* ---------- landmarks ---------- */

  function drawHouse(parent, m) {
    var b = m.house, s = b.w;
    var g = group(parent, "house", m.mobile ? 1 : 1.15);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(m.ground - b.h) + ")");
    var w = b.w, h = b.h;
    var eave = h * 0.28, g2 = h * 0.46, g1 = h * 0.7, pier = h * 0.9;
    var piers = [0.08, 0.3, 0.62, 0.82], i;
    for (i = 0; i < piers.length; i++) rect(g, w * piers[i], pier, Math.max(1.4, w * 0.035), h - pier);
    rect(g, w * 0.1, g1, w * 0.72, pier - g1);
    var doorW = w * 0.12, doorH = (pier - g1) * 0.78;
    rect(g, w * 0.4, pier - doorH, doorW, doorH);
    line(g, w * 0.4 + doorW * 0.5, pier - doorH, w * 0.4 + doorW * 0.5, pier);
    win(g, w * 0.16, g1 + (pier - g1) * 0.18, w * 0.14, (pier - g1) * 0.46, m.mobile);
    win(g, w * 0.58, g1 + (pier - g1) * 0.18, w * 0.14, (pier - g1) * 0.46, m.mobile);
    var cols = m.mobile ? [0.1, 0.4, 0.7] : [0.1, 0.28, 0.52, 0.7, 0.84];
    for (i = 0; i < cols.length; i++) line(g, w * cols[i], g2, w * cols[i], h - 0.5);
    line(g, w * 0.06, g2, w * 0.9, g2);
    line(g, w * 0.06, g2 + Math.max(2, h * 0.03), w * 0.9, g2 + Math.max(2, h * 0.03));
    line(g, w * 0.06, g1, w * 0.9, g1);
    win(g, w * 0.16, g2 + h * 0.06, w * 0.14, h * 0.12, m.mobile);
    win(g, w * 0.38, g2 + h * 0.06, w * 0.14, h * 0.12, m.mobile);
    if (!m.mobile) win(g, w * 0.6, g2 + h * 0.06, w * 0.14, h * 0.12, m.mobile);
    path(g, "M" + n(w * 0.04) + " " + n(eave) +
      "L" + n(w * 0.46) + " " + n(h * 0.05) +
      "L" + n(w * 0.9) + " " + n(eave) +
      "L" + n(w * 0.84) + " " + n(eave) +
      "L" + n(w * 0.46) + " " + n(h * 0.1) +
      "L" + n(w * 0.1) + " " + n(eave) + "Z");
    line(g, w * 0.1, eave, w * 0.84, eave);
    var dish = group(g, "dish", m.mobile ? 1 : 1.1);
    var dx = w * 0.9, base = h, pole = m.mobile ? 16 : 30;
    line(dish, dx, base, dx, base - pole);
    var face = el("g", { transform: "translate(" + n(dx + (m.mobile ? 8 : 14)) + " " + n(base - pole - 2) + ") rotate(-42)" }, dish);
    rect(face, m.mobile ? -7 : -14, m.mobile ? -4 : -7, m.mobile ? 14 : 28, m.mobile ? 8 : 14);
    line(dish, dx, base - 2, dx + (m.mobile ? 10 : 18), base - pole + 4);
    m.dish = { x: b.x + dx + (m.mobile ? 8 : 16), y: m.ground - pole };
    return g;
  }

  function win(g, x, y, w, h, mobile) {
    rect(g, x, y, w, h);
    if (mobile) return;
    line(g, x + w * 0.5, y, x + w * 0.5, y + h, 0.7);
    line(g, x, y + h * 0.5, x + w, y + h * 0.5, 0.7);
  }

  function drawStadium(parent, m) {
    var b = m.stadium;
    var g = group(parent, "stadium", m.mobile ? 1 : 1.15);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(m.ground - b.h) + ")");
    var w = b.w, h = b.h, i;
    path(g, "M" + n(w * 0.06) + " " + n(h) +
      "L" + n(w * 0.06) + " " + n(h * 0.46) +
      "L" + n(w * 0.12) + " " + n(h * 0.46) +
      "L" + n(w * 0.4) + " " + n(h * 0.74) +
      "L" + n(w * 0.4) + " " + n(h) + "Z");
    path(g, "M" + n(w * 0.94) + " " + n(h) +
      "L" + n(w * 0.94) + " " + n(h * 0.5) +
      "L" + n(w * 0.88) + " " + n(h * 0.5) +
      "L" + n(w * 0.6) + " " + n(h * 0.76) +
      "L" + n(w * 0.6) + " " + n(h) + "Z");
    rect(g, w * 0.04, h * 0.3, w * 0.24, h * 0.18);
    line(g, w * 0.02, h * 0.3, w * 0.3, h * 0.3);
    rect(g, w * 0.7, h * 0.34, w * 0.26, h * 0.18);
    line(g, w * 0.68, h * 0.34, w * 0.98, h * 0.34);
    if (!m.mobile) {
      for (i = 0; i < 3; i++) {
        var t = (i + 1) / 4;
        line(g, w * (0.1 + t * 0.22), h * (0.5 + t * 0.22), w * (0.16 + t * 0.2), h * (0.5 + t * 0.28), 0.7);
        line(g, w * (0.9 - t * 0.22), h * (0.54 + t * 0.18), w * (0.84 - t * 0.2), h * (0.54 + t * 0.24), 0.7);
      }
      for (i = 0; i < 2; i++) rect(g, w * (0.08 + i * 0.08), h * 0.34, w * 0.05, h * 0.08);
    }
    line(g, w * 0.4, h * 0.9, w * 0.6, h * 0.9);
    lamp(g, w * 0.08, h * 0.3, h * 0.04, m);
    lamp(g, w * 0.92, h * 0.34, h * 0.05, m);
    return g;
  }

  function lamp(g, x, foot, top, m) {
    line(g, x, foot, x, top);
    var arm = m.mobile ? 5 : 9;
    line(g, x - arm, top, x + arm, top);
    line(g, x - arm * 0.75, top + (m.mobile ? 3 : 4), x + arm * 0.75, top + (m.mobile ? 3 : 4));
    var dots = m.mobile ? 3 : 5, i;
    for (i = 0; i < dots; i++) {
      var cx = x - arm + (2 * arm) * i / (dots - 1);
      circ(g, cx, top, m.mobile ? 0.8 : 1.15, 0.7);
    }
  }

  function drawMemorial(parent, m) {
    var b = m.memorial;
    var g = group(parent, "memorial", m.mobile ? 1.05 : 1.2);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(m.ground - b.h) + ")");
    var w = b.w, h = b.h;
    var shaftL = w * 0.22, shaftR = w * 0.78;
    var roofBase = h * 0.2;
    var belfryBot = h * 0.38;
    var clockY = h * 0.46;
    var clockR = w * 0.16;
    var baseTop = h * 0.9;
    path(g, "M" + n(w * 0.5) + " " + n(h * 0.015) +
      "L" + n(w * 0.08) + " " + n(roofBase) +
      "L" + n(w * 0.92) + " " + n(roofBase) + "Z");
    line(g, w * 0.5, h * 0.015, w * 0.5, 0);
    line(g, shaftL, roofBase, shaftL, h);
    line(g, shaftR, roofBase, shaftR, h);
    if (!m.mobile) {
      line(g, shaftR, roofBase, w * 0.98, roofBase + h * 0.015);
      line(g, w * 0.98, roofBase + h * 0.015, w * 0.98, h * 0.985);
      line(g, shaftR, h, w * 0.98, h * 0.985);
      line(g, w * 0.5, h * 0.015, w * 0.7, roofBase * 0.55);
    }
    arch(g, shaftL + w * 0.04, roofBase, belfryBot, (shaftR - shaftL) * 0.42);
    arch(g, w * 0.5 - w * 0.01, roofBase, belfryBot, (shaftR - shaftL) * 0.42);
    circ(g, w * 0.5, clockY, clockR);
    line(g, w * 0.5, clockY, w * 0.5 + clockR * 0.45, clockY - clockR * 0.45, 0.8);
    line(g, w * 0.5, clockY, w * 0.5, clockY + clockR * 0.62, 0.8);
    var y0 = belfryBot + clockR + (m.mobile ? 4 : 8);
    var y1 = baseTop - 2;
    var step = m.mobile ? 7 : 9;
    for (var y = y0; y < y1; y += step) {
      if (Math.abs(y - clockY) < clockR + 3) continue;
      line(g, shaftL + 2, y, shaftR - 2, y, 0.65);
    }
    rect(g, w * 0.08, baseTop, w * 0.84, h - baseTop);
    rect(g, w * 0.4, baseTop - h * 0.07, w * 0.2, h * 0.07);
    return g;
  }

  function arch(g, x, top, bot, aw) {
    var r = aw / 2;
    var spring = top + r * 0.95;
    if (spring > bot - 1) spring = (top + bot) / 2;
    path(g, "M" + n(x) + " " + n(bot) +
      "L" + n(x) + " " + n(spring) +
      "A" + n(r) + " " + n(r) + " 0 0 1 " + n(x + aw) + " " + n(spring) +
      "L" + n(x + aw) + " " + n(bot));
  }

  function drawBadges(parent, m) {
    var b = m.badges;
    var g = group(parent, "badges", m.mobile ? 0.9 : 1.05);
    var y = b.y, w = b.w, h = b.h;
    line(g, b.x, m.ground, b.x + w, m.ground, 0.8);
    var nIcon = 4, i;
    var slot = w / nIcon;
    var r = Math.min(h * 0.34, slot * 0.32);
    var cy = y + h * 0.42;
    for (i = 0; i < nIcon; i++) {
      var cx = b.x + slot * (i + 0.5);
      circ(g, cx, cy, r);
      icon(g, i, cx, cy, r * 0.62);
    }
    return g;
  }

  function icon(g, kind, cx, cy, s) {
    if (kind === 0) {
      path(g, "M" + n(cx - s) + " " + n(cy + s * 0.2) +
        "C" + n(cx - s) + " " + n(cy - s * 0.7) + " " + n(cx - s * 0.2) + " " + n(cy - s * 0.85) + " " + n(cx) + " " + n(cy - s * 0.35) +
        "C" + n(cx + s * 0.2) + " " + n(cy - s) + " " + n(cx + s) + " " + n(cy - s * 0.4) + " " + n(cx + s * 0.7) + " " + n(cy + s * 0.15) +
        "L" + n(cx - s * 0.7) + " " + n(cy + s * 0.2), 0.8);
    } else if (kind === 1) {
      circ(g, cx, cy, s * 0.55, 0.8);
      line(g, cx - s * 0.2, cy + s * 0.15, cx, cy - s * 0.25, 0.8);
      line(g, cx, cy - s * 0.25, cx + s * 0.28, cy + s * 0.2, 0.8);
    } else if (kind === 2) {
      path(g, "M" + n(cx) + " " + n(cy - s) +
        "L" + n(cx + s * 0.35) + " " + n(cy - s * 0.15) +
        "L" + n(cx + s) + " " + n(cy - s * 0.15) +
        "L" + n(cx + s * 0.5) + " " + n(cy + s * 0.2) +
        "L" + n(cx + s * 0.7) + " " + n(cy + s) +
        "L" + n(cx) + " " + n(cy + s * 0.5) +
        "L" + n(cx - s * 0.7) + " " + n(cy + s) +
        "L" + n(cx - s * 0.5) + " " + n(cy + s * 0.2) +
        "L" + n(cx - s) + " " + n(cy - s * 0.15) +
        "L" + n(cx - s * 0.35) + " " + n(cy - s * 0.15) + "Z", 0.75);
    } else {
      circ(g, cx - s * 0.45, cy, s * 0.22, 0.8);
      circ(g, cx + s * 0.4, cy - s * 0.4, s * 0.22, 0.8);
      circ(g, cx + s * 0.4, cy + s * 0.4, s * 0.22, 0.8);
      line(g, cx - s * 0.25, cy, cx + s * 0.2, cy - s * 0.28, 0.7);
      line(g, cx - s * 0.25, cy, cx + s * 0.2, cy + s * 0.28, 0.7);
    }
  }

  function drawComputer(parent, m) {
    var b = m.computer;
    var g = group(parent, "computer", m.mobile ? 1.05 : 1.2);
    var x = b.x, base = m.ground, w = b.w, h = b.h;
    var screenTop = base - h;
    var bezel = h * 0.62;
    rect(g, x, screenTop, w * 0.78, bezel);
    rect(g, x + w * 0.05, screenTop + h * 0.06, w * 0.68, bezel * 0.72);
    var standTop = screenTop + bezel;
    path(g, "M" + n(x + w * 0.28) + " " + n(standTop) +
      "L" + n(x + w * 0.5) + " " + n(standTop) +
      "L" + n(x + w * 0.58) + " " + n(base - h * 0.16) +
      "L" + n(x + w * 0.2) + " " + n(base - h * 0.16) + "Z");
    rect(g, x + w * 0.08, base - h * 0.14, w * 0.7, h * 0.1);
    var keys = m.mobile ? 5 : 8, i;
    for (i = 0; i < keys; i++) {
      rect(g, x + w * 0.12 + i * (w * 0.06), base - h * 0.11, w * 0.035, h * 0.045, 0.7);
    }
    if (!m.mobile) {
      var kx = x + w * 0.82;
      rect(g, kx, base - h * 0.34, w * 0.14, h * 0.1);
      rect(g, kx + w * 0.03, base - h * 0.2, w * 0.1, h * 0.08);
      rect(g, kx + w * 0.015, base - h * 0.48, w * 0.12, h * 0.12);
      line(g, kx + w * 0.03, base - h * 0.42, kx + w * 0.11, base - h * 0.42, 0.6);
    }
    var text = el("text", {
      x: n(x + w * 0.09),
      y: n(screenTop + h * 0.28),
      fill: "currentColor",
      stroke: "none",
      "font-family": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      "font-size": n(Math.max(7, w * 0.075))
    }, g);
    text.textContent = "pad:~$";
    return g;
  }

  function drawJet(parent, m) {
    var b = m.jet;
    var g = group(parent, "jet", m.mobile ? 0.95 : 1.1);
    g.setAttribute("transform", "translate(" + n(b.x) + " " + n(b.y) + ")");
    var w = b.w, h = b.h;
    path(g, "M" + n(w * 0.07) + " " + n(h * 0.46) +
      "C" + n(w * 0.07) + " " + n(h * 0.3) + " " + n(w * 0.13) + " " + n(h * 0.24) + " " + n(w * 0.22) + " " + n(h * 0.22) +
      "L" + n(w * 0.7) + " " + n(h * 0.18) +
      "C" + n(w * 0.8) + " " + n(h * 0.17) + " " + n(w * 0.86) + " " + n(h * 0.24) + " " + n(w * 0.89) + " " + n(h * 0.34) +
      "L" + n(w * 0.97) + " " + n(h * 0.32) +
      "L" + n(w * 0.97) + " " + n(h * 0.5) +
      "L" + n(w * 0.9) + " " + n(h * 0.52) +
      "C" + n(w * 0.84) + " " + n(h * 0.64) + " " + n(w * 0.74) + " " + n(h * 0.66) + " " + n(w * 0.66) + " " + n(h * 0.62) +
      "L" + n(w * 0.2) + " " + n(h * 0.66) +
      "C" + n(w * 0.1) + " " + n(h * 0.66) + " " + n(w * 0.07) + " " + n(h * 0.58) + " " + n(w * 0.07) + " " + n(h * 0.46) + "Z");
    path(g, "M" + n(w * 0.74) + " " + n(h * 0.2) +
      "L" + n(w * 0.84) + " " + n(h * 0.02) +
      "L" + n(w * 0.93) + " " + n(h * 0.02) +
      "L" + n(w * 0.9) + " " + n(h * 0.22));
    path(g, "M" + n(w * 0.8) + " " + n(h * 0.4) +
      "L" + n(w * 0.98) + " " + n(h * 0.34) +
      "L" + n(w * 0.98) + " " + n(h * 0.46) +
      "L" + n(w * 0.82) + " " + n(h * 0.5) + "Z");
    path(g, "M" + n(w * 0.34) + " " + n(h * 0.58) +
      "L" + n(w * 0.58) + " " + n(h * 0.56) +
      "L" + n(w * 0.7) + " " + n(h * 0.92) +
      "L" + n(w * 0.6) + " " + n(h * 0.96) +
      "L" + n(w * 0.46) + " " + n(h * 0.64) + "Z");
    line(g, w * 0.7, h * 0.9, w * 0.74, h * 0.74);
    ellipse(g, w * 0.46, h * 0.78, w * 0.07, h * 0.1);
    ellipse(g, w * 0.4, h * 0.78, w * 0.025, h * 0.055);
    var wins = m.mobile ? 8 : 14, i;
    for (i = 0; i < wins; i++) {
      rect(g, w * 0.24 + i * (w * 0.028), h * 0.34, Math.max(1.4, w * 0.012), h * 0.08, 0.6);
    }
    rect(g, w * 0.2, h * 0.32, w * 0.03, h * 0.16);
    path(g, "M" + n(w * 0.1) + " " + n(h * 0.36) +
      "L" + n(w * 0.15) + " " + n(h * 0.3) +
      "L" + n(w * 0.15) + " " + n(h * 0.4) + "Z");
    m.jetAnchor = { x: b.x + w * 0.5, y: b.y + h * 0.7 };
    return g;
  }

  function drawEarth(parent, m) {
    var e = m.earth;
    var g = group(parent, "earth", m.mobile ? 0.9 : 1.05);
    var r = e.r;
    circ(g, 0, 0, r);
    ellipse(g, 0, 0, r, r * 0.22, 0.7);
    ellipse(g, 0, 0, r * 0.34, r, 0.7);
    ellipse(g, 0, 0, r * 0.68, r, 0.65);
    ellipse(g, 0, -r * 0.45, r * 0.88, r * 0.16, 0.6);
    ellipse(g, 0, r * 0.48, r * 0.86, r * 0.15, 0.6);
    var clipId = "earth-clip";
    var defs = el("defs", null, g);
    var cp = el("clipPath", { id: clipId }, defs);
    el("circle", { cx: "0", cy: "0", r: n(r - 0.6) }, cp);
    var coast = group(g, null, 0.85);
    coast.setAttribute("clip-path", "url(#" + clipId + ")");
    path(coast, "M" + n(-r * 0.15) + " " + n(-r * 0.55) +
      "C" + n(r * 0.05) + " " + n(-r * 0.48) + " " + n(r * 0.18) + " " + n(-r * 0.2) + " " + n(r * 0.12) + " " + n(-r * 0.02) +
      "C" + n(r * 0.22) + " " + n(r * 0.08) + " " + n(r * 0.08) + " " + n(r * 0.22) + " " + n(-r * 0.02) + " " + n(r * 0.18) +
      "C" + n(-r * 0.18) + " " + n(r * 0.28) + " " + n(-r * 0.42) + " " + n(r * 0.12) + " " + n(-r * 0.38) + " " + n(-r * 0.12) +
      "C" + n(-r * 0.5) + " " + n(-r * 0.28) + " " + n(-r * 0.32) + " " + n(-r * 0.5) + " " + n(-r * 0.15) + " " + n(-r * 0.55) + "Z");
    path(coast, "M" + n(r * 0.28) + " " + n(r * 0.05) +
      "C" + n(r * 0.38) + " " + n(r * 0.12) + " " + n(r * 0.34) + " " + n(r * 0.32) + " " + n(r * 0.22) + " " + n(r * 0.28), 0.7);
    g.setAttribute("opacity", "0");
    g.setAttribute("transform", "translate(" + n(e.x) + " " + n(e.y) + ")");
    return g;
  }

  function drawSats(parent, m) {
    var g = el("g", { id: "sats" }, parent);
    var i;
    for (i = 0; i < 4; i++) {
      var s = group(g, "sat-" + i, m.mobile ? 0.85 : 1);
      var body = m.mobile ? 7 : 11;
      var wing = m.mobile ? 8 : 14;
      rect(s, -body / 2, -2.2, body, 4.4);
      var left = el("g", { class: "wing wing-l" }, s);
      rect(left, -body / 2 - wing, -1.6, wing, 3.2);
      var right = el("g", { class: "wing wing-r" }, s);
      rect(right, body / 2, -1.6, wing, 3.2);
      s.setAttribute("opacity", "0");
    }
    var con = group(parent, "constellation", m.mobile ? 0.8 : 0.95);
    var e = m.earth;
    var spots = [
      [e.x - e.orbitRx * 0.2, e.y - e.orbitRy - (m.mobile ? 14 : 22)],
      [e.x + e.orbitRx * 0.55, e.y - e.r - (m.mobile ? 10 : 16)],
      [e.x - e.orbitRx * 0.85, e.y - e.r * 0.2]
    ];
    m.satSlots = [
      { x: e.x - e.orbitRx * 0.15, y: e.y + e.orbitRy + (m.mobile ? 16 : 26) },
      { x: e.x + e.orbitRx * 0.35, y: e.y + e.orbitRy * 0.15 },
      { x: e.x - e.orbitRx * 0.55, y: e.y - e.orbitRy * 0.55 },
      { x: e.x + e.orbitRx * 0.1, y: e.y - e.orbitRy - (m.mobile ? 8 : 12) }
    ];
    for (i = 0; i < spots.length; i++) {
      var bw = m.mobile ? 6 : 9;
      rect(con, spots[i][0] - bw / 2, spots[i][1] - 1.6, bw, 3.2);
      line(con, spots[i][0] - bw / 2 - bw, spots[i][1], spots[i][0] - bw / 2, spots[i][1], 0.7);
      line(con, spots[i][0] + bw / 2, spots[i][1], spots[i][0] + bw / 2 + bw, spots[i][1], 0.7);
    }
    return g;
  }

  function drawLinks(parent, m) {
    var g = el("g", { id: "links", fill: "none", stroke: "currentColor", "stroke-width": m.mobile ? 0.9 : 1, "stroke-linecap": "round" }, parent);
    var e = m.earth;
    var from = { x: e.x - e.r * 0.2, y: e.y - e.r * 0.2 };
    var dish = m.dish || { x: m.house.x + m.house.w, y: m.ground - 20 };
    var jet = m.jetAnchor || { x: m.jet.x + m.jet.w * 0.5, y: m.jet.y + m.jet.h };
    var sky = m.mobile ? 78 : 58;
    var a = path(g, "M" + n(from.x) + " " + n(from.y) + "C" + n(from.x) + " " + n(sky) + " " + n(dish.x) + " " + n(sky) + " " + n(dish.x) + " " + n(dish.y));
    var b = path(g, "M" + n(from.x + 6) + " " + n(from.y - 4) + "C" + n(from.x) + " " + n(sky + 16) + " " + n(jet.x) + " " + n(sky + 16) + " " + n(jet.x) + " " + n(jet.y));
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
