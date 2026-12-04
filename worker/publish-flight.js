/* Fetch one cruising Starlink-airline flight and write flight.json.
   Run by GitHub Actions from a normal runner IP. adsb.lol first, then
   adsb.fi open data, then airplanes.live. Same pick rules as the Worker. */

var fs = require("fs");

var PREFIXES = ["UAL", "ASA", "HAL", "QTR", "WJA", "BTI"];
var POINTS = [
  [29.98, -95.34],
  [41.98, -87.9],
  [47.45, -122.31]
];
var SOURCES = [
  {
    name: "adsb.lol",
    url: function (lat, lon) {
      return "https://api.adsb.lol/v2/point/" + lat + "/" + lon + "/250";
    }
  },
  {
    name: "adsb.fi",
    url: function (lat, lon) {
      return "https://opendata.adsb.fi/api/v2/lat/" + lat + "/lon/" + lon + "/dist/250";
    }
  },
  {
    name: "airplanes.live",
    url: function (lat, lon) {
      return "https://api.airplanes.live/v2/point/" + lat + "/" + lon + "/250";
    }
  }
];

function empty() {
  return { callsign: null, alt_ft: null, lat: null, lon: null, ts: Date.now() };
}

function list(data) {
  if (!data) return [];
  if (Array.isArray(data.ac)) return data.ac;
  if (Array.isArray(data.aircraft)) return data.aircraft;
  return [];
}

function pick(aircraft) {
  var best = null;
  var i;
  for (i = 0; i < aircraft.length; i++) {
    var a = aircraft[i];
    if (!a) continue;
    var callsign = String(a.flight || "").replace(/\s+/g, "");
    if (PREFIXES.indexOf(callsign.slice(0, 3)) < 0) continue;
    var alt = a.alt_baro;
    if (typeof alt !== "number" || alt < 25000 || a.lat == null || a.lon == null) continue;
    if (!best || alt > best.alt) best = { callsign: callsign, alt: alt, lat: a.lat, lon: a.lon };
  }
  if (!best) return null;
  return {
    callsign: best.callsign,
    alt_ft: Math.round(best.alt / 100) * 100,
    lat: Math.round(best.lat * 100) / 100,
    lon: Math.round(best.lon * 100) / 100,
    ts: Date.now()
  };
}

async function fetchPoint(url) {
  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, 20000);
  try {
    var res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        accept: "application/json",
        "user-agent": "colinlee.me flight publisher"
      }
    });
    if (!res.ok) {
      console.error(res.status + " " + url);
      return { ok: false };
    }
    var data = await res.json();
    return { ok: true, aircraft: list(data) };
  } catch (err) {
    console.error("fail " + url + " " + (err && err.message ? err.message : err));
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  var out = process.argv[2];
  if (!out) {
    console.error("usage: node worker/publish-flight.js flight.json");
    process.exit(1);
  }
  var answered = false;
  var s;
  var p;
  for (s = 0; s < SOURCES.length; s++) {
    for (p = 0; p < POINTS.length; p++) {
      var point = POINTS[p];
      var url = SOURCES[s].url(point[0], point[1]);
      var got = await fetchPoint(url);
      if (!got.ok) continue;
      answered = true;
      var flight = pick(got.aircraft);
      if (!flight) continue;
      fs.writeFileSync(out, JSON.stringify(flight) + "\n");
      console.error("published " + flight.callsign + " from " + SOURCES[s].name);
      return;
    }
  }
  if (!answered) {
    console.error("every ADS-B source failed; leaving the previous flight.json in place");
    process.exit(1);
  }
  fs.writeFileSync(out, JSON.stringify(empty()) + "\n");
  console.error("sources answered, but no cruising Starlink-airline flight");
}

main();
