# Flight proxy

`GET /api/flight` returns one cruising flight on an airline that has committed to Starlink:

```json
{ "callsign": "UAL2482", "alt_ft": 37000, "lat": 41.9, "lon": -88.7, "ts": 1732440000000 }
```

`callsign` is `null` when there is no matching flight. The site then keeps the drawn airliner and the generic "Starlink Aviation · 35,000 ft" caption. Nothing in the response says that particular airplane has Starlink. The prefixes are UAL, ASA, HAL, QTR, WJA, and BTI. Altitude is barometric, in feet, and rounded to the nearest hundred. `ts` is when the position was observed.

## Why the Worker does not call the ADS-B APIs first

adsb.lol, adsb.fi, and airplanes.live answer a normal runner IP and send no CORS headers, so the browser cannot call them. From Cloudflare's edge those same APIs refuse the Worker (429 or 403). OpenSky anonymous does the same.

The reliable path is `.github/workflows/flight-data.yml`. Every 10 minutes, and whenever someone runs it by hand, GitHub Actions fetches adsb.lol, then adsb.fi open data, then airplanes.live. It keeps the highest cruising match and force-pushes one commit onto the orphan branch `flight-data`. That branch holds only `flight.json`, so its history does not grow and GitHub Pages, which builds from `main`, is not rebuilt.

The Worker reads `https://raw.githubusercontent.com/colinlee05/Colin-Lee-Personal-Site/flight-data/flight.json`. It uses that file when `ts` is under 30 minutes old. A direct ADS-B read is only the fallback when the file is missing or older than that, and it gives up quickly so a refused API cannot hold the page. The reply is cached at the edge for 120 seconds. CORS allows `https://colinlee.me` and `https://www.colinlee.me`.

The workflow's only permission is `contents: write`. The schedule runs from `main` after this is merged. `workflow_dispatch` can run it sooner.

If the observation is under about 4 minutes old, the inset says the flight is live. From there to 30 minutes it says the position was observed that many minutes ago. Older than 30 minutes, the inset uses the generic caption.

## Deploy

`worker/flight-proxy.js` is the whole module for the Cloudflare Worker `colinlee-flight-proxy`, on `colinlee.me/api/flight*` and `www.colinlee.me/api/flight*`. Deploy that file from `main` after merge.

The schedule starts on its own once the workflow file is on `main`. Run the "Publish flight" workflow once from the Actions tab if a flight is needed before the first 10-minute tick. The `flight-data` branch appears on that first successful run. Leave it unprotected so the token can force-push.

Until that file exists and the Worker is deployed, `/api/flight` comes back empty and the inset stays on the generic caption.
