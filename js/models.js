import * as THREE from "three";

export function phys(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: opts.metalness ?? 0.2,
    roughness: opts.roughness ?? 0.4,
    clearcoat: opts.clearcoat ?? 0,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.2,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

export function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.45,
    metalness: opts.metalness ?? 0.12,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
  });
}

function mesh(geo, material, x, y, z) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function hash(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function noise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const a = hash(xi * 57 + yi * 131);
  const b = hash((xi + 1) * 57 + yi * 131);
  const c = hash(xi * 57 + (yi + 1) * 131);
  const d = hash((xi + 1) * 57 + (yi + 1) * 131);
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, y) {
  let v = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < 5; i++) {
    v += a * noise(x * f, y * f);
    f *= 2.03;
    a *= 0.5;
  }
  return v;
}

function extrudeSide(shape, width) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

export function buildCar() {
  const g = new THREE.Group();
  const bodyMat = phys(0xe8c98a, { metalness: 0.72, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  const glass = phys(0x1a3144, { metalness: 0.15, roughness: 0.06, transparent: true, opacity: 0.78, clearcoat: 1 });
  const dark = phys(0x14181e, { metalness: 0.35, roughness: 0.4 });

  const hull = new THREE.Shape();
  hull.moveTo(-2.28, 0.34);
  hull.lineTo(2.02, 0.3);
  hull.quadraticCurveTo(2.42, 0.34, 2.34, 0.58);
  hull.lineTo(1.42, 0.7);
  hull.bezierCurveTo(1.02, 1.16, 0.28, 1.22, -0.22, 1.16);
  hull.lineTo(-1.18, 1.02);
  hull.bezierCurveTo(-1.78, 0.9, -2.18, 0.68, -2.28, 0.48);
  hull.closePath();
  g.add(mesh(extrudeSide(hull, 1.86), bodyMat));

  const canopy = new THREE.Shape();
  canopy.moveTo(-1.05, 0.98);
  canopy.lineTo(0.95, 1.02);
  canopy.quadraticCurveTo(0.55, 1.28, -0.15, 1.3);
  canopy.quadraticCurveTo(-0.85, 1.22, -1.05, 0.98);
  g.add(mesh(extrudeSide(canopy, 1.42), glass, 0, 0, 0));

  g.add(mesh(new THREE.BoxGeometry(1.72, 0.08, 0.08), std(0xf7fcff, { emissive: 0xdff6ff, emissiveIntensity: 3.2, roughness: 0.15 }), 0, 0.62, 2.28));
  g.add(mesh(new THREE.BoxGeometry(1.78, 0.08, 0.08), std(0xff2d2d, { emissive: 0xff1a1a, emissiveIntensity: 3, roughness: 0.2 }), 0, 0.58, -2.22));
  g.add(mesh(new THREE.BoxGeometry(1.7, 0.16, 3.6), dark, 0, 0.28, 0));

  const tire = std(0x12151a, { roughness: 0.78 });
  const rim = phys(0xe4eaf0, { metalness: 0.95, roughness: 0.16, clearcoat: 0.7 });
  const wheels = [];
  [[-1.18, 1.42], [1.18, 1.42], [-1.18, -1.38], [1.18, -1.38]].forEach(([x, z]) => {
    g.add(mesh(new THREE.BoxGeometry(0.22, 0.38, 0.7), dark, x * 0.86, 0.42, z));
    const wheel = new THREE.Group();
    const rubber = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 20), tire);
    rubber.rotation.z = Math.PI / 2;
    const hub = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 14), rim);
    hub.rotation.z = Math.PI / 2;
    wheel.add(rubber, hub);
    wheel.position.set(x, 0.38, z);
    g.add(wheel);
    wheels.push(wheel);
  });

  const glow = mesh(
    new THREE.CircleGeometry(1.2, 22),
    std(0x7ee0ff, { emissive: 0x49d2ff, emissiveIntensity: 0, transparent: true, opacity: 0 }),
    0, 0.06, -0.1
  );
  glow.rotation.x = -Math.PI / 2;
  glow.castShadow = false;
  g.add(glow);

  const thruster = mesh(
    new THREE.ConeGeometry(0.2, 0.85, 12),
    std(0xffb15a, { emissive: 0xff7a22, emissiveIntensity: 0, transparent: true, opacity: 0 }),
    0, 0.4, -2.55
  );
  thruster.rotation.x = Math.PI / 2;
  g.add(thruster);

  g.userData.wheels = wheels;
  g.userData.glow = glow;
  g.userData.thruster = thruster;
  return g;
}

