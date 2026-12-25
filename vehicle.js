/* Measured pad drawing. Meters, then a crisp line skeleton with stippled light.
   Block 2 stack: ship 52.1 m, booster 71 m, diameter 9 m, tower 146 m. */
(function (global) {
  var INK = "#f4f1e8";
  var R = 4.5;
  var SHIP = 52.1;
  var BOOST = 71;
  var HOT = 1.8;
  var NOSE = 15;
  var TOWER = 146;
  var YAW = 0.38;
  var DECK = 12.5;
  var BELL = 15.1;

  var FACTS = [
    "LSU senior. Information Systems and Analytics, cyber risk focus, computer science minor. Geaux Tigers.",
    "Expected graduation Spring 2027. GPA 3.8.",
    "I once debugged code all night during an LSU game week.",
    "Vexel is a full-stack web app, live in beta.",
    "Summer 2024: administrative assistant, MAC-RE LLC, Metairie.",
    "Earned: AWS Certified Cloud Practitioner (CLF-C02, Nov 25, 2026), Certified AI-Empowered SAFe Scrum Master (Nov 29, 2026), Gemini for University Students (Google), and CompTIA Network+ (passed Dec 7, 2026). Training: AWS Cloud Quest: Cloud Practitioner.",
    "In progress: ISC2 CISSP and ISACA CISA.",
    "Other sites and projects: github.com/colinlee05. LinkedIn: colinlee05."
  ];

  function pathBox(path) {
    var x0 = 1e9;
    var x1 = -1e9;
    var y0 = 1e9;
    var y1 = -1e9;
    var i;
    for (i = 0; i < path.length; i++) {
      if (path[i][0] < x0) x0 = path[i][0];
      if (path[i][0] > x1) x1 = path[i][0];
      if (path[i][1] < y0) y0 = path[i][1];
      if (path[i][1] > y1) y1 = path[i][1];
    }
    return { x0: x0, x1: x1, y0: y0, y1: y1, sx: x1 - x0, sy: y1 - y0 };
  }

  function jetKeep(path) {
    var b = pathBox(path);
    if (b.y0 > 0.9) return false;
    if (b.y0 > 0.82) return false;
    if (b.y1 > 0.76 && b.sx < 0.02 && b.sy > 0.04) return false;
    if (b.y0 >= 0.6 && b.y1 <= 0.71 && b.sx < 0.03 && b.sy < 0.055) return false;
    if (b.y0 < 0.5 && b.x0 > 0.5 && b.x1 < 0.7 && b.sx < 0.08) return false;
    return true;
  }

  function strokePaths(ctx, paths, x, y, w, h, flipX, keep) {
    ctx.beginPath();
    var i;
    var k;
    var drawn = false;
    for (i = 0; i < paths.length; i++) {
      var p = paths[i];
      if (!p || p.length < 2) continue;
      if (keep && !keep(p)) continue;
      var x0 = flipX ? 1 - p[0][0] : p[0][0];
      ctx.moveTo(x + x0 * w, y + p[0][1] * h);
      for (k = 1; k < p.length; k++) {
        var xx = flipX ? 1 - p[k][0] : p[k][0];
        ctx.lineTo(x + xx * w, y + p[k][1] * h);
      }
      drawn = true;
    }
    if (drawn) ctx.stroke();
    return drawn;
  }

  function drawTraced(ctx, name, x, y, w, h, flipX) {
    var set = global.TRACES && global.TRACES[name];
    if (!set || !set.length) return false;
    return strokePaths(ctx, set, x, y, w, h, flipX);
  }

  function roundWin(ctx, x, y, w, h) {
    var r = Math.min(w, h) * 0.45;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.stroke();
  }

  var JET_FUSE = [
    [0.058, 0.655], [0.078, 0.618], [0.11, 0.592], [0.18, 0.572], [0.32, 0.555],
    [0.50, 0.542], [0.66, 0.530], [0.78, 0.522], [0.83, 0.515],
    [0.88, 0.34], [0.93, 0.12], [0.962, 0.025], [0.978, 0.008],
    [0.992, 0.06], [0.982, 0.28], [0.974, 0.46],
    [0.99, 0.505], [0.96, 0.545], [0.93, 0.575], [0.90, 0.66],
    [0.82, 0.725], [0.66, 0.728], [0.48, 0.732], [0.30, 0.748],
    [0.16, 0.755], [0.09, 0.72], [0.062, 0.685]
  ];
  // Straight edges. u grows toward the tail; v grows downward.
  // Root chord sits on the belly; the tip sweeps aft and down, then the winglet turns up.
  // Swept quad. Root chord is thick enough that the trailing edge stays below the leading edge.
  var JET_WING = [
    [0.28, 0.745], [0.50, 0.815], [0.56, 0.860], [0.44, 0.800]
  ];
  // Intake ahead of the leading edge, pod under the inboard wing, clear of the low tip.
  var JET_NACELLE = [
    [0.18, 0.900], [0.20, 0.845], [0.32, 0.855], [0.42, 0.870],
    [0.44, 0.905], [0.34, 0.955], [0.22, 0.950], [0.18, 0.915]
  ];

  function strokeClosed(ctx, pts, x, y, w, h) {
    var n = pts.length;
    function P(p) { return [x + (1 - p[0]) * w, y + p[1] * h]; }
    var a = P(pts[0]);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    var i;
    for (i = 0; i < n; i++) {
      var pm = P(pts[(i - 1 + n) % n]);
      var p1 = P(pts[i]);
      var p2 = P(pts[(i + 1) % n]);
      var p3 = P(pts[(i + 2) % n]);
      ctx.bezierCurveTo(
        p1[0] + (p2[0] - pm[0]) / 6,
        p1[1] + (p2[1] - pm[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6,
        p2[1] - (p3[1] - p1[1]) / 6,
        p2[0], p2[1]
      );
    }
    ctx.closePath();
    ctx.stroke();
  }

  function strokePoly(ctx, pts, x, y, w, h) {
    function P(p) { return [x + (1 - p[0]) * w, y + p[1] * h]; }
    var a = P(pts[0]);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    var i;
    for (i = 1; i < pts.length; i++) {
      var p = P(pts[i]);
      ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
    ctx.stroke();
  }

  function drawJet(ctx, x, y, w, h) {
    if (global.Sketch && global.Sketch.jet) return global.Sketch.jet(ctx, x, y, w, h);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    strokeClosed(ctx, JET_FUSE, x, y, w, h);
    strokePoly(ctx, JET_WING, x, y, w, h);
    strokeClosed(ctx, JET_NACELLE, x, y, w, h);
    function at(u, v) { return [x + (1 - u) * w, y + v * h]; }
    ctx.beginPath();
    ctx.moveTo(at(0.32, 0.762)[0], at(0.32, 0.762)[1]);
    ctx.lineTo(at(0.30, 0.852)[0], at(0.30, 0.852)[1]);
    ctx.moveTo(at(0.40, 0.792)[0], at(0.40, 0.792)[1]);
    ctx.lineTo(at(0.38, 0.862)[0], at(0.38, 0.862)[1]);
    ctx.stroke();
    var winW = w * 0.011;
    var winH = h * 0.04;
    var i;
    for (i = 0; i < 16; i++) {
      var u = 0.18 + i * 0.034;
      if (u > 0.46 && u < 0.52) continue;
      roundWin(ctx, at(u, 0.595)[0] - winW * 0.5, at(u, 0.595)[1], winW, winH);
    }
    ctx.strokeRect(at(0.155, 0.575)[0], at(0.155, 0.575)[1], w * 0.012, h * 0.14);
    ctx.strokeRect(at(0.78, 0.57)[0], at(0.78, 0.57)[1], w * 0.012, h * 0.14);
    ctx.beginPath();
    var r0 = at(0.24, 0.555);
    var r1 = at(0.19, 0.50);
    var r2 = at(0.14, 0.555);
    ctx.moveTo(r0[0], r0[1]);
    ctx.quadraticCurveTo(r1[0], r1[1], r2[0], r2[1]);
    ctx.stroke();
    ctx.save();
    ctx.lineWidth = 0.75;
    ctx.strokeRect(at(0.12, 0.738)[0], at(0.12, 0.738)[1], w * 0.016, h * 0.011);
    ctx.strokeRect(at(0.68, 0.730)[0], at(0.68, 0.730)[1], w * 0.026, h * 0.011);
    ctx.restore();
    return true;
  }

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

  function ogive(dist, L, radius) {
    if (dist <= 0) return 0.02;
    if (dist >= L) return radius;
    var rho = (radius * radius + L * L) / (2 * radius);
    var v = rho * rho - (L - dist) * (L - dist);
    return v > 0 ? Math.sqrt(v) + radius - rho : 0;
  }

  function shipRadius(y) {
    if (y >= SHIP - NOSE) return ogive(SHIP - y, NOSE, R);
    return R;
  }

  function project(p, cam) {
    var x = p.x - cam.lookX;
    var y = p.y - cam.lookY;
    var z = p.z || 0;
    var yaw = cam && cam.yaw != null ? cam.yaw : YAW;
    var c = Math.cos(yaw);
    var s = Math.sin(yaw);
    var xr = x * c + z * s;
    var zr = -x * s + z * c;
    var persp = zr * 0.006;
    if (persp > 0.1) persp = 0.1;
    if (persp < -0.1) persp = -0.1;
    var k = cam.scale * (1 + persp);
    return { x: cam.ox + xr * k, y: cam.oy - y * k, k: k };
  }

  function xform(p, pose) {
    if (!pose) return p;
    var dx = p.x - pose.pivotX;
    var dy = p.y - pose.pivotY;
    var a = (pose.rot || 0) * Math.PI / 180;
    var c = Math.cos(a);
    var s = Math.sin(a);
    return {
      x: pose.x + dx * c - dy * s,
      y: pose.y + dx * s + dy * c,
      z: (p.z || 0) + (pose.z || 0)
    };
  }

  function rotN(n, rot) {
    var a = (rot || 0) * Math.PI / 180;
    var c = Math.cos(a);
    var s = Math.sin(a);
    return { x: n.x * c - n.y * s, y: n.x * s + n.y * c, z: n.z };
  }

  function facing(n, yaw) {
    var yy = yaw == null ? YAW : yaw;
    var s = Math.sin(yy);
    var c = Math.cos(yy);
    return -n.x * s + n.z * c;
  }

  function shade(n, y) {
    var f = facing(n);
    var key = Math.max(0, n.y * 0.55 + f);
    var rim = Math.max(0, n.x * 0.85 - f * 0.2);
    var flood = Math.max(0, 1 - y / 26) * 0.28;
    return Math.max(0.08, Math.min(1, 0.18 + key * 0.62 + rim * 0.22 + flood));
  }

  function line(arr, a, b, alpha, width, kind) {
    arr.push({ a: a, b: b, alpha: alpha, w: width || 1, kind: kind || "detail" });
  }

  function cylRing(arr, y, r, alpha, width, kind) {
    var n = 36;
    var i;
    for (i = 0; i < n; i++) {
      var t0 = (i / n) * Math.PI * 2;
      var t1 = ((i + 1) / n) * Math.PI * 2;
      if (Math.sin((t0 + t1) / 2) < -0.25) continue;
      line(arr,
        { x: r * Math.cos(t0), y: y, z: r * Math.sin(t0) },
        { x: r * Math.cos(t1), y: y, z: r * Math.sin(t1) },
        alpha, width, kind || "ring");
    }
  }

  function silhouette(arr, y0, y1, radiusFn) {
    var steps = 48;
    var thR = YAW;
    var thL = YAW + Math.PI;
    var prevL = null;
    var prevR = null;
    var i;
    for (i = 0; i <= steps; i++) {
      var y = y0 + ((y1 - y0) * i) / steps;
      var r = radiusFn(y);
      var L = { x: r * Math.cos(thL), y: y, z: r * Math.sin(thL) };
      var Rt = { x: r * Math.cos(thR), y: y, z: r * Math.sin(thR) };
      if (prevL) line(arr, prevL, L, 0.95, 1.15, "edge");
      if (prevR) line(arr, prevR, Rt, 0.95, 1.15, "edge");
      prevL = L;
      prevR = Rt;
    }
  }

  /* Forward and aft flaps. Hinge azimuth 0 is leeward (+X), PI is the tiled
     windward belly. Real hinges sit just leeward of the port and starboard
     edges; the planform folds toward the lee side, so neither flap grows out
     of the heat shield. Coordinates are meters in the ship frame. */
  function addFlap(lines, dots, spec, flaps) {
    var phi = spec.phi;
    var nx = Math.cos(phi);
    var nz = Math.sin(phi);
    var lee = spec.lee;
    var ox = nx * (1 - lee) + lee;
    var oz = nz * (1 - lee);
    var ol = Math.hypot(ox, oz) || 1;
    ox /= ol;
    oz /= ol;
    var bx = oz;
    var bz = -ox;
    var thick = spec.thick;
    var N = 9;

    function at(y, span, side) {
      var hull = shipRadius(y);
      var td = thick * side;
      return {
        x: nx * (hull + 0.06) + ox * span + bx * td,
        y: y + side * thick * 0.65,
        z: nz * (hull + 0.06) + oz * span + bz * td
      };
    }
    function rootY(c) { return spec.yLE + (spec.yTE - spec.yLE) * c; }
    function tipY(c) {
      var tipLE = spec.yLE - spec.sweep;
      var tipTE = tipLE - spec.tipChord;
      return tipLE + (tipTE - tipLE) * c;
    }
    function rootSpan(c) {
      return spec.rootGap + Math.sin(c * Math.PI) * spec.fillet;
    }
    function tipSpan(c) {
      return spec.spanLE + (spec.spanTE - spec.spanLE) * c;
    }

    var outline = [];
    var i;
    for (i = 0; i <= N; i++) outline.push(at(tipY(i / N), tipSpan(i / N), 1));
    for (i = N; i >= 0; i--) outline.push(at(rootY(i / N), rootSpan(i / N), 1));
    if (flaps) flaps.push({ pts: outline.slice(), far: !!spec.ghost });
    if (spec.ghost) return;
    var mark = lines.length;
    for (i = 0; i < outline.length; i++) {
      line(lines, outline[i], outline[(i + 1) % outline.length], 0.98, 1.35);
    }
    for (i = 0; i < N; i++) {
      var u0 = i / N;
      var u1 = (i + 1) / N;
      line(lines, at(tipY(u0), tipSpan(u0), -1), at(tipY(u1), tipSpan(u1), -1), 0.72, 1);
      line(lines, at(rootY(u0), rootSpan(u0), -1), at(rootY(u1), rootSpan(u1), -1), 0.4, 0.75);
    }
    line(lines, at(tipY(0), tipSpan(0), 1), at(tipY(0), tipSpan(0), -1), 0.9, 1.15);
    line(lines, at(tipY(1), tipSpan(1), 1), at(tipY(1), tipSpan(1), -1), 0.9, 1.15);
    var rib;
    for (rib = 1; rib <= 3; rib++) {
      var u = rib / 4;
      line(lines, at(rootY(u), rootSpan(u), 1), at(tipY(u), tipSpan(u), 1), 0.62, 0.85);
      line(lines, at(rootY(u), rootSpan(u) + 0.15, 1), at(rootY(u), rootSpan(u) + 0.15, -1), 0.55, 0.8);
    }

    var bands = 4;
    var b;
    for (b = 0; b <= bands; b++) {
      var prev = null;
      for (i = 0; i <= N; i++) {
        var u = i / N;
        var span = rootSpan(u) * (b / bands);
        var arch = Math.sin((b / bands) * Math.PI) * spec.cover;
        var p = at(rootY(u), span, 1);
        p.x += bx * arch;
        p.z += bz * arch;
        if (prev) line(lines, prev, p, b === 0 || b === bands ? 0.82 : 0.4, 0.9);
        prev = p;
      }
    }
    for (i = 0; i <= N; i += 2) {
      var u = i / N;
      line(lines, at(rootY(u), 0.04, 1), at(rootY(u), rootSpan(u), 1), 0.5, 0.8);
    }

    var row;
    var col;
    for (row = 0; row <= 14; row++) {
      for (col = 0; col <= 8; col++) {
        var u = row / 14;
        var v = col / 8;
        var span = rootSpan(u) + (tipSpan(u) - rootSpan(u)) * v;
        var y = rootY(u) + (tipY(u) - rootY(u)) * v;
        var face = at(y, span, 1);
        var back = at(y, span, -1);
        var lift = 0.22 - v * 0.18;
        dots.push({ x: face.x, y: face.y, z: face.z, nx: bx, ny: lift, nz: bz, tile: 0, flap: 1 });
        dots.push({ x: back.x, y: back.y, z: back.z, nx: -bx, ny: lift, nz: -bz, tile: 0, flap: 1 });
      }
    }
    for (i = mark; i < lines.length; i++) lines[i].kind = "flap";
  }

  function addFlaps(lines, dots, flaps) {
    var sides = [1.02, -1.02];
    var s;
    for (s = 0; s < sides.length; s++) {
      var ghost = sides[s] < 0;
      addFlap(lines, dots, {
        phi: sides[s], lee: 0.94, thick: 0.32, ghost: ghost,
        yLE: 45.2, yTE: 37.6, sweep: 2.1, tipChord: 4.1,
        spanLE: 3.15, spanTE: 2.55, rootGap: 0.04, fillet: 0.62, cover: 0.4
      }, flaps);
      addFlap(lines, dots, {
        phi: sides[s], lee: 0.9, thick: 0.48, ghost: ghost,
        yLE: 20.4, yTE: 2.6, sweep: 5.1, tipChord: 8.2,
        spanLE: 5.15, spanTE: 3.85, rootGap: 0.06, fillet: 1.25, cover: 0.62
      }, flaps);
    }
  }

  function buildShip() {
    var dots = [];
    var lines = [];
    var rng = mulberry32(0x51a1);
    var y;
    var th;
    for (y = 0.4; y <= SHIP; y += 0.48) {
      var rad = shipRadius(y);
      var dth = 0.5 / Math.max(0.4, rad);
      for (th = 0; th < Math.PI * 2; th += dth) {
        if (Math.sin(th) < -0.15 && rng() > 0.15) continue;
        var tile = y < SHIP - 1.2 && y > 6 && Math.abs(angleDiff(th, Math.PI)) < 1.02;
        dots.push({
          x: rad * Math.cos(th), y: y, z: rad * Math.sin(th),
          nx: Math.cos(th), ny: 0, nz: Math.sin(th),
          tile: tile ? 1 : 0
        });
      }
    }
    silhouette(lines, 0.2, SHIP - 0.05, shipRadius);
    var k;
    for (k = 1; k < 8; k++) cylRing(lines, (SHIP - NOSE) * k / 8, R, 0.55, 0.9);
    for (k = 1; k <= 6; k++) {
      var dist = (NOSE * k) / 7;
      cylRing(lines, SHIP - dist, ogive(dist, NOSE, R), 0.5, 0.8);
    }
    cylRing(lines, SHIP - 2.2, ogive(2.2, NOSE, R) * 0.92, 0.7, 1);
    line(lines, { x: 0, y: SHIP, z: 0 }, { x: 0.01, y: SHIP - 0.01, z: 0 }, 1, 1.2);

    var edge = 1.02;
    var ye;
    for (ye = 7; ye < SHIP - NOSE + 1; ye += 1.6) {
      line(lines,
        { x: R * Math.cos(Math.PI - edge), y: ye, z: R * Math.sin(Math.PI - edge) },
        { x: R * Math.cos(Math.PI - edge), y: ye + 1.5, z: R * Math.sin(Math.PI - edge) },
        0.85, 1.05);
      line(lines,
        { x: R * Math.cos(Math.PI + edge), y: ye, z: R * Math.sin(Math.PI + edge) },
        { x: R * Math.cos(Math.PI + edge), y: ye + 1.5, z: R * Math.sin(Math.PI + edge) },
        0.85, 1.05);
    }
    line(lines,
      { x: -R * 0.15, y: 2, z: R * 0.98 },
      { x: -R * 0.15, y: SHIP - NOSE, z: R * 0.98 },
      0.7, 1);
    line(lines,
      { x: R * 0.15, y: 2, z: R * 0.98 },
      { x: R * 0.15, y: SHIP - NOSE, z: R * 0.98 },
      0.55, 0.8);

    var flaps = [];
    addFlaps(lines, dots, flaps);
    addHex(lines);
    addShipEngines(lines, dots);
    return {
      dots: dots, lines: lines, flaps: flaps,
      kind: "ship", length: SHIP,
      radiusAt: shipRadius,
      pivotX: 0, pivotY: SHIP / 2
    };
  }

  function angleDiff(a, b) {
    var d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function addHex(arr) {
    var rad = R * 0.98;
    var span = 0.72;
    var y;
    var row = 0;
    for (y = 7.2; y < SHIP - NOSE + 2; y += 0.78) {
      var shift = (row % 2) * span * 0.5;
      row++;
      var s;
      for (s = -4.2 + shift; s <= 4.2; s += span) {
        var th = Math.PI + s / rad;
        if (Math.abs(s) > 4.15) continue;
        var cx = rad * Math.cos(th);
        var cz = rad * Math.sin(th);
        var hx = -Math.sin(th);
        var hz = Math.cos(th);
        var hr = 0.3;
        var pts = [];
        var k;
        for (k = 0; k < 6; k++) {
          var a = (Math.PI / 6) + (k / 6) * Math.PI * 2;
          pts.push({
            x: cx + Math.cos(a) * hr * hx,
            y: y + Math.sin(a) * hr,
            z: cz + Math.cos(a) * hr * hz
          });
        }
        for (k = 0; k < 6; k++) line(arr, pts[k], pts[(k + 1) % 6], 0.42, 0.7);
      }
    }
  }

  function addShipEngines(lines, dots) {
    var i;
    var vac = [
      { x: 0, z: 0.2 },
      { x: 0.9, z: -0.45 },
      { x: -0.9, z: -0.45 }
    ];
    var sl = [];
    for (i = 0; i < 3; i++) {
      var a = (i / 3) * Math.PI * 2 + 0.4;
      sl.push({ x: Math.cos(a) * 2.15, z: Math.sin(a) * 2.15 });
    }
    vac.forEach(function (p) { bell(lines, dots, p.x, p.z, 1.3, 2.4, 0.72); });
    sl.forEach(function (p) { bell(lines, dots, p.x, p.z, 1.1, 1.55, 0.48); });
  }

  function bell(lines, dots, x, z, yTop, len, radius) {
    var n = 10;
    var i;
    for (i = 0; i < n; i++) {
      var t0 = (i / n) * Math.PI * 2;
      var t1 = ((i + 1) / n) * Math.PI * 2;
      line(lines,
        { x: x + Math.cos(t0) * radius * 0.45, y: yTop, z: z + Math.sin(t0) * radius * 0.45 },
        { x: x + Math.cos(t0) * radius, y: yTop - len, z: z + Math.sin(t0) * radius },
        0.8, 0.9);
      line(lines,
        { x: x + Math.cos(t0) * radius, y: yTop - len, z: z + Math.sin(t0) * radius },
        { x: x + Math.cos(t1) * radius, y: yTop - len, z: z + Math.sin(t1) * radius },
        0.85, 0.9);
    }
    var rng = mulberry32((Math.round(x * 17 + z * 31 + yTop * 13) ^ 0xbe11) >>> 0);
    var k;
    for (k = 0; k < 8; k++) {
      var a = rng() * Math.PI * 2;
      dots.push({
        x: x + Math.cos(a) * radius * 0.7,
        y: yTop - len * (0.3 + rng() * 0.7),
        z: z + Math.sin(a) * radius * 0.7,
        nx: Math.cos(a), ny: -0.4, nz: Math.sin(a), tile: 0
      });
    }
  }

  function buildBooster() {
    var dots = [];
    var lines = [];
    var rng = mulberry32(0xb007);
    var y;
    var th;
    for (y = 2.2; y <= BOOST - HOT; y += 0.5) {
      var dth = 0.52 / R;
      for (th = 0; th < Math.PI * 2; th += dth) {
        if (Math.sin(th) < -0.18 && rng() > 0.12) continue;
        dots.push({
          x: R * Math.cos(th), y: y, z: R * Math.sin(th),
          nx: Math.cos(th), ny: 0, nz: Math.sin(th), tile: 0
        });
      }
    }
    silhouette(lines, 2.4, BOOST - HOT, function () { return R; });
    var yy = 3.2;
    while (yy < BOOST - HOT) {
      cylRing(lines, yy, R, 0.62, 0.95);
      yy += 1.83;
    }
    var s;
    for (s = 0; s < 6; s++) {
      var ths = YAW + 0.5 + s * 0.42;
      line(lines,
        { x: R * Math.cos(ths), y: 4, z: R * Math.sin(ths) },
        { x: R * Math.cos(ths), y: BOOST - HOT - 1, z: R * Math.sin(ths) },
        0.28, 0.7);
    }
    line(lines,
      { x: R * 0.72, y: 5, z: R * 0.72 },
      { x: R * 0.78, y: BOOST - 8, z: R * 0.7 },
      0.75, 1.05);
    line(lines,
      { x: R * 0.55, y: 5, z: R * 0.82 },
      { x: R * 0.6, y: BOOST - 8, z: R * 0.8 },
      0.45, 0.8);
    line(lines,
      { x: (R + 0.55) * Math.cos(0.42), y: 9.2, z: (R + 0.55) * Math.sin(0.42) },
      { x: (R + 0.62) * Math.cos(0.42), y: BOOST - 14, z: (R + 0.62) * Math.sin(0.42) },
      0.88, 1.25, "fin");
    line(lines,
      { x: (R + 0.55) * Math.cos(2.72), y: 9.2, z: (R + 0.55) * Math.sin(2.72) },
      { x: (R + 0.62) * Math.cos(2.72), y: BOOST - 14, z: (R + 0.62) * Math.sin(2.72) },
      0.7, 1.1, "fin");

    skirt(lines);
    hotStage(lines, dots);
    gridFins(lines);
    catchPins(lines);
    boosterEngines(lines, dots);
    var c;
    for (c = 0; c < 8; c++) {
      var a = (c / 8) * Math.PI * 2;
      if (Math.sin(a) < 0) continue;
      cylRing(lines, 6.2, 0.01, 0, 0);
      var cr = 0.45;
      ringSmall(lines, R * 0.82 * Math.cos(a), 6.4, R * 0.82 * Math.sin(a), cr);
    }
    return {
      dots: dots, lines: lines, flaps: [],
      kind: "booster", length: BOOST,
      radiusAt: function (y) { return y < 5.6 ? R * 1.12 : R; },
      pivotX: 0, pivotY: BOOST / 2
    };
  }

  function ringSmall(arr, x, y, z, r) {
    var n = 8;
    var i;
    for (i = 0; i < n; i++) {
      var t0 = (i / n) * Math.PI * 2;
      var t1 = ((i + 1) / n) * Math.PI * 2;
      line(arr,
        { x: x + Math.cos(t0) * r, y: y, z: z + Math.sin(t0) * r * 0.6 },
        { x: x + Math.cos(t1) * r, y: y, z: z + Math.sin(t1) * r * 0.6 },
        0.6, 0.8);
    }
  }

  function skirt(arr) {
    var y0 = 5.6;
    var y1 = 8.4;
    var i;
    for (i = 0; i <= 16; i++) {
      var t = (i / 16) * Math.PI * 2;
      if (Math.sin(t) < -0.2) continue;
      var r0 = R * 1.02;
      var r1 = R * 1.18;
      line(arr,
        { x: r0 * Math.cos(t), y: y1, z: r0 * Math.sin(t) },
        { x: r1 * Math.cos(t), y: y0, z: r1 * Math.sin(t) },
        0.75, 0.9);
    }
    cylRing(arr, y0, R * 1.18, 0.8, 1);
    cylRing(arr, y1, R * 1.02, 0.7, 0.9);
  }

  function hotStage(lines, dots) {
    var y0 = BOOST - HOT;
    var y1 = BOOST - 0.15;
    var r = R * 1.06;
    var n = 14;
    var i;
    cylRing(lines, y0, r, 0.9, 1.15);
    cylRing(lines, y1, r, 0.9, 1.15);
    for (i = 0; i < n; i++) {
      var t = (i / n) * Math.PI * 2;
      if (Math.sin(t) < -0.3) continue;
      var open = i % 2 === 0;
      line(lines,
        { x: r * Math.cos(t), y: y0, z: r * Math.sin(t) },
        { x: r * Math.cos(t), y: y1, z: r * Math.sin(t) },
        open ? 0.9 : 0.35, 1);
      if (!open) {
        var y;
        for (y = y0; y < y1; y += 0.3) {
          dots.push({
            x: r * Math.cos(t), y: y, z: r * Math.sin(t),
            nx: Math.cos(t), ny: 0, nz: Math.sin(t), tile: 0
          });
        }
      }
    }
  }

  function gridFins(arr) {
    /* Super Heavy waffle grid fins: four short, nearly square plates just
       below the hot-stage ring, not the long wing-like plates of a first
       sketch. Span is a few meters off the hull. */
    var angles = [0.72, 2.28, 3.86, 5.42];
    angles.forEach(function (phi) {
      var y0 = BOOST - 10.4;
      var y1 = y0 + 5.6;
      var inner = R + 0.05;
      var outer = R + 5.15;
      var ox = Math.cos(phi);
      var oz = Math.sin(phi);
      var px = -oz;
      var pz = ox;
      function corner(rad, y, side) {
        return {
          x: ox * rad + px * side,
          y: y,
          z: oz * rad + pz * side
        };
      }
      var thick = 0.22;
      line(arr, corner(inner, y0, -thick), corner(outer, y0, -thick), 1, 1.7, "fin");
      line(arr, corner(outer, y0, -thick), corner(outer, y1, -thick), 1, 1.7, "fin");
      line(arr, corner(outer, y1, -thick), corner(inner, y1, -thick), 1, 1.7, "fin");
      line(arr, corner(inner, y1, -thick), corner(inner, y0, -thick), 1, 1.7, "fin");
      line(arr, corner(inner, y0, thick), corner(outer, y0, thick), 0.7, 1.15, "fin");
      line(arr, corner(outer, y0, thick), corner(outer, y1, thick), 0.7, 1.15, "fin");
      line(arr, corner(outer, y1, thick), corner(inner, y1, thick), 0.7, 1.15, "fin");
      line(arr, corner(inner, y1, thick), corner(inner, y0, thick), 0.7, 1.15, "fin");
      var g;
      for (g = 1; g <= 6; g++) {
        var y = y0 + ((y1 - y0) * g) / 7;
        line(arr, corner(inner, y, 0), corner(outer, y, 0), 0.94, 1.05, "fin");
      }
      for (g = 1; g <= 6; g++) {
        var rad = inner + ((outer - inner) * g) / 7;
        line(arr, corner(rad, y0, 0), corner(rad, y1, 0), 0.94, 1.05, "fin");
      }
    });
  }

  function drawBoosterFins(ctx, pose, cam, alpha) {
    var angles = [0.72, 2.28, 3.86, 5.42];
    var i;
    ctx.save();
    for (i = 0; i < angles.length; i++) {
      var phi = angles[i];
      var y0 = BOOST - 10.4;
      var y1 = y0 + 5.6;
      var inner = R + 0.05;
      var outer = R + 5.15;
      var ox = Math.cos(phi);
      var oz = Math.sin(phi);
      var px = -oz;
      var pz = ox;
      var corners = [
        { x: ox * inner, y: y0, z: oz * inner },
        { x: ox * outer, y: y0, z: oz * outer },
        { x: ox * outer, y: y1, z: oz * outer },
        { x: ox * inner, y: y1, z: oz * inner }
      ];
      var proj = corners.map(function (p) { return project(xform(p, pose), cam); });
      ctx.beginPath();
      ctx.moveTo(proj[0].x, proj[0].y);
      ctx.lineTo(proj[1].x, proj[1].y);
      ctx.lineTo(proj[2].x, proj[2].y);
      ctx.lineTo(proj[3].x, proj[3].y);
      ctx.closePath();
      ctx.fillStyle = SKY;
      ctx.globalAlpha = alpha;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.55;
      ctx.globalAlpha = alpha;
      ctx.stroke();
      var g;
      ctx.lineWidth = 1.05;
      ctx.globalAlpha = alpha * 0.88;
      for (g = 1; g <= 6; g++) {
        var yy = y0 + ((y1 - y0) * g) / 7;
        var a = project(xform({ x: ox * inner, y: yy, z: oz * inner }, pose), cam);
        var b = project(xform({ x: ox * outer, y: yy, z: oz * outer }, pose), cam);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (g = 1; g <= 6; g++) {
        var rad = inner + ((outer - inner) * g) / 7;
        var c = project(xform({ x: ox * rad, y: y0, z: oz * rad }, pose), cam);
        var d = project(xform({ x: ox * rad, y: y1, z: oz * rad }, pose), cam);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function catchPins(arr) {
    var angles = [1.3, 2.9, 4.5, 6.0];
    angles.forEach(function (phi) {
      var ox = Math.cos(phi);
      var oz = Math.sin(phi);
      var y = BOOST - 6.4;
      line(arr,
        { x: ox * R, y: y, z: oz * R },
        { x: ox * (R + 0.7), y: y, z: oz * (R + 0.7) },
        0.9, 1.4, "fin");
      line(arr,
        { x: ox * (R + 0.7), y: y - 0.35, z: oz * (R + 0.7) },
        { x: ox * (R + 0.7), y: y + 0.35, z: oz * (R + 0.7) },
        0.9, 1.3, "fin");
    });
  }

  function boosterEngines(lines, dots) {
    var rings = [
      { n: 20, rad: 3.85, len: 3.1, bell: 0.62 },
      { n: 10, rad: 2.2, len: 2.6, bell: 0.55 },
      { n: 3, rad: 0.75, len: 2.8, bell: 0.58 }
    ];
    rings.forEach(function (ring) {
      var i;
      for (i = 0; i < ring.n; i++) {
        var a = (i / ring.n) * Math.PI * 2 + 0.1;
        if (Math.sin(a) < -0.05 && ring.n > 3) continue;
        bell(lines, dots, Math.cos(a) * ring.rad, Math.sin(a) * ring.rad, 5.4, ring.len + 1.1, ring.bell + 0.12);
      }
    });
  }

  function buildTowerLines(cx, z0, scale) {
    var arr = [];
    var sc = scale || 1;
    var hw = 5.15 * sc;
    var zc = z0 || 0;
    var top = TOWER * sc;
    var corners = [
      { x: cx - hw, z: zc - hw },
      { x: cx + hw, z: zc - hw },
      { x: cx + hw, z: zc + hw },
      { x: cx - hw, z: zc + hw }
    ];
    var i;
    corners.forEach(function (c) {
      line(arr, { x: c.x, y: 0, z: c.z }, { x: c.x, y: top, z: c.z }, 0.98, 1.85);
      line(arr, { x: c.x + 0.62 * sc, y: 0, z: c.z }, { x: c.x + 0.62 * sc, y: top, z: c.z }, 0.7, 1.25);
      line(arr, { x: c.x, y: 0, z: c.z + 0.58 * sc }, { x: c.x, y: top, z: c.z + 0.58 * sc }, 0.58, 1.15);
    });
    var bay = 7.4 * sc;
    var y;
    for (y = bay; y < top; y += bay) {
      var f;
      for (f = 0; f < 4; f++) {
        var a = corners[f];
        var b = corners[(f + 1) % 4];
        line(arr, { x: a.x, y: y, z: a.z }, { x: b.x, y: y, z: b.z }, 0.72, 1.15);
        line(arr, { x: a.x, y: y - bay, z: a.z }, { x: b.x, y: y, z: b.z }, 0.5, 0.95);
        line(arr, { x: b.x, y: y - bay, z: b.z }, { x: a.x, y: y, z: a.z }, 0.5, 0.95);
      }
      if (Math.round(y / bay) % 3 === 0) {
        line(arr, { x: cx - hw - 0.6 * sc, y: y, z: zc - hw }, { x: cx + hw + 0.6 * sc, y: y, z: zc - hw }, 0.62, 1.05);
        line(arr, { x: cx - hw - 0.6 * sc, y: y, z: zc + hw }, { x: cx + hw + 0.6 * sc, y: y, z: zc + hw }, 0.62, 1.05);
      }
    }
    line(arr, { x: cx - hw, y: top, z: zc - hw }, { x: cx + hw, y: top, z: zc - hw }, 0.95, 1.25);
    line(arr, { x: cx - hw, y: top, z: zc + hw }, { x: cx + hw, y: top, z: zc + hw }, 0.95, 1.25);
    line(arr, { x: cx - hw, y: top, z: zc - hw }, { x: cx - hw, y: top, z: zc + hw }, 0.9, 1.15);
    line(arr, { x: cx + hw, y: top, z: zc - hw }, { x: cx + hw, y: top, z: zc + hw }, 0.9, 1.15);
    line(arr, { x: cx - hw, y: top + 2.4 * sc, z: zc - hw }, { x: cx + hw, y: top + 2.4 * sc, z: zc - hw }, 0.9, 1.2);
    line(arr, { x: cx - hw, y: top + 2.4 * sc, z: zc + hw }, { x: cx + hw, y: top + 2.4 * sc, z: zc + hw }, 0.9, 1.2);
    line(arr, { x: cx - hw, y: top, z: zc - hw }, { x: cx - hw, y: top + 2.4 * sc, z: zc - hw }, 0.85, 1.1);
    line(arr, { x: cx + hw, y: top, z: zc + hw }, { x: cx + hw, y: top + 2.4 * sc, z: zc + hw }, 0.85, 1.1);
    line(arr, { x: cx, y: top + 2.4 * sc, z: zc }, { x: cx, y: top + 11 * sc, z: zc }, 0.95, 1.2);
    line(arr, { x: cx - 1.4 * sc, y: top + 8.6 * sc, z: zc }, { x: cx + 1.4 * sc, y: top + 8.6 * sc, z: zc }, 0.8, 1);
    line(arr, { x: cx + hw, y: top - 1 * sc, z: zc }, { x: cx + hw + 7 * sc, y: top - 1 * sc, z: zc }, 0.8, 1.15);
    line(arr, { x: cx + hw + 7 * sc, y: top - 1 * sc, z: zc }, { x: cx + hw + 7 * sc, y: top - 4.2 * sc, z: zc }, 0.75, 1.05);
    line(arr, { x: cx + hw - 0.4, y: 8, z: zc + hw }, { x: cx + hw - 0.4, y: top - 2, z: zc + hw }, 0.55, 1);
    return arr;
  }

  function buildPadLines(cramped) {
    var arr = [];
    var top = DECK + 1.7;
    var bot = DECK - 1.6;
    var outer = 13.2;
    var inner = 6.4;
    cylRing(arr, top, outer, 0.98, 1.55);
    cylRing(arr, top, inner, 0.88, 1.2);
    cylRing(arr, bot, outer * 0.97, 0.92, 1.35);
    var i;
    for (i = 0; i < 12; i++) {
      var t = (i / 12) * Math.PI * 2;
      line(arr,
        { x: Math.cos(t) * outer, y: bot, z: Math.sin(t) * outer },
        { x: Math.cos(t) * outer, y: top, z: Math.sin(t) * outer },
        0.82, 1.3);
    }
    /* Massive splayed OLM columns are drawn by drawMountLegs. */
    cylRing(arr, 0.08, 26.5, 0.28, 1.05);
    line(arr, { x: 15.5, y: 0, z: 8 }, { x: 15.5, y: DECK + 1.2, z: 8 }, 0.7, 1.15);
    line(arr, { x: 18.2, y: 0, z: 8 }, { x: 18.2, y: DECK + 1.2, z: 8 }, 0.7, 1.15);
    var stair;
    for (stair = 0; stair < 7; stair++) {
      var sy = 1.4 + stair * 1.7;
      line(arr, { x: 15.5, y: sy, z: 8 }, { x: 18.2, y: sy, z: 8 }, 0.55, 1);
    }
    line(arr, { x: 8.5, y: top + 0.4, z: 9 }, { x: 12.5, y: top + 3.6, z: 9 }, 0.75, 1.2);
    line(arr, { x: 12.5, y: top + 3.6, z: 9 }, { x: 12.5, y: top + 0.2, z: 9 }, 0.7, 1.15);
    var tanks = cramped ? [] : [-46, -41.2, -36.6, -32.2];
    tanks.forEach(function (x, idx) {
      var h = 11 + (idx % 2) * 4.5;
      var r = 1.7;
      line(arr, { x: x - r, y: 0, z: -16 }, { x: x - r, y: h, z: -16 }, 0.55, 1.05);
      line(arr, { x: x + r, y: 0, z: -16 }, { x: x + r, y: h, z: -16 }, 0.55, 1.05);
      line(arr, { x: x - r, y: h, z: -16 }, { x: x, y: h + 1.6, z: -16 }, 0.5, 1);
      line(arr, { x: x + r, y: h, z: -16 }, { x: x, y: h + 1.6, z: -16 }, 0.5, 1);
      line(arr, { x: x - r, y: h * 0.35, z: -16 }, { x: x + r, y: h * 0.35, z: -16 }, 0.4, 1);
      line(arr, { x: x - r, y: h * 0.7, z: -16 }, { x: x + r, y: h * 0.7, z: -16 }, 0.4, 1);
      if (idx) line(arr, { x: tanks[idx - 1], y: 2.2, z: -16 }, { x: x, y: 2.2, z: -16 }, 0.4, 1);
    });
    line(arr, { x: -26, y: 0, z: -8 }, { x: -26, y: 22, z: -8 }, 0.4, 1);
    line(arr, { x: -28.2, y: 20, z: -8 }, { x: -23.8, y: 20, z: -8 }, 0.35, 1);
    return arr;
  }

  function create(w, h, cramped) {
    var ship = buildShip();
    var booster = buildBooster();
    var towerX = -21;
    var tower = buildTowerLines(towerX);
    var pad = buildPadLines(cramped);
    var marginTop = cramped ? 108 : 76;
    var marginBot = cramped ? 252 : 46;
    var scale = (h - marginTop - marginBot) / (TOWER + 8);
    var cam = {
      scale: scale,
      ox: w * (cramped ? 0.36 : 0.5),
      oy: h - marginBot,
      lookX: 0,
      lookY: 0,
      yaw: YAW
    };
    var ui = layoutUI(cam, w, h, cramped);
    var model = {
      w: w, h: h, cramped: cramped,
      ship: ship, booster: booster, tower: tower, pad: pad,
      tower2: buildTowerLines(-16),
      towerX: towerX,
      cam0: cam,
      ui: ui,
      mission: null,
      rng: mulberry32(0x11fe)
    };
    global.Vehicle.current = model;
    return model;
  }

  function layoutUI(cam, w, h, cramped) {
    function P(x, y, z) { return project({ x: x, y: y, z: z || 0 }, cam); }
    var tip = P(0, BELL + BOOST + SHIP, 0);
    var ground = P(0, 0, 0);
    var mid = P(0, 80, 0);
    var side = P(11, 90, 0);
    var towerL = P(-21 - 4.1, 120, 0);
    var compW = cramped ? 62 : 86;
    var compH = compW * 0.72;
    var compAnchor = P(cramped ? 16 : 30, 0, 8);
    var comp = {
      x: cramped ? 16 : Math.min(w - compW - 16, compAnchor.x + 8),
      y: cramped ? ground.y + 10 : ground.y - compH - 6,
      w: compW,
      h: compH
    };
    var bezel = Math.max(6, compW * 0.1);
    return {
      yTip: tip.y,
      base: ground.y,
      cx: mid.x,
      hw: Math.abs(side.x - mid.x),
      leftReach: towerL.x,
      rightReach: side.x,
      comp: comp,
      screen: {
        x: comp.x + bezel,
        y: comp.y + bezel * 0.55,
        w: comp.w - bezel * 2,
        h: Math.max(16, comp.h * 0.52)
      },
      anchors: {
        nose: { x: tip.x + 8, y: tip.y + 4 },
        ship: { x: P(R + 2.2, BELL + BOOST + 30, 0).x, y: P(R + 2.2, BELL + BOOST + 30, 0).y },
        home: cramped ? { x: 34, y: ground.y - 28 } : coastSpot(cam, -598, 22),
        dish: coastSpot(cam, cramped ? -110 : -452, 14),
        stadium: cramped ? { x: w - 168, y: ground.y - 34 } : coastSpot(cam, -268, 48),
        memorial: cramped ? { x: w - 46, y: ground.y - 72 } : coastSpot(cam, 528, 108),
        office: coastSpot(cam, cramped ? 70 : 210, 26),
        terminal: { x: comp.x + comp.w * 0.72, y: comp.y + comp.h * 0.28 },
        keys: { x: comp.x + comp.w * 0.35, y: comp.y + comp.h * 0.82 }
      },
      engines: [P(0, BELL, 2)],
      deckY: P(0, DECK, 0).y
    };
  }

  /* Flight profile. Cinematic clock (about 50 s) in the same order as a
     Starship flight, scaled down from public Flight 5 / Flight 6 timing.

     Real beat (approx)          Clock    What the picture shows
     -------------------------   -----    ---------------------------------
     T-3 s  QD arm retracts      0-1.5    arm swings off the ship
     T+0    Raptor startup       1.5-2.6  deluge, plume grows from the mount
     T+2 s  liftoff              2.6-5    slow rise, clamps open
     T+8 s  tower clear          5-7.2    stack above the tower, still near vertical
     T+60 s max-Q                7.2-10.4 pitched ~20°, engines dip
     T+2:40 MECO / hot stage     10.6-13  ship Raptors light while still mated,
                                          exhaust leaves the vented ring, then
                                          the ship pulls away along its axis
     +10 s  booster flip         13-17    one continuous rotation, engines
                                          swing to face back toward the pad
     +40 s  boostback            14-18    plume toward the launch site
     +6 min descent              16-21    arrives beside the tower still tilted, arms open
     landing burn                21-24    two seconds tilting upright, plume on
     hover                       24-25    vertical, beside the open arms, at least a second
     catch                       25-27    arms close over a second, then a small settle
     pullback                    28-33    tower shrinks and drops off screen
     orbit                       34-43    globe fades in only after the tower is gone
     deorbit                     41-43    engines face along the velocity
     reentry                     44-51    ship fades in from above, tower already in frame
     flip, hover, catch          51-57    two-second flip, hover, arms close
     reset                       58-61    tower and ship fade together

     The pose is a pure function of t. The tilt, the flip, and the arm close
     are linear over their own holds, so each one stays readable at playback
     speed. The globe never shares the frame with the launch tower. The second
     tower is on screen for the whole descent. */

  var T_SPLIT = 12.2;
  var CATCH_X = -8;
  var CATCH_Y = 92;
  var CATCH2_X = 5.4;
  var CATCH2_Y = 86;
  var CATCH2_Z = 3.4;
  var T_END = 67.2;

  var ANCHOR_Y = [
    { t: 0, v: BELL }, { t: 2.55, v: BELL },
    { t: 3.4, v: BELL + 8 }, { t: 4.6, v: BELL + 32 },
    { t: 6.2, v: BELL + 86 }, { t: 8.4, v: BELL + 176 },
    { t: 10.6, v: BELL + 292 }, { t: 12.2, v: BELL + 400 }
  ];
  var ANCHOR_X = [
    { t: 0, v: 0 }, { t: 4.8, v: 0 },
    { t: 6.6, v: 8 }, { t: 8.6, v: 22 },
    { t: 10.6, v: 40 }, { t: 12.2, v: 58 }
  ];
  var ANCHOR_A = [
    { t: 0, v: 0 }, { t: 4.8, v: 0 },
    { t: 6.5, v: -8 }, { t: 8.6, v: -18 },
    { t: 10.6, v: -28 }, { t: 12.2, v: -34 }
  ];

  function smooth(t) {
    if (t < 0) return 0;
    if (t > 1) return 1;
    return t * t * (3 - 2 * t);
  }

  function clamp(t, a, b) {
    return t < a ? a : t > b ? b : t;
  }

  function mix(a, b, u) {
    return a + (b - a) * u;
  }

  function lin(keys, t) {
    if (t <= keys[0].t) return keys[0].v;
    var i;
    for (i = 1; i < keys.length; i++) {
      if (t <= keys[i].t) {
        var a = keys[i - 1];
        var b = keys[i];
        var u = (t - a.t) / (b.t - a.t);
        return a.v + (b.v - a.v) * u;
      }
    }
    return keys[keys.length - 1].v;
  }

  function catmull(keys, t) {
    if (t <= keys[0].t) return keys[0].v;
    if (t >= keys[keys.length - 1].t) return keys[keys.length - 1].v;
    var i = 1;
    while (i < keys.length - 1 && t > keys[i].t) i++;
    var p0 = keys[Math.max(0, i - 2)].v;
    var p1 = keys[i - 1].v;
    var p2 = keys[i].v;
    var p3 = keys[Math.min(keys.length - 1, i + 1)].v;
    var u = (t - keys[i - 1].t) / (keys[i].t - keys[i - 1].t);
    var u2 = u * u;
    var u3 = u2 * u;
    return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
  }

  function ramp(t, a, b) {
    if (t <= a) return 0;
    if (t >= b) return 1;
    return smooth((t - a) / (b - a));
  }

  function span(t, a, b) {
    if (t <= a) return 0;
    if (t >= b) return 1;
    return (t - a) / (b - a);
  }

  function hash(i) {
    var x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function fract(x) {
    return x - Math.floor(x);
  }

  function bodyPose(x, y, rot, pivotY) {
    return {
      x: x, y: y, z: 0, rot: rot, pivotX: 0, pivotY: pivotY,
      thrust: 0, plasma: 0, door: 0
    };
  }

  function stackBodies(ax, ay, ang) {
    var a = ang * Math.PI / 180;
    var s = Math.sin(a);
    var c = Math.cos(a);
    return {
      booster: bodyPose(ax - s * (BOOST / 2), ay + c * (BOOST / 2), ang, BOOST / 2),
      ship: bodyPose(ax - s * (BOOST + SHIP / 2), ay + c * (BOOST + SHIP / 2), ang, SHIP / 2)
    };
  }

  function slide(pose, dist, drot) {
    var a = pose.rot * Math.PI / 180;
    return bodyPose(
      pose.x - Math.sin(a) * dist,
      pose.y + Math.cos(a) * dist,
      pose.rot + drot,
      pose.pivotY
    );
  }

  function blendCam(a, b, u) {
    return {
      scale: mix(a.scale, b.scale, u),
      ox: mix(a.ox, b.ox, u),
      oy: mix(a.oy, b.oy, u),
      lookX: mix(a.lookX, b.lookX, u),
      lookY: mix(a.lookY, b.lookY, u)
    };
  }

  function padPose() {
    return {
      ship: bodyPose(0, BELL + BOOST + SHIP / 2, 0, SHIP / 2),
      booster: bodyPose(0, BELL + BOOST / 2, 0, BOOST / 2),
      qd: 0,
      clamps: 0,
      steam: 0,
      shock: 0,
      sticksOpen: 0.08,
      sticksY: BELL + BOOST - 6.4,
      sticks2Open: 1,
      sticks2Y: CATCH2_Y + (34 - SHIP / 2),
      landShip: null,
      landCam: null,
      useHero: false,
      worldAlpha: 1,
      earthAlpha: 0,
      landIn: 0,
      landShow: 0,
      heroIn: 0,
      padFade: 1,
      depart: 1,
      veil: 0,
      earthIn: 1,
      entry: 0,
      door: 0,
      deorbit: 0,
      ang: -0.35,
      scene: "pad",
      beat: "Pad.",
      t: 0,
      done: false
    };
  }

  function beatFor(t) {
    if (t < 2.9) return "Ship quick-disconnect swinging clear.";
    if (t < 5.2) return "Raptors lighting. Water deluge on the mount.";
    if (t < 10.4) return "Liftoff.";
    if (t < 14.6) return "Tower clear.";
    if (t < 21) return "Max-Q. Engines easing.";
    if (t < 24.6) return "MECO. Ship engines light through the vented ring.";
    if (t < 27.4) return "Hot staging. The ship pulls away.";
    if (t < 29.8) return "Booster flips, engines already lit.";
    if (t < 34.6) return "Boostback burn. Nose toward the pad.";
    if (t < 41.4) return "Coast. Grid fins steering.";
    if (t < 47) return "Landing burn. Thirteen engines.";
    if (t < 50.6) return "Three center engines. Diverting into the arms.";
    if (t < 51.4) return "Near hover between the chopsticks.";
    if (t < 53.6) return "Arms closing over the grid fins.";
    if (t < 56.6) return "Engines off. Booster sits on the arms.";
    if (t < 64) return "Pulling back. Ship climbing to orbit.";
    if (t < 68) return "Ship on orbit.";
    if (t < 72) return "Payload door opening.";
    if (t < 87) return "Satellites leaving the ship, one by one.";
    if (t < 120) return "Arrays unfolding into the notes.";
    if (t < 132.6) return "Starlink to the airliner. In-flight Wi-Fi at 35,000 ft.";
    if (t < 145.6) return "Starlink to the dish in the New Orleans backyard.";
    if (t < 152) return "Deorbit burn. Engines face the direction of flight.";
    if (t < 164) return "Reentry. Plasma on the heat shield.";
    if (t < 170) return "Flaps swing. Engines relight into the flip.";
    if (t < 174) return "Landing burn. Three sea-level Raptors.";
    if (t < 176) return "Ship hovering between the open arms.";
    if (t < 178) return "Arms closing on the catch pins.";
    return "Back on the pad.";
  }

  function legacyClock(real) {
    if (real < 64) return real * 0.5;
    if (real < 143) return 32;
    if (real < 146) return mix(32, 44, smooth((real - 143) / 3));
    var u = Math.min(1, (real - 146) / 34);
    return 44 + u * 23.2;
  }

  var SHOW = 38;

  function storyTime(real) {
    return lin([
      { t: 0, v: 0 },
      { t: 12.5, v: 50 },
      { t: 14.6, v: 72 },
      { t: 20.4, v: 118 },
      { t: 23.6, v: 133 },
      { t: 26.6, v: 146 },
      { t: 34.2, v: 172 },
      { t: 38, v: 180 }
    ], real);
  }

  function poseAt(model, realT) {
    var story = storyTime(realT);
    var pose = poseAtLegacy(model, legacyClock(story));
    pose.t = story;
    pose.realT = realT;
    pose.done = realT >= SHOW;
    pose.beat = beatFor(story);
    if (story >= 50 && story < 146) {
      var intoEarth = ramp(story, 58, 70);
      pose.worldAlpha = 1 - intoEarth;
      pose.padFade = 1 - intoEarth;
      pose.depart = 1 - intoEarth;
      pose.landShow = 0;
      pose.heroIn = 0;
      pose.useHero = false;
      pose.earthAlpha = intoEarth;
      pose.earthIn = intoEarth;
      pose.scene = intoEarth > 0.55 ? "earth" : "pad";
      pose.deorbit = 0;
      pose.entry = 0;
      pose.retro = 0;
      pose.door = ramp(story, 66, 69.2) * (1 - ramp(story, 85.5, 88));
      pose.ang = mix(0.99, 1.084, clamp((story - 64) / 82, 0, 1));
    }
    return pose;
  }

  function poseAtLegacy(model, t) {
    var pose = padPose();
    pose.t = t;
    pose.beat = beatFor(t);
    pose.done = t >= T_END;
    var ax = lin(ANCHOR_X, Math.min(t, T_SPLIT));
    var ay = lin(ANCHOR_Y, Math.min(t, T_SPLIT));
    var ang = lin(ANCHOR_A, Math.min(t, T_SPLIT));
    var stacked = stackBodies(ax, ay, ang);
    var split = stackBodies(lin(ANCHOR_X, T_SPLIT), lin(ANCHOR_Y, T_SPLIT), lin(ANCHOR_A, T_SPLIT));

    if (t <= T_SPLIT) {
      pose.ship = stacked.ship;
      pose.booster = stacked.booster;
    } else {
      var dist = lin([
        { t: T_SPLIT, v: 0 }, { t: 13.5, v: 1.6 }, { t: 15.4, v: 16 },
        { t: 18.5, v: 64 }, { t: 26, v: 210 }, { t: 34, v: 420 }
      ], t);
      pose.ship = slide(split.ship, dist, mix(0, -4, ramp(t, 16, 22)));
      var b0 = split.booster;
      var bx = lin([
        { t: 12.2, v: b0.x },
        { t: 15.0, v: b0.x + 16 },
        { t: 17.2, v: b0.x + 4 },
        { t: 20.0, v: 34 },
        { t: 22.4, v: 10 },
        { t: 24.0, v: CATCH_X + 7 },
        { t: 25.3, v: CATCH_X + 1.5 },
        { t: 26.4, v: CATCH_X },
        { t: 27.6, v: CATCH_X }
      ], t);
      var by = lin([
        { t: 12.2, v: b0.y },
        { t: 15.4, v: b0.y + 42 },
        { t: 17.6, v: b0.y + 22 },
        { t: 20.2, v: CATCH_Y + 160 },
        { t: 22.6, v: CATCH_Y + 40 },
        { t: 24.2, v: CATCH_Y + 8 },
        { t: 25.2, v: CATCH_Y + 1.3 },
        { t: 26.1, v: CATCH_Y - 0.2 },
        { t: 26.9, v: CATCH_Y + 0.05 },
        { t: 27.6, v: CATCH_Y }
      ], t);
      var br = lin([
        { t: 12.2, v: b0.rot },
        { t: 12.7, v: b0.rot },
        { t: 15.0, v: 98 },
        { t: 15.8, v: 92 },
        { t: 17.6, v: 4 },
        { t: 21.0, v: 7 },
        { t: 24.0, v: 1 },
        { t: 27.6, v: 0 }
      ], t);
      pose.booster = bodyPose(bx, by, br, BOOST / 2);
    }

    var bTh = ramp(t, 1.45, 2.45);
    var dip = ramp(t, 7.15, 7.75) * (1 - ramp(t, 8.55, 9.25));
    bTh *= 1 - 0.4 * dip;
    var meco = ramp(t, 10.55, 11.4);
    bTh = bTh * (1 - meco) + 0.1 * meco;
    pose.booster.bells = 3;
    if (t >= T_SPLIT) {
      var residual = 0.18 * (1 - ramp(t, 12.2, 13.2));
      var flipOn = ramp(t, 13.0, 13.9);
      var bb = ramp(t, 14.4, 15.1) * (1 - ramp(t, 16.4, 17.1));
      var land3 = ramp(t, 23.0, 23.7) * (1 - ramp(t, 25.6, 26.3));
      bTh = Math.min(1, residual * (1 - flipOn) + flipOn * (1 - bb) * 0.45 + bb * 0.9 + land3 * 0.72);
      pose.booster.bells = 3;
    }
    pose.booster.thrust = bTh;
    pose.booster.plume = bTh > 0.04 ? bTh : (t > 26.05 && t < 26.85 ? (1 - ramp(t, 26.1, 26.8)) * 0.35 : 0);
    pose.shock = dip;
    pose.ship.thrust = ramp(t, 10.65, 11.75) * (1 - ramp(t, 15.7, 16.5));
    pose.qd = ramp(t, 0.15, 1.55);
    pose.clamps = ramp(t, 2.15, 2.75);
    pose.steam = ramp(t, 1.35, 2.15) * (1 - ramp(t, 6.4, 8.3));

    var pin0 = BELL + BOOST - 6.4;
    var pinCatch = CATCH_Y + (BOOST / 2 - 6.4);
    var trackY = clamp(pose.booster.y + (BOOST / 2 - 6.4), pin0, pinCatch + 4);
    pose.sticksY = t < 20 ? pin0 : mix(pin0, trackY, smooth(span(t, 20, 23.2)));
    pose.sticksOpen = mix(0.08, 0.96, ramp(t, 0.25, 1.7));
    pose.sticksOpen = mix(pose.sticksOpen, 0.06, smooth(span(t, 25.1, 26.4)));

    var follow = ramp(t, 2.65, 6.1);
    var scaleMul = 1 - 0.42 * ramp(t, 2.85, 7.4);
    var scale = model.cam0.scale * scaleMul;
    var targetSy = mix(model.cam0.oy - ay * model.cam0.scale, model.h * 0.58, follow);
    var targetSx = mix(model.cam0.ox, model.w * 0.5, follow);
    var ascentCam = {
      scale: scale,
      ox: targetSx - ax * (1 - follow) * scale,
      oy: targetSy + ay * (1 - follow) * scale,
      lookX: ax * follow,
      lookY: ay * follow
    };
    var handoff = smooth(span(t, 12.25, 13.15));
    var chaseScale = model.cam0.scale * mix(0.58, 0.78, smooth(span(t, 16.4, 21.2)));
    var chase = {
      scale: chaseScale,
      ox: model.w * (model.cramped ? 0.52 : 0.56),
      oy: model.h * 0.5,
      lookX: pose.booster.x,
      lookY: pose.booster.y
    };
    pose.cam = blendCam(ascentCam, chase, handoff);
    var pull = smooth(span(t, 27.6, 30.4));
    var sep = Math.abs(pose.ship.y - pose.booster.y) + Math.abs(pose.ship.x - pose.booster.x) + 70;
    var fit = Math.min(model.cam0.scale * 0.46, (model.h * 0.52) / sep);
    pose.cam = blendCam(pose.cam, {
      scale: Math.max(model.cam0.scale * 0.62, fit),
      ox: model.w * 0.48,
      oy: model.h * 0.4,
      lookX: pose.ship.x,
      lookY: pose.ship.y
    }, pull);
    if (pose.cam.scale < model.cam0.scale * 0.58) pose.cam.scale = model.cam0.scale * 0.58;

    var lx = lin([
      { t: 48.4, v: 120 },
      { t: 56.2, v: 62 },
      { t: 60.4, v: 28 },
      { t: 63.2, v: CATCH2_X + 10 },
      { t: 64.8, v: CATCH2_X },
      { t: 67.2, v: CATCH2_X }
    ], t);
    var ly = lin([
      { t: 48.4, v: 560 },
      { t: 54.6, v: 360 },
      { t: 58.4, v: 200 },
      { t: 62.2, v: CATCH2_Y + 42 },
      { t: 63.8, v: CATCH2_Y + 9 },
      { t: 64.8, v: CATCH2_Y + 1.1 },
      { t: 65.5, v: CATCH2_Y - 0.22 },
      { t: 66.1, v: CATCH2_Y },
      { t: 67.2, v: CATCH2_Y }
    ], t);
    var lrot = lin([
      { t: 48.4, v: 90 },
      { t: 58.6, v: 86 },
      { t: 63.4, v: 0 },
      { t: 67.2, v: 0 }
    ], t);
    pose.landShip = bodyPose(lx, ly, lrot, SHIP / 2);
    pose.landShip.z = mix(0, CATCH2_Z, smooth(span(t, 60.2, 63.6)));
    pose.landShip.thrust = ramp(t, 58.8, 59.8) * (1 - ramp(t, 65.4, 66.1));
    pose.landShip.plume = pose.landShip.thrust > 0.04
      ? pose.landShip.thrust
      : (t > 65.2 && t < 66.05 ? (1 - ramp(t, 65.3, 66.0)) * 0.3 : 0);
    pose.landShip.plasma = ramp(t, 48.6, 49.5) * (1 - ramp(t, 56.8, 58.0));
    var shipPin = clamp(ly + (SHIP / 2 - 8), 70, CATCH2_Y + SHIP / 2 - 6);
    pose.sticks2Y = shipPin;
    pose.sticks2Open = mix(0.96, 0.05, smooth(span(t, 64.6, 65.9)));
    var unit = model.cam0.scale / 5.05;
    var tighten = smooth(span(t, 56.4, 63.2));
    pose.landCam = {
      scale: mix(4.8, 5.3, tighten) * unit * (model.cramped ? 0.9 : 1),
      ox: model.w * 0.5,
      oy: model.h * (model.cramped ? 0.36 : 0.34),
      lookX: lx,
      lookY: ly
    };
    var groundScreen = pose.landCam.oy + pose.landCam.lookY * pose.landCam.scale;
    var navClear = model.h - 156;
    var shipIsHigh = ly > CATCH2_Y + 70;
    if (!shipIsHigh && groundScreen > navClear) {
      var shipScreen = pose.landCam.oy - (ly - pose.landCam.lookY) * pose.landCam.scale;
      var need = groundScreen - navClear;
      var room = Math.max(0, shipScreen - 88);
      pose.landCam.oy -= Math.min(need, room);
      if (need > room) {
        var shipNow = shipScreen - room;
        var worldSpan = (navClear + (need - room)) - shipNow;
        if (worldSpan > 40) {
          pose.landCam.scale = Math.max(1.15, pose.landCam.scale * ((navClear - shipNow) / worldSpan));
          pose.landCam.oy = shipNow + (ly - pose.landCam.lookY) * pose.landCam.scale;
          pose.landCam.oy -= (pose.landCam.oy + pose.landCam.lookY * pose.landCam.scale) - navClear;
        }
      }
    }
    function bellyExtents(cam) {
      var tail = project(xform({ x: 0, y: 0, z: 0 }, pose.landShip), cam);
      var nose = project(xform({ x: 0, y: SHIP, z: 0 }, pose.landShip), cam);
      var dx = nose.x - tail.x;
      var dy = nose.y - tail.y;
      var al = Math.hypot(dx, dy) || 1;
      var ax = dx / al;
      var ay = dy / al;
      var px = -ay;
      var py = ax;
      if (py > 0) { px = -px; py = -py; }
      var dia = al / 5.5;
      var minX = 1e9;
      var minY = 1e9;
      var maxX = -1e9;
      var maxY = -1e9;
      var i;
      for (i = 0; i <= 16; i++) {
        var u = i / 16;
        var r = dia * 0.5;
        if (u > 0.72) r *= Math.cos(((u - 0.72) / 0.28) * Math.PI / 2);
        var flap = dia * 0.22;
        if (u < 0.28) flap = dia * 0.42;
        var x = tail.x + ax * al * u;
        var y = tail.y + ay * al * u;
        var xs = [x + px * (r + flap), x - px * (r + flap)];
        var ys = [y + py * (r + flap), y - py * (r + flap)];
        var k;
        for (k = 0; k < 2; k++) {
          if (xs[k] < minX) minX = xs[k];
          if (ys[k] < minY) minY = ys[k];
          if (xs[k] > maxX) maxX = xs[k];
          if (ys[k] > maxY) maxY = ys[k];
        }
      }
      return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
    }
    var ext = bellyExtents(pose.landCam);
    if (ext.minX < 36) pose.landCam.ox += 36 - ext.minX;
    if (ext.maxX > model.w - 36) pose.landCam.ox -= ext.maxX - (model.w - 36);
    ext = bellyExtents(pose.landCam);
    if (ext.minY < 72) {
      var drop = 72 - ext.minY;
      var gNow = pose.landCam.oy + pose.landCam.lookY * pose.landCam.scale;
      var roomDown = Math.max(0, navClear - gNow);
      if (drop <= roomDown) pose.landCam.oy += drop;
      else {
        pose.landCam.scale = Math.max(1.05, pose.landCam.scale * (1 - (drop - roomDown) / Math.max(120, ly * pose.landCam.scale)));
        pose.landCam.oy = Math.min(navClear, gNow + roomDown) - pose.landCam.lookY * pose.landCam.scale;
      }
    }
    if (pose.landCam.scale < model.cam0.scale * 0.82) pose.landCam.scale = model.cam0.scale * 0.82;
    pose.shipIn = 1;
    pose.depart = 1 - ramp(t, 29.2, 29.9);
    pose.padFade = 1 - ramp(t, 29.5, 30.2);
    pose.satPush = 0;

    pose.worldAlpha = t >= 66.55 ? 0 : (1 - ramp(t, 29.5, 30.2));
    pose.landShow = ramp(t, 48.3, 49.3) * (1 - ramp(t, 66.45, 66.85));
    pose.heroIn = ramp(t, 66.7, 67.15);
    pose.veil = 0;
    pose.earthAlpha = ramp(t, 29.0, 30.5) * (1 - ramp(t, 48.2, 49.4));
    pose.earthIn = ramp(t, 29.0, 30.6);
    pose.landIn = pose.landShow;
    pose.useHero = pose.heroIn > 0.004;
    pose.door = ramp(t, 32.45, 33.2) * (1 - ramp(t, 40.3, 41.15));
    pose.deorbit = ramp(t, 46.5, 47.1) * (1 - ramp(t, 48.2, 48.9));
    pose.retro = ramp(t, 45.6, 46.3) * (1 - ramp(t, 48.4, 49.2));
    pose.entry = ramp(t, 49.3, 50.0) * (1 - ramp(t, 55.0, 56.2));
    pose.ang = 0.98 + Math.max(0, t - 31.0) * 0.008;
    if (pose.landShow > pose.earthAlpha && pose.landShow > 0.5 && pose.heroIn < 0.5) pose.scene = "landing";
    else if (pose.earthAlpha > pose.worldAlpha && t < 50) pose.scene = "earth";
    else pose.scene = "pad";
    return pose;
  }


  function missionSeconds(model, now) {
    var m = model.mission;
    if (!m) return 0;
    if (m.t0 == null) return m.elapsed || 0;
    return (now - m.t0) / 1000;
  }

  function start(model, now) {
    model.mission = { t0: now, elapsed: 0 };
  }

  function stop(model) {
    model.mission = null;
  }

  function hold(model, now) {
    if (!model || !model.mission || model.mission.t0 == null) return;
    model.mission.elapsed = (now - model.mission.t0) / 1000;
    model.mission.t0 = null;
  }

  function resume(model, now) {
    if (!model || !model.mission || model.mission.t0 != null) return;
    model.mission.t0 = now - (model.mission.elapsed || 0) * 1000;
  }

  function seek(model, seconds, now) {
    model.mission = { t0: now - seconds * 1000, elapsed: seconds };
  }

  function fadeCtx(ctx, alpha) {
    if (alpha >= 0.999) return ctx;
    return new Proxy(ctx, {
      get: function (target, prop) {
        var v = target[prop];
        return typeof v === "function" ? v.bind(target) : v;
      },
      set: function (target, prop, value) {
        if (prop === "globalAlpha") target.globalAlpha = alpha * Number(value);
        else target[prop] = value;
        return true;
      }
    });
  }

  function active(model) {
    return !!(model && model.mission);
  }

  function labelAnchors(model, pose) {
    var cam = pose.cam || (pose.landCam && pose.landShow > 0.5 ? pose.landCam : null);
    var spots = {};
    if (!cam) return spots;
    function coast(meters) {
      var pad = project({ x: 0, y: 0, z: 0 }, cam);
      var p = coastSpot(cam, meters, 0);
      return { x: p.x, y: pad.y - 36 };
    }
    spots.home = coast(-598);
    spots.stadium = coast(-268);
    spots.memorial = coast(528);
    spots.dish = coast(-452);
    spots.office = coast(210);
    if (pose.ship && pose.worldAlpha > 0.2) {
      spots.ship = project(xform({ x: 0, y: SHIP, z: 0 }, pose.ship), cam);
    }
    if (model.ui && model.ui.comp && pose.worldAlpha > 0.45) {
      var c = model.ui.comp;
      spots.terminal = { x: c.x + c.w * 0.2, y: c.y - 8 };
      spots.keys = { x: c.x + c.w * 0.55, y: c.y + c.h * 0.2 };
    }
    spots._pad = (pose.worldAlpha || 0) * (pose.padFade == null ? 1 : pose.padFade);
    if ((pose.earthAlpha || 0) > 0.22) spots._pad = 0;
    if ((pose.landShow || 0) > 0.22) spots._pad = 0;
    if ((pose.t || 0) > 119 && (pose.t || 0) < 147) spots._pad = 0;
    return spots;
  }

  function paint(ctx, model, now) {
    var pose = model.mission ? poseAt(model, missionSeconds(model, now)) : padPose();
    if (pose.done) {
      model.mission = null;
      pose = padPose();
    }
    model.last = pose;
    model._cards = [];
    ctx.save();
    if (pose.landShow > 0.004) {
      drawLanding(fadeCtx(ctx, pose.landShow), model, pose);
    }
    if (pose.worldAlpha > 0.004 && !pose.useHero && pose.padFade > 0.004) {
      drawPad(fadeCtx(ctx, pose.worldAlpha * pose.padFade), model, pose);
    }
    if (pose.heroIn > 0.004) {
      var hero = padPose();
      hero.showComputer = true;
      hero.t = 0;
      hero.depart = 1;
      drawPad(fadeCtx(ctx, pose.heroIn), model, hero);
    }
    if (pose.earthAlpha > 0.004) drawEarth(fadeCtx(ctx, pose.earthAlpha), model, pose);
    ctx.restore();
    model._labels = labelAnchors(model, pose);
    ctx.globalAlpha = 1;
    ctx.globalAlpha = 1;
  }

  var PAD_APART = 360;

  function drawHorizon(ctx, cam, model) {
    var g = project({ x: cam.lookX || 0, y: 0, z: 0 }, cam);
    var y = g.y;
    if (y < 8 || y > model.h - 4) return y;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(12, Math.round(y) + 0.5);
    ctx.lineTo(model.w - 12, Math.round(y) + 0.5);
    ctx.stroke();
    var i;
    for (i = 0; i < 110; i++) {
      var x = 16 + ((i * 97) % Math.max(20, model.w - 32));
      var dy = 2 + (i * 17) % 14;
      if (y + dy > model.h - 6) continue;
      ctx.globalAlpha = 0.08 + (i % 4) * 0.03;
      ctx.beginPath();
      ctx.arc(x, y + dy, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return y;
  }

  function drawAnchoredTower(ctx, model, cam, spec) {
    var horizon = project({ x: cam.lookX || 0, y: 0, z: 0 }, cam);
    var dist = Math.abs(spec.x - (cam.lookX || 0));
    var shrink = 260 / (260 + Math.max(200, dist));
    var local = {
      scale: cam.scale * shrink,
      ox: cam.ox,
      oy: horizon.y,
      lookX: cam.lookX || 0,
      lookY: 0,
      yaw: cam.yaw == null ? YAW : cam.yaw
    };
    var top = project({ x: spec.x, y: TOWER, z: 0 }, local);
    var base = project({ x: spec.x, y: 0, z: 0 }, local);
    if (spec.x > 0 && base.x > model.w - 340) {
      local.ox -= base.x - (model.w - 340);
      top = project({ x: spec.x, y: TOWER, z: 0 }, local);
      base = project({ x: spec.x, y: 0, z: 0 }, local);
    }
    if (top.y > model.h + 8 || base.y < -8) return;
    var foot = 10 * local.scale;
    if (base.x - foot < 6 || base.x + foot > model.w - 6) return;
    var shift = spec.x - model.towerX;
    var pose = { x: shift, y: 0, rot: 0, pivotX: 0, pivotY: 0, z: 0 };
    strokeAll(ctx, model.tower, pose, local, spec.alpha);
    drawChopsticks(ctx, local, model.towerX + shift, spec.chopY, spec.open, spec.alpha);
    var feet = [];
    var hw = 4.1;
    var sx, sz;
    for (sx = -1; sx <= 1; sx += 2) {
      for (sz = -1; sz <= 1; sz += 2) {
        line(feet,
          { x: spec.x + sx * hw, y: 0, z: sz * hw },
          { x: spec.x + sx * hw, y: 42, z: sz * hw },
          1, 1.45);
      }
    }
    strokeAll(ctx, feet, null, local, Math.min(0.92, spec.alpha + 0.3));
    var footL = project({ x: spec.x - 7, y: 0, z: 0 }, local);
    var footR = project({ x: spec.x + 8, y: 0, z: 0 }, local);
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = Math.min(0.92, spec.alpha + 0.3);
    ctx.beginPath();
    ctx.moveTo(footL.x, horizon.y);
    ctx.lineTo(footR.x, horizon.y);
    ctx.stroke();
    ctx.restore();
    if (spec.booster) {
      var b = spec.booster;
      drawBody(ctx, model.booster, bodyPose(b.x + shift, b.y, b.rot || 0, b.pivotY), local, spec.alpha * 0.92);
    }
  }

  function coastSpot(cam, px, lift) {
    var pad = project({ x: 0, y: 0, z: 0 }, cam);
    var s = Math.max(0.4, Math.min(1.15, (cam.scale || 1) / 4.86));
    return { x: pad.x + px * s, y: pad.y - (lift || 0) * s };
  }

  function drawCoast(ctx, model, cam) {
    if (!cam || cam.scale < model.cam0.scale * 0.42) return;
    var horizon = project({ x: cam.lookX || 0, y: 0, z: 0 }, cam);
    var ground = { x: project({ x: 0, y: 0, z: 0 }, cam).x, y: horizon.y };
    if (ground.y < 36) return;
    if (model.mission && ground.y > model.h - 108) return;
    var s = Math.max(0.42, Math.min(1, cam.scale / model.cam0.scale));
    var cramped = model.cramped;
    var showLabels = s >= 0.84;
    var towerXs = [
      project({ x: model.towerX, y: 0, z: 0 }, cam).x,
      project({ x: -16, y: 0, z: 0 }, cam).x
    ];
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 1.15;
    function site(meters, draw, label, lift, half, scaleMul) {
      var p = coastSpot(cam, meters, 0);
      p.y = ground.y;
      var hw = (half || 36) * s;
      if (p.x - hw < 8 || p.x + hw > model.w - 8) return;
      ctx.globalAlpha = 0.9;
      draw(ctx, p.x, p.y, scaleMul == null ? Math.max(s, 0.85) * 1.38 : scaleMul);
      if (label && showLabels) {
        ctx.globalAlpha = 0.72;
        ctx.font = "11px IBM Plex Mono, ui-monospace, monospace";
        var tw = ctx.measureText(label).width;
        var tx = label.indexOf("LSU") === 0 ? p.x - tw + 8 : p.x - tw / 2;
        var ty = p.y - lift;
        var clear = tx > 8 && tx + tw < model.w - 8;
        var i;
        for (i = 0; i < towerXs.length && clear; i++) {
          if (tx < towerXs[i] + 34 && tx + tw > towerXs[i] - 34) clear = false;
        }
        if (clear) ctx.fillText(label, tx, ty);
      }
    }
    if (cramped) {
      ctx.font = "9px IBM Plex Mono, ui-monospace, monospace";
      ctx.fillStyle = INK;
      ctx.globalAlpha = 0.96;
      var homeS = 0.26;
      var memS = 0.32;
      var homeX = 22;
      var memX = model.w - 28;
      var memHalf = 94 * memS;
      var padLeft = project({ x: -30, y: 0, z: 10 }, cam).x;
      var padRight = project({ x: 18, y: 0, z: 12 }, cam).x;
      var memLeft = memX - memHalf;
      var corridor = memLeft - 8 - (padRight + 8);
      var stadS = Math.max(0.36, Math.min(0.52, corridor / 256));
      var stadHalf = 128 * stadS;
      var stadX = padRight + 8 + stadHalf;
      if (stadX + stadHalf > memLeft - 6) {
        stadS = Math.max(0.32, (memLeft - 6 - padRight - 8) / 256);
        stadHalf = 128 * stadS;
        stadX = padRight + 8 + stadHalf;
      }
      if (homeX + 72 * homeS > padLeft - 8) homeX = Math.max(20, padLeft - 8 - 72 * homeS);
      drawHome(ctx, homeX, ground.y, homeS);
      ctx.fillText("Home", 6, ground.y - 48);
      drawStadium(ctx, stadX, ground.y, stadS);
      drawMemorial(ctx, memX, ground.y, memS);
      ctx.fillText("LSU", memX - 12, ground.y - 292 * memS - 4);
    } else {
      site(-598, drawHome, "Home, New Orleans", 176, 82, 1.02);
      site(-452, drawDish, "", 0, 54, 1.12);
      var homeP = coastSpot(cam, -568, 0);
      var homeHalf = 48 * s;
      var domeScale = Math.max(0.5, s * 0.58);
      var domeHalf = 37 * domeScale;
      var domeX = homeP.x - homeHalf - domeHalf - 14;
      if (domeX - domeHalf > 8) {
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = INK;
        drawSuperdome(ctx, domeX, ground.y, domeScale);
      }
      var carScale = Math.max(0.4, s * 0.46);
      var carHalf = 20 * carScale;
      var carX = (domeX - domeHalf > 8 ? domeX - domeHalf : homeP.x - homeHalf) - carHalf - 12;
      if (carX - carHalf > 8) {
        ctx.globalAlpha = 0.9;
        drawStreetcar(ctx, carX, ground.y, carScale);
      }
      site(-268, drawStadium, "", 196, 150, 0.94);
      site(528, drawMemorial, "", 0, 92, 0.92);
      site(210, drawOffice, "", 0, 22);
    }
    ctx.restore();
  }

  function drawStadium(ctx, x, y, s) {
    if (global.Sketch && global.Sketch.stadium) return global.Sketch.stadium(ctx, x, y, s);
    var x0 = x - 78 * s;
    var y0 = y - 48 * s;
    var w = 156 * s;
    var h = 52 * s;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.05, y0 + h * 0.46);
    ctx.lineTo(x0 + w * 0.05, y0 + h);
    ctx.lineTo(x0 + w * 0.98, y0 + h);
    ctx.lineTo(x0 + w * 0.98, y0 + h * 0.62);
    ctx.lineTo(x0 + w * 0.08, y0 + h * 0.22);
    ctx.closePath();
    ctx.stroke();
    var deck;
    for (deck = 1; deck <= 3; deck++) {
      var t = deck / 4;
      ctx.beginPath();
      ctx.moveTo(x0 + w * (0.08 + t * 0.04), y0 + h * (0.28 + t * 0.16));
      ctx.lineTo(x0 + w * (0.94 - t * 0.02), y0 + h * (0.58 + t * 0.08));
      ctx.stroke();
    }
    var bay;
    ctx.globalAlpha = 0.7;
    for (bay = 0; bay < 6; bay++) {
      var bx = x0 + w * (0.16 + bay * 0.13);
      ctx.strokeRect(bx, y0 + h * 0.58, w * 0.08, h * 0.28);
    }
    ctx.globalAlpha = 1;
    function mast(mx) {
      ctx.beginPath();
      ctx.moveTo(mx, y0 + h * 0.24);
      ctx.lineTo(mx, y0 + h * 0.02);
      ctx.moveTo(mx - w * 0.035, y0 + h * 0.06);
      ctx.lineTo(mx + w * 0.035, y0 + h * 0.06);
      ctx.moveTo(mx - w * 0.035, y0 + h * 0.06);
      ctx.lineTo(mx - w * 0.035, y0 + h * 0.12);
      ctx.moveTo(mx + w * 0.035, y0 + h * 0.06);
      ctx.lineTo(mx + w * 0.035, y0 + h * 0.12);
      ctx.stroke();
    }
    mast(x0 + w * 0.18);
    mast(x0 + w * 0.4);
    mast(x0 + w * 0.62);
    mast(x0 + w * 0.82);
    ctx.restore();
    return;
    var w = 96 * s;
    var bowl = 30 * s;
    ctx.save();
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.lineTo(x - w * 0.5, y - bowl * 0.55);
    ctx.quadraticCurveTo(x - w * 0.22, y - bowl * 1.15, x, y - bowl * 0.42);
    ctx.quadraticCurveTo(x + w * 0.28, y - bowl * 1.35, x + w * 0.52, y - bowl * 0.7);
    ctx.lineTo(x + w * 0.52, y);
    ctx.moveTo(x - w * 0.42, y - bowl * 0.28);
    ctx.quadraticCurveTo(x, y - bowl * 0.72, x + w * 0.4, y - bowl * 0.36);
    ctx.moveTo(x - w * 0.34, y - 2.2 * s);
    ctx.quadraticCurveTo(x, y - bowl * 0.22, x + w * 0.36, y - 3 * s);
    ctx.stroke();
    var deck;
    for (deck = 1; deck <= 3; deck++) {
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(x - w * (0.46 - deck * 0.04), y - bowl * (0.16 + deck * 0.12));
      ctx.quadraticCurveTo(x, y - bowl * (0.28 + deck * 0.16), x + w * (0.44 - deck * 0.03), y - bowl * (0.18 + deck * 0.13));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeRect(x - w * 0.08, y - bowl * 0.34, w * 0.16, bowl * 0.12);
    function bank(mx, top) {
      ctx.beginPath();
      ctx.moveTo(mx, y);
      ctx.lineTo(mx, y - top);
      ctx.moveTo(mx - 1.4 * s, y);
      ctx.lineTo(mx - 1.4 * s, y - top);
      var lamp;
      for (lamp = 0; lamp < 3; lamp++) {
        var ly = y - top + lamp * 3.2 * s;
        ctx.moveTo(mx - 6 * s, ly);
        ctx.lineTo(mx + 6 * s, ly);
        ctx.moveTo(mx - 6 * s, ly);
        ctx.lineTo(mx - 6 * s, ly + 1.6 * s);
        ctx.moveTo(mx + 6 * s, ly);
        ctx.lineTo(mx + 6 * s, ly + 1.6 * s);
      }
      ctx.stroke();
    }
    bank(x - w * 0.62, bowl * 1.35);
    bank(x + w * 0.64, bowl * 1.55);
    ctx.restore();
  }

  function drawMemorial(ctx, x, y, s) {
    if (global.Sketch && global.Sketch.memorial) return global.Sketch.memorial(ctx, x, y, s);
    var x0 = x - 16 * s;
    var y0 = y - 82 * s;
    var w = 32 * s;
    var h = 82 * s;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.18, y0 + h);
    ctx.lineTo(x0 + w * 0.28, y0 + h * 0.18);
    ctx.lineTo(x0 + w * 0.72, y0 + h * 0.18);
    ctx.lineTo(x0 + w * 0.82, y0 + h);
    ctx.moveTo(x0 + w * 0.22, y0 + h * 0.18);
    ctx.quadraticCurveTo(x0 + w * 0.5, y0 + h * 0.02, x0 + w * 0.78, y0 + h * 0.18);
    ctx.stroke();
    var course;
    for (course = 1; course <= 5; course++) {
      var cy = y0 + h * (0.28 + course * 0.1);
      ctx.beginPath();
      ctx.moveTo(x0 + w * 0.24, cy);
      ctx.lineTo(x0 + w * 0.76, cy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x0 + w * 0.5, y0 + h * 0.48, Math.min(w, h) * 0.16, 0, Math.PI * 2);
    ctx.moveTo(x0 + w * 0.5, y0 + h * 0.48);
    ctx.lineTo(x0 + w * 0.5, y0 + h * 0.4);
    ctx.moveTo(x0 + w * 0.5, y0 + h * 0.48);
    ctx.lineTo(x0 + w * 0.6, y0 + h * 0.52);
    ctx.stroke();
    function arch(ax) {
      ctx.beginPath();
      ctx.moveTo(ax - w * 0.08, y0 + h * 0.18);
      ctx.lineTo(ax - w * 0.08, y0 + h * 0.1);
      ctx.quadraticCurveTo(ax, y0 + h * 0.05, ax + w * 0.08, y0 + h * 0.1);
      ctx.lineTo(ax + w * 0.08, y0 + h * 0.18);
      ctx.stroke();
    }
    arch(x0 + w * 0.36);
    arch(x0 + w * 0.64);
    ctx.restore();
    return;
    var w = 11 * s;
    var h = 78 * s;
    ctx.save();
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x - w * 0.72, y - h);
    ctx.lineTo(x + w * 0.72, y - h);
    ctx.lineTo(x + w, y);
    ctx.moveTo(x - w * 0.86, y - h * 0.08);
    ctx.lineTo(x + w * 0.86, y - h * 0.08);
    var course;
    for (course = 1; course <= 6; course++) {
      var cy = y - h * (0.16 + course * 0.1);
      var inset = w * (0.72 + course * 0.03);
      ctx.moveTo(x - inset, cy);
      ctx.lineTo(x + inset, cy);
    }
    ctx.stroke();
    ctx.strokeRect(x - w * 0.42, y - h * 0.22, w * 0.84, h * 0.1);
    var arch;
    for (arch = -1; arch <= 1; arch += 2) {
      ctx.beginPath();
      ctx.moveTo(x + arch * w * 0.28, y - h + 2 * s);
      ctx.lineTo(x + arch * w * 0.28, y - h + 10 * s);
      ctx.quadraticCurveTo(x + arch * w * 0.28, y - h + 14 * s, x + arch * w * 0.08, y - h + 14 * s);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - w * 1.05, y - h);
    ctx.lineTo(x, y - h - 16 * s);
    ctx.lineTo(x + w * 1.05, y - h);
    ctx.moveTo(x - w * 0.55, y - h - 6 * s);
    ctx.lineTo(x, y - h - 14 * s);
    ctx.lineTo(x + w * 0.55, y - h - 6 * s);
    ctx.stroke();
    var clockY = y - h * 0.72;
    ctx.beginPath();
    ctx.arc(x, clockY, 5.2 * s, 0, Math.PI * 2);
    ctx.moveTo(x, clockY);
    ctx.lineTo(x, clockY - 3.4 * s);
    ctx.moveTo(x, clockY);
    ctx.lineTo(x + 2.6 * s, clockY + 0.4 * s);
    ctx.stroke();
    ctx.restore();
  }

  function drawHome(ctx, x, y, s) {
    if (global.Sketch && global.Sketch.home) return global.Sketch.home(ctx, x, y, s);
    var bodyW = 78 * s;
    var bodyH = bodyW / 1.1;
    var roofH = bodyH * 0.36;
    var baseH = bodyH * 0.13;
    var story = (bodyH - baseH) / 2;
    var left = x - bodyW / 2;
    var right = left + bodyW;
    var ground = y;
    var baseTop = ground - baseH;
    var gallery = baseTop - story;
    var eave = gallery - story;
    var peak = eave - roofH;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.lineJoin = "miter";
    ctx.strokeRect(left, eave, bodyW, bodyH);
    ctx.beginPath();
    ctx.moveTo(left, baseTop);
    ctx.lineTo(right, baseTop);
    ctx.moveTo(left, gallery);
    ctx.lineTo(right, gallery);
    ctx.moveTo(left, eave);
    ctx.lineTo(x, peak);
    ctx.lineTo(right, eave);
    ctx.stroke();
    var row;
    for (row = 1; row <= 5; row++) {
      var t = row / 6;
      var yy = eave + (peak - eave) * t;
      var half = (bodyW / 2) * (1 - t);
      ctx.beginPath();
      ctx.moveTo(x - half, yy);
      ctx.lineTo(x + half, yy);
      var tick;
      for (tick = -3; tick <= 3; tick++) {
        var tx = x + tick * half * 0.28;
        if (Math.abs(tx - x) < half - 2) {
          ctx.moveTo(tx, yy);
          ctx.lineTo(tx + bodyW * 0.015, yy + (peak - eave) * 0.08);
        }
      }
      ctx.stroke();
    }
    var cols = [0.12, 0.373, 0.627, 0.88];
    var ci;
    ctx.beginPath();
    for (ci = 0; ci < 4; ci++) {
      var cx = left + cols[ci] * bodyW;
      ctx.moveTo(cx, baseTop);
      ctx.lineTo(cx, gallery);
      ctx.moveTo(cx, gallery);
      ctx.lineTo(cx, eave);
    }
    ctx.stroke();
    function rail(yRail, yFloor) {
      var i;
      ctx.beginPath();
      for (i = 0; i < 3; i++) {
        var a = left + cols[i] * bodyW;
        var b = left + cols[i + 1] * bodyW;
        ctx.moveTo(a, yRail);
        ctx.lineTo(b, yRail);
        ctx.moveTo((a + b) / 2, yFloor);
        ctx.lineTo((a + b) / 2, yRail);
      }
      ctx.stroke();
    }
    rail(baseTop - story * 0.42, baseTop);
    rail(gallery - story * 0.16, gallery);
    function shutter(sx, sy, sw, sh) {
      ctx.strokeRect(sx, sy, sw, sh);
      var k;
      ctx.beginPath();
      for (k = 1; k <= 4; k++) {
        var ly = sy + sh * k / 5;
        ctx.moveTo(sx, ly);
        ctx.lineTo(sx + sw, ly);
      }
      ctx.stroke();
    }
    function windowAt(cx, top, ww, hh) {
      var shw = ww * 0.42;
      shutter(cx - ww / 2 - shw - 1, top, shw, hh);
      shutter(cx + ww / 2 + 1, top, shw, hh);
      ctx.strokeRect(cx - ww / 2, top, ww, hh);
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, top + hh);
      ctx.moveTo(cx - ww / 2, top + hh / 2);
      ctx.lineTo(cx + ww / 2, top + hh / 2);
      ctx.stroke();
    }
    var winW = bodyW * 0.09;
    var winH = story * 0.46;
    windowAt(left + bodyW * 0.246, gallery + story * 0.22, winW, winH);
    windowAt(left + bodyW * 0.754, gallery + story * 0.22, winW, winH);
    windowAt(left + bodyW * 0.246, eave + story * 0.28, winW, winH);
    windowAt(left + bodyW * 0.5, eave + story * 0.28, winW, winH);
    windowAt(left + bodyW * 0.754, eave + story * 0.28, winW, winH);
    var doorW = bodyW * 0.11;
    var doorH = story * 0.62;
    var doorX = x - doorW / 2;
    var doorY = baseTop - doorH;
    ctx.strokeRect(doorX, doorY, doorW, doorH);
    ctx.strokeRect(doorX, doorY - story * 0.12, doorW, story * 0.12);
    ctx.beginPath();
    ctx.moveTo(x, doorY);
    ctx.lineTo(x, baseTop);
    ctx.moveTo(doorX + doorW * 0.72, baseTop - doorH * 0.48);
    ctx.lineTo(doorX + doorW * 0.84, baseTop - doorH * 0.48);
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    function siding(yLine, holes) {
      var cuts = holes.slice().sort(function (a, b) { return a[0] - b[0]; });
      var xCursor = left;
      var i;
      ctx.beginPath();
      for (i = 0; i < cuts.length; i++) {
        if (cuts[i][0] > xCursor) {
          ctx.moveTo(xCursor, yLine);
          ctx.lineTo(cuts[i][0], yLine);
        }
        xCursor = Math.max(xCursor, cuts[i][1]);
      }
      if (xCursor < right) {
        ctx.moveTo(xCursor, yLine);
        ctx.lineTo(right, yLine);
      }
      ctx.stroke();
    }
    var lowHoles = [
      [left + bodyW * 0.246 - winW * 0.95, left + bodyW * 0.246 + winW * 0.95],
      [x - doorW * 0.7, x + doorW * 0.7],
      [left + bodyW * 0.754 - winW * 0.95, left + bodyW * 0.754 + winW * 0.95]
    ];
    var upHoles = [
      [left + bodyW * 0.246 - winW * 0.95, left + bodyW * 0.246 + winW * 0.95],
      [x - winW * 0.95, x + winW * 0.95],
      [left + bodyW * 0.754 - winW * 0.95, left + bodyW * 0.754 + winW * 0.95]
    ];
    var band;
    for (band = 1; band <= 4; band++) {
      siding(baseTop - story * band / 5, lowHoles);
      siding(gallery - story * band / 5, upHoles);
    }
    ctx.globalAlpha = 1;
    var step;
    for (step = 0; step < 3; step++) {
      var sw = bodyW * (0.2 - step * 0.03);
      var sy = ground - baseH * (step + 1) / 3;
      ctx.strokeRect(x - sw / 2, sy, sw, baseH / 3);
    }
    var colors = ["#7a4ea3", "#2f8a5b", "#c6a15a"];
    var strand;
    for (strand = 0; strand < 3; strand++) {
      ctx.strokeStyle = colors[strand];
      var gap;
      for (gap = 0; gap < 3; gap++) {
        var a = left + cols[gap] * bodyW;
        var b = left + cols[gap + 1] * bodyW;
        var railY = gallery - story * 0.16;
        ctx.beginPath();
        var bstep;
        for (bstep = 0; bstep <= 8; bstep++) {
          var u = bstep / 8;
          var bx = a + (b - a) * u;
          var sag = Math.sin(u * Math.PI) * story * (0.1 + strand * 0.03);
          if (bstep === 0) ctx.moveTo(bx, railY + sag);
          else ctx.lineTo(bx, railY + sag);
        }
        ctx.stroke();
      }
    }
    ctx.strokeStyle = INK;
    ctx.restore();
  }

  function drawSuperdome(ctx, x, y, s) {
    var x0 = x - 40 * s;
    var y0 = y - 28 * s;
    var w = 80 * s;
    var h = 28 * s;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.06, y0 + h * 0.72);
    ctx.quadraticCurveTo(x0 + w * 0.5, y0 + h * 0.02, x0 + w * 0.94, y0 + h * 0.72);
    ctx.lineTo(x0 + w * 0.94, y0 + h);
    ctx.lineTo(x0 + w * 0.06, y0 + h);
    ctx.closePath();
    ctx.stroke();
    var ring;
    for (ring = 1; ring <= 3; ring++) {
      var inset = ring * 0.1;
      ctx.beginPath();
      ctx.moveTo(x0 + w * (0.06 + inset), y0 + h * 0.7);
      ctx.quadraticCurveTo(x0 + w * 0.5, y0 + h * (0.08 + ring * 0.1), x0 + w * (0.94 - inset), y0 + h * 0.7);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.75;
    var rib;
    for (rib = -4; rib <= 4; rib++) {
      var rx = x0 + w * (0.5 + rib * 0.09);
      ctx.beginPath();
      ctx.moveTo(rx, y0 + h * 0.78);
      ctx.lineTo(rx, y0 + h * 0.98);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#c6a15a";
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.08, y0 + h * 0.78);
    ctx.lineTo(x0 + w * 0.92, y0 + h * 0.78);
    ctx.moveTo(x0 + w * 0.08, y0 + h * 0.9);
    ctx.lineTo(x0 + w * 0.92, y0 + h * 0.9);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.restore();
    return;
    var w = 58 * s;
    var rise = 11 * s;
    ctx.save();
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x - w, y - 4 * s);
    ctx.quadraticCurveTo(x, y - rise * 2.1, x + w, y - 4 * s);
    ctx.stroke();
    var ring;
    for (ring = 1; ring <= 4; ring++) {
      var rw = w * (1 - ring * 0.16);
      var ry = rise * (1.7 - ring * 0.28);
      ctx.beginPath();
      ctx.moveTo(x - rw, y - 4 * s);
      ctx.quadraticCurveTo(x, y - ry, x + rw, y - 4 * s);
      ctx.stroke();
    }
    var col;
    ctx.globalAlpha = 0.7;
    for (col = -5; col <= 5; col++) {
      var cx = x + col * w * 0.16;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y - 7 * s);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#c6a15a";
    ctx.beginPath();
    ctx.moveTo(x - w, y - 3 * s);
    ctx.lineTo(x + w, y - 3 * s);
    ctx.moveTo(x - w, y - 1.2 * s);
    ctx.lineTo(x + w, y - 1.2 * s);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x - w * 1.12, y);
    ctx.quadraticCurveTo(x - w * 0.92, y - 8 * s, x - w * 0.72, y - 3 * s);
    ctx.moveTo(x + w * 1.12, y);
    ctx.quadraticCurveTo(x + w * 0.92, y - 8 * s, x + w * 0.72, y - 3 * s);
    ctx.stroke();
    ctx.restore();
  }

  function drawStreetcar(ctx, x, y, s) {
    var x0 = x - 48 * s;
    var y0 = y - 28 * s;
    var w = 96 * s;
    var h = 28 * s;
    function X(u) { return x0 + u * w; }
    function Y(v) { return y0 + v * h; }
    ctx.save();
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = "#8a3030";
    ctx.beginPath();
    ctx.moveTo(X(0.04), Y(0.78));
    ctx.lineTo(X(0.96), Y(0.78));
    ctx.moveTo(X(0.04), Y(0.86));
    ctx.lineTo(X(0.96), Y(0.86));
    ctx.stroke();
    ctx.strokeStyle = "#1f6b44";
    ctx.beginPath();
    ctx.moveTo(X(0.04), Y(0.74));
    ctx.lineTo(X(0.04), Y(0.28));
    ctx.quadraticCurveTo(X(0.04), Y(0.16), X(0.1), Y(0.16));
    ctx.lineTo(X(0.78), Y(0.16));
    ctx.quadraticCurveTo(X(0.96), Y(0.16), X(0.96), Y(0.32));
    ctx.lineTo(X(0.96), Y(0.74));
    ctx.closePath();
    ctx.moveTo(X(0.1), Y(0.16));
    ctx.lineTo(X(0.1), Y(0.06));
    ctx.lineTo(X(0.72), Y(0.06));
    ctx.lineTo(X(0.72), Y(0.16));
    ctx.stroke();
    ctx.strokeStyle = INK;
    var bay;
    for (bay = 0; bay < 8; bay++) {
      var bx = X(0.12 + bay * 0.075);
      ctx.beginPath();
      ctx.moveTo(bx, Y(0.46));
      ctx.lineTo(bx, Y(0.28));
      ctx.quadraticCurveTo(bx + w * 0.03, Y(0.2), bx + w * 0.06, Y(0.28));
      ctx.lineTo(bx + w * 0.06, Y(0.46));
      ctx.stroke();
    }
    ctx.strokeRect(X(0.78), Y(0.22), w * 0.07, h * 0.5);
    ctx.strokeRect(X(0.86), Y(0.22), w * 0.07, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(X(0.42), Y(0.06));
    ctx.lineTo(X(0.55), Y(-0.08));
    ctx.moveTo(X(0.02), Y(-0.08));
    ctx.lineTo(X(0.98), Y(-0.08));
    ctx.stroke();
    function truck(tx) {
      ctx.beginPath();
      ctx.moveTo(tx - w * 0.06, Y(0.74));
      ctx.lineTo(tx + w * 0.06, Y(0.74));
      ctx.lineTo(tx + w * 0.04, Y(0.86));
      ctx.lineTo(tx - w * 0.04, Y(0.86));
      ctx.closePath();
      ctx.moveTo(tx - w * 0.05, Y(0.96));
      ctx.arc(tx - w * 0.05, Y(0.96), Math.max(1.2, s * 1.3), 0, Math.PI * 2);
      ctx.moveTo(tx + w * 0.05, Y(0.96));
      ctx.arc(tx + w * 0.05, Y(0.96), Math.max(1.2, s * 1.3), 0, Math.PI * 2);
      ctx.stroke();
    }
    truck(X(0.28));
    truck(X(0.72));
    ctx.restore();
    return;
    ctx.save();
    ctx.lineWidth = 1.15;
    ctx.lineJoin = "round";
    var L = 86 * s;
    var H = 20 * s;
    ctx.strokeStyle = "#8a3030";
    ctx.beginPath();
    ctx.moveTo(x - L * 0.58, y - 1.1 * s);
    ctx.lineTo(x + L * 0.58, y - 1.1 * s);
    ctx.moveTo(x - L * 0.58, y + 1.5 * s);
    ctx.lineTo(x + L * 0.58, y + 1.5 * s);
    var tie;
    for (tie = -5; tie <= 5; tie++) {
      ctx.moveTo(x + tie * L * 0.09, y - 0.2 * s);
      ctx.lineTo(x + tie * L * 0.09, y + 2.4 * s);
    }
    ctx.stroke();
    ctx.strokeStyle = "#1f6b44";
    ctx.beginPath();
    ctx.moveTo(x - L * 0.46, y);
    ctx.lineTo(x - L * 0.46, y - H * 0.78);
    ctx.quadraticCurveTo(x - L * 0.46, y - H * 1.05, x - L * 0.4, y - H);
    ctx.lineTo(x + L * 0.4, y - H);
    ctx.quadraticCurveTo(x + L * 0.46, y - H * 1.05, x + L * 0.46, y - H * 0.78);
    ctx.lineTo(x + L * 0.46, y);
    ctx.moveTo(x - L * 0.34, y - H);
    ctx.lineTo(x - L * 0.34, y - H - 4.4 * s);
    ctx.lineTo(x + L * 0.34, y - H - 4.4 * s);
    ctx.lineTo(x + L * 0.34, y - H);
    ctx.stroke();
    ctx.strokeStyle = INK;
    var bay;
    for (bay = 0; bay < 10; bay++) {
      ctx.strokeRect(x - L * 0.3 + bay * L * 0.062, y - H - 3.6 * s, L * 0.04, 2.5 * s);
    }
    ctx.strokeStyle = "#1f6b44";
    for (bay = 0; bay < 7; bay++) {
      var bx = x - L * 0.36 + bay * L * 0.1;
      ctx.strokeRect(bx, y - H * 0.9, L * 0.07, H * 0.46);
      ctx.beginPath();
      ctx.moveTo(bx + L * 0.035, y - H * 0.9);
      ctx.lineTo(bx + L * 0.035, y - H * 0.44);
      ctx.stroke();
    }
    ctx.strokeStyle = "#a33b3b";
    ctx.beginPath();
    ctx.moveTo(x - L * 0.44, y - H * 0.36);
    ctx.lineTo(x + L * 0.44, y - H * 0.36);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.strokeRect(x - L * 0.44, y - H * 0.72, L * 0.055, H * 0.72);
    ctx.strokeRect(x + L * 0.385, y - H * 0.72, L * 0.055, H * 0.72);
    function truck(tx) {
      ctx.strokeStyle = "#1f6b44";
      ctx.beginPath();
      ctx.moveTo(tx - 8 * s, y - 0.6 * s);
      ctx.lineTo(tx + 8 * s, y - 0.6 * s);
      ctx.moveTo(tx - 6 * s, y - 0.6 * s);
      ctx.lineTo(tx - 6 * s, y + 1.4 * s);
      ctx.moveTo(tx + 6 * s, y - 0.6 * s);
      ctx.lineTo(tx + 6 * s, y + 1.4 * s);
      ctx.moveTo(tx, y - 0.6 * s);
      ctx.lineTo(tx, y - 3 * s);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.arc(tx - 6 * s, y + 0.5 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.arc(tx + 6 * s, y + 0.5 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
    truck(x - L * 0.26);
    truck(x + L * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - L * 0.6, y - H - 13 * s);
    ctx.lineTo(x + L * 0.6, y - H - 13 * s);
    ctx.moveTo(x + 1 * s, y - H - 4 * s);
    ctx.lineTo(x + 9 * s, y - H - 13 * s);
    ctx.stroke();
    ctx.restore();
  }

  function drawDish(ctx, x, y, s) {
    if (global.Sketch && global.Sketch.dish) return global.Sketch.dish(ctx, x, y, s);
    ctx.save();
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 8 * s);
    ctx.moveTo(x - 4 * s, y);
    ctx.lineTo(x + 5 * s, y);
    ctx.moveTo(x - 2.2 * s, y - 1.5 * s);
    ctx.lineTo(x + 2.2 * s, y - 1.5 * s);
    ctx.stroke();
    ctx.save();
    ctx.translate(x, y - 14 * s);
    ctx.rotate(-0.45);
    ctx.strokeRect(-11 * s, -6.5 * s, 22 * s, 13 * s);
    ctx.beginPath();
    ctx.moveTo(-11 * s, -5.2 * s);
    ctx.lineTo(11 * s, -5.2 * s);
    ctx.moveTo(0, 6.5 * s);
    ctx.lineTo(0, 11 * s);
    ctx.moveTo(-3.5 * s, 11 * s);
    ctx.lineTo(4 * s, 11 * s);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawOffice(ctx, x, y, s) {
    var w = 26 * s;
    var h = 34 * s;
    ctx.strokeRect(x - w / 2, y - h, w, h);
    var r;
    var c;
    for (r = 0; r < 3; r++) {
      for (c = 0; c < 2; c++) {
        ctx.strokeRect(x - w * 0.32 + c * w * 0.38, y - h + 6 * s + r * 9 * s, 4 * s, 4 * s);
      }
    }
  }

  function clipToGround(ctx, cam, model) {
    var y = project({ x: cam.lookX || 0, y: 0, z: 0 }, cam).y;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-80, -400, model.w + 160, y + 401.5);
    ctx.clip();
  }

  function drawPad(ctx, model, pose) {
    var cam = pose.cam || model.cam0;
    var t = pose.t || 0;
    drawHorizon(ctx, cam, model);
    clipToGround(ctx, cam, model);
    drawCoast(ctx, model, cam);
    var bPowEarly = pose.booster.plume != null ? pose.booster.plume : pose.booster.thrust;
    var engineY = xform({ x: 0, y: 1.2, z: 0 }, pose.booster).y;
    if (bPowEarly > 0.35 && Math.abs(pose.booster.rot || 0) < 22 && engineY > 8 && engineY < 52) {
      drawLiftoffColumn(ctx, cam, pose.booster, bPowEarly, t);
    }
    drawMountLegs(ctx, cam);
    strokeAll(ctx, model.pad, null, cam, 1);
    strokeAll(ctx, model.tower, null, cam, 1);
    if (model.cramped) {
      var dishGround = project({ x: 0, y: 0, z: 0 }, cam).y;
      ctx.save();
      ctx.globalAlpha = 0.96;
      var dishPadLeft = project({ x: -30, y: 0, z: 10 }, cam).x;
      drawDish(ctx, Math.max(40, dishPadLeft - 22), dishGround, 0.42);
      ctx.restore();
    }
    if (!model.cramped) {
      drawAnchoredTower(ctx, model, cam, {
        x: PAD_APART,
        alpha: 0.62,
        chopY: BELL + BOOST - 6.4,
        open: 0.1
      });
    }
    if (pose.steam > 0.04) {
      drawSteam(ctx, cam, pose.steam, t);
      drawPadCloud(ctx, cam, pose.steam, t);
    }
    if (pose.shock > 0.04) drawShock(ctx, cam, pose, pose.shock);
    var bPow = pose.booster.plume != null ? pose.booster.plume : pose.booster.thrust;
    var liftoffColumn = bPow > 0.35 && Math.abs(pose.booster.rot || 0) < 22 && engineY > 8 && engineY < 52;
    var sPow = pose.ship.plume != null ? pose.ship.plume : pose.ship.thrust;
    if (bPow > 0.04 && !liftoffColumn) {
      var bells = pose.booster.bells || 3;
      drawPlume(ctx, cam, pose.booster, 1.05, bPow, t, 10);
      drawCore(ctx, cam, pose.booster, 1.15, bells > 3 ? 3.4 : 0.72, bPow, bells);
    }
    if (sPow > 0.04) {
      drawPlume(ctx, cam, pose.ship, -0.25, sPow, t, 80);
      drawCore(ctx, cam, pose.ship, -0.15, 2.05, sPow, 3);
    }
    if (pose.ship.thrust > 0.12) {
      var base = xform({ x: 0, y: 0, z: 0 }, pose.ship);
      var top = xform({ x: 0, y: BOOST, z: 0 }, pose.booster);
      if (Math.hypot(base.x - top.x, base.y - top.y) < 16) {
        drawVents(ctx, cam, pose.booster, pose.ship.thrust, t);
      }
    }
    drawBody(ctx, model.booster, pose.booster, cam, 1);
    var shipA = pose.depart == null ? 1 : pose.depart;
    if (shipA > 0.02) drawBody(ctx, model.ship, pose.ship, cam, shipA);
    drawChopsticks(ctx, cam, model.towerX, pose.sticksY, pose.sticksOpen, 1);
    drawBoosterFins(ctx, pose.booster, cam, 1);
    drawQD(ctx, cam, model.towerX, pose.qd, pose.ship);
    drawClamps(ctx, cam, pose.clamps);
    ctx.restore();
    if (!model.mission || pose.showComputer) drawComputer(ctx, model);
  }

  function drawLanding(ctx, model, pose) {
    var cam = pose.landCam || pose.cam || model.cam0;
    var ship = pose.landShip || pose.ship;
    var t = pose.t || 0;
    var shipA = pose.shipIn == null ? 1 : pose.shipIn;
    drawHorizon(ctx, cam, model);
    if ((ship.plasma || 0) > 0.08) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 176, 96, 0.7)";
      var limbY = model.h * 0.72;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(model.w * 0.5, limbY + model.h * 0.9, model.h * 0.9, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
      ctx.lineWidth = 14;
      ctx.globalAlpha = 0.22;
      ctx.stroke();
      ctx.restore();
    }
    clipToGround(ctx, cam, model);
    drawCoast(ctx, model, cam);
    if (t > 52 && !model.cramped) {
      drawAnchoredTower(ctx, model, cam, {
        x: -PAD_APART,
        alpha: 0.58,
        chopY: CATCH_Y + (BOOST / 2 - 6.4),
        open: 0.1,
        booster: bodyPose(CATCH_X, CATCH_Y, 0, BOOST / 2)
      });
    }
    drawMountLegs(ctx, cam);
    strokeAll(ctx, model.pad, null, cam, 0.85);
    strokeAll(ctx, model.tower2, null, cam, 1);
    var sPow = (ship.plume != null ? ship.plume : ship.thrust) * shipA;
    if (sPow > 0.04) {
      drawPlume(ctx, cam, ship, -0.25, sPow, t, 90);
      drawCore(ctx, cam, ship, -0.15, 2.05, sPow, 3);
    }
    drawChopsticks(ctx, cam, -16, pose.sticks2Y, pose.sticks2Open, 1);
    drawBody(ctx, model.ship, ship, cam, shipA);
    if (shipA > 0.2) fillSilhouette(ctx, model.ship, ship, cam, shipA, false);
    drawBody(ctx, model.ship, ship, cam, shipA);
    if (ship.plasma > 0.04 && shipA > 0.05) drawPlasma(ctx, ship, cam, ship.plasma * shipA, t);
    ctx.restore();
  }

  var SKY = "#1c1a21";

  function lodOf() {
    return 2;
  }

  function keepLine(ln, lod) {
    if (!ln || ln.kind === "flap") return false;
    if (ln.kind === "fin") return true;
    if (lod <= 0) return false;
    if (lod === 1) return ln.kind === "edge" || ln.kind === "ring" || ln.kind === "engine";
    return true;
  }

  function fillSilhouette(ctx, body, pose, cam, alpha, strokeIt) {
    var len = body.length || SHIP;
    var radiusAt = body.radiusAt || function () { return R; };
    var tail = project(xform({ x: 0, y: 0, z: 0 }, pose), cam);
    var nose = project(xform({ x: 0, y: len, z: 0 }, pose), cam);
    var ax = nose.x - tail.x;
    var ay = nose.y - tail.y;
    var al = Math.hypot(ax, ay) || 1;
    var px = -ay / al;
    var py = ax / al;
    var steps = 26;
    var upper = [];
    var lower = [];
    var i;
    var k;
    for (i = 0; i <= steps; i++) {
      var y = (len * i) / steps;
      var r = radiusAt(y);
      var bestU = -1e9;
      var bestL = 1e9;
      var uP = null;
      var lP = null;
      for (k = 0; k < 16; k++) {
        var th = (k / 16) * Math.PI * 2;
        var p = project(xform({ x: r * Math.cos(th), y: y, z: r * Math.sin(th) }, pose), cam);
        var side = (p.x - tail.x) * px + (p.y - tail.y) * py;
        if (side > bestU) { bestU = side; uP = p; }
        if (side < bestL) { bestL = side; lP = p; }
      }
      upper.push(uP);
      lower.push(lP);
    }
    ctx.beginPath();
    ctx.moveTo(lower[0].x, lower[0].y);
    for (i = 1; i <= steps; i++) ctx.lineTo(lower[i].x, lower[i].y);
    for (i = steps; i >= 0; i--) ctx.lineTo(upper[i].x, upper[i].y);
    ctx.closePath();
    ctx.fillStyle = SKY;
    ctx.globalAlpha = alpha;
    ctx.fill();
    if (strokeIt) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      ctx.lineJoin = "round";
      ctx.globalAlpha = alpha;
      ctx.stroke();
    }
  }

  function drawBellyProfile(ctx, pose, cam, alpha) {
    var tail = project(xform({ x: 0, y: 0, z: 0 }, pose), cam);
    var nose = project(xform({ x: 0, y: SHIP, z: 0 }, pose), cam);
    var dx = nose.x - tail.x;
    var dy = nose.y - tail.y;
    var al = Math.hypot(dx, dy) || 1;
    var ax = dx / al;
    var ay = dy / al;
    var px = -ay;
    var py = ax;
    if (py > 0) { px = -px; py = -py; }
    var dia = al / 5.5;
    function radiusAt(u) {
      var r = dia * 0.5;
      if (u > 0.72) r *= Math.cos(((u - 0.72) / 0.28) * Math.PI / 2);
      return Math.max(0, r);
    }
    function at(u, side) {
      return {
        x: tail.x + ax * al * u + px * side,
        y: tail.y + ay * al * u + py * side
      };
    }
    var steps = 22;
    var i;
    function sideFlap(u0, u1, overTop, overBot) {
      var ru0 = radiusAt(u0);
      var ru1 = radiusAt(u1);
      var a = at(u0, ru0 + overTop);
      var b = at(u1, ru1 + overTop * 0.82);
      var c = at(u1, -(ru1 + overBot * 0.78));
      var d = at(u0, -(ru0 + overBot));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fillStyle = SKY;
      ctx.globalAlpha = alpha;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = alpha;
      ctx.stroke();
    }
    sideFlap(0.60, 0.69, dia * 0.22, dia * 0.18);
    sideFlap(0.67, 0.77, dia * 0.28, dia * 0.22);
    sideFlap(0.02, 0.13, dia * 0.42, dia * 0.34);
    sideFlap(0.11, 0.24, dia * 0.52, dia * 0.42);
    ctx.beginPath();
    for (i = steps; i >= 0; i--) {
      var bu = i / steps;
      var bp = at(bu, -radiusAt(bu));
      if (i === steps) ctx.moveTo(bp.x, bp.y);
      else ctx.lineTo(bp.x, bp.y);
    }
    for (i = 0; i <= steps; i++) {
      var bq = at(i / steps, radiusAt(i / steps));
      ctx.lineTo(bq.x, bq.y);
    }
    ctx.closePath();
    ctx.fillStyle = SKY;
    ctx.globalAlpha = alpha;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.globalAlpha = alpha;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(at(0.015, dia * 0.5).x, at(0.015, dia * 0.5).y);
    ctx.lineTo(at(-0.04, dia * 0.62).x, at(-0.04, dia * 0.62).y);
    ctx.lineTo(at(-0.04, -dia * 0.62).x, at(-0.04, -dia * 0.62).y);
    ctx.lineTo(at(0.015, -dia * 0.5).x, at(0.015, -dia * 0.5).y);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = alpha;
    ctx.stroke();
    var bell;
    for (bell = -1; bell <= 1; bell++) {
      ctx.beginPath();
      ctx.moveTo(at(0.01, bell * dia * 0.22).x, at(0.01, bell * dia * 0.22).y);
      ctx.lineTo(at(-0.032, bell * dia * 0.28).x, at(-0.032, bell * dia * 0.28).y);
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    for (i = 0; i < 36; i++) {
      var u = 0.1 + (i / 35) * 0.72;
      var p = at(u, -(radiusAt(u) + 1.4 + (i % 4) * 0.7));
      ctx.globalAlpha = alpha * (0.28 + (i % 5) * 0.1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 0.7 + (i % 3) * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFlapShape(ctx, flap, pose, cam, alpha) {
    var pts = flap.pts;
    var proj = [];
    var i;
    for (i = 0; i < pts.length; i++) proj.push(project(xform(pts[i], pose), cam));
    ctx.beginPath();
    ctx.moveTo(proj[0].x, proj[0].y);
    for (i = 1; i < proj.length; i++) ctx.lineTo(proj[i].x, proj[i].y);
    ctx.closePath();
    ctx.fillStyle = SKY;
    ctx.globalAlpha = alpha;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.lineJoin = "round";
    ctx.globalAlpha = alpha;
    ctx.stroke();
  }

  function drawBody(ctx, body, pose, cam, alpha) {
    var lod = lodOf(pose, cam, body.length);
    var flaps = body.flaps || [];
    var i;
    var tailP = project(xform({ x: 0, y: 0, z: 0 }, pose), cam);
    var noseP = project(xform({ x: 0, y: body.length || SHIP, z: 0 }, pose), cam);
    var pix = Math.hypot(noseP.x - tailP.x, noseP.y - tailP.y);
    var small = pix < 170;
    for (i = 0; i < flaps.length; i++) if (flaps[i].far) drawFlapShape(ctx, flaps[i], pose, cam, alpha);
    fillSilhouette(ctx, body, pose, cam, alpha, lod < 2);
    if (body.kind === "booster") drawBoosterFins(ctx, pose, cam, alpha);
    {
      for (i = 0; i < flaps.length; i++) if (!flaps[i].far) drawFlapShape(ctx, flaps[i], pose, cam, alpha);
    }
    if (lod >= 2) {
      ctx.fillStyle = INK;
      for (i = 0; i < body.dots.length; i++) {
        var d = body.dots[i];
        if (d.flap) continue;
        var n = rotN(d, pose.rot);
        if (facing(n, cam && cam.yaw) < -0.08) continue;
        var p = project(xform(d, pose), cam);
        var lit = shade(n, d.y);
        if (d.tile) lit *= 0.42;
        if (small && (i % 2) !== 0) continue;
        ctx.globalAlpha = alpha * (small ? 0.82 : 1) * (0.32 + lit * 0.68);
        ctx.fillRect(p.x, p.y, lit > 0.75 ? 1.45 : 1.15, lit > 0.75 ? 1.45 : 1.15);
      }
    }
    if (lod > 0) {
      var kept = [];
      for (i = 0; i < body.lines.length; i++) {
        var ln = body.lines[i];
        if (!keepLine(ln, lod)) continue;
        if (small && ln.kind !== "edge" && ln.kind !== "fin" && ln.kind !== "ring") continue;
        kept.push(ln);
      }
      strokeAll(ctx, kept, pose, cam, alpha * (small ? 0.88 : 1));
    } else {
      var fins = [];
      for (i = 0; i < body.lines.length; i++) if (body.lines[i].kind === "fin") fins.push(body.lines[i]);
      if (fins.length) strokeAll(ctx, fins, pose, cam, alpha);
    }
  }

  function strokeAll(ctx, lines, pose, cam, alpha) {
    var i;
    var margin = 180;
    var buckets = {};
    var order = [];
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    for (i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (!ln || ln.alpha <= 0) continue;
      var a = project(pose ? xform(ln.a, pose) : ln.a, cam);
      var b = project(pose ? xform(ln.b, pose) : ln.b, cam);
      if ((a.x < -margin && b.x < -margin) || (a.x > 1620 && b.x > 1620)) continue;
      if ((a.y < -margin && b.y < -margin) || (a.y > 1080 && b.y > 1080)) continue;
      var w = Math.max(1, Math.min(1.7, ln.w || 1.15));
      var key = w.toFixed(2) + "|" + ln.alpha.toFixed(2);
      if (!buckets[key]) {
        buckets[key] = [];
        order.push(key);
      }
      buckets[key].push(a.x, a.y, b.x, b.y);
    }
    for (i = 0; i < order.length; i++) {
      var parts = order[i].split("|");
      var seg = buckets[order[i]];
      ctx.lineWidth = Number(parts[0]);
      ctx.globalAlpha = alpha * Number(parts[1]);
      ctx.beginPath();
      var k;
      for (k = 0; k < seg.length; k += 4) {
        ctx.moveTo(seg[k], seg[k + 1]);
        ctx.lineTo(seg[k + 2], seg[k + 3]);
      }
      ctx.stroke();
    }
  }

  function armPoint(pivotX, y, z, ang, along, up) {
    return {
      x: pivotX + Math.cos(ang) * along - Math.sin(ang) * up,
      y: y + Math.sin(ang) * along + Math.cos(ang) * up,
      z: z
    };
  }

  function drawMountLegs(ctx, cam) {
    /* Orbital Launch Mount after Orbital Launch Mount 1 (cropped).jpg:
       a thick paneled drum table on six massive, nearly vertical hexagonal
       columns, open sky between the legs, BQD hood on the tower side. */
    var tableBot = DECK - 2.55;
    var tableTop = DECK + 2.15;
    var legs = [];
    var i;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    function world(la, radius, y, tangent) {
      var tx = -Math.sin(la);
      var tz = Math.cos(la);
      return {
        x: Math.cos(la) * radius + tx * tangent,
        y: y,
        z: Math.sin(la) * radius + tz * tangent
      };
    }

    function mountPt(la, radius, y, tangent) {
      return project(world(la, radius, y, tangent), cam);
    }

    function face(pts, wash, edge, width) {
      ctx.fillStyle = INK;
      ctx.globalAlpha = wash;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var n = 1; n < pts.length; n++) ctx.lineTo(pts[n].x, pts[n].y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = edge;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    function sprayFace(pts, rng, density, alpha) {
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, n;
      for (n = 0; n < pts.length; n++) {
        if (pts[n].x < minX) minX = pts[n].x;
        if (pts[n].y < minY) minY = pts[n].y;
        if (pts[n].x > maxX) maxX = pts[n].x;
        if (pts[n].y > maxY) maxY = pts[n].y;
      }
      var target = Math.max(10, (maxX - minX) * (maxY - minY) * density);
      var made = 0, guard = 0;
      ctx.fillStyle = INK;
      while (made < target && guard < target * 12) {
        guard++;
        var x = minX + rng() * (maxX - minX);
        var y = minY + rng() * (maxY - minY);
        var c = false, i0, j0;
        for (i0 = 0, j0 = pts.length - 1; i0 < pts.length; j0 = i0++) {
          var yi = pts[i0].y, yj = pts[j0].y;
          if ((yi > y) !== (yj > y) && x < ((pts[j0].x - pts[i0].x) * (y - yi)) / (yj - yi) + pts[i0].x) c = !c;
        }
        if (!c) continue;
        ctx.globalAlpha = alpha * (0.55 + rng() * 0.45);
        ctx.fillRect(x, y, 1.15, 1.15);
        made++;
      }
    }

    function ring(y, radius, alpha, width) {
      ctx.strokeStyle = INK;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (var k = 0; k <= 56; k++) {
        var p = project({
          x: Math.cos((k / 56) * Math.PI * 2) * radius,
          y: y,
          z: Math.sin((k / 56) * Math.PI * 2) * radius
        }, cam);
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    function boxFace(corners, wash, edge, width) {
      face(corners.map(function (p) { return project(p, cam); }), wash, edge, width);
    }

    var yaw = cam.yaw == null ? YAW : cam.yaw;
    var offset = 0.22;
    for (i = 0; i < 6; i++) {
      var la = (i / 6) * Math.PI * 2 + offset;
      var mid = project({
        x: Math.cos(la) * 12.4,
        y: tableBot * 0.5,
        z: Math.sin(la) * 12.4
      }, cam);
      legs.push({
        la: la,
        depth: mid.y,
        front: Math.sin(la - yaw),
        side: Math.cos(la - yaw)
      });
    }
    legs.sort(function (a, b) { return a.depth - b.depth; });

    var skyFoot = [];
    var skyTop = [];
    for (i = 0; i <= 40; i++) {
      var sa = (i / 40) * Math.PI * 2;
      skyFoot.push(project({ x: Math.cos(sa) * 12.4, y: 0.04, z: Math.sin(sa) * 12.4 }, cam));
      skyTop.unshift(project({ x: Math.cos(sa) * 10.6, y: tableBot - 0.08, z: Math.sin(sa) * 10.6 }, cam));
    }
    ctx.fillStyle = SKY;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(skyFoot[0].x, skyFoot[0].y);
    for (i = 1; i < skyFoot.length; i++) ctx.lineTo(skyFoot[i].x, skyFoot[i].y);
    for (i = 0; i < skyTop.length; i++) ctx.lineTo(skyTop[i].x, skyTop[i].y);
    ctx.closePath();
    ctx.fill();

    var rng = mulberry32(0x01a7);
    var topR = 11.35;
    var footR = 15.85;
    var topHalf = 3.45;
    var botHalf = 3.95;
    var ordered = legs.slice().sort(function (a, b) { return a.la - b.la; });
    function punchGaps() {
      ctx.fillStyle = SKY;
      ctx.globalAlpha = 1;
      var g;
      for (g = 0; g < 6; g++) {
        var a0 = ordered[g].la;
        var a1 = ordered[(g + 1) % 6].la;
        if (a1 < a0) a1 += Math.PI * 2;
        var gap = [
          mountPt(a0, topR + 0.15, tableBot - 0.02, topHalf + 0.08),
          mountPt(a1, topR + 0.15, tableBot - 0.02, -topHalf - 0.08),
          mountPt(a1, footR - 0.1, 0.08, -botHalf - 0.08),
          mountPt(a0, footR - 0.1, 0.08, botHalf + 0.08)
        ];
        ctx.beginPath();
        ctx.moveTo(gap[0].x, gap[0].y);
        ctx.lineTo(gap[1].x, gap[1].y);
        ctx.lineTo(gap[2].x, gap[2].y);
        ctx.lineTo(gap[3].x, gap[3].y);
        ctx.closePath();
        ctx.fill();
      }
    }
    punchGaps();
    for (i = 0; i < legs.length; i++) {
      var leg = legs[i];
      var near = leg.front > -0.22;
      var body = [
        mountPt(leg.la, topR, tableBot + 0.05, -topHalf),
        mountPt(leg.la, topR, tableBot + 0.05, topHalf),
        mountPt(leg.la, footR, 0.12, botHalf),
        mountPt(leg.la, footR, 0.12, -botHalf)
      ];
      face(body, near ? 0.7 : 0.28, near ? 1 : 0.5, near ? 2.15 : 1.2);
      if (near) sprayFace(body, rng, 0.055, 0.62);
      var leftA = mountPt(leg.la, footR, 0.16, -botHalf);
      var leftB = mountPt(leg.la, topR, tableBot, -topHalf);
      var rightA = mountPt(leg.la, footR, 0.16, botHalf);
      var rightB = mountPt(leg.la, topR, tableBot, topHalf);
      ctx.strokeStyle = INK;
      ctx.globalAlpha = near ? 1 : 0.46;
      ctx.lineWidth = near ? 2.2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(leftA.x, leftA.y);
      ctx.lineTo(leftB.x, leftB.y);
      ctx.moveTo(rightA.x, rightA.y);
      ctx.lineTo(rightB.x, rightB.y);
      ctx.stroke();
      var seamA = mountPt(leg.la, topR, tableBot - 0.2, 0);
      var seamB = mountPt(leg.la, footR, 0.55, 0);
      ctx.globalAlpha = near ? 0.42 : 0.16;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(seamA.x, seamA.y);
      ctx.lineTo(seamB.x, seamB.y);
      ctx.stroke();
      var band;
      for (band = 1; band <= 4; band++) {
        var by = 1.4 + band * (tableBot - 2.2) / 5;
        var br = topR + (footR - topR) * (1 - by / tableBot);
        var half = topHalf + (botHalf - topHalf) * (1 - by / tableBot);
        var b0 = mountPt(leg.la, br, by, -half * 0.9);
        var b1 = mountPt(leg.la, br, by, half * 0.9);
        ctx.globalAlpha = near ? 0.5 : 0.18;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(b0.x, b0.y);
        ctx.lineTo(b1.x, b1.y);
        ctx.stroke();
      }
      var pad = [
        mountPt(leg.la, footR + 1.35, 0.04, -botHalf - 0.55),
        mountPt(leg.la, footR + 1.35, 0.04, botHalf + 0.55),
        mountPt(leg.la, footR - 1.85, 0.04, botHalf + 0.35),
        mountPt(leg.la, footR - 1.85, 0.04, -botHalf - 0.35)
      ];
      face(pad, near ? 0.2 : 0.08, near ? 0.86 : 0.32, 1.1);
    }
    for (i = 0; i < legs.length; i++) {
      var edge = legs[i];
      if (edge.front < -0.05) continue;
      var eL0 = mountPt(edge.la, footR, 0.16, -botHalf);
      var eL1 = mountPt(edge.la, topR, tableBot, -topHalf);
      var eR0 = mountPt(edge.la, footR, 0.16, botHalf);
      var eR1 = mountPt(edge.la, topR, tableBot, topHalf);
      var refill = [
        mountPt(edge.la, topR, tableBot + 0.05, -topHalf),
        mountPt(edge.la, topR, tableBot + 0.05, topHalf),
        mountPt(edge.la, footR, 0.12, botHalf),
        mountPt(edge.la, footR, 0.12, -botHalf)
      ];
      face(refill, 0.66, 1, 2.05);
      ctx.strokeStyle = INK;
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.15;
      ctx.beginPath();
      ctx.moveTo(eL0.x, eL0.y);
      ctx.lineTo(eL1.x, eL1.y);
      ctx.moveTo(eR0.x, eR0.y);
      ctx.lineTo(eR1.x, eR1.y);
      ctx.stroke();
    }

    var drumOuterTop = [];
    var drumOuterBot = [];
    var drumInnerTop = [];
    for (i = 0; i <= 56; i++) {
      var ang = (i / 56) * Math.PI * 2;
      drumOuterTop.push(project({ x: Math.cos(ang) * 14.55, y: tableTop, z: Math.sin(ang) * 14.55 }, cam));
      drumOuterBot.push(project({ x: Math.cos(ang) * 14.25, y: tableBot, z: Math.sin(ang) * 14.25 }, cam));
      drumInnerTop.unshift(project({ x: Math.cos(ang) * 6.55, y: tableTop, z: Math.sin(ang) * 6.55 }, cam));
    }
    ctx.fillStyle = INK;
    ctx.globalAlpha = 0.38;
    ctx.beginPath();
    ctx.moveTo(drumOuterTop[0].x, drumOuterTop[0].y);
    for (i = 1; i < drumOuterTop.length; i++) ctx.lineTo(drumOuterTop[i].x, drumOuterTop[i].y);
    for (i = drumOuterBot.length - 1; i >= 0; i--) ctx.lineTo(drumOuterBot[i].x, drumOuterBot[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.moveTo(drumOuterTop[0].x, drumOuterTop[0].y);
    for (i = 1; i < drumOuterTop.length; i++) ctx.lineTo(drumOuterTop[i].x, drumOuterTop[i].y);
    for (i = 0; i < drumInnerTop.length; i++) ctx.lineTo(drumInnerTop[i].x, drumInnerTop[i].y);
    ctx.closePath();
    ctx.fill();
    ring(tableTop, 14.55, 0.98, 2.55);
    ring(tableBot, 14.25, 0.96, 2.25);
    ring((tableTop + tableBot) / 2, 14.4, 0.52, 1.2);
    ring(tableTop, 6.7, 0.92, 1.5);
    ring(tableBot, 6.5, 0.84, 1.3);
    for (i = 0; i < 28; i++) {
      var ra = (i / 28) * Math.PI * 2 + 0.03;
      var hi = project({ x: Math.cos(ra) * 14.55, y: tableTop, z: Math.sin(ra) * 14.55 }, cam);
      var lo = project({ x: Math.cos(ra) * 14.25, y: tableBot, z: Math.sin(ra) * 14.25 }, cam);
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(lo.x, lo.y);
      ctx.lineTo(hi.x, hi.y);
      ctx.stroke();
    }
    ring(tableTop + 1.35, 14.68, 0.9, 1.4);

    var hood = [
      { x: -17.4, y: tableBot + 0.15, z: -4.8 },
      { x: -11.4, y: tableBot + 0.15, z: -4.8 },
      { x: -11.4, y: tableTop + 3.1, z: -4.8 },
      { x: -17.4, y: tableTop + 1.7, z: -4.8 }
    ];
    var hoodFar = [
      { x: -17.4, y: tableBot + 0.15, z: 4.8 },
      { x: -11.4, y: tableBot + 0.15, z: 4.8 },
      { x: -11.4, y: tableTop + 3.1, z: 4.8 },
      { x: -17.4, y: tableTop + 1.7, z: 4.8 }
    ];
    boxFace(hoodFar, 0.12, 0.46, 1.15);
    boxFace([
      { x: -17.4, y: tableTop + 1.7, z: -4.8 },
      { x: -11.4, y: tableTop + 3.1, z: -4.8 },
      { x: -11.4, y: tableTop + 3.1, z: 4.8 },
      { x: -17.4, y: tableTop + 1.7, z: 4.8 }
    ], 0.24, 0.94, 1.45);
    boxFace([
      { x: -17.4, y: tableBot + 0.15, z: -4.8 },
      { x: -17.4, y: tableTop + 1.7, z: -4.8 },
      { x: -17.4, y: tableTop + 1.7, z: 4.8 },
      { x: -17.4, y: tableBot + 0.15, z: 4.8 }
    ], 0.2, 0.9, 1.35);
    boxFace(hood, 0.32, 0.98, 1.6);
    var rib;
    for (rib = 1; rib <= 4; rib++) {
      var rz = -4.8 + rib * 1.92;
      var r0 = project({ x: -17.2, y: tableBot + 0.45, z: rz }, cam);
      var r1 = project({ x: -11.6, y: tableTop + 2.6, z: rz }, cam);
      ctx.globalAlpha = 0.58;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(r0.x, r0.y);
      ctx.lineTo(r1.x, r1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawChopsticks(ctx, cam, towerX, y, open, alpha) {
    var pivotX = towerX + 4.55;
    var len = 33.6;
    var halfH = 6.15;
    var halfGap = 5.85 + open * 7.4;
    function armPt(along, up, z) {
      return { x: pivotX + along, y: y + up, z: z };
    }
    function fillArmFace(z0, near) {
      var pts = [
        project(armPt(0.15, halfH, z0), cam),
        project(armPt(len, halfH * 0.7, z0), cam),
        project(armPt(len, -halfH * 0.7, z0), cam),
        project(armPt(0.15, -halfH, z0), cam)
      ];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.fillStyle = INK;
      ctx.globalAlpha = alpha * (near ? 0.42 : 0.2);
      ctx.fill();
      ctx.restore();
    }
    function drawArm(z, near) {
      var lines = [];
      var z0 = z - 1.72;
      var z1 = z + 1.72;
      var bright = near ? 0.98 : 0.62;
      var dim = near ? 0.74 : 0.42;
      fillArmFace(z0, near);
      line(lines, armPt(0.15, halfH, z0), armPt(len, halfH * 0.7, z0), bright, 3.15);
      line(lines, armPt(0.15, -halfH, z0), armPt(len, -halfH * 0.7, z0), bright, 3.15);
      line(lines, armPt(0.15, halfH, z1), armPt(len, halfH * 0.7, z1), dim, 2.05);
      line(lines, armPt(0.15, -halfH, z1), armPt(len, -halfH * 0.7, z1), dim, 2.05);
      line(lines, armPt(0.15, halfH, z0), armPt(0.15, -halfH, z0), bright, 1.9);
      line(lines, armPt(len, halfH * 0.7, z0), armPt(len, -halfH * 0.7, z0), bright, 1.8);
      line(lines, armPt(0.15, halfH, z0), armPt(0.15, halfH, z1), dim, 1.35);
      line(lines, armPt(0.15, -halfH, z0), armPt(0.15, -halfH, z1), dim, 1.35);
      var bay;
      for (bay = 1; bay <= 8; bay++) {
        var u = bay / 8;
        var along = 0.15 + (len - 0.15) * u;
        var h = mix(halfH, halfH * 0.7, u);
        line(lines, armPt(along, h, z0), armPt(along, -h, z0), dim, 1.2);
        line(lines, armPt(along, h, z0), armPt(along, h, z1), near ? 0.55 : 0.32, 1.05);
        if (bay < 8) {
          var u2 = (bay + 1) / 8;
          var along2 = 0.15 + (len - 0.15) * u2;
          var h2 = mix(halfH, halfH * 0.7, u2);
          line(lines, armPt(along, h, z0), armPt(along2, -h2, z0), near ? 0.62 : 0.36, 1.1);
          line(lines, armPt(along, -h, z0), armPt(along2, h2, z0), near ? 0.54 : 0.32, 1.05);
        }
      }
      var shoe = z > 0 ? -1.25 : 1.25;
      line(lines, armPt(len * 0.62, 0.4, z), armPt(len * 0.8, 0.4, z + shoe), bright, 1.55);
      line(lines, armPt(len * 0.62, -0.4, z), armPt(len * 0.8, -0.4, z + shoe), bright, 1.55);
      line(lines, armPt(len * 0.8, 0.62, z + shoe), armPt(len * 0.8, -0.62, z + shoe), bright, 1.6);
      line(lines, armPt(2.4, halfH + 0.35, z), armPt(len * 0.58, halfH * 0.78 + 0.2, z), bright, 2.35);
      line(lines, armPt(2.8, halfH + 1.55, z * 0.35), armPt(len * 0.5, halfH * 0.82 + 1.15, z * 0.35), dim, 1.7);
      strokeAll(ctx, lines, null, cam, alpha);
    }
    var yaw = cam.yaw == null ? YAW : cam.yaw;
    var farFirst = Math.sin(yaw) >= 0;
    drawArm(farFirst ? halfGap : -halfGap, false);
    strokeAll(ctx, [
      { a: { x: pivotX - 1.1, y: y - 3.4, z: -2.2 }, b: { x: pivotX + 1.6, y: y - 3.4, z: -2.2 }, alpha: 0.96, w: 1.6 },
      { a: { x: pivotX + 1.6, y: y - 3.4, z: -2.2 }, b: { x: pivotX + 1.6, y: y + 3.4, z: 2.2 }, alpha: 0.9, w: 1.4 },
      { a: { x: pivotX + 1.6, y: y + 3.4, z: 2.2 }, b: { x: pivotX - 1.1, y: y + 3.4, z: 2.2 }, alpha: 0.96, w: 1.6 },
      { a: { x: pivotX - 1.1, y: y + 3.4, z: 2.2 }, b: { x: pivotX - 1.1, y: y - 3.4, z: -2.2 }, alpha: 0.9, w: 1.4 },
      { a: { x: pivotX - 0.15, y: 11, z: 1.85 }, b: { x: pivotX - 0.15, y: 136, z: 1.85 }, alpha: 0.7, w: 1.2 },
      { a: { x: pivotX + 0.85, y: 11, z: 2.35 }, b: { x: pivotX + 0.85, y: 136, z: 2.35 }, alpha: 0.7, w: 1.2 }
    ], null, cam, alpha);
    drawArm(farFirst ? -halfGap : halfGap, true);
  }

  function drawQD(ctx, cam, towerX, retract, shipPose) {
    var pivot = { x: towerX + 4.4, y: BELL + BOOST + 17.5, z: 1.3 };
    var worldTip = xform({ x: -R - 0.15, y: 15.5, z: 0.35 }, shipPose);
    var parked = { x: towerX + 2.4, y: pivot.y + 13.5, z: 2.6 };
    var tip = {
      x: worldTip.x + (parked.x - worldTip.x) * retract,
      y: worldTip.y + (parked.y - worldTip.y) * retract,
      z: worldTip.z + (parked.z - worldTip.z) * retract
    };
    var dx = tip.x - pivot.x;
    var dy = tip.y - pivot.y;
    var len = Math.hypot(dx, dy) || 1;
    var px = -dy / len;
    var py = dx / len;
    var lines = [];
    function chord(off, z) {
      return {
        a: { x: pivot.x + px * off, y: pivot.y + py * off, z: z },
        b: { x: tip.x + px * off * 0.35, y: tip.y + py * off * 0.35, z: z },
        alpha: 0.95,
        w: 1.3
      };
    }
    lines.push(chord(1.15, pivot.z));
    lines.push(chord(-1.15, pivot.z));
    lines.push(chord(0, pivot.z + 1.05));
    var n;
    for (n = 1; n <= 5; n++) {
      var u = n / 6;
      var cx = pivot.x + dx * u;
      var cy = pivot.y + dy * u;
      lines.push({
        a: { x: cx + px * 1.15 * (1 - u * 0.65), y: cy + py * 1.15 * (1 - u * 0.65), z: pivot.z },
        b: { x: cx - px * 1.15 * (1 - u * 0.65), y: cy - py * 1.15 * (1 - u * 0.65), z: pivot.z },
        alpha: 0.74, w: 1.25
      });
    }
    lines.push({
      a: { x: tip.x, y: tip.y - 1.1, z: tip.z },
      b: { x: tip.x, y: tip.y + 1.3, z: tip.z },
      alpha: 0.9, w: 1.4
    });
    strokeAll(ctx, lines, null, cam, 1);
  }

  function drawClamps(ctx, cam, open) {
    var i;
    var y0 = DECK + 1.7;
    for (i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2 + 0.15;
      if (Math.sin(a) < -0.35) continue;
      var x = Math.cos(a) * 5.7;
      var z = Math.sin(a) * 5.7;
      var out = 1.1 + open * 1.8;
      strokeAll(ctx, [
        { a: { x: x, y: y0, z: z }, b: { x: x, y: y0 + 2.4, z: z }, alpha: 0.9, w: 1.35 },
        { a: { x: x, y: y0 + 2.4, z: z }, b: { x: x + Math.cos(a) * out, y: y0 + 2.4 + open * 1.2, z: z + Math.sin(a) * out }, alpha: 0.9, w: 1.3 },
        { a: { x: x - 0.35, y: y0 + 0.3, z: z }, b: { x: x + 0.35, y: y0 + 0.3, z: z }, alpha: 0.7, w: 1.2 }
      ], null, cam, 1);
    }
  }

  function stippleDot(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundStipple(ctx, x, y, r, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    var ink = "244,241,232";
    g.addColorStop(0, "rgba(" + ink + "," + alpha + ")");
    g.addColorStop(0.55, "rgba(" + ink + "," + (alpha * 0.45) + ")");
    g.addColorStop(1, "rgba(" + ink + ",0)");
    ctx.fillStyle = g;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLiftoffColumn(ctx, cam, pose, power, t) {
    var origin = xform({ x: 0, y: 1.2, z: 0 }, pose);
    var ground = project({ x: cam.lookX || 0, y: 0, z: 0 }, cam);
    var row;
    var col;
    var i;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    var rows = 42;
    var cols = 16;
    for (row = 0; row < rows; row++) {
      var u = row / (rows - 1);
      var y = origin.y + (0.55 - origin.y) * Math.pow(u, 0.78);
      var spread = R * (0.98 + u * 0.72);
      for (col = 0; col < cols; col++) {
        var side = ((col + 0.5) / cols - 0.5) * 2 * spread;
        side += (hash(row * 17 + col) - 0.5) * spread * 0.06;
        var p = project({
          x: origin.x + side,
          y: y,
          z: (hash(row * 3 + col) - 0.5) * 1.1
        }, cam);
        var edge = 1 - Math.abs((col + 0.5) / cols - 0.5) * 0.45;
        roundStipple(ctx, p.x, p.y, 1.45 + (hash(row + col * 5) * 0.55), (0.78 + 0.2 * (1 - u)) * edge * power);
      }
    }
    var diamond;
    for (diamond = 0; diamond < 5; diamond++) {
      var du = 0.1 + diamond * 0.16;
      var dy = origin.y + (0.7 - origin.y) * du;
      var center = project({ x: origin.x, y: dy, z: 0 }, cam);
      var knot;
      for (knot = 0; knot < 14; knot++) {
        var ang = (knot / 14) * Math.PI * 2;
        var rr = R * (0.15 + (knot % 3) * 0.12);
        var pk = project({
          x: origin.x + Math.cos(ang) * rr,
          y: dy + (hash(knot + diamond * 9) - 0.5) * 0.45,
          z: Math.sin(ang) * rr * 0.25
        }, cam);
        roundStipple(ctx, pk.x, pk.y, 1.55, 0.92 * power);
      }
    }
    function billow(sign) {
      var lobes = [
        { start: 12, reach: 46, rise: 11 },
        { start: 18, reach: 38, rise: 16 },
        { start: 26, reach: 30, rise: 8 }
      ];
      var b;
      var n;
      for (b = 0; b < lobes.length; b++) {
        var spec = lobes[b];
        var pts = [];
        for (n = 0; n <= 8; n++) {
          var tn = n / 8;
          var along = spec.start + tn * spec.reach;
          var hump = Math.sin(tn * Math.PI) * spec.rise;
          var bp = project({ x: sign * along, y: 0.45 + hump, z: (b - 1) * 5 }, cam);
          pts.push({ x: bp.x, y: Math.min(bp.y, ground.y - 1) });
        }
      }
      for (i = 0; i < 110; i++) {
        var along = 14 + hash(i + (sign < 0 ? 80 : 20)) * 42;
        var puff = Math.sin(hash(i + 5) * Math.PI) * (5 + hash(i + 12) * 9);
        var ps = project({
          x: sign * along,
          y: 0.4 + puff,
          z: (hash(i + 2) - 0.5) * 10
        }, cam);
        roundStipple(ctx, ps.x, Math.min(ps.y, ground.y - 2), 1.15 + hash(i + 6) * 0.85, (0.28 + hash(i + 4) * 0.4) * power);
      }
    }
    billow(-1);
    billow(1);
  }

  function drawPadCloud(ctx, cam, amount, t) {
    var i;
    ctx.fillStyle = INK;
    for (i = 0; i < 90; i++) {
      var phase = fract(hash(i + 80) + t * 0.35);
      var ang = (i / 90) * Math.PI * 2;
      var rad = (6 + phase * 26) * (0.4 + amount);
      var p = project({
        x: Math.cos(ang) * rad,
        y: 0.4 + phase * 3.5,
        z: Math.sin(ang) * rad * 0.55
      }, cam);
      ctx.globalAlpha = (1 - phase) * 0.28 * amount;
      stippleDot(ctx, p.x, p.y, phase > 0.5 ? 1.05 : 0.7);
    }
  }

  function drawSteam(ctx, cam, amount, t) {
    if (amount < 0.04) return;
    var i;
    ctx.fillStyle = INK;
    for (i = 0; i < 70; i++) {
      var phase = fract(hash(i + 4) * 1.7 + t * (0.22 + hash(i + 9) * 0.28));
      var ang = hash(i + 2) * Math.PI * 2;
      var rad = (4 + hash(i + 6) * 22) * (0.35 + phase);
      var p = project({
        x: Math.cos(ang) * rad,
        y: DECK + phase * (5 + amount * 11),
        z: Math.sin(ang) * rad
      }, cam);
      ctx.globalAlpha = (1 - phase) * 0.32 * amount;
      stippleDot(ctx, p.x, p.y, 0.75);
    }
  }

  function drawCore(ctx, cam, pose, localY, radius, power, nBells) {
    if (power < 0.08) return;
    var i;
    var b;
    ctx.fillStyle = INK;
    for (b = 0; b < nBells; b++) {
      var ang = (b / nBells) * Math.PI * 2 + 0.35;
      var origin = xform({
        x: Math.cos(ang) * radius,
        y: localY,
        z: Math.sin(ang) * radius
      }, pose);
      var tip = xform({
        x: Math.cos(ang) * radius,
        y: localY - 1,
        z: Math.sin(ang) * radius
      }, pose);
      var dx = tip.x - origin.x;
      var dy = tip.y - origin.y;
      var dz = (tip.z || 0) - (origin.z || 0);
      var climb = 1 + Math.min(1.8, Math.max(0, origin.y) / 220);
      var len = (8 + power * 26) * climb;
      var sideX = -dy;
      var sideY = dx;
      var sideL = Math.hypot(sideX, sideY) || 1;
      sideX /= sideL;
      sideY /= sideL;
      for (i = 0; i < 22; i++) {
        var u = i / 21;
        if (origin.y + dy * len * u < -1) continue;
        var fan = u * u * (6 + power * 16);
        var p = project({
          x: origin.x + dx * len * u + sideX * fan,
          y: origin.y + dy * len * u + sideY * fan,
          z: (origin.z || 0) + dz * len * u
        }, cam);
        var q = project({
          x: origin.x + dx * len * u - sideX * fan,
          y: origin.y + dy * len * u - sideY * fan,
          z: (origin.z || 0) + dz * len * u
        }, cam);
        var flick = 0.65 + 0.35 * fract(hash(b * 19 + i) + Date.now() / 280);
        ctx.globalAlpha = Math.pow(1 - u, 0.7) * (0.18 + 0.35 * power) * flick;
        stippleDot(ctx, p.x, p.y, 0.7 + (1 - u) * 1.1);
        stippleDot(ctx, q.x, q.y, 0.7 + (1 - u) * 1.1);
      }
    }
  }

  function drawPlume(ctx, cam, pose, localY, power, t, seed) {
    if (power < 0.03) return;
    var origin = xform({ x: 0, y: localY, z: 0 }, pose);
    var tip = xform({ x: 0, y: localY - 1, z: 0 }, pose);
    var dx = tip.x - origin.x;
    var dy = tip.y - origin.y;
    var dz = (tip.z || 0) - (origin.z || 0);
    var px = -dy;
    var py = dx;
    var plen = Math.hypot(px, py) || 1;
    px /= plen;
    py /= plen;
    var n = 78;
    var i;
    ctx.fillStyle = INK;
    for (i = 0; i < n; i++) {
      var phase = fract(hash(seed + i * 3) + t * (0.65 + hash(seed + i) * 0.85));
      var climb = 1 + Math.min(2.1, Math.max(0, origin.y) / 200);
      var len = phase * (8 + power * 24) * climb;
      var wob = (hash(seed + i + 11) - 0.5) * 2 * (0.6 + phase * phase * 7.5) * (0.45 + power);
      var wob2 = (hash(seed + i + 29) - 0.5) * 2 * (0.6 + phase * phase * 7.5) * (0.45 + power);
      var p = project({
        x: origin.x + dx * len + px * wob,
        y: origin.y + dy * len + py * wob,
        z: (origin.z || 0) + dz * len + wob2
      }, cam);
      ctx.globalAlpha = (1 - phase) * (0.14 + 0.5 * power);
      var s = phase > 0.62 ? 2.15 : 1.15;
      ctx.fillRect(p.x, p.y, s, s);
    }
  }

  function drawVents(ctx, cam, booster, power, t) {
    var i;
    ctx.fillStyle = INK;
    for (i = 0; i < 40; i++) {
      var ang = (i / 40) * Math.PI * 2;
      if (Math.sin(ang) < -0.25) continue;
      var phase = fract(hash(i + 50) + t * 1.5);
      var dist = 0.8 + phase * (3.5 + power * 5);
      var p = project(xform({
        x: Math.cos(ang) * (R * 1.05 + dist),
        y: BOOST - HOT * 0.45 + (hash(i + 51) - 0.5) * 0.8,
        z: Math.sin(ang) * (R * 1.05 + dist)
      }, booster), cam);
      ctx.globalAlpha = (1 - phase) * 0.45 * power;
      ctx.fillRect(p.x, p.y, 1.5, 1.5);
    }
  }

  function drawShock(ctx, cam, pose, amount) {
    var i;
    ctx.fillStyle = INK;
    for (i = 0; i < 32; i++) {
      var a = (i / 32) * Math.PI * 2;
      var r = R + 1.6 + amount * 2.4;
      var p = project(xform({
        x: Math.cos(a) * r,
        y: SHIP * 0.42,
        z: Math.sin(a) * r
      }, pose.ship), cam);
      ctx.globalAlpha = 0.3 * amount;
      ctx.fillRect(p.x, p.y, 1.5, 1.5);
    }
  }

  function drawPlasma(ctx, pose, cam, amount, t) {
    if (amount < 0.04) return;
    var nose = xform({ x: 0, y: SHIP / 2 + 1, z: 0 }, pose);
    var mid = xform({ x: 0, y: SHIP / 2, z: 0 }, pose);
    var ax = mid.x - nose.x;
    var ay = mid.y - nose.y;
    var al = Math.hypot(ax, ay) || 1;
    ax /= al;
    ay /= al;
    var i;
    var k;
    var belly = [];
    for (i = 0; i < 18; i++) {
      var yb = (SHIP * (i + 0.5)) / 18;
      var rb = shipRadius(yb);
      var low = null;
      var lowY = -1e9;
      for (k = 0; k < 10; k++) {
        var thb = (k / 10) * Math.PI * 2;
        var candb = project(xform({ x: rb * Math.cos(thb), y: yb, z: rb * Math.sin(thb) }, pose), cam);
        if (candb.y > lowY) { lowY = candb.y; low = candb; }
      }
      belly.push(low);
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(belly[0].x, belly[0].y + 3);
    for (i = 1; i < belly.length; i++) ctx.lineTo(belly[i].x, belly[i].y + 3);
    ctx.strokeStyle = "rgba(255, 140, 48, 0.95)";
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.55 * amount;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 244, 230, 0.98)";
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.9 * amount;
    ctx.stroke();
    ctx.restore();
    var wake = belly[0];
    for (i = 0; i < 28; i++) {
      var fade = 1 - i / 28;
      var back = 6 + i * (2.2 + amount * 3);
      ctx.fillStyle = i % 3 === 0 ? "#fff6ec" : "#ffb15a";
      ctx.globalAlpha = 0.28 * fade * amount;
      stippleDot(ctx, wake.x - ax * back, wake.y - ay * back * 0.35 + 2, fade > 0.5 ? 1.4 : 0.8);
    }
    for (i = 0; i < 90; i++) {
      var y = 2 + hash(i + 23) * (SHIP - 6);
      y = clamp(y, 0.6, SHIP - 0.6);
      var rad = shipRadius(y);
      var best = null;
      var bestY = -1e9;
      for (k = 0; k < 10; k++) {
        var th = (k / 10) * Math.PI * 2;
        var cand = project(xform({
          x: rad * Math.cos(th),
          y: y,
          z: rad * Math.sin(th)
        }, pose), cam);
        if (cand.y > bestY) { bestY = cand.y; best = cand; }
      }
      var hot = hash(i + 31);
      var lift = 1 + hash(i + 32) * (2.2 + amount * 3);
      ctx.fillStyle = hot > 0.55 ? "#fff6ec" : "#ffb15a";
      ctx.globalAlpha = (0.45 + 0.5 * hot) * amount;
      stippleDot(ctx, best.x + ax * lift, best.y + ay * lift * 0.3 + 1.5, hot > 0.55 ? 1.8 : 1.15);
    }
  }

  function drawComputer(ctx, model) {
    var c = model.ui.comp;
    var x = Math.round(c.x);
    var y = Math.round(c.y);
    var w = Math.round(c.w);
    var h = Math.round(c.h * 0.72);
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.92;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.font = (model.cramped ? "9px" : "11px") + " IBM Plex Mono, ui-monospace, monospace";
    ctx.globalAlpha = 0.9;
    ctx.fillText("nominal", x + 7, y + (model.cramped ? 15 : 18));
    ctx.globalAlpha = 0.6;
    ctx.fillText(">", x + 7, y + (model.cramped ? 27 : 32));
    var neckL = x + Math.round(w * 0.38);
    var neckR = x + Math.round(w * 0.62);
    var baseY = y + h + 9;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(neckL, y + h);
    ctx.lineTo(neckL - 2, baseY);
    ctx.lineTo(neckR + 2, baseY);
    ctx.lineTo(neckR, y + h);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeRect(x - 6, baseY, w + 12, 6);
    var keysY = baseY + 10;
    var keysW = w + 16;
    var keysX = x - 8;
    ctx.strokeRect(keysX, keysY, keysW, 12);
    var col;
    var row;
    ctx.globalAlpha = 0.75;
    for (row = 0; row < 2; row++) {
      for (col = 0; col < 9; col++) {
        ctx.strokeRect(keysX + 3 + col * ((keysW - 8) / 9), keysY + 2 + row * 5, 4, 3);
      }
    }
    ctx.restore();
  }

  var LAND = [
    [[71, -156], [70, -141], [68, -136], [60, -140], [59, -138], [55, -133], [54, -130], [51, -128], [49, -125], [48, -124], [43, -124], [38, -123], [34, -120], [32, -117], [27, -114], [23, -110], [19, -105], [16, -95], [15, -92], [13, -87], [8, -77], [9, -80], [11, -84], [15, -83], [16, -88], [18, -91], [21, -90], [21.6, -87.5], [21, -86.8], [18.5, -88], [16, -94], [18, -97], [22, -97.5], [25.5, -97.2], [27.6, -97.2], [28.8, -95.5], [29.3, -94.6], [29.5, -93.4], [29.4, -91.6], [29.2, -90.2], [29.7, -89.4], [30.2, -88.4], [30.3, -87.2], [30.1, -85.7], [29.7, -84.2], [29.8, -83.4], [28.2, -82.7], [26.4, -82.2], [25.2, -81.2], [25.1, -80.4], [26.8, -80.1], [28.4, -80.6], [30.2, -81.4], [31.8, -81], [32.8, -79.8], [34.7, -76.6], [36.8, -75.8], [39.2, -74.4], [40.6, -73.2], [41.4, -70.6], [42.8, -70.4], [43.7, -69.8], [44.8, -67], [46.8, -67.8], [47.6, -64.5], [46.6, -60.4], [47.2, -56], [50.2, -55.6], [52.6, -55.8], [54.6, -57.2], [58.6, -62], [60.4, -64.6], [61.8, -70], [63.6, -68], [66.5, -62], [68.4, -68], [70.2, -80], [73.2, -86], [74, -95], [70.4, -105], [68.6, -114], [69.4, -125], [70.2, -140], [71, -156]],
    [[12.2, -72], [10.6, -75], [8.2, -77], [4, -77], [0, -80], [-5, -81], [-12, -77], [-18, -71], [-22, -70], [-30, -71], [-40, -73], [-46, -75], [-52, -68], [-55, -67], [-52, -70], [-42, -65], [-35, -57], [-23, -43], [-15, -39], [-8, -35], [-2, -44], [2, -51], [6, -58], [8, -62], [10.6, -68], [12.2, -72]],
    [[35, -6], [32, -9], [28, -13], [22, -17], [15, -17], [10, -15], [5, -8], [4, -6], [6, 3], [5, 8], [4, 9], [6, 12], [10, 14], [12, 16], [15, 17], [20, 16], [25, 15], [31, 10], [32, 10], [33, 8], [37, 10], [36, 3], [35, -2], [35, -6]],
    [[36, -6], [40, -9], [43, -9], [44, -1], [46, -1], [48, -5], [50, -5], [51, 2], [54, 8], [56, 8], [58, 10], [60, 5], [62, 5], [64, 12], [68, 16], [70, 28], [69, 40], [66, 44], [64, 40], [60, 28], [56, 22], [52, 20], [48, 16], [45, 14], [44, 12], [41, 10], [38, 9], [36, 6], [36, -2], [36, -6]],
    [[22, 88], [16, 95], [8, 98], [1, 104], [-4, 105], [-8, 115], [-8, 125], [-15, 125], [-22, 114], [-35, 118], [-35, 137], [-31, 153], [-25, 153], [-15, 145], [-12, 136], [-10, 142], [0, 128], [6, 116], [10, 108], [16, 108], [22, 91], [22, 88]],
    [[72, -56], [76, -68], [81, -65], [83, -45], [82, -22], [76, -18], [70, -22], [68, -28], [70, -42], [72, -56]],
    [[23.2, -82.4], [22.2, -84.2], [21.6, -82.8], [20.2, -77.2], [20.6, -74.6], [22.2, -77.8], [23.2, -80.2], [23.2, -82.4]]
  ];

  function inPoly(lat, lon, poly) {
    var c = false;
    var i;
    var j = poly.length - 1;
    for (i = 0; i < poly.length; j = i++) {
      var yi = poly[i][0];
      var xi = poly[i][1];
      var yj = poly[j][0];
      var xj = poly[j][1];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  function isLand(lat, lon) {
    var i;
    for (i = 0; i < LAND.length; i++) if (inPoly(lat, lon, LAND[i])) return true;
    return false;
  }

  function buildGlobe() {
    var rng = mulberry32(0xe427);
    var lat0 = 28 * Math.PI / 180;
    var lon0 = -90.6 * Math.PI / 180;
    var dots = [];
    var i;
    for (i = 0; i < 14000; i++) {
      var lon = (rng() * 2 - 1) * Math.PI;
      var lat = Math.asin(rng() * 2 - 1);
      var cosLat = Math.cos(lat);
      var dlon = lon - lon0;
      var z = Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * cosLat * Math.cos(dlon);
      if (z <= 0.02) continue;
      var x = cosLat * Math.sin(dlon);
      var y = Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * cosLat * Math.cos(dlon);
      var land = isLand(lat * 180 / Math.PI, lon * 180 / Math.PI);
      dots.push({ x: x, y: y, z: z, land: land, city: land && rng() < 0.045 });
    }
    [
      { lat: 29.95, lon: -90.07 },
      { lat: 30.45, lon: -91.19 },
      { lat: 25.99, lon: -97.16 }
    ].forEach(function (city) {
      var lat = city.lat * Math.PI / 180;
      var lon = city.lon * Math.PI / 180;
      var cosLat = Math.cos(lat);
      var dlon = lon - lon0;
      var z = Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * cosLat * Math.cos(dlon);
      var x = cosLat * Math.sin(dlon);
      var y = Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * cosLat * Math.cos(dlon);
      dots.push({ x: x, y: y, z: z, land: true, city: true, mark: 1 });
    });
    return dots;
  }

  function earthLayout(model) {
    var cramped = model.cramped;
    var radius = cramped
      ? Math.min(model.w * 0.4, model.h * 0.2)
      : Math.min(model.h * 0.3, model.w * 0.22);
    var cy = cramped ? model.h * 0.46 : model.h * 0.46;
    var cx = model.w * (cramped ? 0.4 : 0.34);
    return { cx: cx, cy: cy, radius: radius };
  }

  function globePoint(latDeg, lonDeg, cx, cy, radius) {
    var lat = latDeg * Math.PI / 180;
    var lon = lonDeg * Math.PI / 180;
    var lat0 = 28 * Math.PI / 180;
    var lon0 = -90.6 * Math.PI / 180;
    var cosLat = Math.cos(lat);
    var dlon = lon - lon0;
    var z = Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * cosLat * Math.cos(dlon);
    if (z <= 0.08) return null;
    var x = cosLat * Math.sin(dlon);
    var y = Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * cosLat * Math.cos(dlon);
    return { x: cx + x * radius, y: cy - y * radius };
  }

  function drawCoastRing(ctx, ring, cx, cy, radius, alpha, fill) {
    ctx.beginPath();
    var started = false;
    var i;
    var drawn = false;
    for (i = 0; i < ring.length; i++) {
      var p = globePoint(ring[i][0], ring[i][1], cx, cy, radius);
      if (!p) { started = false; continue; }
      if (!started) { ctx.moveTo(p.x, p.y); started = true; drawn = true; }
      else ctx.lineTo(p.x, p.y);
    }
    if (!drawn) return;
    ctx.closePath();
    if (fill) {
      ctx.globalAlpha = 0.16 * alpha;
      ctx.fill();
    }
    ctx.globalAlpha = 0.9 * alpha;
    ctx.stroke();
  }

  function drawNorthAmerica(ctx, cx, cy, radius, alpha) {
    var data = global.COAST;
    if (!data) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 1.2, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = INK;
    ctx.fillStyle = "rgba(244,241,232,0.9)";
    ctx.lineWidth = 1.05;
    ctx.lineJoin = "round";
    var i;
    for (i = 0; i < data.land.length; i++) drawCoastRing(ctx, data.land[i], cx, cy, radius, alpha, true);
    ctx.fillStyle = "#10141c";
    for (i = 0; i < data.lakes.length; i++) drawCoastRing(ctx, data.lakes[i], cx, cy, radius, alpha, true);
    ctx.restore();
  }

  function drawEarth(ctx, model, pose) {
    if (!model.globe) model.globe = buildGlobe();
    var lay = earthLayout(model);
    var grow = pose.earthIn == null ? 1 : (0.55 + 0.45 * pose.earthIn);
    var cx = lay.cx;
    var cy = lay.cy;
    var radius = lay.radius * grow;
    if (model.cramped && (pose.t || 0) > 118) {
      radius *= 0.7;
      cy = Math.min(cy, model.h * 0.3);
    }
    var sun = { x: 0.82, y: 0.12, z: 0.56 };
    var sl = Math.hypot(sun.x, sun.y, sun.z);
    sun.x /= sl;
    sun.y /= sl;
    sun.z /= sl;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#10141c";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    var i;
    ctx.fillStyle = INK;
    for (i = 0; i < model.globe.length; i++) {
      var d = model.globe[i];
      var day = d.x * sun.x + d.y * sun.y + d.z * sun.z;
      var sx = cx + d.x * radius;
      var sy = cy - d.y * radius;
      if (d.land && !d.mark) {
        /* Continent shape is drawn as an outline, not this noise. */
      } else if (d.land) {
        if (day > 0.05) {
          ctx.globalAlpha = 0.35 + day * 0.6;
          ctx.fillRect(sx, sy, day > 0.55 ? 1.7 : 1.2, day > 0.55 ? 1.7 : 1.2);
        } else if (d.city) {
          ctx.globalAlpha = d.mark ? 0.95 : 0.55 + Math.abs(day) * 0.4;
          ctx.fillRect(sx - (d.mark ? 1 : 0), sy, d.mark ? 3.2 : 1.5, d.mark ? 3.2 : 1.5);
        } else {
          ctx.globalAlpha = 0.08;
          ctx.fillRect(sx, sy, 1, 1);
        }
      } else if (day > 0) {
        ctx.globalAlpha = 0.05 + day * 0.16;
        ctx.fillRect(sx, sy, 1, 1);
      }
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.globalAlpha = 0.07;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 2.5, 0, Math.PI * 2);
    ctx.stroke();
    for (i = 0; i < 80; i++) {
      var ang = (i / 80) * Math.PI * 2;
      var lx = Math.cos(ang);
      var ly = Math.sin(ang);
      var limb = lx * sun.x + ly * sun.y;
      if (limb < 0) continue;
      ctx.globalAlpha = limb * 0.45;
      ctx.fillRect(cx + lx * radius * 1.035, cy - ly * radius * 1.035, 1.6, 1.6);
    }
    var a = pose.ang || 0.4;
    var alt = (model.cramped ? 62 : 128) * grow;
    var orbit = radius + alt;
    var k;
    ctx.lineWidth = 1;
    var trailFade = 1 - ramp(pose.t || 0, 116, 124);
    for (k = 18; k >= 1; k--) {
      var a0 = a - k * 0.05;
      var a1 = a - (k - 1) * 0.05;
      ctx.globalAlpha = (0.05 + (1 - k / 18) * 0.5) * trailFade;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a0) * orbit, cy + Math.sin(a0) * orbit);
      ctx.lineTo(cx + Math.cos(a1) * orbit, cy + Math.sin(a1) * orbit);
      ctx.stroke();
    }
    var sx = cx + Math.cos(a) * orbit;
    var sy = cy + Math.sin(a) * orbit;
    var svx = -Math.sin(a);
    var svy = Math.cos(a);
    var retroRot = Math.atan2(svx, svy) * 180 / Math.PI;
    var rot = retroRot + 180 + 180 * (pose.retro || 0);
    var ppm = model.cramped ? 2.15 : Math.max(4.4, (model.cam0.scale || 5) * 0.8);
    sx = model.w * (model.cramped ? 0.78 : 0.66);
    sy = model.h * (model.cramped ? 0.16 : 0.28);
    var shipCam = {
      scale: ppm,
      ox: sx,
      oy: sy,
      lookX: 0,
      lookY: SHIP / 2,
      yaw: 0
    };
    var shipPose = {
      x: 0, y: SHIP / 2, rot: rot, pivotX: 0, pivotY: SHIP / 2,
      thrust: pose.deorbit || 0, plasma: pose.entry || 0, door: pose.door || 0
    };
    if ((pose.landShow || 0) < 0.45) {
      if (pose.deorbit > 0) {
        drawPlume(ctx, shipCam, shipPose, -0.35, pose.deorbit, pose.t || 0, 120);
        drawCore(ctx, shipCam, shipPose, -0.2, 1.7, pose.deorbit, 3);
      }
      drawBody(ctx, model.ship, shipPose, shipCam, 1);
      drawPayloadDoor(ctx, shipCam, shipPose, pose.door || 0);
      if (shipPose.plasma > 0.04) drawPlasma(ctx, shipPose, shipCam, shipPose.plasma * 0.45, pose.t || 0);
    }
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1;
    var leftSide = sx < cx;
    var lx0 = leftSide ? sx - 12 : sx + 12;
    var lx1 = leftSide ? sx - 42 : sx + 42;
    var ly0 = sy - 8;
    var ly1 = sy - 26;
    ctx.beginPath();
    ctx.moveTo(lx0, ly0);
    ctx.lineTo(lx1, ly1);
    ctx.stroke();
    ctx.font = "12px IBM Plex Mono, ui-monospace, monospace";
    var outX = sx - cx;
    var outY = sy - cy;
    var outL = Math.hypot(outX, outY) || 1;
    ctx.fillText("ship", sx + outX / outL * 36 - 8, sy + outY / outL * 22);
    var doorP = project(xform({ x: R + 0.45, y: 33.6, z: 0 }, shipPose), shipCam);
    model._shipScreen = { x: sx, y: sy };
    model._cards = cardsFor(pose, model, model.cramped ? {
      cx: cx, cy: cy, orbit: radius + 34, ang: -0.6, radius: radius
    } : {
      cx: sx, cy: sy, orbit: 92, ang: 1.1, radius: 24
    });
    drawNorthAmerica(ctx, cx, cy, radius, pose.earthAlpha || 1);
    if ((pose.t || 0) < 122) drawSats(ctx, model._cards, pose);
    drawAirliner(ctx, model, pose, model._cards, { cx: cx, cy: cy, radius: radius });
    drawHomeLink(ctx, model, pose, model._cards, { cx: cx, cy: cy, radius: radius });
    if ((pose.t || 0) > 64 && (pose.t || 0) < 118 && (pose.earthAlpha || 0) > 0.35) {
      var coast = globePoint(30.2, -91.05, cx, cy, radius);
      var nola = globePoint(29.95, -90.25, cx, cy, radius);
      ctx.fillStyle = INK;
      ctx.font = "11px IBM Plex Mono, ui-monospace, monospace";
      ctx.globalAlpha = 0.95 * pose.earthAlpha;
      if (coast) {
        ctx.fillRect(coast.x - 1.5, coast.y - 1.5, 3, 3);
        ctx.fillText("Louisiana", coast.x + 5, coast.y - 6);
      }
      if (nola) ctx.fillRect(nola.x - 1.2, nola.y - 1.2, 2.4, 2.4);
    }
    ctx.restore();
  }

  function drawPayloadDoor(ctx, cam, shipPose, open) {
    var y0 = 30.2;
    var y1 = 37.4;
    var slide = (open || 0) * 6.4;
    function corner(y, side) {
      return { x: R + 0.22, y: y, z: side * 1.2 };
    }
    var slot = [corner(y1, -1), corner(y1, 1), corner(y0, 1), corner(y0, -1)];
    var panel = [corner(y1 - slide, -1), corner(y1 - slide, 1), corner(y0 - slide, 1), corner(y0 - slide, -1)];
    var lines = [];
    var i;
    for (i = 0; i < 4; i++) {
      line(lines, slot[i], slot[(i + 1) % 4], open > 0.05 ? 0.85 : 0.35, 1.1);
      line(lines, panel[i], panel[(i + 1) % 4], 0.95, 1.2);
    }
    line(lines, panel[0], panel[2], 0.35, 0.7);
    strokeAll(ctx, lines, shipPose, cam, 1);
  }

  function cardsFor(pose, model, geo) {
    if (!pose || !geo || pose.t < 72) return [];
    var out = [];
    var earthA = pose.earthAlpha == null ? 1 : pose.earthAlpha;
    var i;
    var latest = -1;
    for (i = 0; i < FACTS.length; i++) {
      var leave = 72 + i * 1.75;
      var age = pose.t - leave;
      if (age < 0) break;
      var along = smooth(clamp(age / 1.35, 0, 1));
      var factAt = 87 + i * 4;
      var unfold = smooth(clamp((pose.t - factAt) / 1.15, 0, 1));
      var cardIn = smooth(clamp((pose.t - factAt - 1.05) / 0.4, 0, 1));
      var cardOut = i === FACTS.length - 1
        ? 1 - ramp(pose.t, 119, 120.2)
        : 1 - ramp(pose.t, factAt + 3.5, factAt + 3.95);
      cardIn *= cardOut;
      if (cardIn > 0.2) latest = i;
      var ang = mix(geo.ang - 0.012, geo.ang - (i + 1) * 0.21, along);
      var satX = geo.cx + Math.cos(ang) * geo.orbit;
      var satY = geo.cy + Math.sin(ang) * geo.orbit;
      var ox = Math.cos(ang);
      var oy = Math.sin(ang);
      var big = i === 0 ? 1 + (1 - Math.min(1, unfold)) * Math.min(1, age / 0.25) * 1.5 : 1;
      if (big > 1.04) {
        satX += ox * (big - 1) * 42;
        satY += oy * (big - 1) * 42;
      }
      out.push({
        text: FACTS[i],
        satX: satX,
        satY: satY,
        ox: ox,
        oy: oy,
        unfold: unfold,
        cardIn: cardIn,
        show: Math.max(along, 0.35),
        big: big,
        earthA: earthA,
        spin: 0,
        grow: cardIn,
        opacity: 0,
        x: satX,
        y: satY,
        w: 8,
        h: 8
      });
    }
    for (i = 0; i < out.length; i++) {
      var c = out[i];
      if (i !== latest) continue;
      var globeBottom = geo.cy + geo.radius;
      var w = model.cramped ? Math.min(model.w - 24, 360) : Math.min(280, Math.max(168, model.w * 0.2));
      var cols = Math.max(22, Math.floor((w - 20) / 6.6));
      var linesN = Math.max(1, Math.ceil(c.text.length / cols));
      var h = 20 + linesN * 17;
      var x = model.cramped ? 12 : 16;
      var foot = model.cramped ? 36 : 86;
      var y = model.cramped
        ? Math.max(globeBottom + 18, model.h - h - foot)
        : Math.max(72, model.h - h - foot);
      x = clamp(x, 10, model.w - w - 10);
      y = clamp(y, 64, model.h - h - foot);
      c.x = x;
      c.y = y;
      c.w = w;
      c.h = h;
      c.opacity = c.cardIn * c.earthA;
      c.leader = Math.hypot(c.satX - (x + w * 0.5), c.satY - (y + h * 0.5)) < 130;
    }
    return out;
  }

  function drawSats(ctx, cards, pose) {
    if (!cards || !cards.length) return;
    var i;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.lineJoin = "round";
    for (i = 0; i < cards.length; i++) {
      var c = cards[i];
      var sc = c.big || 1;
      ctx.save();
      ctx.translate(c.satX, c.satY);
      ctx.rotate(-0.2);
      ctx.scale(sc, sc);
      ctx.globalAlpha = 0.95 * c.show;
      ctx.strokeRect(-9, -4.5, 18, 9);
      ctx.globalAlpha = 0.45 * c.show;
      ctx.strokeRect(-10, -3, 20, 6);
      var wing;
      var seg;
      var panel = 10;
      var gap = 3;
      for (wing = -1; wing <= 1; wing += 2) {
        for (seg = 0; seg < 2; seg++) {
          var out = c.unfold * (seg + 1) * (panel + gap);
          var x0 = wing > 0 ? 9 + out - panel : -9 - out;
          ctx.globalAlpha = (0.35 + 0.6 * c.unfold) * c.show;
          ctx.strokeRect(x0, -6, panel, 12);
          if (seg > 0 && c.unfold > 0.08) {
            ctx.beginPath();
            ctx.moveTo(wing > 0 ? x0 : x0 + panel, 0);
            ctx.lineTo(wing > 0 ? x0 - gap : x0 + panel + gap, 0);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
      if (c.leader && c.opacity > 0.05) {
        var tx = c.x + (c.satX < c.x + c.w * 0.5 ? 0 : c.w);
        var ty = c.y + c.h * 0.45;
        ctx.globalAlpha = 0.75 * Math.min(1, c.opacity * 2);
        ctx.beginPath();
        ctx.moveTo(c.satX, c.satY);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function beamPackets(ctx, x0, y0, x1, y1, t, seed, alpha, gate, bounds) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.lineJoin = "round";
    ctx.lineCap = "butt";
    var gx = mix(x0, x1, 0.28);
    var gy = mix(y0, y1, 0.28);
    var box = null;
    var textX = 0;
    var textY = 0;
    var gateLabel = "encrypted, end to end";
    if (gate) {
      ctx.font = "9px IBM Plex Mono, ui-monospace, monospace";
      var gateW = ctx.measureText(gateLabel).width;
      var gap = 9;
      textX = gx + 7 + gap;
      textY = gy + 3;
      if (bounds && textX + gateW > bounds.r - 2) textX = gx - 7 - gap - gateW;
      if (bounds) {
        textX = Math.max(bounds.l, Math.min(textX, bounds.r - gateW));
        textY = Math.max(bounds.t + 8, Math.min(textY, bounds.b));
      }
      box = { x: textX - 8, y: textY - 12, w: gateW + 16, h: 18 };
    }
    function blocked(x, y) {
      if (gate && Math.hypot(x - gx, y - gy) < 10) return true;
      return !!(box && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h);
    }
    ctx.globalAlpha = 0.28 * alpha;
    var drawing = false;
    var steps = 36;
    var s;
    for (s = 0; s <= steps; s++) {
      var u = s / steps;
      var x = mix(x0, x1, u);
      var y = mix(y0, y1, u);
      if (blocked(x, y)) {
        if (drawing) { ctx.stroke(); drawing = false; }
      } else if (!drawing) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        drawing = true;
      } else ctx.lineTo(x, y);
    }
    if (drawing) ctx.stroke();
    var i;
    for (i = 0; i < 3; i++) {
      var pu = fract((t * 0.28) + seed + i * 0.33);
      var px = mix(x0, x1, pu);
      var py = mix(y0, y1, pu);
      if (blocked(px, py)) continue;
      ctx.globalAlpha = (0.35 + 0.55 * (1 - Math.abs(pu - 0.5) * 1.2)) * alpha;
      ctx.beginPath();
      ctx.arc(px, py, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    if (gate) {
      ctx.globalAlpha = 0.92 * alpha;
      ctx.fillStyle = "#12161e";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(gx, gy - 5, 3.1, Math.PI, 0);
      ctx.stroke();
      ctx.fillRect(gx - 4, gy - 4, 8, 7);
      ctx.strokeRect(gx - 4, gy - 4, 8, 7);
      ctx.beginPath();
      ctx.arc(gx, gy - 0.4, 1.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.88 * alpha;
      ctx.fillStyle = INK;
      ctx.font = "9px IBM Plex Mono, ui-monospace, monospace";
      ctx.fillText(gateLabel, textX, textY);
    }
    ctx.restore();
  }

  function drawAirliner(ctx, model, pose, cards, geo) {
    var t = pose.t || 0;
    if (!geo || t < 120 || t > 132.6 || (pose.earthAlpha || 0) < 0.08) return;
    var fade = ramp(t, 120, 121.3) * (1 - ramp(t, 131.3, 132.6)) * pose.earthAlpha;
    var panelW = model.cramped ? model.w - 16 : Math.min(model.w - 72, 1000);
    var panelH = model.cramped ? Math.min(340, model.h * 0.46) : Math.min(model.h - 150, 560);
    var panelX = model.cramped ? 8 : (model.w - panelW) / 2;
    var panelY = model.cramped ? 86 : Math.max(64, (model.h - panelH) / 2 - 8);
    if (model.cramped && geo) {
      panelY = Math.max(panelY, geo.cy + geo.radius + 16);
      panelH = Math.max(200, Math.min(panelH, model.h - panelY - 210));
    }
    ctx.save();
    ctx.globalAlpha = 0.96 * fade;
    ctx.fillStyle = "#12161e";
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.75 * fade;
    ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
    ctx.globalAlpha = 0.22 * fade;
    var cloud;
    for (cloud = 0; cloud < 3; cloud++) {
      ctx.beginPath();
      ctx.moveTo(panelX + 12, panelY + panelH * (0.58 + cloud * 0.045));
      ctx.bezierCurveTo(
        panelX + panelW * 0.3, panelY + panelH * (0.54 + cloud * 0.04),
        panelX + panelW * 0.62, panelY + panelH * (0.62 + cloud * 0.03),
        panelX + panelW - 12, panelY + panelH * (0.57 + cloud * 0.04)
      );
      ctx.stroke();
    }
    ctx.restore();
    var x = panelX + panelW * 0.52;
    var y = panelY + panelH * (model.cramped ? 0.62 : 0.46);
    var L = panelW * (model.cramped ? 0.62 : 0.7);
    var r = L * 0.046;
    var rot = 0;
    function worldPoint(px, py) {
      return {
        x: x + px * Math.cos(rot) - py * Math.sin(rot),
        y: y + px * Math.sin(rot) + py * Math.cos(rot)
      };
    }
    var tracedJet = global.TRACES && global.TRACES.jet;
    var dome;
    if (tracedJet) {
      var jw = panelW * (model.cramped ? 0.78 : 0.88);
      var jh = jw / 3.15;
      if (jh > panelH * (model.cramped ? 0.46 : 0.62)) { jh = panelH * (model.cramped ? 0.46 : 0.62); jw = jh * 3.15; }
      var jx = panelX + (panelW - jw) * 0.5;
      var jy = panelY + (model.cramped ? 36 : (panelH - jh) * 0.38);
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.05;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.globalAlpha = fade;
      drawJet(ctx, jx, jy, jw, jh);
      ctx.restore();
      dome = { x: jx + jw * 0.78, y: jy + jh * 0.2 };
    }
    if (!tracedJet) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = INK;
    ctx.fillStyle = SKY;
    ctx.lineWidth = 1.15;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.globalAlpha = fade;
    function shape(pts) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      var n;
      for (n = 1; n < pts.length; n++) ctx.lineTo(pts[n][0], pts[n][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#12161e";
    shape([
      [L * 0.1, 0.42 * r],
      [-L * 0.02, 1.95 * r],
      [-L * 0.16, 3.05 * r],
      [-L * 0.3, 2.5 * r],
      [-L * 0.08, 0.75 * r]
    ]);
    shape([
      [-L * 0.16, -0.15 * r],
      [-L * 0.33, -4.2 * r],
      [-L * 0.40, -4.08 * r],
      [-L * 0.40, -0.05 * r]
    ]);
    shape([
      [L * 0.25, 1.28 * r],
      [L * 0.29, 1.5 * r],
      [L * 0.29, 1.82 * r],
      [L * 0.25, 2.0 * r],
      [L * 0.1, 2.0 * r],
      [L * 0.045, 1.7 * r],
      [L * 0.04, 1.38 * r],
      [L * 0.12, 1.16 * r]
    ]);
    ctx.beginPath();
    ctx.moveTo(L * 0.265, 1.46 * r);
    ctx.lineTo(L * 0.265, 1.92 * r);
    ctx.moveTo(L * 0.03, 1.32 * r);
    ctx.lineTo(-L * 0.015, 1.85 * r);
    ctx.stroke();
    shape([
      [L * 0.50, 0.05 * r],
      [L * 0.455, -0.38 * r],
      [L * 0.40, -0.78 * r],
      [L * 0.33, -r],
      [-L * 0.30, -r],
      [-L * 0.37, -0.72 * r],
      [-L * 0.43, -0.28 * r],
      [-L * 0.475, -0.22 * r],
      [-L * 0.43, 0.22 * r],
      [-L * 0.36, 0.72 * r],
      [-L * 0.26, r],
      [L * 0.32, r],
      [L * 0.41, 0.55 * r],
      [L * 0.46, 0.18 * r]
    ]);
    ctx.beginPath();
    ctx.moveTo(L * 0.32, -r);
    ctx.quadraticCurveTo(L * 0.44, -r * 0.95, L * 0.505, 0);
    ctx.quadraticCurveTo(L * 0.44, r * 0.85, L * 0.32, r);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-L * 0.40, -0.32 * r);
    ctx.lineTo(-L * 0.53, -0.62 * r);
    ctx.lineTo(-L * 0.505, -0.98 * r);
    ctx.lineTo(-L * 0.385, -0.58 * r);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(L * 0.408, -0.32 * r);
    ctx.lineTo(L * 0.348, -0.70 * r);
    ctx.lineTo(L * 0.332, -0.52 * r);
    ctx.lineTo(L * 0.386, -0.16 * r);
    ctx.closePath();
    ctx.moveTo(L * 0.372, -0.50 * r);
    ctx.lineTo(L * 0.358, -0.34 * r);
    ctx.stroke();
    var win;
    for (win = 0; win < 16; win++) {
      var wx = L * 0.24 - win * L * 0.026;
      if (Math.abs(wx - L * 0.27) < L * 0.02) continue;
      if (Math.abs(wx + L * 0.16) < L * 0.02) continue;
      ctx.strokeRect(wx, -r * 0.28, L * 0.018, r * 0.28);
    }
    ctx.strokeRect(L * 0.255, -r * 0.62, L * 0.018, r * 1.15);
    ctx.strokeRect(-L * 0.175, -r * 0.62, L * 0.018, r * 1.15);
    ctx.strokeRect(L * 0.02, -r * 0.28, L * 0.012, r * 0.55);
    ctx.beginPath();
    ctx.ellipse(L * 0.14, -r, L * 0.042, 2.5, 0, 0, Math.PI, true);
    ctx.stroke();
    ctx.restore();
    dome = worldPoint(L * 0.14, -r - 1.2);
    }
    var sat = { x: panelX + panelW * 0.5, y: panelY + (model.cramped ? 34 : 18) };
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.9 * fade;
    ctx.strokeRect(sat.x - 7, sat.y - 3, 14, 6);
    ctx.strokeRect(sat.x - 16, sat.y - 2, 8, 4);
    ctx.strokeRect(sat.x + 8, sat.y - 2, 8, 4);
    ctx.font = "11px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillStyle = INK;
    var lines = (window.LiveFlight && typeof window.LiveFlight.lines === "function" && window.LiveFlight.lines())
      || ["Starlink Aviation · 35,000 ft"];
    var labelSize = 11;
    ctx.font = labelSize + "px IBM Plex Mono, ui-monospace, monospace";
    var widest = 0;
    var li;
    for (li = 0; li < lines.length; li++) widest = Math.max(widest, ctx.measureText(lines[li]).width);
    if (widest > panelW - 20) {
      labelSize = 9;
      ctx.font = labelSize + "px IBM Plex Mono, ui-monospace, monospace";
    }
    var baseY = panelY + (model.cramped ? 16 : 22) + (lines.length - 1) * (labelSize + 3);
    for (li = lines.length - 1; li >= 0; li--) {
      ctx.fillText(lines[li], panelX + 10, baseY - (lines.length - 1 - li) * (labelSize + 3));
    }
    ctx.restore();
    beamPackets(ctx, sat.x, sat.y + 4, dome.x, dome.y, t, 0.4, fade, true, {
      l: panelX + 8,
      r: panelX + panelW - 8,
      t: panelY + 8,
      b: panelY + panelH - 34
    });
    if (!cards) return;
    var linked = [];
    var i;
    for (i = 0; i < cards.length; i++) if (cards[i].unfold > 0.9) linked.push(cards[i]);
    for (i = 0; i < linked.length - 1; i++) {
      beamPackets(ctx, linked[i].satX, linked[i].satY, linked[i + 1].satX, linked[i + 1].satY, t, i * 0.17, fade * 0.35);
    }
  }


  function drawHomeLink(ctx, model, pose, cards, geo) {
    var t = pose.t || 0;
    if (!geo || t < 133.2 || t > 145.6 || (pose.earthAlpha || 0) < 0.15) return;
    var fade = ramp(t, 133.2, 134.5) * (1 - ramp(t, 144.3, 145.6)) * pose.earthAlpha;
    var panelW = model.cramped ? model.w - 16 : Math.min(model.w - 72, 1000);
    var panelH = model.cramped ? Math.min(420, model.h * 0.55) : Math.min(model.h - 150, 540);
    var panelX = model.cramped ? 8 : (model.w - panelW) / 2;
    var panelY = model.cramped ? 86 : Math.max(64, (model.h - panelH) / 2 - 8);
    if (model.cramped && geo) {
      panelY = Math.max(panelY, geo.cy + geo.radius + 16);
      panelH = Math.max(220, Math.min(panelH, model.h - panelY - 210));
    }
    var groundY = panelY + panelH - Math.max(14, panelH * 0.045);
    var houseTotal = panelH * (model.cramped ? 0.34 : 0.44);
    var houseS = houseTotal / 118;
    var houseW = 118 * houseS;
    var houseX = panelX + panelW * 0.46;
    var carS = houseTotal * 0.34 / 28;
    var carW = 96 * carS;
    var carX = panelX + 16 + carW / 2;
    var houseLeft = houseX - houseW / 2;
    if (carX + carW / 2 > houseLeft - 8) {
      carW = Math.max(48, houseLeft - 8 - (panelX + 16));
      carS = carW / 96;
      carX = panelX + 16 + carW / 2;
    }
    var domeS = houseTotal * 0.22 / 28;
    var domeW = 80 * domeS;
    var domeX = panelX + panelW - 14 - domeW / 2;
    var farY = groundY - panelH * 0.11;
    var dishS = Math.max(0.85, houseS * 0.95);
    var dishX = Math.min(houseX + houseW / 2 + 22 * dishS, domeX - domeW / 2 - 18);
    ctx.save();
    ctx.globalAlpha = 0.96 * fade;
    ctx.fillStyle = "#12161e";
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.75 * fade;
    ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
    ctx.globalAlpha = 0.45 * fade;
    ctx.beginPath();
    ctx.moveTo(panelX + 12, groundY);
    ctx.lineTo(panelX + panelW * 0.72, groundY);
    ctx.moveTo(panelX + panelW * 0.58, farY);
    ctx.lineTo(panelX + panelW - 12, farY);
    ctx.stroke();
    ctx.globalAlpha = 0.95 * fade;
    ctx.strokeStyle = INK;
    drawSuperdome(ctx, domeX, farY, domeS);
    ctx.globalAlpha = 0.9 * fade;
    ctx.fillStyle = INK;
    ctx.font = "11px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText("Superdome", domeX - 36, farY - 28 * domeS - 8);
    ctx.globalAlpha = 0.95 * fade;
    drawStreetcar(ctx, carX, groundY, carS);
    drawHome(ctx, houseX, groundY, houseS);
    drawDish(ctx, dishX, groundY, dishS);
    ctx.font = "12px IBM Plex Mono, ui-monospace, monospace";
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.fillStyle = INK;
    ctx.fillText("Home, New Orleans", panelX + 12, panelY + 16);
    var sat = { x: panelX + panelW * 0.62, y: panelY + 28 };
    ctx.strokeRect(sat.x - 6, sat.y - 3, 12, 5);
    ctx.strokeRect(sat.x - 14, sat.y - 1, 7, 3);
    ctx.strokeRect(sat.x + 7, sat.y - 1, 7, 3);
    var dish = { x: dishX, y: groundY - 18 * dishS };
    ctx.restore();
    beamPackets(ctx, sat.x, sat.y + 4, dish.x, dish.y, t, 0.22, fade, true, {
      l: panelX + 8,
      r: panelX + panelW - 8,
      t: panelY + 22,
      b: groundY - 18
    });
  }

  function drawShadow(ctx, cam) {
    var i;
    ctx.fillStyle = INK;
    for (i = 0; i < 30; i++) {
      var p = project({ x: (hash(i + 3) - 0.5) * 10, y: 0.2, z: (hash(i + 9) - 0.5) * 8 }, cam);
      ctx.globalAlpha = 0.08;
      ctx.fillRect(p.x, p.y, 2, 1);
    }
  }

  function frames(model) {
    var cam = model.cam0;
    function P(x, y, z) { return project({ x: x, y: y, z: z || 0 }, cam); }
    function box(pts, pad) {
      var minX = 1e9;
      var minY = 1e9;
      var maxX = -1e9;
      var maxY = -1e9;
      var i;
      for (i = 0; i < pts.length; i++) {
        var s = P(pts[i][0], pts[i][1], pts[i][2]);
        if (s.x < minX) minX = s.x;
        if (s.y < minY) minY = s.y;
        if (s.x > maxX) maxX = s.x;
        if (s.y > maxY) maxY = s.y;
      }
      return {
        x: Math.max(0, Math.floor(minX - pad)),
        y: Math.max(0, Math.floor(minY - pad)),
        width: Math.ceil(maxX - minX + pad * 2),
        height: Math.ceil(maxY - minY + pad * 2)
      };
    }
    var top = BELL + BOOST + SHIP;
    var finY = BELL + BOOST - 6;
    return {
      ship: box([[-16, top + 2, 2], [16, top - 18, 2], [-14, top - 34, 1], [16, BELL + BOOST + 28, 2]], 34),
      fins: box([[-16, finY + 10, 2], [16, finY - 8, 2], [0, BELL + BOOST - 2, 0], [-8, BELL + BOOST + 8, 1]], 30),
      base: box([[-18, 0, 8], [18, 0, 8], [0, BELL + 8, 0], [-10, DECK, 10], [12, 6, -4]], 18),
      tower: box([[-28, 0, -4], [-14, TOWER + 8, 4], [-21, 80, 6], [-10, 40, 0]], 12)
    };
  }

  global.Vehicle = {
    create: create,
    paint: paint,
    start: start,
    stop: stop,
    hold: hold,
    resume: resume,
    seek: seek,
    poseAt: poseAt,
    active: active,
    frames: frames,
    FACTS: FACTS,
    DURATION: SHOW
  };
})(window);
