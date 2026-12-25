# Credits

The playable world on colinlee.me is original real-time 3D built with Three.js. Landmarks, vehicles, letters, and planets are procedural geometry and canvas textures generated in the browser. They are stylized interpretations, not copies of trademarked logos or official vehicle models.

Three.js is vendored in `vendor/` under the MIT license. See `vendor/THREE-LICENSE.txt`.

Live flight positions come from public ADS-B via the Cloudflare Worker in `worker/`. The HUD shows a callsign and altitude when `/api/flight` returns a current observation. It does not claim that a particular airframe carries Starlink.

Certification names on the site are factual credentials. The 3D badge monoliths are original props, not official AWS, Scaled Agile, Google, CompTIA, ISC2, or ISACA marks.