export function buildPlane() {
  const g = new THREE.Group();
  const skin = phys(0xf2f6f8, { metalness: 0.55, roughness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.14 });
  const dark = phys(0x15202c, { metalness: 0.25, roughness: 0.1, clearcoat: 1 });
  const fuse = mesh(new THREE.CylinderGeometry(0.34, 0.52, 5.6, 20), skin);
  fuse.rotation.x = Math.PI / 2;
  g.add(fuse);
  const nose = mesh(new THREE.ConeGeometry(0.34, 1.7, 20), skin, 0, 0, 3.6);
  nose.rotation.x = Math.PI / 2;
  g.add(nose);
  const canopy = mesh(new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), dark, 0, 0.28, 1.35);
  canopy.scale.set(0.85, 0.7, 1.35);
  g.add(canopy);

  function wing(side) {
    const s = new THREE.Shape();
    s.moveTo(0.15, 0.55);
    s.lineTo(5.1, -0.55);
    s.lineTo(4.85, -1.15);
    s.lineTo(0.1, -0.35);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
    geo.rotateX(Math.PI / 2);
    const w = mesh(geo, skin, 0, 0.02, 0.15);
    if (side < 0) w.scale.x = -1;
    g.add(w);
    const winglet = mesh(new THREE.BoxGeometry(0.06, 0.85, 0.42), skin, side * 5.05, 0.38, -0.7);
    winglet.rotation.z = side * -0.18;
    g.add(winglet);
  }
  wing(1);
  wing(-1);

  const fin = new THREE.Shape();
  fin.moveTo(0, 0);
  fin.lineTo(0.08, 1.55);
  fin.lineTo(-0.85, 1.35);
  fin.lineTo(-0.55, 0);
  fin.closePath();
  const finGeo = new THREE.ExtrudeGeometry(fin, { depth: 0.08, bevelEnabled: false });
  finGeo.rotateY(Math.PI / 2);
  g.add(mesh(finGeo, skin, 0, 0.28, -2.55));
  const stab = mesh(new THREE.BoxGeometry(2.8, 0.07, 0.72), skin, 0, 0.18, -2.85);
  stab.rotation.x = -0.08;
  g.add(stab);

  const nacelle = phys(0xc9d2da, { metalness: 0.78, roughness: 0.22 });
  [-1.7, 1.7].forEach((x) => {
    const n = mesh(new THREE.CylinderGeometry(0.26, 0.3, 1.55, 16), nacelle, x, -0.32, 0.05);
    n.rotation.x = Math.PI / 2;
    g.add(n);
    const burn = mesh(
      new THREE.ConeGeometry(0.18, 0.95, 12),
      std(0xff9a45, { emissive: 0x4db7ff, emissiveIntensity: 2.2, transparent: true, opacity: 0.9 }),
      x, -0.32, -1.05
    );
    burn.rotation.x = -Math.PI / 2;
    g.add(burn);
  });

  g.add(mesh(new THREE.SphereGeometry(0.09, 8, 8), std(0xff3355, { emissive: 0xff2244, emissiveIntensity: 2.4 }), -5.15, 0.04, -0.85));
  g.add(mesh(new THREE.SphereGeometry(0.09, 8, 8), std(0x33ff88, { emissive: 0x22ee77, emissiveIntensity: 2.4 }), 5.15, 0.04, -0.85));
  g.userData.wingTips = [new THREE.Vector3(-5.15, 0.04, -0.85), new THREE.Vector3(5.15, 0.04, -0.85)];
  g.visible = false;
  return g;
}

