import * as THREE from "three";
import {
  buildCar as makeCar,
  buildPlane as makePlane,
  buildStarship as makeStarship,
  cloudPuff,
  cypress,
  earthMaps,
  lamp,
  letterGeometry,
  makeSign,
  marsTexture as makeMarsTexture,
  palm,
  std,
  terrainTexture,
  waterTexture,
} from "./models.js";

const FONT = {
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

const ZONES = {
  lsu: { x: -46, z: -18, r: 11, panel: "lsu", title: "LSU / BATON ROUGE", arrive: { x: -40, z: -4 }, look: { x: -46, z: -20 } },
  nola: { x: 48, z: -8, r: 12, panel: "nola", title: "NEW ORLEANS", arrive: { x: 40, z: 4 }, look: { x: 48, z: -10 } },
  projects: { x: -42, z: 36, r: 12, panel: "projects", title: "PROJECTS HANGAR", arrive: { x: -42, z: 54 }, look: { x: -42, z: 34 } },
  certs: { x: 44, z: 34, r: 11, panel: "certs", title: "CERTIFICATIONS VAULT", arrive: { x: 44, z: 50 }, look: { x: 44, z: 30 } },
  starbase: { x: 26, z: -100, r: 14, panel: "starbase", title: "STARBASE", arrive: { x: 26, z: -82 }, look: { x: 26, z: -100 } },
  runway: { x: -18, z: 62, r: 10, panel: "runway", title: "BATON ROUGE RUNWAY", arrive: { x: -18, z: 48 }, look: { x: -18, z: 62 } },
  contact: { x: 22, z: 58, r: 10, panel: "contact", title: "COMMS TOWER", arrive: { x: 22, z: 58 }, look: { x: 22, z: 44 } },
  about: { x: -46, z: -18, r: 11, panel: "about", title: "ABOUT COLIN", arrive: { x: -40, z: -4 }, look: { x: -46, z: -20 } },
};

function mat(color, opts = {}) {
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

function box(w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(rt, rb, h, material, x, y, z, segs = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createWorld(canvas, hooks) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const envCanvas = document.createElement("canvas");
  envCanvas.width = 512;
  envCanvas.height = 256;
  const envCtx = envCanvas.getContext("2d");
  const envGrad = envCtx.createLinearGradient(0, 0, 0, 256);
  envGrad.addColorStop(0, "#9ec8f2");
  envGrad.addColorStop(0.42, "#f3c48a");
  envGrad.addColorStop(1, "#5d6d4c");
  envCtx.fillStyle = envGrad;
  envCtx.fillRect(0, 0, 512, 256);
  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromEquirectangular(envTex).texture;
  const spaceCanvas = document.createElement("canvas");
  spaceCanvas.width = 256;
  spaceCanvas.height = 128;
  const spaceCtx = spaceCanvas.getContext("2d");
  const spaceGrad = spaceCtx.createLinearGradient(0, 0, 0, 128);
  spaceGrad.addColorStop(0, "#d7e6f5");
  spaceGrad.addColorStop(0.5, "#6f87a4");
  spaceGrad.addColorStop(1, "#121820");
  spaceCtx.fillStyle = spaceGrad;
  spaceCtx.fillRect(0, 0, 256, 128);
  const spaceTex = new THREE.CanvasTexture(spaceCanvas);
  spaceTex.mapping = THREE.EquirectangularReflectionMapping;
  spaceTex.colorSpace = THREE.SRGBColorSpace;
  const spaceEnv = pmrem.fromEquirectangular(spaceTex).texture;
  pmrem.dispose();

  const scene = new THREE.Scene();
  scene.environment = envMap;
  scene.background = new THREE.Color(0xf0b27a);
  scene.fog = new THREE.Fog(0xe8a56a, 150, 360);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 800);
  const clock = new THREE.Clock();

  const hemi = new THREE.HemisphereLight(0xffe6c4, 0x6d87a8, 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd2a0, 2.15);
  sun.position.set(-40, 70, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 220;
  sun.shadow.camera.left = -90;
  sun.shadow.camera.right = 90;
  sun.shadow.camera.top = 90;
  sun.shadow.camera.bottom = -90;
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0xfff1dd, 0.28));
  const spaceFill = new THREE.HemisphereLight(0xdde8ff, 0x1a2030, 0);
  scene.add(spaceFill);

  const groundRoot = new THREE.Group();
  const spaceRoot = new THREE.Group();
  spaceRoot.visible = false;
  scene.add(groundRoot, spaceRoot);

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(320, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {},
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "varying vec3 vP; void main(){ float h = clamp(vP.y / 320.0, 0.0, 1.0); vec3 top = vec3(0.45,0.62,0.86); vec3 mid = vec3(0.98,0.72,0.46); vec3 bot = vec3(0.96,0.55,0.38); vec3 col = mix(bot, mid, smoothstep(0.0, 0.28, h)); col = mix(col, top, smoothstep(0.28, 0.85, h)); gl_FragColor = vec4(col, 1.0); }",
    })
  );
  scene.add(skyDome);

  const land = new THREE.Mesh(
    new THREE.CircleGeometry(118, 72),
    new THREE.MeshStandardMaterial({ map: terrainTexture(), roughness: 0.92, metalness: 0.02 })
  );
  land.rotation.x = -Math.PI / 2;
  land.receiveShadow = true;
  groundRoot.add(land);

  const waterMap = waterTexture();
  const gulf = new THREE.Mesh(
    new THREE.CircleGeometry(210, 72),
    new THREE.MeshStandardMaterial({
      map: waterMap,
      roughness: 0.16,
      metalness: 0.42,
      emissive: 0x123848,
      emissiveIntensity: 0.12,
    })
  );
  gulf.rotation.x = -Math.PI / 2;
  gulf.position.y = -0.08;
  groundRoot.add(gulf);
  const foam = new THREE.Mesh(
    new THREE.RingGeometry(114, 120, 72),
    std(0xe8f6fb, { transparent: true, opacity: 0.45, roughness: 0.4 })
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = 0.02;
  groundRoot.add(foam);

  const roadMat = mat(0x2c3138, { roughness: 0.82 });
  const curbMat = mat(0xd9d3c7, { roughness: 0.7 });
  function road(x, z, w, d) {
    const m = box(w, 0.08, d, roadMat, x, 0.04, z);
    m.castShadow = false;
    groundRoot.add(m);
    const vertical = d >= w;
    if (vertical) {
      groundRoot.add(box(0.28, 0.12, d, curbMat, x - w / 2 - 0.1, 0.06, z));
      groundRoot.add(box(0.28, 0.12, d, curbMat, x + w / 2 + 0.1, 0.06, z));
      for (let i = -Math.floor(d / 6); i <= Math.floor(d / 6); i++) {
        groundRoot.add(box(0.18, 0.03, 2.2, mat(0xf2f0ea, { emissive: 0xffffff, emissiveIntensity: 0.15 }), x, 0.1, z + i * 6));
      }
      groundRoot.add(box(0.12, 0.03, d * 0.92, mat(0xe0b84a, { emissive: 0x8a6a10, emissiveIntensity: 0.2 }), x - 0.35, 0.1, z));
      groundRoot.add(box(0.12, 0.03, d * 0.92, mat(0xe0b84a, { emissive: 0x8a6a10, emissiveIntensity: 0.2 }), x + 0.35, 0.1, z));
      for (let i = -Math.floor(d / 16); i <= Math.floor(d / 16); i++) {
        const arrow = box(0.7, 0.03, 1.4, mat(0xf4f1e8, { emissive: 0xffffff, emissiveIntensity: 0.12 }), x + 1.6, 0.1, z + i * 16);
        groundRoot.add(arrow);
      }
    } else {
      groundRoot.add(box(w, 0.12, 0.28, curbMat, x, 0.06, z - d / 2 - 0.1));
      groundRoot.add(box(w, 0.12, 0.28, curbMat, x, 0.06, z + d / 2 + 0.1));
      for (let i = -Math.floor(w / 6); i <= Math.floor(w / 6); i++) {
        groundRoot.add(box(2.2, 0.03, 0.18, mat(0xf2f0ea, { emissive: 0xffffff, emissiveIntensity: 0.15 }), x + i * 6, 0.1, z));
      }
    }
  }
  road(0, 30, 8, 88);
  road(0, 0, 130, 8);
  road(-30, 20, 8, 70);
  road(30, 18, 8, 70);

  const plaza = box(28, 0.1, 16, mat(0x2a3140, { roughness: 0.7, metalness: 0.15 }), 0, 0.05, -22);
  plaza.receiveShadow = true;
  groundRoot.add(plaza);
  for (let i = -3; i <= 3; i++) {
    groundRoot.add(box(0.35, 0.03, 14, mat(0xf4f1e8, { emissive: 0xffffff, emissiveIntensity: 0.12 }), i * 3.4, 0.12, -22));
  }

  const pads = {};
  function glowPad(id, color) {
    const z = ZONES[id];
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(z.r * 0.55, 0.18, 10, 40),
      mat(color, { emissive: color, emissiveIntensity: 1.4, roughness: 0.3, metalness: 0.4 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(z.r * 0.5, 28),
      mat(color, { emissive: color, emissiveIntensity: 0.35, transparent: true, opacity: 0.35 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.06;
    g.add(ring, disc);
    g.position.set(z.x, 0, z.z);
    groundRoot.add(g);
    pads[id] = g;
  }

  function buildLetters() {
    const group = new THREE.Group();
    const letters = [];
    const word = "COLIN LEE";
    const cell = 0.42;
    const depth = 0.62;
    const ivory = new THREE.MeshPhysicalMaterial({
      color: 0xf7f1e4,
      metalness: 0.28,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    });
    const gold = new THREE.MeshPhysicalMaterial({
      color: 0xd4af67,
      metalness: 0.86,
      roughness: 0.2,
      clearcoat: 0.7,
    });
    let cursor = 0;
    const widths = [];
    for (const ch of word) widths.push(ch === " " ? 3 : 5);
    const total = widths.reduce((a, b) => a + b, 0) + (word.length - 1);
    cursor = -((total * cell) / 2);
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const glyph = FONT[ch];
      const letter = {
        ch,
        home: new THREE.Vector3(),
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        ang: new THREE.Vector3(),
        mesh: new THREE.Group(),
        asleep: true,
        w: (ch === " " ? 3 : 5) * cell,
        h: 7 * cell,
      };
      if (ch !== " ") {
        const geo = letterGeometry(ch, letter.w * 0.92, 2.7, depth);
        const face = new THREE.Mesh(geo, ivory);
        face.scale.set(0.94, 0.94, 1);
        face.castShadow = true;
        face.receiveShadow = true;
        const rim = new THREE.Mesh(geo.clone(), gold);
        rim.scale.set(1.06, 1.06, 0.78);
        rim.position.z = -0.06;
        rim.castShadow = true;
        letter.mesh.add(rim, face);
      }
      const x = cursor + letter.w / 2;
      letter.home.set(x, 0.18, -22);
      letter.pos.copy(letter.home);
      letter.mesh.position.copy(letter.pos);
      group.add(letter.mesh);
      letters.push(letter);
      cursor += letter.w + cell;
    }
    groundRoot.add(group);
    return letters;
  }

  function cone(x, z) {
    const g = new THREE.Group();
    g.add(cyl(0.05, 0.55, 1.3, mat(0xff7a2f, { emissive: 0x662200, emissiveIntensity: 0.3 }), 0, 0.65, 0, 10));
    g.add(box(1.1, 0.12, 1.1, mat(0x22262c), 0, 0.06, 0));
    g.position.set(x, 0, z);
    g.userData.prop = true;
    groundRoot.add(g);
    return g;
  }

  function barrier(x, z, rot) {
    const m = box(3.4, 0.9, 0.28, mat(0xf2f2f2, { emissive: 0x331111, emissiveIntensity: 0.1 }), x, 0.55, z);
    m.rotation.y = rot;
    groundRoot.add(m);
    const stripe = box(3.4, 0.18, 0.3, mat(0xff5533, { emissive: 0xff3311, emissiveIntensity: 0.4 }), x, 0.7, z);
    stripe.rotation.y = rot;
    groundRoot.add(stripe);
  }

  function buildLandmarks() {
    const steel = mat(0xcfd5dc, { metalness: 0.82, roughness: 0.28 });
    const brick = mat(0x8a5a3a, { roughness: 0.78 });
    const lsu = mat(0x461d7c, { roughness: 0.5, emissive: 0x2a1048, emissiveIntensity: 0.2 });
    const gold = mat(0xd4af67, { metalness: 0.6, roughness: 0.3 });

    const tower = new THREE.Group();
    tower.add(box(5.2, 18, 5.2, brick, 0, 9, 0));
    tower.add(box(6.2, 1.1, 6.2, gold, 0, 18.4, 0));
    const clock = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), mat(0xf4efe4, { emissive: 0xfff4d2, emissiveIntensity: 0.4 }));
    clock.position.set(0, 14.2, 2.65);
    tower.add(clock);
    tower.add(box(1.4, 2.6, 0.2, mat(0x2a2118), 0, 2.2, 2.7));
    tower.add(box(1.1, 2.2, 0.18, mat(0x1a140e), -1.5, 5.4, 2.65));
    tower.add(box(1.1, 2.2, 0.18, mat(0x1a140e), 1.5, 5.4, 2.65));
    tower.add(box(1.1, 2.2, 0.18, mat(0x1a140e), 0, 8.4, 2.65));
    tower.add(cyl(1.8, 2.1, 3.4, brick, 0, 20.6, 0, 12));
    tower.add(cyl(0.18, 0.22, 3.4, gold, 0, 23.8, 0, 8));
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 8), mat(0x461d7c, { emissive: 0xd4af67, emissiveIntensity: 0.8 }));
    spire.position.set(0, 26.4, 0);
    tower.add(spire);
    tower.position.set(ZONES.lsu.x, 0, ZONES.lsu.z - 8);
    groundRoot.add(tower);

    const stadium = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.TorusGeometry(10, 2.1, 12, 32), lsu);
    bowl.rotation.x = Math.PI / 2;
    bowl.position.y = 2.2;
    bowl.castShadow = true;
    stadium.add(bowl);
    const field = new THREE.Mesh(new THREE.CircleGeometry(7.2, 24), mat(0x2f7a3a, { roughness: 0.8 }));
    field.rotation.x = -Math.PI / 2;
    field.position.y = 0.2;
    stadium.add(field);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      stadium.add(cyl(0.14, 0.18, 12, steel, Math.cos(a) * 12.2, 6, Math.sin(a) * 12.2, 8));
      const flood = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.5, 0.4),
        mat(0xfff4cc, { emissive: 0xffe7a0, emissiveIntensity: 2.4 })
      );
      flood.position.set(Math.cos(a) * 12.2, 12.2, Math.sin(a) * 12.2);
      stadium.add(flood);
    }
    stadium.position.set(ZONES.lsu.x + 2, 0, ZONES.lsu.z + 10);
    groundRoot.add(stadium);

    const bridge = new THREE.Group();
    const river = box(40, 0.2, 18, mat(0x2b6f88, { metalness: 0.4, roughness: 0.2 }), 0, 0.05, 0);
    river.castShadow = false;
    bridge.add(river);
    [-10, 10].forEach((x) => {
      bridge.add(box(1.1, 14, 1.1, steel, x, 7, -2.2));
      bridge.add(box(1.1, 14, 1.1, steel, x, 7, 2.2));
      bridge.add(box(1.1, 0.4, 5.2, steel, x, 13.6, 0));
    });
    bridge.add(box(32, 0.45, 3.6, mat(0x8b9098, { metalness: 0.45 }), 0, 7.4, 0));
    for (let i = -8; i <= 8; i++) {
      const cable = box(0.07, 6.2, 0.07, steel, i * 1.7, 10.4, 1.5);
      cable.rotation.z = i * 0.035;
      bridge.add(cable);
      const truss = box(0.08, 0.08, 3.4, steel, i * 1.7, 8.4, 0);
      bridge.add(truss);
    }
    bridge.position.set(ZONES.nola.x, 0, ZONES.nola.z - 8);
    groundRoot.add(bridge);

    const hangar = new THREE.Group();
    hangar.add(box(22, 8.4, 14, mat(0x3e4a58, { metalness: 0.45, roughness: 0.32 }), 0, 4.2, -4));
    hangar.add(box(23, 0.4, 15, mat(0x2a3340, { metalness: 0.5, roughness: 0.3 }), 0, 8.5, -4));
    hangar.add(box(18, 5.4, 0.18, mat(0x8fe7ff, { emissive: 0x3aa0c8, emissiveIntensity: 0.85, transparent: true, opacity: 0.62 }), 0, 3.5, 3.1));
    hangar.add(box(16, 0.22, 7, mat(0x7ee0ff, { emissive: 0x3aa0c8, emissiveIntensity: 0.9 }), 0, 0.18, 8));
    hangar.position.set(ZONES.projects.x, 0, ZONES.projects.z - 4);
    groundRoot.add(hangar);

    const vault = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      vault.add(box(2.2, 7 + i * 0.4, 1.2, steel, (i - 1.5) * 3.2, 3.6, 0));
      const badge = new THREE.Mesh(
        new THREE.CircleGeometry(0.55, 16),
        mat(0x7ee0ff, { emissive: 0x49c6ef, emissiveIntensity: 1.3 })
      );
      badge.position.set((i - 1.5) * 3.2, 5.2, 0.62);
      vault.add(badge);
    }
    vault.position.set(ZONES.certs.x, 0, ZONES.certs.z - 6);
    groundRoot.add(vault);

    const starbase = new THREE.Group();
    starbase.add(cyl(7.8, 8.6, 1.3, mat(0x6b717a, { metalness: 0.55 }), 0, 0.65, 0, 28));
    const stainless = new THREE.MeshPhysicalMaterial({ color: 0xd9dee4, metalness: 0.92, roughness: 0.2, clearcoat: 0.4 });
    const booster = cyl(1.75, 1.75, 16, stainless, 0, 9.4, 0, 24);
    const shipBody = cyl(1.58, 1.58, 11, stainless, 0, 22.8, 0, 24);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.58, 4.4, 24), stainless);
    nose.position.set(0, 30.5, 0);
    nose.castShadow = true;
    starbase.add(booster, shipBody, nose);
    starbase.add(box(0.12, 2.4, 1.8, stainless, 1.85, 25.2, 0));
    starbase.add(box(0.12, 2.4, 1.8, stainless, -1.85, 25.2, 0));
    starbase.add(box(0.12, 3.1, 2.3, stainless, 1.95, 18.4, 0));
    starbase.add(box(0.12, 3.1, 2.3, stainless, -1.95, 18.4, 0));
    const mech = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      mech.add(box(0.28, 36, 0.28, steel, Math.cos(a) * 1.3, 18, Math.sin(a) * 1.3));
    }
    for (let y = 2; y < 36; y += 3) {
      mech.add(box(2.8, 0.12, 0.12, steel, 0, y, 1.3));
      mech.add(box(2.8, 0.12, 0.12, steel, 0, y, -1.3));
      mech.add(box(0.12, 0.12, 2.8, steel, 1.3, y, 0));
      mech.add(box(0.12, 0.12, 2.8, steel, -1.3, y, 0));
    }
    mech.position.set(-7.2, 0, 0);
    starbase.add(mech);
    starbase.add(box(7.2, 0.55, 0.7, steel, -3.4, 24.2, 1.1));
    starbase.add(box(7.2, 0.55, 0.7, steel, -3.4, 21.4, -1.1));
    starbase.position.set(ZONES.starbase.x, 0, ZONES.starbase.z);
    starbase.userData.stack = true;
    groundRoot.add(starbase);

    const runway = box(12, 0.1, 40, mat(0x2a2e34, { roughness: 0.85 }), ZONES.runway.x, 0.06, ZONES.runway.z);
    runway.castShadow = false;
    groundRoot.add(runway);
    for (let i = -5; i <= 5; i++) {
      groundRoot.add(box(0.45, 0.04, 1.8, mat(0xf4f1e8, { emissive: 0xffffff, emissiveIntensity: 0.35 }), ZONES.runway.x, 0.12, ZONES.runway.z + i * 3.2));
    }
    for (let i = -4; i <= 4; i++) {
      groundRoot.add(box(0.25, 0.2, 0.25, mat(0xfff4cc, { emissive: 0xffe08a, emissiveIntensity: 1.6 }), ZONES.runway.x - 6.2, 0.2, ZONES.runway.z + i * 4));
      groundRoot.add(box(0.25, 0.2, 0.25, mat(0xfff4cc, { emissive: 0xffe08a, emissiveIntensity: 1.6 }), ZONES.runway.x + 6.2, 0.2, ZONES.runway.z + i * 4));
    }

    const comms = new THREE.Group();
    comms.add(cyl(0.28, 0.42, 16, steel, 0, 8, 0, 10));
    const dish = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12, 0, Math.PI), steel);
    dish.rotation.x = Math.PI / 2.4;
    dish.position.set(0, 15.6, 0.4);
    comms.add(dish);
    comms.position.set(ZONES.contact.x, 0, ZONES.contact.z - 16);
    groundRoot.add(comms);

    glowPad("lsu", 0xd4af67);
    glowPad("nola", 0x7ee0ff);
    glowPad("projects", 0x9dffb0);
    glowPad("certs", 0xc9a6ff);
    glowPad("starbase", 0xffb15a);
    glowPad("runway", 0xffffff);
    glowPad("contact", 0x7ee0ff);

    cone(-6, -8);
    cone(6, -8);
    cone(-10, -11);
    cone(10, -11);
    barrier(-14, -4, 0.2);
    barrier(14, -4, -0.2);

    [[-18, -28], [18, -30], [-24, 8], [26, 10], [-55, 20], [58, 16], [-8, 44], [12, 48]].forEach(([x, z], i) => {
      groundRoot.add(i % 2 ? palm(x, z) : cypress(x, z));
    });
    [[-6, 18], [6, 18], [-6, -8], [6, -8], [-36, 0], [36, 0], [0, 40]].forEach(([x, z]) => groundRoot.add(lamp(x, z)));
    const signs = [
      ["LSU", ZONES.lsu.x + 8, ZONES.lsu.z + 2],
      ["NEW ORLEANS", ZONES.nola.x - 8, ZONES.nola.z + 4],
      ["PROJECTS", ZONES.projects.x + 10, ZONES.projects.z + 8],
      ["CERTS", ZONES.certs.x - 10, ZONES.certs.z + 8],
      ["STARBASE", ZONES.starbase.x - 12, ZONES.starbase.z + 12],
      ["RUNWAY", ZONES.runway.x + 10, ZONES.runway.z - 8],
      ["COMMS", ZONES.contact.x + 8, ZONES.contact.z + 2],
    ];
    signs.forEach(([label, x, z]) => {
      const s = makeSign(label);
      s.position.set(x, 0, z);
      groundRoot.add(s);
    });
    for (let i = 0; i < 10; i++) {
      groundRoot.add(cloudPuff(-70 + i * 16, 28 + (i % 3) * 3, -40 + (i % 4) * 18, 2.2 + (i % 3) * 0.4));
    }
  }

  function buildCar() { return makeCar(); }
  function buildPlane() { return makePlane(); }
  function buildStarship() { return makeStarship(); }

  const maps = earthMaps();
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(18, 64, 40),
    new THREE.MeshStandardMaterial({
      map: maps.dayTex,
      emissiveMap: maps.nightTex,
      emissive: 0xffe0a0,
      emissiveIntensity: 0.55,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(18.35, 48, 32),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      alphaMap: maps.cloudTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      roughness: 1,
    })
  );
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(18.7, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); gl_FragColor = vec4(0.45,0.72,1.0,f); }",
    })
  );
  earth.position.set(0, 0, 0);
  atmosphere.position.copy(earth.position);
  clouds.position.copy(earth.position);
  spaceRoot.add(earth, clouds, atmosphere);

  const mars = new THREE.Mesh(
    new THREE.SphereGeometry(9, 48, 32),
    new THREE.MeshStandardMaterial({ map: makeMarsTexture(), roughness: 0.88 })
  );
  mars.rotation.x = 0.35;
  mars.position.set(120, 8, -40);
  const marsAir = new THREE.Mesh(
    new THREE.SphereGeometry(9.45, 32, 24),
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(0.95,0.55,0.32,f * 0.85); }",
    })
  );
  marsAir.position.copy(mars.position);
  marsAir.rotation.x = 0.35;
  spaceRoot.add(mars, marsAir);

  const starlink = new THREE.Group();
  const satBody = new THREE.MeshPhysicalMaterial({ color: 0xdfe7ef, metalness: 0.85, roughness: 0.22 });
  const panel = std(0x1c4f8a, { emissive: 0x3aa0ff, emissiveIntensity: 0.8, metalness: 0.4, roughness: 0.3 });
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(24, 0.04, 8, 80),
    std(0x7ee0ff, { emissive: 0x49c6ef, emissiveIntensity: 0.7, transparent: true, opacity: 0.45 })
  );
  orbitRing.rotation.x = Math.PI / 2;
  starlink.add(orbitRing);
  const orbitRingB = orbitRing.clone();
  orbitRingB.rotation.x = Math.PI / 2.4;
  orbitRingB.rotation.z = 0.4;
  starlink.add(orbitRingB);
  const sats = [];
  for (let i = 0; i < 36; i++) {
    const sat = new THREE.Group();
    sat.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.35), satBody));
    sat.add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.42), panel));
    const a = (i / 36) * Math.PI * 2;
    sat.position.set(Math.cos(a) * 24, Math.sin(a * 2) * 1.2, Math.sin(a) * 24);
    sat.lookAt(0, 0, 0);
    starlink.add(sat);
    sats.push(sat);
  }
  const linkMat = new THREE.LineBasicMaterial({ color: 0x7ee0ff, transparent: true, opacity: 0.35 });
  for (let i = 0; i < sats.length; i++) {
    const a = sats[i].position;
    const b = sats[(i + 1) % sats.length].position;
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    starlink.add(new THREE.Line(geo, linkMat));
  }
  spaceRoot.add(starlink);

    const galaxyCount = 4200;
  const galaxyPos = new Float32Array(galaxyCount * 3);
  for (let i = 0; i < galaxyCount; i++) {
    const arm = i % 3;
    const t = (i / galaxyCount) * 10;
    const r = 8 + t * 6;
    const a = t * 1.7 + arm * 2.1;
    galaxyPos[i * 3] = Math.cos(a) * r - 20;
    galaxyPos[i * 3 + 1] = (Math.random() - 0.5) * 8;
    galaxyPos[i * 3 + 2] = Math.sin(a) * r - 118;
  }
  const galaxyGeo = new THREE.BufferGeometry();
  galaxyGeo.setAttribute("position", new THREE.BufferAttribute(galaxyPos, 3));
  const sparkTexCanvas = document.createElement("canvas");
  sparkTexCanvas.width = 64;
  sparkTexCanvas.height = 64;
  const sg = sparkTexCanvas.getContext("2d");
  const grd = sg.createRadialGradient(32, 32, 2, 32, 32, 30);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  sg.fillStyle = grd;
  sg.fillRect(0, 0, 64, 64);
  const starSprite = new THREE.CanvasTexture(sparkTexCanvas);
  const galaxy = new THREE.Points(
    galaxyGeo,
    new THREE.PointsMaterial({ color: 0xe6d7ff, size: 1.6, map: starSprite, transparent: true, opacity: 0.95, depthWrite: false })
  );
  spaceRoot.add(galaxy);

  const starsGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(1800 * 3);
  for (let i = 0; i < 1800; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 500;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 500;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 500;
  }
  starsGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  spaceRoot.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, map: starSprite, transparent: true, depthWrite: false })));

  const letters = buildLetters();
  buildLandmarks();
  const car = buildCar();
  const plane = buildPlane();
  const ship = buildStarship();
  groundRoot.add(car, plane);
  spaceRoot.add(ship);

  const liveCraft = buildPlane();
  liveCraft.scale.setScalar(0.7);
  liveCraft.visible = false;
  groundRoot.add(liveCraft);

  const sparkCount = 180;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparks = [];
  for (let i = 0; i < sparkCount; i++) sparks.push({ life: 0, vel: new THREE.Vector3() });
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparkPts = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xffd27a, size: 0.28 }));
  scene.add(sparkPts);

  const vapor = [];
  for (let i = 0; i < 40; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 8, 8),
      mat(0xe8f4ff, { transparent: true, opacity: 0.28, roughness: 1 })
    );
    p.position.set(ZONES.starbase.x + (Math.random() - 0.5) * 6, 2 + Math.random() * 8, ZONES.starbase.z + (Math.random() - 0.5) * 6);
    groundRoot.add(p);
    vapor.push(p);
  }

  const trails = [];
  const trailMat = mat(0xffffff, { transparent: true, opacity: 0.45, emissive: 0xaadfff, emissiveIntensity: 0.4 });

  const state = {
    mode: "car",
    spaceDest: "earth",
    launching: 0,
    riding: false,
    snapCam: true,
    showcase: null,
    showcaseHold: false,
    car: { x: 0, z: 4, yaw: Math.PI, speed: 0 },
    plane: { x: 0, y: 18, z: 20, yaw: 0, pitch: 0, roll: 0, speed: 28 },
    ship: { x: 0, y: 28, z: 36, yaw: 0, pitch: 0, speed: 18 },
    keys: {},
    joy: { x: 0, y: 0 },
    boost: false,
    prompt: null,
    auto: null,
    flight: null,
    smashed: false,
  };

  const camPos = new THREE.Vector3(0, 8, 16);
  const camLook = new THREE.Vector3();

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.fov = camera.aspect < 0.8 ? 68 : 55;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  function emitSparks(x, y, z, n, colorBoost) {
    for (let i = 0; i < n; i++) {
      const s = sparks.find((p) => p.life <= 0);
      if (!s) break;
      s.life = 0.35 + Math.random() * 0.3;
      s.x = x;
      s.y = y;
      s.z = z;
      s.vel.set((Math.random() - 0.5) * 8, Math.random() * 5, (Math.random() - 0.5) * 8);
      if (colorBoost) sparkPts.material.color.set(0xffe08a);
    }
  }

  function hitLetters(px, pz, speed) {
    if (Math.abs(speed) < 2.2) return;
    let smashed = false;
    letters.forEach((letter) => {
      if (letter.ch === " ") return;
      const dx = letter.pos.x - px;
      const dz = letter.pos.z - pz;
      if (dx * dx + dz * dz < 10) {
        letter.asleep = false;
        letter.vel.x += dx * 1.8 + (Math.random() - 0.5) * 4;
        letter.vel.z += dz * 1.8 + speed * 0.15;
        letter.vel.y += 4 + Math.random() * 3;
        letter.ang.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
        smashed = true;
      }
    });
    if (smashed) {
      state.smashed = true;
      emitSparks(px, 0.6, pz, 18, true);
      hooks.onSmash && hooks.onSmash();
    }
  }

  function smashLetters() {
    letters.forEach((letter) => {
      if (letter.ch === " ") return;
      letter.asleep = false;
      letter.vel.set((Math.random() - 0.5) * 10, 6 + Math.random() * 4, (Math.random() - 0.5) * 10);
      letter.ang.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    });
    state.smashed = true;
  }

  function resetLetters() {
    letters.forEach((letter) => {
      letter.pos.copy(letter.home);
      letter.vel.set(0, 0, 0);
      letter.ang.set(0, 0, 0);
      letter.rot.set(0, 0, 0);
      letter.asleep = true;
      letter.mesh.position.copy(letter.pos);
      letter.mesh.rotation.set(0, 0, 0);
    });
    state.smashed = false;
  }

  function updateLetters(dt) {
    letters.forEach((letter) => {
      if (letter.asleep) return;
      letter.vel.y -= 22 * dt;
      letter.pos.addScaledVector(letter.vel, dt);
      letter.rot.x += letter.ang.x * dt;
      letter.rot.y += letter.ang.y * dt;
      letter.rot.z += letter.ang.z * dt;
      if (letter.pos.y < 0.15) {
        letter.pos.y = 0.15;
        letter.vel.y *= -0.38;
        letter.vel.x *= 0.72;
        letter.vel.z *= 0.72;
        letter.ang.multiplyScalar(0.7);
        if (letter.vel.length() < 0.45 && Math.abs(letter.vel.y) < 0.6) {
          letter.vel.set(0, 0, 0);
          letter.ang.set(0, 0, 0);
          letter.asleep = true;
        }
      }
      letter.mesh.position.copy(letter.pos);
      letter.mesh.rotation.copy(letter.rot);
    });
  }

  function nearestZone(x, z) {
    let best = null;
    let bestD = 1e9;
    Object.keys(ZONES).forEach((id) => {
      if (id === "about") return;
      const zn = ZONES[id];
      const d = Math.hypot(x - zn.x, z - zn.z);
      if (d < zn.r && d < bestD) {
        best = id;
        bestD = d;
      }
    });
    return best;
  }

  function setMode(mode, instant) {
    if (mode === "starship" && state.mode !== "starship" && !instant) {
      startLaunch();
      return;
    }
    state.mode = mode;
    state.launching = 0;
    groundRoot.visible = mode !== "starship";
    spaceRoot.visible = mode === "starship";
    car.visible = mode === "car";
    plane.visible = mode === "airplane";
    ship.visible = mode === "starship";
    state.snapCam = true;
    scene.background = new THREE.Color(mode === "starship" ? 0x05070d : 0xf0b27a);
    scene.fog = mode === "starship" ? new THREE.Fog(0x05070d, 80, 320) : new THREE.Fog(0xe8a56a, 150, 360);
    skyDome.visible = mode !== "starship";
    spaceFill.intensity = mode === "starship" ? 1.15 : 0;
    scene.environment = mode === "starship" ? spaceEnv : envMap;
    if (mode === "airplane") {
      state.plane.x = state.car.x;
      state.plane.z = state.car.z;
      state.plane.y = 16;
      state.plane.yaw = state.car.yaw;
    }
    if (mode === "car") {
      state.car.x = THREE.MathUtils.clamp(state.plane.x, -90, 90);
      state.car.z = THREE.MathUtils.clamp(state.plane.z, -90, 90);
    }
    if (mode === "starship") {
      state.ship.x = 0;
      state.ship.y = 28;
      state.ship.z = 36;
      spaceJump("earth");
    }
    hooks.onMode && hooks.onMode(mode);
  }

  function startLaunch() {
    state.launching = 0.001;
    state.mode = "launch";
    car.visible = false;
    plane.visible = false;
    hooks.onMode && hooks.onMode("launch");
  }

  function spaceJump(dest) {
    state.riding = dest === "ride";
    state.spaceDest = dest === "ride" ? "starlink" : dest;
    if (dest === "map") {
      setMode("car", true);
      return;
    }
    if (dest === "earth") state.ship = { x: 16, y: 4, z: 30, yaw: Math.PI, pitch: 0, speed: 16 };
    if (dest === "starlink" || dest === "ride") state.ship = { x: 18, y: 3, z: 28, yaw: Math.PI, pitch: 0, speed: 14 };
    if (dest === "mars") state.ship = { x: 136, y: 8, z: -24, yaw: Math.PI, pitch: 0, speed: 12 };
    if (dest === "galaxy") state.ship = { x: -8, y: 4, z: -92, yaw: Math.PI, pitch: 0, speed: 18 };
    state.snapCam = true;
  }

  function autopilot(id) {
    const zn = ZONES[id] || ZONES.about;
    state.showcaseHold = false;
    state.showcase = null;
    if (state.mode === "starship") setMode("car", true);
    if (state.mode === "airplane") {
      state.auto = { type: "fly", x: zn.arrive.x, z: zn.arrive.z, panel: zn.panel, title: zn.title, look: zn.look };
    } else {
      if (state.mode !== "car") setMode("car", true);
      state.auto = { type: "drive", x: zn.arrive.x, z: zn.arrive.z, panel: zn.panel, title: zn.title, look: zn.look };
    }
  }

  function inputAxes() {
    const k = state.keys;
    let x = state.joy.x;
    let y = state.joy.y;
    if (k.KeyA || k.ArrowLeft) x -= 1;
    if (k.KeyD || k.ArrowRight) x += 1;
    if (k.KeyW || k.ArrowUp) y += 1;
    if (k.KeyS || k.ArrowDown) y -= 1;
    const boost = state.boost || k.Space;
    return { x: THREE.MathUtils.clamp(x, -1, 1), y: THREE.MathUtils.clamp(y, -1, 1), boost };
  }

  function updateCar(dt) {
    const ax = inputAxes();
    if (state.auto && state.auto.type === "drive") {
      const dx = state.auto.x - state.car.x;
      const dz = state.auto.z - state.car.z;
      const dist = Math.hypot(dx, dz);
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - state.car.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.car.yaw += THREE.MathUtils.clamp(diff, -4.2 * dt, 4.2 * dt);
      state.car.speed = dist > 4 ? 24 : 0;
      if (dist < 4.5) {
        const panel = state.auto.panel;
        const title = state.auto.title;
        state.showcase = state.auto.look;
        state.showcaseHold = true;
        state.car.speed = 0;
        state.auto = null;
        state.snapCam = true;
        hooks.onOpen && hooks.onOpen(panel, title);
      }
    } else {
      const accel = ax.boost ? 38 : 22;
      state.car.speed += ax.y * accel * dt;
      state.car.speed *= Math.pow(0.18, dt);
      state.car.speed = THREE.MathUtils.clamp(state.car.speed, -12, ax.boost ? 42 : 26);
      state.car.yaw -= ax.x * (1.6 + Math.abs(state.car.speed) * 0.03) * dt * Math.sign(state.car.speed || 1);
    }
    state.car.x += Math.sin(state.car.yaw) * state.car.speed * dt;
    state.car.z += Math.cos(state.car.yaw) * state.car.speed * dt;
    const r = Math.hypot(state.car.x, state.car.z);
    if (r > 108) {
      state.car.x *= 108 / r;
      state.car.z *= 108 / r;
      state.car.speed *= 0.4;
    }
    car.position.set(state.car.x, 0, state.car.z);
    car.rotation.y = state.car.yaw;
    car.userData.wheels.forEach((w) => {
      w.rotation.x += state.car.speed * dt * 2.4;
    });
    const boosting = !!(state.boost || state.keys.Space);
    if (car.userData.glow) {
      car.userData.glow.material.opacity = boosting ? 0.55 : 0;
      car.userData.glow.material.emissiveIntensity = boosting ? 2.2 : 0;
    }
    if (car.userData.thruster) {
      car.userData.thruster.material.opacity = boosting ? 0.85 : 0;
      car.userData.thruster.material.emissiveIntensity = boosting ? 2.6 : 0;
    }
    hitLetters(state.car.x, state.car.z, state.car.speed);
    if (boosting && Math.abs(state.car.speed) > 4) emitSparks(state.car.x, 0.3, state.car.z, 3, true);
    if (!state.auto && !state.showcaseHold) state.showcase = null;
    if (state.showcaseHold && (ax.x || ax.y)) {
      state.showcaseHold = false;
      state.showcase = null;
    }
    const zone = nearestZone(state.car.x, state.car.z);
    if (zone !== state.prompt) {
      state.prompt = zone;
      hooks.onPrompt && hooks.onPrompt(zone ? ZONES[zone] : null);
    }
    if (zone === "starbase" && Math.abs(state.car.speed) < 8 && !state.auto) {
      /* pad prompt handles launch via action */
    }
    if (zone === "runway" && Math.abs(state.car.speed) > 10) setMode("airplane", true);
  }

  function updatePlane(dt) {
    const ax = inputAxes();
    if (state.auto && state.auto.type === "fly") {
      const dx = state.auto.x - state.plane.x;
      const dz = state.auto.z - state.plane.z;
      const dist = Math.hypot(dx, dz);
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - state.plane.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.plane.yaw += THREE.MathUtils.clamp(diff, -1.8 * dt, 1.8 * dt);
      state.plane.y += (18 - state.plane.y) * dt;
      if (dist < 8) {
        const panel = state.auto.panel;
        const title = state.auto.title;
        state.auto = null;
        setMode("car", true);
        state.car.x = ZONES[Object.keys(ZONES).find((k) => ZONES[k].panel === panel) || "lsu"].x;
        hooks.onOpen && hooks.onOpen(panel, title);
      }
    } else {
      state.plane.yaw -= ax.x * 1.3 * dt;
      state.plane.pitch = THREE.MathUtils.clamp(state.plane.pitch + ax.y * 0.9 * dt, -0.5, 0.55);
      state.plane.roll = THREE.MathUtils.lerp(state.plane.roll, -ax.x * 0.6, 0.1);
      state.plane.speed = THREE.MathUtils.clamp(state.plane.speed + (ax.boost ? 18 : 0) * dt - 4 * dt, 18, 52);
    }
    state.plane.x += Math.sin(state.plane.yaw) * state.plane.speed * dt;
    state.plane.z += Math.cos(state.plane.yaw) * state.plane.speed * dt;
    state.plane.y += Math.sin(state.plane.pitch) * state.plane.speed * dt;
    state.plane.y = THREE.MathUtils.clamp(state.plane.y, 8, 48);
    plane.position.set(state.plane.x, state.plane.y, state.plane.z);
    plane.rotation.set(state.plane.pitch, state.plane.yaw, state.plane.roll);
    if (Math.random() < 0.85) {
      [-5.15, 5.15].forEach((side) => {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 2.4), trailMat);
        const ox = Math.cos(state.plane.yaw) * side;
        const oz = -Math.sin(state.plane.yaw) * side;
        t.position.set(
          state.plane.x - Math.sin(state.plane.yaw) * 3.4 + ox,
          state.plane.y,
          state.plane.z - Math.cos(state.plane.yaw) * 3.4 + oz
        );
        t.rotation.y = state.plane.yaw;
        t.userData.life = 1.4;
        groundRoot.add(t);
        trails.push(t);
      });
    }
    const zone = nearestZone(state.plane.x, state.plane.z);
    if (zone !== state.prompt) {
      state.prompt = zone;
      hooks.onPrompt && hooks.onPrompt(zone ? ZONES[zone] : null);
    }
  }

  function updateShip(dt) {
    const ax = inputAxes();
    if (state.riding) {
      const t = clock.elapsedTime * 0.35;
      state.ship.x = Math.cos(t) * 24;
      state.ship.z = Math.sin(t) * 24;
      state.ship.y = Math.sin(t * 2) * 1.4;
      state.ship.yaw = t + Math.PI / 2;
    } else {
      state.ship.yaw -= ax.x * 1.2 * dt;
      state.ship.pitch = THREE.MathUtils.clamp(state.ship.pitch + ax.y * 0.8 * dt, -0.8, 0.8);
      state.ship.speed = THREE.MathUtils.clamp(state.ship.speed + (ax.boost ? 20 : 6) * dt * (ax.y || 0.15), 8, 40);
      state.ship.x += Math.sin(state.ship.yaw) * Math.cos(state.ship.pitch) * state.ship.speed * dt;
      state.ship.z += Math.cos(state.ship.yaw) * Math.cos(state.ship.pitch) * state.ship.speed * dt;
      state.ship.y += Math.sin(state.ship.pitch) * state.ship.speed * dt;
    }
    ship.position.set(state.ship.x, state.ship.y, state.ship.z);
    ship.rotation.set(state.ship.pitch, state.ship.yaw, 0);
    ship.userData.flame.scale.setScalar(0.85 + (ax.boost ? 0.7 : 0.15) + Math.sin(clock.elapsedTime * 22) * 0.08);
    if (Math.random() < 0.5) emitSparks(state.ship.x, state.ship.y - 3.2, state.ship.z, 2, false);
  }

  function updateLaunch(dt) {
    state.launching += dt;
    const t = state.launching;
    const stack = groundRoot.children.find((c) => c.userData && c.userData.stack);
    camera.position.set(ZONES.starbase.x + 18 + t * 4, 10 + t * 10, ZONES.starbase.z + 28);
    camera.lookAt(ZONES.starbase.x, 12 + t * 16, ZONES.starbase.z);
    emitSparks(ZONES.starbase.x, 1 + t * 8, ZONES.starbase.z, 6, true);
    if (stack) stack.position.y = Math.max(0, (t - 0.8) * 18);
    const k = Math.min(1, t / 3.4);
    const sky = new THREE.Color(0xf0b27a).lerp(new THREE.Color(0x243056), Math.min(1, k * 1.15));
    if (k > 0.72) sky.lerp(new THREE.Color(0x05070d), (k - 0.72) / 0.28);
    scene.background = sky;
    if (scene.fog) scene.fog.color.copy(sky);
    skyDome.visible = k < 0.85;
    if (t > 3.4) {
      if (stack) stack.position.y = 0;
      skyDome.visible = false;
      setMode("starship", true);
    }
  }

  function updateLiveFlight(dt) {
    if (!state.flight || state.mode === "starship") {
      liveCraft.visible = false;
      return;
    }
    liveCraft.visible = true;
    const t = clock.elapsedTime * 0.15;
    liveCraft.position.set(Math.sin(t) * 50, 26, Math.cos(t) * 40);
    liveCraft.rotation.y = t + Math.PI / 2;
  }

  function updateCamera(dt) {
    if (state.mode === "launch") return;
    let target = car.position;
    let back = camera.aspect < 0.8 ? 22 : 17;
    let height = camera.aspect < 0.8 ? 11 : 9.2;
    let yaw = state.car.yaw;
    let side = 0;
    if (state.mode === "airplane") {
      target = plane.position;
      back = 18;
      height = 6.2;
      yaw = state.plane.yaw;
    }
    if (state.mode === "starship") {
      target = ship.position;
      back = 18;
      height = 5.2;
      yaw = state.ship.yaw;
      side = 7;
    }
    const desired = new THREE.Vector3(
      target.x - Math.sin(yaw) * back + Math.cos(yaw) * side,
      target.y + height,
      target.z - Math.cos(yaw) * back - Math.sin(yaw) * side
    );
    const look = new THREE.Vector3(target.x, target.y + 1.4, target.z);
    if (state.mode === "starship" && state.spaceDest === "mars") {
      look.set(120, 8, -40);
      desired.set(122, 16, -6);
    }
    if (state.mode === "starship" && (state.spaceDest === "earth" || state.spaceDest === "starlink")) {
      look.set(0, 1, 0);
      desired.set(0, 9, 54);
    }
    if (state.showcase && state.mode === "car") {
      look.set(state.showcase.x - 2, 5, state.showcase.z);
      desired.set(state.car.x + 16, 11, state.car.z + 15);
    }
    if (state.snapCam) {
      camPos.copy(desired);
      camLook.copy(look);
      state.snapCam = false;
    } else {
      camPos.lerp(desired, 1 - Math.pow(0.001, dt));
      camLook.lerp(look, 0.14);
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  function tick() {
    const dt = Math.min(0.05, clock.getDelta());
    if (state.mode === "car") updateCar(dt);
    else if (state.mode === "airplane") updatePlane(dt);
    else if (state.mode === "starship") updateShip(dt);
    else if (state.mode === "launch") updateLaunch(dt);
    updateLetters(dt);
    updateLiveFlight(dt);
    earth.rotation.y += dt * 0.05;
    clouds.rotation.y += dt * 0.07;
    starlink.rotation.y += dt * 0.12;
    mars.rotation.y += dt * 0.04;
    marsAir.rotation.y += dt * 0.04;
    waterMap.offset.x += dt * 0.015;
    waterMap.offset.y += dt * 0.01;
    skyDome.visible = state.mode !== "starship" && state.mode !== "launch" ? true : skyDome.visible;
    if (state.mode === "starship") skyDome.visible = false;
    if (state.mode === "car" || state.mode === "airplane") skyDome.visible = true;
    vapor.forEach((p, i) => {
      p.position.y += dt * (1.2 + (i % 5) * 0.2);
      p.material.opacity = 0.12 + 0.16 * Math.sin(clock.elapsedTime + i);
      if (p.position.y > 14) p.position.y = 1.5;
    });
    for (let i = trails.length - 1; i >= 0; i--) {
      trails[i].userData.life -= dt;
      trails[i].material.opacity = Math.max(0, trails[i].userData.life);
      if (trails[i].userData.life <= 0) {
        groundRoot.remove(trails[i]);
        trails.splice(i, 1);
      }
    }
    const arr = sparkGeo.attributes.position.array;
    sparks.forEach((s, i) => {
      if (s.life > 0) {
        s.life -= dt;
        s.x += s.vel.x * dt;
        s.y += s.vel.y * dt;
        s.z += s.vel.z * dt;
        s.vel.y -= 8 * dt;
      }
      arr[i * 3] = s.life > 0 ? s.x : 9999;
      arr[i * 3 + 1] = s.life > 0 ? s.y : 9999;
      arr[i * 3 + 2] = s.life > 0 ? s.z : 9999;
    });
    sparkGeo.attributes.position.needsUpdate = true;
    updateCamera(dt);
    renderer.render(scene, camera);
    const speed = state.mode === "airplane" ? state.plane.speed : state.mode === "starship" ? state.ship.speed : Math.abs(state.car.speed);
    const alt = state.mode === "airplane" ? state.plane.y * 80 : state.mode === "starship" ? 120000 + state.ship.y * 400 : 12;
    hooks.onFrame && hooks.onFrame({
      mode: state.mode,
      speed,
      alt,
      smashed: state.smashed,
      prompt: state.prompt,
    });
    requestAnimationFrame(tick);
  }

  function resetVehicle() {
    state.auto = null;
    state.showcaseHold = false;
    state.showcase = null;
    if (state.mode === "car" || state.mode === "launch") {
      state.car = { x: 0, z: 4, yaw: Math.PI, speed: 0 };
    } else if (state.mode === "airplane") {
      state.plane = { x: 0, y: 18, z: 20, yaw: 0, pitch: 0, roll: 0, speed: 28 };
    } else {
      spaceJump("earth");
    }
  }

  window.addEventListener("keydown", (e) => {
    state.keys[e.code] = true;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    if (e.code === "KeyR") resetVehicle();
    if (e.code === "KeyE" || e.code === "Enter") hooks.onAction && hooks.onAction();
  });
  window.addEventListener("keyup", (e) => {
    state.keys[e.code] = false;
  });

  car.position.set(0, 0, 4);
  car.rotation.y = Math.PI;
  tick();

  return {
    state,
    ZONES,
    setMode,
    startLaunch,
    spaceJump,
    smashLetters,
    resetLetters,
    resetVehicle,
    autopilot,
    setFlight(flight) { state.flight = flight; },
    setJoy(x, y) { state.joy.x = x; state.joy.y = y; },
    setBoost(v) { state.boost = v; },
    getPrompt() { return state.prompt ? ZONES[state.prompt] : null; },
    canvasStats() {
      const gl = renderer.getContext();
      const w = Math.min(64, canvas.width);
      const h = Math.min(64, canvas.height);
      const pixels = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let lit = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 30) lit++;
      }
      return { lit, total: w * h, mode: state.mode, smashed: state.smashed };
    },
  };
}
