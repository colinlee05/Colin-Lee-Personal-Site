/* Scene behavior. The plate is drawn by ink.js; this file only places chrome,
   flies the same vehicle by transform, and keeps the existing site interactions. */
(function () {
  var html = document.documentElement;
  var svg = document.getElementById("scene");
  var stage = document.getElementById("stage");
  var dossier = document.getElementById("content");
  var scrim = document.getElementById("scrim");
  var kicker = document.getElementById("sheet-kicker");
  var live = document.getElementById("live");
  var term = document.getElementById("term");
  var termLog = document.getElementById("term-log");
  var termForm = document.getElementById("term-form");
  var termIn = document.getElementById("term-in");
  var shipHot = document.getElementById("ship-hot");
  var termHot = document.getElementById("term-hot");
  var header = document.querySelector(".top");
  var whisper = document.querySelector(".whisper");
  var legal = document.querySelector(".legal");
  var flightNote = document.getElementById("flight-note");
  var caption = document.getElementById("mission-caption");
  var callouts = document.querySelector(".callouts");

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduce = motionQuery.matches;
  motionQuery.addEventListener("change", function () { reduce = motionQuery.matches; });

  var KICK = {
    index: "index", about: "me", education: "education", certifications: "certifications",
    projects: "projects", skills: "skills", experience: "experience",
    "blog-updates": "updates", publications: "publications", resources: "resources",
    social: "social", contact: "contact"
  };
  var TARGET = {
    about: ["house"], education: ["stadium"], certifications: ["memorial", "badges"],
    contact: ["dish"], experience: ["computer"], resume: ["computer"],
    projects: ["computer"], skills: ["computer"], resources: ["computer"],
    "blog-updates": ["ship"]
  };
  var STACK = ["experience", "resume", "projects", "skills", "resources"];
  var BEATS = [
    [0.08, "Ship quick-disconnect swinging clear."],
    [0.72, "Liftoff."],
    [2.42, "Hot staging."],
    [3.15, "Booster boostback."],
    [4.5, "Chopsticks closing on the booster."],
    [5.05, "Booster caught."],
    [5.4, "Ship on orbit."],
    [7.2, "Starlink deploy."],
    [9.2, "Downlink to the house and the airliner."],
    [11.55, "Reentry. Belly flop."],
    [12.85, "Flip."],
    [13.7, "Landing burn."],
    [15.35, "Ship caught."],
    [18.05, "Back on the pad."]
  ];
  var A0 = -0.25;
  var A1 = -3.05;
  var FILM = 20.4;
  var CAP_FADE = 18.72;
  var NAV_IN = 19.12;

  var M = null;
  var mode = "idle";
  var raf = 0;
  var t0 = 0;
  var held = 0;
  var current = null;
  var resetFrom = null;
  var resetT0 = 0;
  var resetDur = 900;
  var lastBeat = "";
  var linkLen = {};
  var turnstileWidget = null;
  var lastFocus = null;
  var mobile = false;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function smooth(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
  function easeIn(u) { u = clamp(u, 0, 1); return u * u; }
  function fallThenBurn(u) {
    u = clamp(u, 0, 1);
    var split = 0.56;
    var fall = 0.74;
    if (u < split) {
      var s = u / split;
      return fall * s * s * s;
    }
    var s2 = (u - split) / (1 - split);
    return fall + (1 - fall) * (1 - Math.pow(1 - s2, 3));
  }
  function easeOut(u) { u = clamp(u, 0, 1); return 1 - (1 - u) * (1 - u); }
  function easeIO(u) {
    u = clamp(u, 0, 1);
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }
  function snap(u) { u = clamp(u, 0, 1); return 1 - Math.pow(1 - u, 4); }
  function seg(t, a, b) { return clamp((t - a) / ((b - a) || 1), 0, 1); }
  function sample(t, list, ease) {
    if (t <= list[0][0]) return list[0][1];
    var last = list[list.length - 1];
    if (t >= last[0]) return last[1];
    for (var i = 0; i < list.length - 1; i++) {
      var a = list[i], b = list[i + 1];
      if (t >= a[0] && t <= b[0]) {
        var u = (t - a[0]) / (b[0] - a[0] || 1);
        return lerp(a[1], b[1], ease ? smooth(u) : u);
      }
    }
    return last[1];
  }
  function keys(t, list) { return sample(t, list, true); }
  function lin(t, list) { return sample(t, list, false); }
  function byId(id) { return svg.getElementById(id); }

  function ellipseState(a) {
    var e = M.earth;
    var x = e.x + Math.cos(a) * e.orbitRx;
    var y = e.y + Math.sin(a) * e.orbitRy;
    var dx = -Math.sin(a) * e.orbitRx;
    var dy = Math.cos(a) * e.orbitRy;
    return { x: x, y: y, rot: Math.atan2(dx, -dy) * 180 / Math.PI };
  }

  function catchBounce(t, t0) {
    var u = (t - t0) / 0.48;
    if (u < 0 || u > 1) return 0;
    return Math.sin(u * Math.PI) * Math.exp(-2.3 * u) * (M.mobile ? 7 : 12);
  }

  function poseAt(t) {
    t = clamp(t, 0, FILM);
    var m = M;
    var cx = m.rocketCx;
    var ascent = m.mobile ? 78 : 108;
    var lift = t < 0.72 ? 0 : easeIn(seg(t, 0.72, 2.42));
    var up = -ascent * lift;
    var sepShipY = m.restShipY - ascent;
    var sepBoostY = m.restBoostY - ascent;
    var e0 = ellipseState(A0);
    var e1 = ellipseState(A1);
    var sc = m.orbitScale;
    var bellyX = cx + (m.mobile ? 136 : 96);
    var bellyY = m.towerTop + (m.mobile ? 6 : 78);
    var p = {
      shipX: cx, shipY: m.restShipY + up, shipRot: 0, shipScale: 1,
      boostX: cx, boostY: m.restBoostY + up, boostRot: 0,
      carriageY: m.carriageRest, armGap: m.gapOpen, armReach: 0,
      qd: m.qdRest, plumeS: 0, plumeB: 0, deluge: 0, cloud: 0, hot: 0,
      earth: 0, earthScale: 0.62, earthSpin: t * 11, door: 0, link: 0, satT: 0, satOp: 0
    };

    if (t >= 2.42 && t < 4.9) {
      var uClimb = easeOut(seg(t, 2.42, 4.9));
      var kick = m.mobile ? 70 * easeOut(Math.min(1, uClimb * 5)) * (1 - uClimb) : 0;
      p.shipX = lerp(cx, e0.x, uClimb) + kick;
      p.shipY = lerp(sepShipY, e0.y, uClimb);
      p.shipRot = lerp(0, e0.rot, uClimb);
      p.shipScale = lerp(1, sc, uClimb);
    } else if (t >= 4.9 && t < 11.55) {
      var es = ellipseState(A0 + (A1 - A0) * seg(t, 4.9, 11.55));
      p.shipX = es.x;
      p.shipY = es.y;
      p.shipRot = es.rot;
      p.shipScale = sc;
    } else if (t >= 11.55 && t < 12.5) {
      var uBelly = fallThenBurn(seg(t, 11.55, 12.5));
      p.shipX = lerp(e1.x, bellyX, uBelly);
      p.shipY = lerp(e1.y, bellyY, uBelly);
      p.shipRot = lerp(e1.rot, 90, easeIO(uBelly));
      p.shipScale = lerp(sc, 1, uBelly);
    } else if (t >= 12.5 && t < 13.65) {
      var uFlip = seg(t, 12.5, 13.65);
      var drop = m.mobile ? 22 : 36;
      var slide = easeIO(Math.max(0, (uFlip - 0.55) / 0.45));
      var angle = uFlip < 0.78
        ? lerp(90, -8, easeIO(uFlip / 0.78))
        : lerp(-8, 0, easeOut((uFlip - 0.78) / 0.22));
      p.shipX = lerp(bellyX, cx, slide);
      p.shipY = bellyY + drop * easeIO(uFlip);
      p.shipRot = angle;
      p.shipScale = 1;
    } else if (t >= 13.65 && t < 15.35) {
      var drop2 = m.mobile ? 22 : 36;
      var fromY = bellyY + drop2;
      var uLand = easeOut(seg(t, 13.65, 15.35));
      p.shipX = cx;
      p.shipY = lerp(fromY, m.caughtShipY, uLand);
      p.shipRot = 0;
      p.shipScale = 1;
    } else if (t >= 15.35) {
      p.shipX = cx;
      p.shipY = m.caughtShipY;
      p.shipRot = 0;
      p.shipScale = 1;
    }

    if (t >= 2.5 && t < 5.7) {
      var uArc = seg(t, 2.5, 5.7);
      var arcX = m.mobile ? 118 : 150;
      var apexY = m.catchBoostY - (m.mobile ? 28 : 40);
      if (uArc < 0.24) {
        var uOut = easeOut(uArc / 0.24);
        p.boostX = cx + uOut * arcX;
        p.boostY = lerp(sepBoostY, apexY, uOut * 0.45);
        p.boostRot = uOut * 30;
      } else if (uArc < 0.52) {
        var uSpin = (uArc - 0.24) / 0.28;
        p.boostX = cx + arcX;
        p.boostY = lerp(sepBoostY + (apexY - sepBoostY) * 0.45, apexY, easeIn(uSpin));
        p.boostRot = lerp(30, 360, easeIO(uSpin));
      } else {
        var fall = fallThenBurn((uArc - 0.52) / 0.48);
        p.boostX = cx + arcX * (1 - fall);
        p.boostY = lerp(apexY, m.catchBoostY, fall);
        p.boostRot = 0;
      }
    }

    var boostRail = m.catchBoostY - m.boostH / 2 + m.pinBoost;
    var restRail = m.carriageRest;
    if (t < 4.35) {
      p.carriageY = restRail;
      p.armGap = m.gapOpen;
      p.armReach = 0;
    } else if (t < 5.7) {
      var uClose = easeOut(seg(t, 4.6, 5.7));
      p.carriageY = lerp(restRail, boostRail, uClose);
      p.armGap = lerp(m.gapOpen, 0, uClose);
      p.armReach = lerp(0, 1, uClose);
    } else if (t < 6.4) {
      var bnc = catchBounce(t, 5.72);
      p.carriageY = boostRail + bnc;
      p.armGap = 0;
      p.armReach = 1;
      p.boostX = cx;
      p.boostRot = 0;
      p.boostY = p.carriageY + m.boostH / 2 - m.pinBoost;
    } else if (t < 8.6) {
      var uDown = easeOut(seg(t, 6.4, 8.6));
      p.carriageY = lerp(boostRail, restRail, uDown);
      p.armGap = 0;
      p.armReach = 1;
      p.boostX = cx;
      p.boostRot = 0;
      p.boostY = p.carriageY + m.boostH / 2 - m.pinBoost;
    } else if (t < 9.3) {
      var uRel = easeOut(seg(t, 8.6, 9.3));
      p.carriageY = restRail;
      p.armGap = lerp(0, m.gapOpen, uRel);
      p.armReach = lerp(1, 0.08, uRel);
      p.boostX = cx;
      p.boostRot = 0;
      p.boostY = m.restBoostY;
    } else if (t < 13.05) {
      var uRise = easeIO(seg(t, 9.15, 11.8));
      p.carriageY = lerp(restRail, m.shipCatchCarriage, uRise);
      p.armGap = m.gapOpen;
      p.armReach = 0.08;
      p.boostX = cx;
      p.boostRot = 0;
      p.boostY = m.restBoostY;
    } else if (t < 15.35) {
      var uGrab = easeOut(seg(t, 13.2, 15.05));
      p.carriageY = m.shipCatchCarriage;
      p.armGap = lerp(m.gapOpen, 0, uGrab);
      p.armReach = lerp(0.08, 1, uGrab);
      p.boostX = cx;
      p.boostRot = 0;
      p.boostY = m.restBoostY;
    } else {
      var bnc2 = catchBounce(t, 15.42);
      p.carriageY = m.shipCatchCarriage + bnc2;
      p.armGap = 0;
      p.armReach = 1;
      p.shipX = cx;
      p.shipY = m.caughtShipY + bnc2;
      p.shipRot = 0;
      p.shipScale = 1;
      p.boostX = cx;
      p.boostRot = 0;
      p.boostY = m.restBoostY;
    }

    if (m.mobile && t >= 16.5) {
      var uBack = easeIO(seg(t, 16.5, 18.15));
      p.shipX = lerp(p.shipX, cx, uBack);
      p.shipY = lerp(p.shipY, m.restShipY, uBack);
      p.shipRot = lerp(p.shipRot, 0, uBack);
      p.shipScale = lerp(p.shipScale, 1, uBack);
      p.boostX = lerp(p.boostX, cx, uBack);
      p.boostY = lerp(p.boostY, m.restBoostY, uBack);
      p.boostRot = lerp(p.boostRot, 0, uBack);
      p.carriageY = lerp(p.carriageY, m.carriageRest, uBack);
      p.armGap = lerp(p.armGap, m.gapOpen, uBack);
      p.armReach = lerp(p.armReach, 0, uBack);
    }

    p.qd = t < 0.08 ? m.qdRest : lerp(m.qdRest, m.qdRest - 72, easeOut(seg(t, 0.08, 0.62)));
    if (t >= 0.7 && t < 2.55) p.plumeB = t < 0.95 ? seg(t, 0.7, 0.95) : 1;
    else if (t >= 3.05 && t < 4.65) p.plumeB = 0.35 + 0.6 * Math.sin(seg(t, 3.05, 4.65) * Math.PI);
    else if (t >= 4.15 && t < 5.85) p.plumeB = t < 5.45 ? 0.95 : lerp(0.95, 0, seg(t, 5.45, 5.85));
    if (t >= 2.35 && t < 4.5) p.plumeS = t < 2.62 ? seg(t, 2.35, 2.62) : lerp(1, 0, seg(t, 3.5, 4.5));
    else if (t >= 12.45 && t < 13.7) p.plumeS = 0.35 + 0.6 * Math.sin(seg(t, 12.45, 13.7) * Math.PI);
    else if (t >= 13.6 && t < 15.55) p.plumeS = t < 15.2 ? 1 : lerp(1, 0, seg(t, 15.2, 15.55));
    if (t >= 0.62 && t < 2.95) p.deluge = t < 0.88 ? seg(t, 0.62, 0.88) : t < 2.35 ? 1 : lerp(1, 0, seg(t, 2.35, 2.95));
    if (t >= 0.68 && t < 2.75) p.cloud = t < 1.05 ? seg(t, 0.68, 1.05) : t < 2.2 ? 1 : lerp(1, 0, seg(t, 2.2, 2.75));
    if (t >= 2.32 && t < 3.2) p.hot = Math.sin(seg(t, 2.32, 3.2) * Math.PI);
    p.earth = t < 4.5 ? 0 : t < 5.25 ? seg(t, 4.5, 5.25) : t < 11.15 ? 1 : t < 11.75 ? lerp(1, 0, seg(t, 11.15, 11.75)) : 0;
    p.earthScale = 0.62 + 0.38 * p.earth;
    p.door = t < 7.25 ? 0 : t < 7.7 ? seg(t, 7.25, 7.7) : t < 8.85 ? 1 : t < 9.3 ? lerp(1, 0, seg(t, 8.85, 9.3)) : 0;
    p.satT = t < 7.2 ? 0 : easeOut(seg(t, 7.2, 9.05));
    p.satOp = t < 7.2 ? 0 : t < 7.55 ? seg(t, 7.2, 7.55) : t < 10.7 ? 1 : t < 11.35 ? lerp(1, 0, seg(t, 10.7, 11.35)) : 0;
    p.link = t < 9.2 ? 0 : t < 10.05 ? seg(t, 9.2, 10.05) : t < 11.15 ? 1 : t < 11.6 ? lerp(1, 0, seg(t, 11.15, 11.6)) : 0;
    p.t = t;
    return p;
  }

  function flicker(node, host, amount, t, phase) {
    if (!node) return;
    var wob = 0.74 + 0.26 * Math.abs(Math.sin(t * 36 + phase));
    var y = node.getAttribute("data-y") || "0";
    var sx = (0.7 + 0.3 * wob).toFixed(3);
    var sy = ((0.45 + amount * 1.35) * wob).toFixed(3);
    node.setAttribute("transform", host + " translate(0 " + y + ") scale(" + sx + " " + sy + ")");
    node.setAttribute("opacity", amount < 0.03 ? "0" : String(Math.min(1, 0.45 + amount * 0.55)));
  }

  function doorWorld(p) {
    var lx = M.rocketW * 0.22;
    var ly = M.shipH * 0.04;
    var r = p.shipRot * Math.PI / 180;
    return {
      x: p.shipX + (lx * Math.cos(r) - ly * Math.sin(r)) * p.shipScale,
      y: p.shipY + (lx * Math.sin(r) + ly * Math.cos(r)) * p.shipScale
    };
  }

  function apply(p) {
    current = p;
    var ship = byId("ship");
    var boost = byId("booster");
    if (!ship || !boost) return;
    ship.setAttribute("transform", "translate(" + p.shipX + " " + p.shipY + ") rotate(" + p.shipRot + ") scale(" + p.shipScale + ")");
    boost.setAttribute("transform", "translate(" + p.boostX + " " + p.boostY + ") rotate(" + p.boostRot + ")");
    flicker(byId("plume-ship"), ship.getAttribute("transform"), p.plumeS, p.t, 0.4);
    flicker(byId("plume-boost"), boost.getAttribute("transform"), p.plumeB, p.t, 1.7);
    var jet = byId("jet");
    if (jet) {
      var jetOp = 1;
      if (M.mobile && p.t > 0.04) {
        var ju = p.t < NAV_IN ? 0 : Math.min(1, (p.t - NAV_IN) / 0.45);
        jetOp = ju * ju * (3 - 2 * ju);
      }
      flightNote.style.opacity = String(jetOp);
      jet.setAttribute("opacity", String(jetOp));
      if (jetOp < 0.02) {
        jet.setAttribute("transform", "translate(-2400 -600)");
        flightNote.style.left = "-2400px";
        flightNote.style.top = "0px";
      } else {
        jet.setAttribute("transform", "translate(" + M.jet.x + " " + M.jet.y + ")");
        var jetPos = vbToClient(M.jet.x, M.jet.y + M.jet.h + 2);
        flightNote.style.left = jetPos.x + "px";
        flightNote.style.top = jetPos.y + "px";
      }
    }
    var cloud = byId("pad-cloud");
    if (cloud) {
      var spread = (0.55 + p.cloud * 0.7).toFixed(3);
      var billow = (0.45 + p.cloud * 0.65).toFixed(3);
      var flickerX = (0.92 + 0.08 * Math.abs(Math.sin(p.t * 23))).toFixed(3);
      cloud.setAttribute("opacity", p.cloud < 0.04 ? "0" : String(Math.min(1, 0.55 + p.cloud * 0.45)));
      cloud.setAttribute("transform", "translate(" + M.rocketCx + " " + M.ground + ") scale(" + spread * flickerX + " " + billow + ") translate(" + (-M.rocketCx) + " " + (-M.ground) + ")");
    }
    var armX = M.armAnchor - (1 - p.armReach) * M.armLen * 0.78;
    var nearY = p.carriageY + p.armGap;
    var farY = p.carriageY - Math.max(p.armGap, 3.2);
    byId("arm-far").setAttribute("transform", "translate(" + (armX + M.towerDepth * 0.65) + " " + farY + ")");
    byId("arm-near").setAttribute("transform", "translate(" + armX + " " + nearY + ")");
    byId("collar").setAttribute("transform", "translate(0 " + p.carriageY + ")");
    byId("pins-ship").setAttribute("transform", ship.getAttribute("transform"));
    byId("pins-boost").setAttribute("transform", boost.getAttribute("transform"));
    var hs = byId("hotstage");
    var pulse = 0.72 + 0.5 * Math.abs(Math.sin(p.t * 31));
    hs.setAttribute("transform", "translate(" + p.boostX + " " + (p.boostY - M.boostH / 2) + ") rotate(" + p.boostRot + ") scale(" + (0.55 + p.hot * pulse) + ")");
    hs.setAttribute("opacity", p.hot < 0.03 ? "0" : String(Math.min(1, p.hot)));
    var qd = byId("qd");
    qd.setAttribute("transform", "translate(" + qd.getAttribute("data-hx") + " " + qd.getAttribute("data-hy") + ") rotate(" + p.qd + ")");
    var earth = byId("earth");
    earth.setAttribute("transform", "translate(" + M.earth.x + " " + M.earth.y + ") scale(" + p.earthScale + ")");
    earth.setAttribute("opacity", String(p.earth));
    var earthSpin = byId("earth-spin");
    if (earthSpin) earthSpin.setAttribute("transform", "rotate(" + p.earthSpin + ")");
    var deluge = byId("deluge");
    deluge.setAttribute("opacity", p.deluge < 0.04 ? "0" : String(Math.min(1, 0.35 + p.deluge)));
    var grow = (0.35 + p.deluge * 0.85).toFixed(3);
    var spread = (0.8 + p.deluge * 0.45).toFixed(3);
    deluge.setAttribute("transform", "translate(0 " + M.ground + ") scale(" + spread + " " + grow + ") translate(0 " + (-M.ground) + ")");
    var steam = byId("steam");
    if (steam) steam.setAttribute("opacity", p.deluge < 0.04 ? "0" : String(p.deluge * (0.35 + 0.65 * Math.abs(Math.sin(p.t * 9)))));
    var sparks = svg.querySelectorAll(".flame, .spray, .steam");
    for (var s = 0; s < sparks.length; s++) {
      sparks[s].style.strokeDashoffset = String(-((p.t * (80 + (s % 6) * 28)) % 480));
    }
    var door = byId("door");
    door.setAttribute("transform", "translate(" + door.getAttribute("data-x") + " " + door.getAttribute("data-y") + ") rotate(" + (-68 * p.door) + ")");
    var origin = doorWorld(p);
    var sats = svg.querySelectorAll("#sats > g");
    for (var i = 0; i < sats.length; i++) {
      var slot = M.satSlots[i];
      var lag = i * 0.16;
      var u = clamp((p.satT - lag) / (1 - 0.16 * 3), 0, 1);
      var e = smooth(u);
      var x = lerp(origin.x, slot.x, e);
      var y = lerp(origin.y, slot.y, e);
      sats[i].setAttribute("transform", "translate(" + x + " " + y + ")");
      sats[i].setAttribute("opacity", String(p.satOp * Math.min(1, u * 5)));
      var fold = 68 * (1 - smooth(clamp((u - 0.42) / 0.45, 0, 1)));
      var wings = sats[i].querySelectorAll(".wing");
      if (wings[0]) wings[0].setAttribute("transform", "rotate(" + fold + ")");
      if (wings[1]) wings[1].setAttribute("transform", "rotate(" + (-fold) + ")");
    }
    var links = byId("links");
    links.setAttribute("opacity", String(p.link));
    ["link-home", "link-jet"].forEach(function (id) {
      var node = byId(id);
      if (!node) return;
      if (!linkLen[id]) linkLen[id] = node.getTotalLength();
      node.style.strokeDasharray = String(linkLen[id]);
      node.style.strokeDashoffset = String(linkLen[id] * (1 - p.link));
    });
    var beat = "";
    for (var b = 0; b < BEATS.length; b++) if (p.t >= BEATS[b][0]) beat = BEATS[b][1];
    if (M && M.mobile && beat === "Downlink to the house and the airliner.") beat = "Downlink to the house.";
    if (caption && html.classList.contains("mission") && beat !== lastBeat) {
      lastBeat = beat;
      caption.textContent = beat;
      live.textContent = beat;
    }
    if (caption) {
      var showCap = html.classList.contains("mission") && p.t >= 0.08 && p.t < NAV_IN;
      caption.hidden = !showCap;
      if (showCap) {
        var fade = p.t <= CAP_FADE ? 1 : Math.max(0, 1 - (p.t - CAP_FADE) / (NAV_IN - CAP_FADE));
        caption.style.opacity = String(fade);
      }
    }
  }

  function loop(now) {
    if (mode === "idle") return;
    if (mode === "run") {
      var t = held + (now - t0) / 1000;
      if (t >= FILM) {
        resetFrom = poseAt(FILM);
        resetT0 = now;
        resetDur = reduce ? 0 : 980;
        mode = "reset";
      } else {
        html.classList.toggle("mission", t < NAV_IN);
        apply(poseAt(t));
      }
    }
    if (mode === "reset") {
      var u = resetDur <= 0 ? 1 : clamp((now - resetT0) / resetDur, 0, 1);
      apply(mixPose(resetFrom, poseAt(0), smooth(u)));
      if (u >= 1) finish();
    }
    if (mode !== "idle") raf = requestAnimationFrame(loop);
  }

  function mixPose(a, b, u) {
    var o = {};
    for (var k in a) o[k] = typeof a[k] === "number" ? lerp(a[k], b[k], u) : a[k];
    return o;
  }

  function finish() {
    mode = "idle";
    held = 0;
    lastBeat = "";
    html.classList.remove("mission");
    apply(poseAt(0));
    var skip = document.getElementById("skip-mission");
    if (skip) skip.hidden = true;
    if (caption) { caption.hidden = true; caption.textContent = ""; }
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function ignite() {
    if (reduce) {
      var summary = document.getElementById("mission-summary");
      summary.hidden = false;
      live.textContent = "Mission held still. Notes are on screen.";
      document.getElementById("summary-close").focus();
      return;
    }
    if (mode === "run") return;
    if (mode === "reset") finish();
    mode = "run";
    held = 0;
    t0 = performance.now();
    lastBeat = "";
    html.classList.add("mission");
    document.getElementById("skip-mission").hidden = false;
    caption.hidden = false;
    live.textContent = "Mission running. Escape or skip mission ends it.";
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function endMission() {
    if (mode === "idle") return;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    finish();
  }

  function running() { return mode === "run" || mode === "reset"; }

  /* ---------- layout ---------- */

  function vbToClient(x, y) {
    var pt = svg.createSVGPoint();
    pt.x = x;
    pt.y = y;
    var ctm = svg.getScreenCTM();
    if (!ctm) return { x: x, y: y };
    return pt.matrixTransform(ctm);
  }

  function placeFixed(elm, x, y, w, h) {
    var a = vbToClient(x, y);
    var b = vbToClient(x + w, y + h);
    elm.style.left = a.x + "px";
    elm.style.top = a.y + "px";
    elm.style.width = Math.max(4, b.x - a.x) + "px";
    elm.style.height = Math.max(4, b.y - a.y) + "px";
  }

  function clearLeaders() {
    var g = byId("leaders");
    if (g) while (g.firstChild) g.removeChild(g.firstChild);
  }

  function leader(x1, y1, x2, y2, id) {
    var g = byId("leaders");
    if (!g) return;
    var d = "M" + x1.toFixed(1) + " " + y1.toFixed(1) + "L" + x2.toFixed(1) + " " + y2.toFixed(1);
    var node = document.createElementNS("http://www.w3.org/2000/svg", "path");
    node.setAttribute("d", d);
    if (id) node.setAttribute("data-for", id);
    g.appendChild(node);
    var dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("cx", x1.toFixed(1));
    dot.setAttribute("cy", y1.toFixed(1));
    dot.setAttribute("r", M.mobile ? "1.6" : "2.1");
    dot.setAttribute("fill", "currentColor");
    dot.setAttribute("stroke", "none");
    if (id) dot.setAttribute("data-for", id);
    g.appendChild(dot);
  }

  function placeLabel(el, x, y, side) {
    var p = vbToClient(x, y);
    var w = el.offsetWidth || 48;
    var h = el.offsetHeight || 32;
    el.style.right = "auto";
    el.style.left = (side === "left" ? p.x - w : p.x) + "px";
    el.style.top = (p.y - h / 2) + "px";
  }

  function layoutLabels() {
    var els = callouts.querySelectorAll("[data-anchor]");
    clearLeaders();
    if (mobile) {
      Array.prototype.forEach.call(els, function (el) {
        el.style.left = "";
        el.style.top = "";
        el.style.right = "";
      });
      return;
    }
    var g = M.ground;
    var shipEdge = M.rocketCx + M.rocketW * 1.5;
    var noseY = M.restShipY - M.shipH * 0.34;
    var singles = [
      { id: "about", side: "left", x: M.house.x + 22, y: g - M.house.h - 20, ax: M.house.x + 30, ay: g - M.house.h + 2 },
      { id: "contact", side: "left", x: M.dish.x - 4, y: g - M.house.h - 26, ax: M.dish.x, ay: M.dish.y },
      { id: "education", side: "left", x: M.stadium.x + M.stadium.w * 0.18, y: g - M.stadium.h - 28, ax: M.stadium.x + M.stadium.w * 0.18, ay: g - M.stadium.h * 0.72 },
      { id: "certifications", side: "right", x: M.memorial.x + M.memorial.w + 12, y: g - M.memorial.h * 0.78, ax: M.memorial.x + M.memorial.w, ay: g - M.memorial.h * 0.78 },
      { id: "blog-updates", side: "right", x: shipEdge + 8, y: noseY, ax: shipEdge, ay: noseY }
    ];
    var by = {};
    Array.prototype.forEach.call(els, function (el) { by[el.dataset.open || "resume"] = el; });
    singles.forEach(function (spec) {
      var el = by[spec.id];
      if (!el) return;
      placeLabel(el, spec.x, spec.y, spec.side);
      leader(spec.ax, spec.ay, spec.x, spec.y, spec.id);
    });
    var colX = M.computer.x - 18;
    var bodyTop = g - M.computer.h + 14;
    var bodyBot = g - 16;
    var rows = [];
    STACK.forEach(function (id) { if (by[id]) rows.push(by[id]); });
    var pitch = 32;
    var span = Math.max(0, rows.length - 1) * pitch;
    var y = bodyBot - span;
    if (y > bodyTop) y = bodyTop;
    rows.forEach(function (el) {
      var id = el.dataset.open || "resume";
      placeLabel(el, colX, y, "left");
      var ay = Math.min(bodyBot, Math.max(bodyTop, y));
      var edge = M.computer.x - 1;
      if (Math.abs(ay - y) < 1) leader(edge, ay, colX, y, id);
      else {
        leader(edge, ay, edge, y, id);
        leader(edge, y, colX, y, id);
      }
      y += pitch;
    });
  }

  function layoutChrome() {
    var a = vbToClient(16, 14);
    var b = vbToClient(M.w - 16, 14);
    header.style.left = a.x + "px";
    header.style.top = a.y + "px";
    header.style.width = Math.max(120, b.x - a.x) + "px";
    var foot = vbToClient(20, M.h - 16);
    legal.style.left = foot.x + "px";
    legal.style.top = foot.y + "px";
    legal.style.bottom = "auto";
    whisper.style.top = "auto";
    if (M.mobile) {
      var low = vbToClient(M.w / 2, M.h - 4);
      var ww = Math.min(340, b.x - a.x - 12);
      whisper.style.width = ww + "px";
      whisper.style.left = (low.x - ww / 2) + "px";
      whisper.style.right = "auto";
      whisper.style.bottom = (window.innerHeight - low.y) + "px";
    } else {
      var wr = vbToClient(M.w - 22, M.h - 18);
      whisper.style.left = "auto";
      whisper.style.width = "";
      whisper.style.right = (window.innerWidth - wr.x) + "px";
      whisper.style.bottom = (window.innerHeight - wr.y) + "px";
    }
    if (!(M.mobile && html.classList.contains("mission"))) {
      var jetPos = vbToClient(M.jet.x, M.jet.y + M.jet.h + 2);
      flightNote.style.left = jetPos.x + "px";
      flightNote.style.top = jetPos.y + "px";
    }
    flightNote.style.maxWidth = (M.mobile ? 160 : 250) + "px";
    if (M.mobile) {
      var headerBottom = header.getBoundingClientRect().bottom;
      caption.style.left = "10px";
      caption.style.top = Math.round(headerBottom + 12) + "px";
      caption.style.maxWidth = "170px";
    } else {
      var cap = vbToClient(18, 78);
      caption.style.left = cap.x + "px";
      caption.style.top = cap.y + "px";
      caption.style.maxWidth = "";
    }
    if (mobile) {
      var floorPx = 0;
      ["house", "stadium", "memorial", "tower", "olm", "computer", "ship", "booster", "ground"].forEach(function (id) {
        var node = byId(id);
        if (!node) return;
        var b = node.getBoundingClientRect();
        if (b.bottom > floorPx) floorPx = b.bottom;
      });
      var navTop = Math.ceil(floorPx + 14);
      callouts.style.left = "8px";
      callouts.style.top = navTop + "px";
      callouts.style.width = Math.max(80, window.innerWidth - 16) + "px";
      var whisperTop = whisper.getBoundingClientRect().top;
      var avail = whisperTop > navTop + 40 ? whisperTop - navTop - 6 : window.innerHeight - navTop - 8;
      callouts.style.height = Math.max(72, avail) + "px";
    } else {
      callouts.style.left = "";
      callouts.style.top = "";
      callouts.style.width = "";
      callouts.style.height = "";
    }
    var nose = M.restShipY - M.shipH / 2;
    var tail = M.restBoostY + M.boostH / 2;
    placeFixed(shipHot, M.rocketCx - M.rocketW * 0.9, nose, M.rocketW * 1.8, tail - nose);
    placeFixed(termHot, M.computer.x - 4, M.ground - M.computer.h - 4, M.computer.w + 8, M.computer.h + 8);
    layoutLabels();
  }

  function rebuild() {
    mobile = window.innerWidth < 860 || window.innerHeight > window.innerWidth * 1.08;
    html.classList.toggle("mobile", mobile);
    var elapsed = null;
    if (mode === "run") elapsed = held + (performance.now() - t0) / 1000;
    M = window.Ink.build(svg, mobile);
    linkLen = {};
    apply(poseAt(elapsed == null ? 0 : elapsed));
    layoutChrome();
    html.classList.add("ready");
  }

  function highlight(id) {
    svg.querySelectorAll(".lit").forEach(function (n) { n.classList.remove("lit"); });
    var names = TARGET[id] || [];
    names.forEach(function (name) {
      var node = byId(name);
      if (node) node.classList.add("lit");
    });
    svg.querySelectorAll("#leaders [data-for]").forEach(function (n) {
      if (n.getAttribute("data-for") === id || (TARGET[id] && n.getAttribute("data-for") === id)) n.classList.add("lit");
    });
  }

  /* ---------- panels ---------- */

  function sceneOn() { return html.classList.contains("scene"); }

  function markCurrent(id) {
    document.querySelectorAll(".callouts [data-open], .crumbs a").forEach(function (el) {
      var href = el.getAttribute("href");
      var open = el.dataset.open;
      var match = open === id || href === "#" + id;
      if (match) el.setAttribute("aria-current", "true");
      else el.removeAttribute("aria-current");
    });
    if (kicker) kicker.textContent = KICK[id] || id || "index";
  }

  function openPanel(id, opts) {
    if (id === "why-rocket") id = "about";
    opts = opts || {};
    var section = document.getElementById(id);
    if (!section || !sceneOn()) return;
    closeTerm(false);
    if (running()) endMission();
    dossier.querySelectorAll("section").forEach(function (s) { s.classList.remove("on"); });
    section.classList.add("on");
    markCurrent(id);
    html.classList.add("panel-open");
    dossier.inert = false;
    dossier.setAttribute("aria-hidden", "false");
    stage.inert = true;
    scrim.hidden = false;
    dossier.scrollTop = 0;
    if (!opts.silent && location.hash !== "#" + id) history.replaceState({ panel: id }, "", "#" + id);
    if (id === "contact") ensureTurnstile();
    if (!opts.silent) document.getElementById("sheet-close").focus();
  }

  function reallyClose() {
    html.classList.remove("panel-open");
    dossier.inert = sceneOn();
    dossier.setAttribute("aria-hidden", sceneOn() ? "true" : "false");
    stage.inert = false;
    scrim.hidden = true;
    markCurrent(null);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function closePanel() {
    if (!html.classList.contains("panel-open")) return;
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    reallyClose();
  }

  window.addEventListener("popstate", function () {
    if (!sceneOn()) return;
    var id = location.hash.slice(1);
    if (id && document.getElementById(id)) openPanel(id, { silent: true });
    else reallyClose();
  });

  function enableText() {
    closeTerm(false);
    if (running()) endMission();
    html.classList.remove("scene", "panel-open", "ready", "mission");
    dossier.inert = false;
    dossier.setAttribute("aria-hidden", "false");
    stage.inert = true;
    scrim.hidden = true;
    document.body.style.overflow = "";
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    ensureTurnstile();
  }

  function enableScene() {
    html.classList.add("scene");
    stage.inert = false;
    dossier.inert = true;
    var id = location.hash.slice(1);
    rebuild();
    if (id && document.getElementById(id)) openPanel(id, { silent: true });
    else reallyClose();
  }

  document.getElementById("text-toggle").addEventListener("click", enableText);
  document.getElementById("pad-toggle").addEventListener("click", enableScene);
  document.getElementById("index-btn").addEventListener("click", function () {
    lastFocus = document.getElementById("index-btn");
    openPanel("index");
  });
  document.getElementById("sheet-close").addEventListener("click", closePanel);
  scrim.addEventListener("click", closePanel);
  document.querySelectorAll(".callouts [data-open]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      lastFocus = btn;
      openPanel(btn.dataset.open);
    });
    btn.addEventListener("pointerenter", function () { highlight(btn.dataset.open); });
    btn.addEventListener("pointerleave", function () { highlight(null); });
    btn.addEventListener("focus", function () { highlight(btn.dataset.open); });
    btn.addEventListener("blur", function () { highlight(null); });
  });
  var resumeLink = callouts.querySelector("[data-resume]");
  if (resumeLink) {
    resumeLink.addEventListener("pointerenter", function () { highlight("resume"); });
    resumeLink.addEventListener("pointerleave", function () { highlight(null); });
    resumeLink.addEventListener("focus", function () { highlight("resume"); });
    resumeLink.addEventListener("blur", function () { highlight(null); });
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href^='#']");
    if (!a || !sceneOn()) return;
    var id = a.getAttribute("href").slice(1);
    if (!document.getElementById(id)) return;
    e.preventDefault();
    lastFocus = a;
    openPanel(id);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (mode === "run") { endMission(); return; }
      var summary = document.getElementById("mission-summary");
      if (summary && !summary.hidden) { summary.hidden = true; return; }
      if (!term.hidden) { closeTerm(true); return; }
      if (html.classList.contains("panel-open")) closePanel();
    }
    if (e.key !== "Tab") return;
    var box = !term.hidden ? term : html.classList.contains("panel-open") ? dossier : null;
    if (!box) return;
    var items = Array.prototype.filter.call(box.querySelectorAll("a, button, input, textarea, select"), function (el) {
      return !el.disabled && el.tabIndex !== -1 && el.offsetParent !== null;
    });
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  document.querySelector(".skip").addEventListener("click", function (e) {
    if (!sceneOn()) return;
    e.preventDefault();
    openPanel("index");
  });

  /* ---------- terminal ---------- */

  var ALIAS = {
    me: "about", about: "about", education: "education", school: "education",
    certs: "certifications", certifications: "certifications",
    projects: "projects", project: "projects", skills: "skills",
    experience: "experience", work: "experience",
    updates: "blog-updates", blog: "blog-updates", update: "blog-updates",
    publications: "publications", writing: "publications",
    resources: "resources", social: "social", contact: "contact", index: "index"
  };
  var TERM_LINKS = {
    vexel: "https://vexel.wtf",
    x: "https://twitter.com/colinlee05",
    ig: "https://instagram.com/colinlee.05",
    "in": "https://www.linkedin.com/in/colinlee05",
    gh: "https://github.com/colinlee05",
    "aws-clf": "https://www.credly.com/badges/da5423d9-74b4-4bf0-814e-3b3500098199",
    safe: "https://www.credly.com/badges/8e380a6c-4367-497d-9293-e8f3838d88eb",
    "aws-quest": "https://www.credly.com/badges/6f6bb670-3bd4-4b48-9011-7e6a803862a3",
    credly: "https://www.credly.com/users/colinlee",
    gemini: "https://edu.google.accredible.com/134ab0dc-c5d7-4312-8ba9-29889ebc129a#acc.Pk16qjNr"
  };

  function say(text) {
    if (text == null || text === "") return;
    var block = document.createElement("div");
    block.textContent = String(text);
    termLog.appendChild(block);
    termLog.scrollTop = termLog.scrollHeight;
  }

  function sayLink(prefix, key) {
    var href = TERM_LINKS[key];
    if (!href) return;
    var block = document.createElement("div");
    if (prefix) block.appendChild(document.createTextNode(prefix));
    var a = document.createElement("a");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = href;
    block.appendChild(a);
    termLog.appendChild(block);
    termLog.scrollTop = termLog.scrollHeight;
  }

  var COMMANDS = {
    help: function () {
      return ["help          list commands", "whoami        short bio", "ls projects   what I'm building", "cat resume    link to resume.pdf", "certs         earned, and in progress", "contact       GitHub and LinkedIn", "launch        replay the mission", "clear", "open <name>   open a section"].join("\n");
    },
    whoami: function () {
      return "Colin Lee. LSU senior, Information Systems and Analytics, cyber risk focus, computer science minor. New Orleans. Geaux Tigers.";
    },
    status: function () {
      return "Currently: LSU Senior · Cyber Risk focus\nExpected graduation: Spring 2027 · GPA 3.8";
    },
    ls: function (arg) {
      if ((arg || "").toLowerCase() === "projects") return "vexel     full-stack web app, live in beta\npassword  strength analyzer, runs in the browser";
      return "about  education  certifications  projects  skills\nexperience  updates  publications  resources  social  contact";
    },
    cat: function (arg) {
      if ((arg || "").toLowerCase() !== "resume") return "try: cat resume";
      var block = document.createElement("div");
      var a = document.createElement("a");
      a.href = "resume.pdf";
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "resume.pdf";
      block.appendChild(a);
      termLog.appendChild(block);
      return "";
    },
    certs: function () {
      say("Earned:");
      say("  AWS Certified Cloud Practitioner, CLF-C02, passed Nov 25, 2026");
      sayLink("  ", "aws-clf");
      say("  Certified AI-Empowered SAFe Scrum Master, issued Nov 29, 2026");
      sayLink("  ", "safe");
      say("  Gemini for University Students (Google)");
      sayLink("  ", "gemini");
      say("  CompTIA Network+, passed Dec 7, 2026");
      say("Training:");
      say("  AWS Cloud Quest: Cloud Practitioner");
      sayLink("  ", "aws-quest");
      say("Verify on Credly");
      sayLink("  ", "credly");
      say("In progress:");
      say("  ISC2 CISSP");
      say("  ISACA CISA");
      return "";
    },
    contact: function () {
      say("GitHub");
      sayLink("  ", "gh");
      say("LinkedIn");
      sayLink("  ", "in");
      return "";
    },
    open: function (arg) {
      var id = ALIAS[(arg || "").toLowerCase()];
      if (!id) return "try: open projects";
      openPanel(id);
      return "opening " + (KICK[id] || id);
    },
    resume: function () {
      window.open("resume.pdf", "_blank", "noopener");
      return "opening resume.pdf";
    },
    launch: function () {
      if (running()) endMission();
      ignite();
      return reduce ? "motion reduced — the stack stays on the pad." : "launching.";
    },
    vexel: function () {
      say("Full-stack web app, live in beta.");
      sayLink("", "vexel");
      return "";
    },
    social: function () {
      sayLink("X  ", "x");
      sayLink("Instagram  ", "ig");
      sayLink("LinkedIn  ", "in");
      return "";
    },
    geaux: function () { return "I once debugged code all night during an LSU game week!"; },
    clear: function () { termLog.replaceChildren(); return ""; }
  };

  function openTerm() {
    if (html.classList.contains("panel-open")) closePanel();
    if (running()) endMission();
    term.hidden = false;
    if (!termLog.childNodes.length) say("COLIN.LEE  flight computer\ntype help");
    termIn.focus();
  }

  function closeTerm(restore) {
    var wasOpen = !term.hidden;
    term.hidden = true;
    if (restore && wasOpen && termHot) termHot.focus();
  }

  termForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var raw = termIn.value.trim();
    termIn.value = "";
    if (!raw) return;
    say("> " + raw);
    var bits = raw.split(/\s+/);
    var cmd = bits[0].toLowerCase();
    var fn = COMMANDS[cmd];
    say(fn ? fn(bits.slice(1).join(" ")) : "unknown command. try help.");
  });
  document.getElementById("term-close").addEventListener("click", function () { closeTerm(true); });
  termHot.addEventListener("click", openTerm);
  shipHot.addEventListener("click", ignite);
  document.getElementById("skip-mission").addEventListener("click", endMission);
  document.getElementById("summary-close").addEventListener("click", function () {
    document.getElementById("mission-summary").hidden = true;
  });

  /* ---------- preserved interactions ---------- */

  var funFactBtn = document.getElementById("fun-fact-btn");
  var funFact = document.getElementById("fun-fact");
  if (funFactBtn && funFact) {
    funFactBtn.addEventListener("click", function () { funFact.classList.toggle("hidden"); });
  }

  var passwordInput = document.getElementById("password-input");
  var strengthBar = document.getElementById("strength-bar");
  var strengthText = document.getElementById("strength-text");

  function assessPasswordStrength(password) {
    var strength = 0;
    var passLength = password.length;
    if (passLength < 8) strength = 0;
    else if (passLength < 12) strength = 1;
    else strength = 2;
    if (strength > 0) {
      if (password.match(/[a-z]/)) strength++;
      if (password.match(/[A-Z]/)) strength++;
      if (password.match(/[0-9]/)) strength++;
      if (password.match(/[^a-zA-Z0-9]/)) strength++;
    }
    if (strength <= 1) return { level: "Weak", color: "#e7b4b4", width: password.length ? 25 : 0 };
    if (strength <= 3) return { level: "Medium", color: "#e6c48a", width: 66 };
    return { level: "Strong", color: "#b7e0c8", width: 100 };
  }

  if (passwordInput && strengthBar && strengthText) {
    passwordInput.addEventListener("input", function () {
      var password = passwordInput.value;
      if (!password.length) {
        strengthBar.style.width = "0%";
        strengthText.textContent = "";
        return;
      }
      var result = assessPasswordStrength(password);
      strengthBar.style.width = result.width + "%";
      strengthBar.style.backgroundColor = result.color;
      strengthText.textContent = "Strength: " + result.level;
      strengthText.style.color = result.color;
    });
  }

  var contactForm = document.querySelector("#contact form");
  if (contactForm) {
    contactForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      var formData = new FormData(contactForm);
      var submitButton = contactForm.querySelector('button[type="submit"]');
      submitButton.disabled = true;
      var existingMsg = contactForm.querySelector(".form-message");
      if (existingMsg) existingMsg.remove();
      try {
        var response = await fetch(contactForm.action, { method: "POST", body: formData });
        if (response.ok) {
          try {
            var data = await response.json();
            if (data.success) {
              showFormMessage("Message successfully sent.", "success");
              contactForm.reset();
            } else showFormMessage("Message not delivered. Please try again.", "error");
          } catch (jsonError) {
            showFormMessage("Message successfully sent.", "success");
            contactForm.reset();
          }
        } else showFormMessage("Message not delivered. Please try again.", "error");
      } catch (error) {
        showFormMessage("Message not delivered. Please try again.", "error");
      } finally {
        submitButton.disabled = false;
        if (window.turnstile) {
          if (turnstileWidget != null) window.turnstile.reset(turnstileWidget);
          else window.turnstile.reset();
        }
      }
    });
  }

  function showFormMessage(text, type) {
    var message = document.createElement("div");
    message.classList.add("form-message", type);
    message.setAttribute("role", "status");
    message.textContent = text;
    contactForm.appendChild(message);
  }

  function onProduction() {
    var host = location.hostname;
    return host === "colinlee.me" || host === "www.colinlee.me";
  }

  function ensureTurnstile() {
    if (!onProduction()) return;
    if (window.turnstile && turnstileWidget == null) {
      var box = document.getElementById("turnstile-box");
      if (!box) return;
      turnstileWidget = window.turnstile.render(box, {
        sitekey: "0x4AAAAAAB1PvBKaMsHMUxVJ",
        action: "managed",
        theme: "dark"
      });
      return;
    }
    if (window.turnstile || document.getElementById("turnstile-api")) return;
    var script = document.createElement("script");
    script.id = "turnstile-api";
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = function () { ensureTurnstile(); };
    document.head.appendChild(script);
  }

  /* ---------- flight ---------- */

  var FLIGHT_LIVE_MS = 4 * 60 * 1000;
  var FLIGHT_MAX_MS = 30 * 60 * 1000;

  function flightAge(flight) {
    var ts = flight && Number(flight.ts);
    if (!ts || !isFinite(ts)) return null;
    return Date.now() - ts;
  }

  function placeName(lat, lon) {
    if (typeof lat !== "number" || typeof lon !== "number" || !isFinite(lat) || !isFinite(lon)) return "";
    var ns = lat >= 0 ? "N" : "S";
    var ew = lon >= 0 ? "E" : "W";
    return Math.abs(lat).toFixed(1) + ns + " " + Math.abs(lon).toFixed(1) + ew;
  }

  function flightLines(flight) {
    if (!flight || !flight.callsign || flight.altFt == null) return null;
    var age = flightAge(flight);
    if (age == null || age > FLIGHT_MAX_MS || age < -60 * 1000) return null;
    var alt = Number(flight.altFt);
    if (!isFinite(alt)) return null;
    var where = placeName(Number(flight.lat), Number(flight.lon));
    var line1 = String(flight.callsign) + " at " + alt.toLocaleString("en-US") + " ft";
    var line2;
    if (age >= FLIGHT_LIVE_MS) {
      var mins = Math.max(1, Math.round(age / 60000));
      line2 = "observed " + mins + " min ago";
      if (where) line2 += " · near " + where;
    } else {
      line1 = "Live: " + line1;
      line2 = (where ? "near " + where + " · " : "") + "Starlink-equipped airline";
    }
    return [line1, line2];
  }

  function paintFlight(flight) {
    var lines = flightLines(flight);
    if (!lines) {
      flightNote.textContent = "Starlink Aviation · 35,000 ft";
      return;
    }
    flightNote.textContent = lines[0] + " — " + lines[1];
  }

  function loadLiveFlight() {
    if (!onProduction()) return;
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 3500);
    fetch("/api/flight", { signal: ctrl.signal })
      .then(function (res) {
        if (!res.ok) throw new Error("status");
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.callsign || data.alt_ft == null) return;
        var alt = Number(data.alt_ft);
        var observed = Number(data.ts);
        if (!isFinite(alt) || !isFinite(observed) || Date.now() - observed > FLIGHT_MAX_MS) return;
        paintFlight({
          callsign: String(data.callsign),
          altFt: alt,
          lat: Number(data.lat),
          lon: Number(data.lon),
          ts: observed
        });
      })
      .catch(function () { /* generic caption stays */ })
      .then(function () { clearTimeout(timer); });
  }

  /* ---------- boot ---------- */

  document.addEventListener("visibilitychange", function () {
    if (mode !== "run") return;
    if (document.hidden) {
      held += (performance.now() - t0) / 1000;
      t0 = performance.now();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      return;
    }
    t0 = performance.now();
    raf = requestAnimationFrame(loop);
  });

  var resizeRaf = 0;
  window.addEventListener("resize", function () {
    if (!sceneOn()) return;
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () {
      resizeRaf = 0;
      rebuild();
    });
  });

  function boot() {
    var params = new URLSearchParams(location.search);
    if (params.get("view") === "text" || !window.Ink) {
      enableText();
      return;
    }
    dossier.inert = true;
    dossier.setAttribute("aria-hidden", "true");
    rebuild();
    loadLiveFlight();
    var id = location.hash.slice(1);
    if (id && document.getElementById(id)) openPanel(id, { silent: true });
    if (params.get("play") === "1" && !reduce) ignite();
    var seek = params.get("t");
    if (seek != null && !reduce) {
      var sec = parseFloat(seek);
      if (isFinite(sec)) {
        mode = "idle";
        html.classList.add("mission");
        apply(poseAt(sec));
      }
    }
  }

  window.__seek = function (sec) {
    mode = "idle";
    if (sec > 0.04 && sec < NAV_IN) html.classList.add("mission");
    else html.classList.remove("mission");
    lastBeat = "";
    apply(poseAt(sec));
  };
  window.__play = function () { endMission(); ignite(); };
  window.__pose = function (sec) { return poseAt(sec); };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