export function buildStarship() {
  const g = new THREE.Group();
  const steel = phys(0xe6ebf0, { metalness: 0.9, roughness: 0.22, clearcoat: 0.55, clearcoatRoughness: 0.16 });
  const tile = std(0x121212, { roughness: 0.88, metalness: 0.04 });
  g.add(mesh(new THREE.CylinderGeometry(0.7, 0.7, 6.4, 28), steel));
  g.add(mesh(new THREE.ConeGeometry(0.7, 1.95, 28), steel, 0, 4.15, 0));
  const belly = mesh(new THREE.CylinderGeometry(0.715, 0.715, 5.5, 28, 1, false, 0.2, Math.PI * 0.85), tile, 0, -0.15, 0);
  g.add(belly);

  function flap(x, y, tall, wide) {
    const s = new THREE.Shape();
    s.moveTo(0, -tall / 2);
    s.lineTo(wide, -tall / 2 + 0.15);
    s.lineTo(wide * 0.72, tall / 2);
    s.lineTo(0, tall / 2 - 0.1);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
    const f = mesh(geo, steel, x, y, 0);
    if (x < 0) f.scale.x = -1;
    f.rotation.y = x > 0 ? 0.12 : -0.12;
    g.add(f);
  }
  flap(0.72, 2.15, 1.45, 1.05);
  flap(-0.72, 2.15, 1.45, 1.05);
  flap(0.74, -1.85, 1.9, 1.45);
  flap(-0.74, -1.85, 1.9, 1.45);

  const plume = new THREE.Group();
  const outer = mesh(
    new THREE.ConeGeometry(0.42, 2.6, 16),
    std(0x9ad8ff, { emissive: 0x6ec8ff, emissiveIntensity: 2.6, transparent: true, opacity: 0.72 }),
    0, -4.45, 0
  );
  outer.rotation.x = Math.PI;
  const core = mesh(
    new THREE.ConeGeometry(0.16, 1.5, 12),
    std(0xffffff, { emissive: 0xe8f6ff, emissiveIntensity: 3.2, transparent: true, opacity: 0.95 }),
    0, -4.05, 0
  );
  core.rotation.x = Math.PI;
  [-0.7, -1.15, -1.6].forEach((y, i) => {
    const diamond = mesh(
      new THREE.SphereGeometry(0.16 - i * 0.03, 10, 8),
      std(0xffffff, { emissive: 0xbfe9ff, emissiveIntensity: 2.8, transparent: true, opacity: 0.85 }),
      0, y - 3.5, 0
    );
    diamond.scale.set(1, 1.6, 1);
    plume.add(diamond);
  });
  plume.add(outer, core);
  g.add(plume);
  g.userData.flame = plume;
  g.visible = false;
  return g;
}

function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const hit = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

const CONTINENTS = [
  [[0.1, 0.24], [0.16, 0.18], [0.24, 0.17], [0.3, 0.22], [0.29, 0.3], [0.26, 0.36], [0.28, 0.42], [0.22, 0.48], [0.17, 0.42], [0.14, 0.34], [0.11, 0.3]],
  [[0.2, 0.5], [0.26, 0.5], [0.29, 0.56], [0.3, 0.64], [0.27, 0.72], [0.25, 0.8], [0.2, 0.76], [0.18, 0.66], [0.18, 0.56]],
  [[0.43, 0.22], [0.48, 0.18], [0.55, 0.18], [0.6, 0.24], [0.58, 0.3], [0.52, 0.34], [0.46, 0.32], [0.43, 0.27]],
  [[0.46, 0.36], [0.54, 0.35], [0.59, 0.42], [0.6, 0.52], [0.57, 0.62], [0.54, 0.72], [0.48, 0.74], [0.44, 0.64], [0.43, 0.5], [0.44, 0.42]],
  [[0.58, 0.22], [0.66, 0.18], [0.76, 0.18], [0.84, 0.22], [0.9, 0.28], [0.86, 0.36], [0.8, 0.4], [0.72, 0.42], [0.64, 0.38], [0.58, 0.3]],
  [[0.74, 0.56], [0.82, 0.55], [0.88, 0.6], [0.87, 0.68], [0.8, 0.72], [0.74, 0.68], [0.72, 0.62]],
];

