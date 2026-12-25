import * as THREE from "three";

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
  lsu: { x: -46, z: -18, r: 11, panel: "lsu", title: "LSU / BATON ROUGE" },
  nola: { x: 48, z: -8, r: 12, panel: "nola", title: "NEW ORLEANS" },
  projects: { x: -42, z: 36, r: 12, panel: "projects", title: "PROJECTS HANGAR" },
  certs: { x: 44, z: 34, r: 11, panel: "certs", title: "CERTIFICATIONS VAULT" },
  starbase: { x: 26, z: -100, r: 14, panel: "starbase", title: "STARBASE" },
  runway: { x: -18, z: 62, r: 10, panel: "runway", title: "BATON ROUGE RUNWAY" },
  contact: { x: 22, z: 58, r: 10, panel: "contact", title: "COMMS TOWER" },
  about: { x: -46, z: -18, r: 11, panel: "about", title: "ABOUT COLIN" },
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
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf0b27a);
  scene.fog = new THREE.Fog(0xe8a56a, 90, 240);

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

  const groundRoot = new THREE.Group();
  const spaceRoot = new THREE.Group();
  spaceRoot.visible = false;
  scene.add(groundRoot, spaceRoot);

  const land = new THREE.Mesh(
    new THREE.CircleGeometry(118, 64),
    mat(0xc9a36a, { roughness: 0.92, metalness: 0.02 })
  );
  land.rotation.x = -Math.PI / 2;
  land.receiveShadow = true;
  groundRoot.add(land);

  const gulf = new THREE.Mesh(
    new THREE.CircleGeometry(210, 64),
    mat(0x2f7f9a, { roughness: 0.18, metalness: 0.35, emissive: 0x123848, emissiveIntensity: 0.15 })
  );
  gulf.rotation.x = -Math.PI / 2;
  gulf.position.y = -0.08;
  groundRoot.add(gulf);

  const roadMat = mat(0x3a3f48, { roughness: 0.8 });
  function road(x, z, w, d) {
    const m = box(w, 0.08, d, roadMat, x, 0.04, z);
    m.castShadow = false;
    groundRoot.add(m);
  }
  road(0, 30, 8, 88);
  road(0, 0, 130, 8);
  road(-30, 20, 8, 70);
  road(30, 18, 8, 70);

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
    const depth = 0.7;
    const gold = mat(0xf0d48a, { metalness: 0.62, roughness: 0.22, emissive: 0x8a5a10, emissiveIntensity: 0.42 });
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
        for (let r = 0; r < 7; r++) {
          for (let c = 0; c < 5; c++) {
            if (glyph[r][c] === "1") {
              const cube = box(cell * 0.92, cell * 0.92, depth, gold, (c - 2) * cell, (3 - r) * cell + 1.7, 0);
              letter.mesh.add(cube);
            }
          }
        }
      }
      const x = cursor + letter.w / 2;
      letter.home.set(x, 0.15, -22);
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
    tower.add(box(4.2, 16, 4.2, brick, 0, 8, 0));
    tower.add(box(5.2, 1.2, 5.2, gold, 0, 16.4, 0));
    tower.add(cyl(1.6, 1.8, 3.2, brick, 0, 18.4, 0, 12));
    tower.add(cyl(0.2, 0.2, 3, gold, 0, 21.4, 0, 8));
    tower.position.set(ZONES.lsu.x, 0, ZONES.lsu.z - 8);
    groundRoot.add(tower);

    const stadium = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.TorusGeometry(9, 1.6, 10, 28), lsu);
    bowl.rotation.x = Math.PI / 2;
    bowl.position.y = 1.8;
    bowl.castShadow = true;
    stadium.add(bowl);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pole = cyl(0.12, 0.16, 10, steel, Math.cos(a) * 11, 5, Math.sin(a) * 11, 8);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 10, 10),
        mat(0xfff4cc, { emissive: 0xffe7a0, emissiveIntensity: 2.2 })
      );
      lamp.position.set(Math.cos(a) * 11, 10.2, Math.sin(a) * 11);
      stadium.add(pole, lamp);
    }
    stadium.position.set(ZONES.lsu.x + 2, 0, ZONES.lsu.z + 8);
    groundRoot.add(stadium);

    const bridge = new THREE.Group();
    const water = box(36, 0.2, 16, mat(0x2b6f88, { metalness: 0.4, roughness: 0.2 }), 0, 0.05, 0);
    water.castShadow = false;
    bridge.add(water);
    bridge.add(box(1.2, 12, 1.2, steel, -8, 6, 0));
    bridge.add(box(1.2, 12, 1.2, steel, 8, 6, 0));
    bridge.add(box(28, 0.5, 3.2, mat(0x8b9098, { metalness: 0.4 }), 0, 7.2, 0));
    for (let i = -6; i <= 6; i++) {
      const cable = box(0.08, 5.5, 0.08, steel, i * 1.8, 9.6, 1.2);
      cable.rotation.z = i * 0.04;
      bridge.add(cable);
    }
    bridge.position.set(ZONES.nola.x, 0, ZONES.nola.z - 6);
    groundRoot.add(bridge);

    const hangar = new THREE.Group();
    hangar.add(box(22, 8, 14, mat(0x4d5968, { metalness: 0.35, roughness: 0.4 }), 0, 4, -4));
    hangar.add(box(18, 0.3, 10, mat(0x7ee0ff, { emissive: 0x3aa0c8, emissiveIntensity: 0.8 }), 0, 0.2, 6));
    hangar.position.set(ZONES.projects.x, 0, ZONES.projects.z);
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
    starbase.add(cyl(7.5, 8.2, 1.2, mat(0x6b717a, { metalness: 0.5 }), 0, 0.6, 0, 24));
    const booster = cyl(1.7, 1.7, 16, steel, 0, 9.2, 0, 20);
    const ship = cyl(1.55, 1.55, 11, steel, 0, 22.6, 0, 20);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.55, 4.2, 20), steel);
    nose.position.set(0, 30.2, 0);
    nose.castShadow = true;
    starbase.add(booster, ship, nose);
    starbase.add(box(0.2, 3.2, 2.4, steel, 1.8, 24, 0));
    starbase.add(box(0.2, 3.2, 2.4, steel, -1.8, 24, 0));
    const mech = box(2.2, 34, 2.2, mat(0x9aa3ad, { metalness: 0.7, roughness: 0.32 }), -6.5, 17, 0);
    starbase.add(mech);
    starbase.add(box(6.5, 0.7, 1.1, steel, -3.2, 24, 0));
    starbase.add(box(6.5, 0.7, 1.1, steel, -3.2, 21.5, 0));
    starbase.position.set(ZONES.starbase.x, 0, ZONES.starbase.z);
    starbase.userData.stack = true;
    groundRoot.add(starbase);

    const runway = box(10, 0.1, 36, mat(0x2a2e34, { roughness: 0.85 }), ZONES.runway.x, 0.06, ZONES.runway.z);
    runway.castShadow = false;
    groundRoot.add(runway);
    for (let i = -4; i <= 4; i++) {
      groundRoot.add(box(0.4, 0.04, 1.6, mat(0xf4f1e8, { emissive: 0xffffff, emissiveIntensity: 0.3 }), ZONES.runway.x, 0.12, ZONES.runway.z + i * 3.4));
    }

    const comms = new THREE.Group();
    comms.add(cyl(0.25, 0.4, 16, steel, 0, 8, 0, 10));
    const dish = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12, 0, Math.PI), steel);
    dish.rotation.x = Math.PI / 2.4;
    dish.position.set(0, 15.5, 0.4);
    comms.add(dish);
    comms.position.set(ZONES.contact.x, 0, ZONES.contact.z - 5);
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
  }

  function buildCar() {
    const g = new THREE.Group();
    const body = mat(0xd8c07a, { metalness: 0.72, roughness: 0.24 });
    const steel = mat(0xc5ccd4, { metalness: 0.85, roughness: 0.22 });
    g.add(box(2.15, 0.42, 4.5, body, 0, 0.52, 0));
    g.add(box(2.05, 0.18, 1.5, steel, 0, 0.78, 1.35));
    g.add(box(1.95, 0.55, 2.15, steel, 0, 1.05, -0.2));
    const glass = mat(0x1b2836, { metalness: 0.4, roughness: 0.1, transparent: true, opacity: 0.75 });
    g.add(box(1.78, 0.38, 1.7, glass, 0, 1.12, -0.15));
    g.add(box(2.2, 0.08, 4.4, mat(0xf0e2b0, { metalness: 0.8, roughness: 0.2 }), 0, 0.74, 0));
    const light = mat(0xfff1c2, { emissive: 0xffe08a, emissiveIntensity: 1.6 });
    g.add(box(0.35, 0.12, 0.12, light, -0.7, 0.55, 2.15));
    g.add(box(0.35, 0.12, 0.12, light, 0.7, 0.55, 2.15));
    const wheelM = mat(0x1a1d22, { roughness: 0.7 });
    const wheels = [];
    [[-1.05, 1.35], [1.05, 1.35], [-1.05, -1.35], [1.05, -1.35]].forEach(([x, z]) => {
      const w = cyl(0.38, 0.38, 0.32, wheelM, x, 0.38, z, 12);
      w.rotation.z = Math.PI / 2;
      g.add(w);
      wheels.push(w);
    });
    g.userData.wheels = wheels;
    return g;
  }

  function buildPlane() {
    const g = new THREE.Group();
    const skin = mat(0xe8edf2, { metalness: 0.55, roughness: 0.28 });
    const fuselage = cyl(0.48, 0.58, 6.6, skin, 0, 0, 0, 16);
    fuselage.rotation.x = Math.PI / 2;
    g.add(fuselage);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.3, 16), skin);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 3.9;
    nose.castShadow = true;
    g.add(nose);
    g.add(box(9.2, 0.12, 1.7, skin, 0, 0, 0.15));
    g.add(box(2.8, 0.1, 1.0, skin, 0, 0.15, -2.8));
    g.add(box(0.12, 1.5, 1.2, skin, 0, 0.8, -2.8));
    g.add(box(0.7, 0.45, 1.1, mat(0x1b2836, { metalness: 0.3, roughness: 0.15 }), 0, 0.42, 1.5));
    const glow = mat(0x7ee0ff, { emissive: 0x7ee0ff, emissiveIntensity: 1.4 });
    g.add(box(0.2, 0.08, 0.2, glow, -4.1, 0, 0.2));
    g.add(box(0.2, 0.08, 0.2, glow, 4.1, 0, 0.2));
    g.visible = false;
    return g;
  }

  function buildStarship() {
    const g = new THREE.Group();
    const steel = mat(0xd5dbe2, { metalness: 0.88, roughness: 0.22 });
    const body = cyl(0.7, 0.7, 6.4, steel, 0, 0, 0, 16);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.8, 16), steel);
    nose.position.y = 4.1;
    nose.castShadow = true;
    g.add(body, nose);
    g.add(box(0.08, 1.6, 1.3, steel, 0.85, 0.4, 0));
    g.add(box(0.08, 1.6, 1.3, steel, -0.85, 0.4, 0));
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 2.4, 12),
      mat(0xffb15a, { emissive: 0xff7a22, emissiveIntensity: 2.4, transparent: true, opacity: 0.85 })
    );
    flame.position.y = -4.2;
    flame.rotation.x = Math.PI;
    g.add(flame);
    g.userData.flame = flame;
    g.visible = false;
    return g;
  }

  function earthTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#0b3d6e";
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = "#2f8a4e";
    function landmass(pts) {
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath();
      g.fill();
    }
    landmass([[150, 90], [250, 80], [290, 140], [270, 230], [210, 280], [160, 250], [130, 170]]);
    landmass([[230, 290], [280, 300], [300, 390], [250, 450], [210, 400], [215, 330]]);
    landmass([[470, 110], [620, 95], [700, 140], [680, 190], [560, 200], [490, 170]]);
    landmass([[500, 200], [610, 195], [640, 280], [600, 360], [530, 350], [495, 270]]);
    landmass([[760, 150], [900, 145], [930, 200], [860, 230], [770, 210]]);
    landmass([[820, 300], [880, 310], [870, 350], [820, 345]]);
    g.fillStyle = "#dfeaf2";
    g.fillRect(0, 0, 1024, 28);
    g.fillRect(0, 484, 1024, 28);
    g.fillStyle = "rgba(255, 230, 160, 0.55)";
    for (let i = 0; i < 180; i++) {
      g.fillRect((i * 53) % 1024, 80 + ((i * 29) % 340), 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function marsTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#b55232";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#8a341f";
    for (let i = 0; i < 40; i++) {
      g.beginPath();
      g.ellipse((i * 67) % 512, (i * 41) % 256, 18 + (i % 9), 10, 0, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(18, 48, 32),
    new THREE.MeshStandardMaterial({ map: earthTexture(), roughness: 0.7, metalness: 0.05 })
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
  spaceRoot.add(earth, atmosphere);

  const mars = new THREE.Mesh(
    new THREE.SphereGeometry(9, 36, 24),
    new THREE.MeshStandardMaterial({ map: marsTexture(), roughness: 0.85 })
  );
  mars.position.set(120, 8, -40);
  const marsRing = new THREE.Mesh(
    new THREE.TorusGeometry(12, 0.12, 8, 48),
    mat(0xff8a5a, { emissive: 0xff6a3a, emissiveIntensity: 1.2 })
  );
  marsRing.position.copy(mars.position);
  marsRing.rotation.x = Math.PI / 2.4;
  spaceRoot.add(mars, marsRing);

  const starlink = new THREE.Group();
  const satGeo = new THREE.BoxGeometry(0.35, 0.08, 0.7);
  const satMat = mat(0xdfe7ef, { metalness: 0.7, roughness: 0.25, emissive: 0x7ee0ff, emissiveIntensity: 0.8 });
  for (let i = 0; i < 48; i++) {
    const sat = new THREE.Mesh(satGeo, satMat);
    const a = (i / 48) * Math.PI * 2;
    sat.position.set(Math.cos(a) * 24, Math.sin(a * 2) * 1.4, Math.sin(a) * 24);
    sat.lookAt(0, 0, 0);
    starlink.add(sat);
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
    p.position.set((Math.random() - 0.5) * 6, 2 + Math.random() * 8, ZONES.starbase.z + (Math.random() - 0.5) * 6);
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
    scene.fog = mode === "starship" ? new THREE.Fog(0x05070d, 80, 320) : new THREE.Fog(0xe8a56a, 90, 240);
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
    if (dest === "earth") state.ship = { x: 0, y: 8, z: 42, yaw: Math.PI, pitch: 0, speed: 16 };
    if (dest === "starlink" || dest === "ride") state.ship = { x: 24, y: 2, z: 8, yaw: -0.4, pitch: 0, speed: 14 };
    if (dest === "mars") state.ship = { x: 120, y: 10, z: -16, yaw: Math.PI, pitch: 0, speed: 12 };
    if (dest === "galaxy") state.ship = { x: -8, y: 4, z: -92, yaw: Math.PI, pitch: 0, speed: 18 };
    state.snapCam = true;
  }

  function autopilot(id) {
    const zn = ZONES[id] || ZONES.about;
    if (state.mode === "starship") setMode("car", true);
    if (state.mode === "airplane") {
      state.auto = { type: "fly", x: zn.x, z: zn.z, panel: zn.panel, title: zn.title };
    } else {
      if (state.mode !== "car") setMode("car", true);
      state.auto = { type: "drive", x: zn.x, z: zn.z, panel: zn.panel, title: zn.title };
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
      state.car.yaw += THREE.MathUtils.clamp(diff, -2.4 * dt, 2.4 * dt);
      state.car.speed = dist > 3 ? 22 : 0;
      if (dist < 3.2) {
        const panel = state.auto.panel;
        const title = state.auto.title;
        state.auto = null;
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
      w.rotation.x += state.car.speed * dt * 2.2;
    });
    hitLetters(state.car.x, state.car.z, state.car.speed);
    if (ax.boost && Math.abs(state.car.speed) > 4) emitSparks(state.car.x, 0.3, state.car.z, 3, true);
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
    if (Math.random() < 0.4) {
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), trailMat);
      t.position.set(state.plane.x - Math.sin(state.plane.yaw) * 3, state.plane.y, state.plane.z - Math.cos(state.plane.yaw) * 3);
      t.userData.life = 0.8;
      groundRoot.add(t);
      trails.push(t);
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
    ship.userData.flame.scale.setScalar(0.8 + (ax.boost ? 0.8 : 0.2) + Math.sin(clock.elapsedTime * 20) * 0.08);
  }

  function updateLaunch(dt) {
    state.launching += dt;
    const t = state.launching;
    const stack = groundRoot.children.find((c) => c.userData && c.userData.stack);
    camera.position.set(ZONES.starbase.x + 18 + t * 4, 10 + t * 10, ZONES.starbase.z + 28);
    camera.lookAt(ZONES.starbase.x, 12 + t * 16, ZONES.starbase.z);
    emitSparks(ZONES.starbase.x, 1 + t * 8, ZONES.starbase.z, 6, true);
    if (stack) stack.position.y = Math.max(0, (t - 0.8) * 18);
    if (t > 3.4) {
      if (stack) stack.position.y = 0;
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
    let back = camera.aspect < 0.8 ? 22 : 16;
    let height = camera.aspect < 0.8 ? 10 : 8.4;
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
    if (state.mode === "starship" && state.spaceDest === "mars") look.set(120, 8, -40);
    if (state.mode === "starship" && state.spaceDest === "earth") look.set(0, 2, 0);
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
    const dt = Math.min(0.033, clock.getDelta());
    if (state.mode === "car") updateCar(dt);
    else if (state.mode === "airplane") updatePlane(dt);
    else if (state.mode === "starship") updateShip(dt);
    else if (state.mode === "launch") updateLaunch(dt);
    updateLetters(dt);
    updateLiveFlight(dt);
    earth.rotation.y += dt * 0.05;
    starlink.rotation.y += dt * 0.12;
    mars.rotation.y += dt * 0.04;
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