export function earthMaps() {
  const w = 1024;
  const h = 512;
  const day = document.createElement("canvas");
  day.width = w;
  day.height = h;
  const g = day.getContext("2d");
  const night = document.createElement("canvas");
  night.width = w;
  night.height = h;
  const ng = night.getContext("2d");
  const img = g.createImageData(w, h);
  const nimg = ng.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const ny = y / h;
      const lat = Math.abs(ny - 0.5) * 2;
      const n = fbm(nx * 8, ny * 4);
      let land = false;
      for (let c = 0; c < CONTINENTS.length; c++) {
        const jx = nx + (fbm(nx * 18, ny * 18) - 0.5) * 0.03;
        const jy = ny + (fbm(nx * 18 + 4, ny * 18) - 0.5) * 0.03;
        if (inPoly(jx, jy, CONTINENTS[c])) land = true;
      }
      const i = (y * w + x) * 4;
      const depth = 0.35 + n * 0.25;
      img.data[i] = 8 + depth * 18;
      img.data[i + 1] = 42 + depth * 50;
      img.data[i + 2] = 92 + depth * 70;
      nimg.data[i] = 2;
      nimg.data[i + 1] = 4;
      nimg.data[i + 2] = 10;
      nimg.data[i + 3] = 255;
      if (land && lat < 0.9) {
        const elev = fbm(nx * 14, ny * 8);
        img.data[i] = 46 + elev * 70;
        img.data[i + 1] = 92 + elev * 70;
        img.data[i + 2] = 42 + elev * 20;
        if (elev > 0.62) {
          img.data[i] = 120 + elev * 40;
          img.data[i + 1] = 108 + elev * 30;
          img.data[i + 2] = 78;
        }
        if (hash(x * 13.1 + y * 7.7) > 0.985 && lat < 0.72) {
          nimg.data[i] = 255;
          nimg.data[i + 1] = 210;
          nimg.data[i + 2] = 130;
        }
      }
      if (lat > 0.84 + n * 0.04) {
        img.data[i] = 232;
        img.data[i + 1] = 240;
        img.data[i + 2] = 246;
      }
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  ng.putImageData(nimg, 0, 0);

  const clouds = document.createElement("canvas");
  clouds.width = 1024;
  clouds.height = 512;
  const cg = clouds.getContext("2d");
  cg.fillStyle = "#000";
  cg.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 120; i++) {
    const x = hash(i * 3.1) * 1024;
    const y = 30 + hash(i * 7.7) * 450;
    const grd = cg.createRadialGradient(x, y, 2, x, y, 28 + hash(i) * 46);
    grd.addColorStop(0, "rgba(255,255,255,0.7)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    cg.fillStyle = grd;
    cg.beginPath();
    cg.arc(x, y, 60, 0, Math.PI * 2);
    cg.fill();
  }

  const dayTex = new THREE.CanvasTexture(day);
  const nightTex = new THREE.CanvasTexture(night);
  const cloudTex = new THREE.CanvasTexture(clouds);
  dayTex.colorSpace = THREE.SRGBColorSpace;
  nightTex.colorSpace = THREE.SRGBColorSpace;
  dayTex.wrapS = nightTex.wrapS = cloudTex.wrapS = THREE.RepeatWrapping;
  return { dayTex, nightTex, cloudTex };
}

export function marsTexture() {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const ny = y / h;
      const n = fbm(nx * 7, ny * 4);
      const i = (y * w + x) * 4;
      img.data[i] = 150 + n * 70;
      img.data[i + 1] = 62 + n * 36;
      img.data[i + 2] = 32 + n * 16;
      if (n < 0.42) {
        img.data[i] = 92;
        img.data[i + 1] = 38;
        img.data[i + 2] = 24;
      }
      const lat = Math.abs(ny - 0.5) * 2;
      if (lat > 0.86) {
        img.data[i] = 230;
        img.data[i + 1] = 232;
        img.data[i + 2] = 236;
      }
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 48; i++) {
    const x = hash(i * 4.2) * w;
    const y = 36 + hash(i * 8.1) * (h - 72);
    const r = 8 + hash(i * 2.7) * 22;
    const grd = g.createRadialGradient(x, y, r * 0.2, x, y, r);
    grd.addColorStop(0, "rgba(70, 28, 16, 0.85)");
    grd.addColorStop(0.7, "rgba(120, 48, 28, 0.35)");
    grd.addColorStop(1, "rgba(210, 140, 90, 0.0)");
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(230, 170, 120, 0.35)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, r * 0.92, 0, Math.PI * 2);
    g.stroke();
  }
  g.strokeStyle = "rgba(70, 28, 18, 0.55)";
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(160, 250);
  g.bezierCurveTo(340, 210, 520, 300, 760, 236);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function terrainTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext("2d");
  const img = g.createImageData(1024, 1024);
  for (let y = 0; y < 1024; y++) {
    for (let x = 0; x < 1024; x++) {
      const n = fbm(x / 90, y / 90);
      const i = (y * 1024 + x) * 4;
      if (n > 0.55) {
        img.data[i] = 126 + n * 30;
        img.data[i + 1] = 148 + n * 20;
        img.data[i + 2] = 78;
      } else {
        img.data[i] = 206 + n * 24;
        img.data[i + 1] = 168 + n * 18;
        img.data[i + 2] = 108;
      }
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function waterTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 512, 512);
  grd.addColorStop(0, "#1a6d86");
  grd.addColorStop(1, "#0e4d68");
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) {
    g.strokeStyle = "rgba(190, 235, 245," + (0.08 + (y % 18) / 180) + ")";
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 12) g.lineTo(x, y + Math.sin(x * 0.07 + y * 0.2) * 3);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function signTexture(label) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#121820";
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = "#e4c27a";
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 112);
  g.fillStyle = "#f4f7fb";
  g.font = "700 46px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label, 256, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeSign(label) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8), std(0xcfd5dc, { metalness: 0.7, roughness: 0.3 }), 0, 1.6, 0));
  const board = mesh(
    new THREE.PlaneGeometry(3.6, 0.9),
    new THREE.MeshStandardMaterial({ map: signTexture(label), roughness: 0.4, metalness: 0.1, emissive: 0x332200, emissiveIntensity: 0.25 }),
    0, 3.3, 0.02
  );
  g.add(board);
  return g;
}

export function palm(x, z) {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.1, 0.18, 3.8, 8), std(0x8a6232, { roughness: 0.85 }), 0, 1.9, 0);
  trunk.rotation.z = 0.08;
  g.add(trunk);
  for (let i = 0; i < 7; i++) {
    const leaf = mesh(new THREE.SphereGeometry(0.55, 8, 6), std(0x2f8a45, { roughness: 0.7 }), 0, 3.7, 0);
    leaf.scale.set(1.7, 0.12, 0.38);
    leaf.rotation.z = 0.55;
    leaf.rotation.y = (i / 7) * Math.PI * 2;
    g.add(leaf);
  }
  g.position.set(x, 0, z);
  return g;
}

export function cypress(x, z) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.5, 7), std(0x5a3b24), 0, 0.75, 0));
  g.add(mesh(new THREE.ConeGeometry(0.85, 4.2, 9), std(0x1f5a38, { roughness: 0.75 }), 0, 3.1, 0));
  g.add(mesh(new THREE.ConeGeometry(0.55, 2.2, 8), std(0x276b42, { roughness: 0.72 }), 0, 4.6, 0));
  g.position.set(x, 0, z);
  return g;
}

export function lamp(x, z) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.4, 8), std(0x2a3038, { metalness: 0.6 }), 0, 2.2, 0));
  g.add(mesh(new THREE.SphereGeometry(0.2, 10, 10), std(0xfff1c2, { emissive: 0xffe08a, emissiveIntensity: 2.2 }), 0, 4.5, 0));
  g.position.set(x, 0, z);
  return g;
}

export function cloudPuff(x, y, z, s) {
  const g = new THREE.Group();
  const m = std(0xfff6ea, { roughness: 1, transparent: true, opacity: 0.84 });
  [[0, 0, 0, 1], [0.9, 0.12, 0.15, 0.72], [-0.8, 0.06, -0.12, 0.68], [0.15, 0.4, -0.28, 0.58]].forEach(([dx, dy, dz, sc]) => {
    const p = mesh(new THREE.SphereGeometry(1.15 * sc, 10, 8), m, dx, dy, dz);
    p.castShadow = false;
    g.add(p);
  });
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  return g;
}

const GLYPH = {
  C: [[[0.18, 0], [0.92, 0], [0.92, 0.2], [0.38, 0.2], [0.38, 0.8], [0.92, 0.8], [0.92, 1], [0.18, 1], [0.02, 0.82], [0.02, 0.18]]],
  O: {
    outer: [[0.16, 0], [0.84, 0], [1, 0.18], [1, 0.82], [0.84, 1], [0.16, 1], [0, 0.82], [0, 0.18]],
    hole: [[0.28, 0.22], [0.28, 0.78], [0.72, 0.78], [0.72, 0.22]],
  },
  L: [[[0.08, 0], [0.92, 0], [0.92, 0.2], [0.34, 0.2], [0.34, 1], [0.08, 1]]],
  I: [[[0.18, 0], [0.82, 0], [0.82, 0.16], [0.62, 0.16], [0.62, 0.84], [0.82, 0.84], [0.82, 1], [0.18, 1], [0.18, 0.84], [0.38, 0.84], [0.38, 0.16], [0.18, 0.16]]],
  N: [[[0.06, 0], [0.3, 0], [0.3, 0.62], [0.7, 0], [0.94, 0], [0.94, 1], [0.7, 1], [0.7, 0.38], [0.3, 1], [0.06, 1]]],
  E: [[[0.08, 0], [0.92, 0], [0.92, 0.18], [0.34, 0.18], [0.34, 0.4], [0.8, 0.4], [0.8, 0.58], [0.34, 0.58], [0.34, 0.82], [0.92, 0.82], [0.92, 1], [0.08, 1]]],
};

function pathShape(points, scaleX, scaleY) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => {
    if (i === 0) s.moveTo(x * scaleX, y * scaleY);
    else s.lineTo(x * scaleX, y * scaleY);
  });
  s.closePath();
  return s;
}

export function letterGeometry(ch, scaleX, scaleY, depth) {
  const spec = GLYPH[ch];
  if (!spec) return null;
  let shape;
  if (spec.outer) {
    shape = pathShape(spec.outer, scaleX, scaleY);
    const hole = new THREE.Path();
    spec.hole.forEach(([x, y], i) => {
      if (i === 0) hole.moveTo(x * scaleX, y * scaleY);
      else hole.lineTo(x * scaleX, y * scaleY);
    });
    hole.closePath();
    shape.holes.push(hole);
  } else {
    shape = pathShape(spec[0], scaleX, scaleY);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(-scaleX / 2, 0, -depth / 2);
  return geo;
}
