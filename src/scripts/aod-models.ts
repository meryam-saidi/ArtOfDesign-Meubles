/**
 * aod-models.ts — the three 3D pieces of the site, as building blocks.
 * Each function builds ONE piece and gives it back as a THREE.Group, ready to add to any scene:
 *   buildIsland()   the red-marble kitchen island (Cuisines hero)
 *   buildDressing() the anthracite / oxblood dressing (Dressings hero)
 *   buildKit()      the base cabinet with its door open (Kits hero)
 * The code inside is a COPY of the "Materials" and "model" parts of IslandHero, DressingHero
 * and KitHero (those three heroes are untouched). Used by the Projets hero (ProjetsHero.astro),
 * where the three pieces float together in small.
 * Sizes are in metres: island 2.4 long, dressing 3.1 wide, kit 0.3 wide.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// The models were written to add themselves to "scene": here "scene" is just the group we give back.

export function buildIsland(renderer: THREE.WebGLRenderer, manager?: THREE.LoadingManager): THREE.Group {
  const scene = new THREE.Group();
  const loader = new THREE.TextureLoader(manager);
  const tex = (url: string, repeatX = 1, repeatY = 1, color = true) => {
    const t = loader.load(url);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;           // (only matters at the very edges of the slab)
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();      // stays sharp at grazing angles
    return t;
  };

  const marble = new THREE.MeshPhysicalMaterial({
    map: tex('/images/island/marble-red.jpg', 1, 1),
    roughnessMap: tex('/images/island/marble-red-rough.jpg', 1, 1, false),
    roughness: 1, clearcoat: 0.7, clearcoatRoughness: 0.1,            // polished stone: sharp, but not mirror-like
  });
  const plinth = new THREE.MeshStandardMaterial({ color: 0x060606, roughness: 0.8 });
  const gap = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb48c55, metalness: 1, roughness: 0.28 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.08, clearcoat: 1 });
  const handle = new THREE.MeshStandardMaterial({ color: 0x2a211b, metalness: 0.6, roughness: 0.4 });   // the dark bronze handle channel

  /* ======================================================================
     4. The island (sizes in metres: 2.4 long, 1.0 deep, 0.92 high)
     ====================================================================== */
  const island = new THREE.Group();
  scene.add(island);

  const L = 2.4, D = 1.0, H = 0.92, TOP = 0.04, PL = 0.09, INSET = 0.06, G = 0.004;
  // RoundedBoxGeometry: 2 mm rounded edges. Real furniture is never razor-sharp,
  // and that tiny rounding catches the light = the biggest step towards a "real" look.
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const r = Math.min(0.002, w / 3, h / 3, d / 3);
    const geo = new RoundedBoxGeometry(w, h, d, 3, r);
    slabUV(geo, x, y, z);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    island.add(m);
    return m;
  };

  // "Slab" mapping: instead of putting the whole marble image on EVERY face (= the same pattern
  // repeated on each door), each face takes the part of ONE big slab that is at its real place.
  // The slab image covers 2.6 m × 1.3 m. Front faces read it with x/y, the ends with z/y,
  // the top with x/z (from another area of the slab, like a separate cut).
  const SLAB_W = 2.6, SLAB_H = 1.3;
  function slabUV(geo: THREE.BufferGeometry, ox: number, oy: number, oz: number) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i) + ox, py = pos.getY(i) + oy, pz = pos.getZ(i) + oz;
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u: number, v: number;
      if (nz >= nx && nz >= ny) { u = (px + L / 2) / SLAB_W; v = py / SLAB_H; }                 // front / back
      else if (nx >= ny) { u = 0.55 + (pz + D / 2) / SLAB_W; v = py / SLAB_H; }                // the two ends
      else { u = (px + L / 2) / SLAB_W; v = 0.3 + (pz + D / 2) / SLAB_H; }                     // top
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  const clad = (w: number, h: number, d: number, x: number, y: number, z: number) => box(w, h, d, marble, x, y, z);

  box(L - INSET * 2, PL, D - INSET * 2, plinth, 0, PL / 2, 0);                   // recessed plinth
  box(L - 0.02, H - TOP - PL - 0.002, D - 0.04, gap, 0, PL + (H - TOP - PL) / 2, 0); // dark body (seen in the gaps)

  // The fronts: three doors with hair-thin gaps; the marble runs across them like one slab.
  // Under the worktop, a recessed dark-bronze channel = the handle (like real handleless islands).
  const bodyH = H - TOP - PL;
  const CH = 0.035;                                   // height of the handle channel
  const frontH = bodyH - CH;
  const zf = D / 2 - 0.01;
  const doorW = L / 3;
  for (let k = 0; k < 3; k++) clad(doorW - G, frontH - G, 0.02, -L / 2 + doorW * (k + 0.5), PL + frontH / 2, zf);
  box(L - 0.02, CH, 0.01, handle, 0, PL + frontH + CH / 2, zf - 0.02);
  // the two ends + the back (seen when it turns)
  clad(0.02, bodyH, D, -L / 2 + 0.01, PL + bodyH / 2, 0);
  clad(0.02, bodyH, D, L / 2 - 0.01, PL + bodyH / 2, 0);
  clad(L, bodyH, 0.02, 0, PL + bodyH / 2, -D / 2 + 0.01);
  // the worktop, a little wider than the body
  clad(L + 0.03, TOP, D + 0.03, 0, H - TOP / 2, 0);

  // Induction hob (black glass) and a brass tap
  box(0.6, 0.004, 0.5, glass, -0.55, H + 0.002, -0.05);
  const tapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.75, H, -0.3), new THREE.Vector3(0.75, H + 0.34, -0.3),
    new THREE.Vector3(0.75, H + 0.42, -0.2), new THREE.Vector3(0.75, H + 0.36, -0.1), new THREE.Vector3(0.75, H + 0.28, -0.1),
  ]);
  const tap = new THREE.Mesh(new THREE.TubeGeometry(tapCurve, 48, 0.013, 16, false), brass);
  tap.castShadow = true;
  island.add(tap);

  island.position.y = 0;


  return scene;
}

export function buildDressing(): THREE.Group {
  const scene = new THREE.Group();
  /* ======================================================================
     3. Materials: matte anthracite outside, deep oxblood inside
     ====================================================================== */
  // matte lacquer: no texture, a very soft sheen (low clearcoat)
  const shell = new THREE.MeshPhysicalMaterial({ color: 0x1a1a1d, roughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.5 });
  const shellDark = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.8 });   // plinth, gaps
  // the inside: our oxblood (the LEDs make it glow, so the colour itself stays deep)
  const red = new THREE.MeshPhysicalMaterial({ color: 0x4a121a, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.4 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, metalness: 0.7, roughness: 0.35 });   // handles, rails
  const led = new THREE.MeshBasicMaterial({ color: 0xffd6a0, toneMapped: false });   // glows by itself
  const cloth = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
  const leather = (c: number) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.3 });

  // fluted (reeded) glass: we draw one "flute" on a tiny canvas (dark edges, light middle)
  // and repeat it across the door → vertical ribs that blur what's behind, like the photo
  const fc = document.createElement('canvas');
  fc.width = 32; fc.height = 4;
  const fx = fc.getContext('2d')!;
  const grad = fx.createLinearGradient(0, 0, 32, 0);
  grad.addColorStop(0, 'rgba(10,10,12,0.78)');
  grad.addColorStop(0.45, 'rgba(60,58,58,0.38)');
  grad.addColorStop(0.55, 'rgba(90,86,84,0.34)');
  grad.addColorStop(1, 'rgba(10,10,12,0.78)');
  fx.fillStyle = grad; fx.fillRect(0, 0, 32, 4);
  const flutes = new THREE.CanvasTexture(fc);
  flutes.colorSpace = THREE.SRGBColorSpace;
  flutes.wrapS = THREE.RepeatWrapping;
  const fluted = new THREE.MeshPhysicalMaterial({
    map: flutes, transparent: true, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false,
  });

  /* ======================================================================
     4. The dressing (metres): 3.1 wide, 2.5 high, 0.6 deep
        left → right:  A tall closed doors | B two hanging rails, drawers, shoes
                       C open shelves      | D fluted-glass cabinet  (C+D share 4 drawers)
     ====================================================================== */
  const unit = new THREE.Group();
  scene.add(unit);

  const W = 3.1, H = 2.5, D = 0.6, PL = 0.06, T = 0.025;
  const FZ = D / 2 + 0.01;                       // fronts (doors, drawers) sit just in front of the carcass
  const e = [-W / 2, -0.62, 0.42, 0.92, W / 2];  // the edges of the 4 sections
  const cx = (i: number) => (e[i] + e[i + 1]) / 2;
  const cw = (i: number) => e[i + 1] - e[i] - T; // inner width of a section
  const DRW_TOP = 0.86;                          // top of the drawers (same line in B, C and D)

  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, shadow = true) => {
    const r = Math.min(0.002, w / 3, h / 3, d / 3);
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    unit.add(m);
    return m;
  };

  // --- carcass: anthracite outside
  box(W - 0.06, PL, D - 0.06, shellDark, 0, PL / 2, 0);                         // recessed plinth
  box(T, H - PL, D, shell, -W / 2 + T / 2, PL + (H - PL) / 2, 0);               // left side
  box(T, H - PL, D, shell, W / 2 - T / 2, PL + (H - PL) / 2, 0);                // right side
  box(W, T, D, shell, 0, H - T / 2, 0);                                         // top
  box(W, T, D, shell, 0, PL + T / 2, 0);                                        // bottom
  // --- inside: red back panel and red dividers, each with a thin anthracite front edge
  box(W - 2 * T, H - PL - 2 * T, 0.012, red, 0, PL + (H - PL) / 2, -D / 2 + 0.006);
  for (const x of [e[1], e[2]]) {
    box(T, H - PL - 2 * T, D - 0.03, red, x, PL + (H - PL) / 2, -0.015);
    box(T, H - PL - 2 * T, 0.012, shell, x, PL + (H - PL) / 2, D / 2 - 0.006, false);
  }
  // between C and D: only above the drawers (the drawers run under both)
  box(T, H - T - DRW_TOP, D - 0.03, red, e[3], DRW_TOP + (H - T - DRW_TOP) / 2, -0.015);
  box(T, H - T - DRW_TOP, 0.012, shell, e[3], DRW_TOP + (H - T - DRW_TOP) / 2, D / 2 - 0.006, false);

  // a red shelf with a warm LED strip under its front edge
  const shelf = (i: number, y: number, x = cx(i), w = cw(i)) => {
    box(w, 0.022, D - 0.05, red, x, y, -0.025);
    box(w - 0.04, 0.006, 0.012, led, x, y - 0.014, D / 2 - 0.07, false);
  };
  // a warm light in a niche: it's what makes the red glow
  const glow = (x: number, y: number, power = 1.2, dist = 1.2) => {
    const p = new THREE.PointLight(0xffc48a, power, dist, 2);
    p.position.set(x, y, 0.1);
    unit.add(p);
  };

  /* ---------- A: two tall closed doors with long black bar handles ---------- */
  {
    const w = (e[1] - e[0] - 0.006) / 2, h = H - PL - 0.006;
    [-1, 1].forEach((s) => {
      box(w - 0.003, h, 0.02, shell, cx(0) + s * (w / 2 + 0.0015), PL + h / 2 + 0.003, FZ);
      box(0.014, 1.15, 0.022, black, cx(0) + s * 0.05, 1.3, FZ + 0.022);   // the handles face each other
    });
  }

  /* ---------- B: shoes at the bottom, 2 drawers, 2 closed doors above ---------- */
  {
    const x = cx(1), w = cw(1);
    // open shoe shelf (lit), then 2 drawers above it
    shelf(1, 0.32);
    glow(x, 0.2, 0.6, 0.8);
    const shoe = [0x2a1a12, 0x121212, 0x3b2416, 0x121212, 0xe9e4da, 0x4a3020];
    shoe.forEach((c, k) => {
      const sx = x - w / 2 + 0.1 + k * ((w - 0.2) / (shoe.length - 1));
      for (const o of [-0.032, 0.032]) box(0.055, 0.07, 0.26, leather(c), sx + o, PL + T + 0.035, 0.04);
    });
    box(w, 0.53, 0.01, shellDark, x, 0.6, FZ - 0.016, false);   // dark behind the drawer gaps
    for (let k = 0; k < 2; k++) {
      const y0 = 0.335 + k * 0.265;
      box(w - 0.004, 0.259, 0.02, shell, x, y0 + 0.13, FZ);
    }
    // above the drawers: the hanging space, closed by two doors like the tall ones on the left
    // (black bar handles facing each other)
    shelf(1, DRW_TOP + 0.011);
    const dw = (w - 0.006) / 2, dh = H - DRW_TOP - 0.006;
    [-1, 1].forEach((s) => {
      box(dw - 0.003, dh, 0.02, shell, x + s * (dw / 2 + 0.0015), DRW_TOP + dh / 2 + 0.003, FZ);
      box(0.014, 0.9, 0.022, black, x + s * 0.05, DRW_TOP + 0.62, FZ + 0.022);
    });
  }

  /* ---------- C + D: 4 wide drawers at the bottom ---------- */
  {
    const x = (e[2] + e[4]) / 2, w = e[4] - e[2] - T - 0.004;
    const h = (DRW_TOP - PL - T) / 4;
    box(w, DRW_TOP - PL - T, 0.01, shellDark, x, PL + T + (DRW_TOP - PL - T) / 2, FZ - 0.016, false);
    for (let k = 0; k < 4; k++) box(w, h - 0.006, 0.02, shell, x, PL + T + h * (k + 0.5), FZ);
    box(e[4] - e[2] - T, T, D - 0.03, red, x, DRW_TOP + T / 2, -0.015);
  }

  /* ---------- C: open shelves with a few objects ---------- */
  const levels = [1.18, 1.5, 1.83, 2.16];
  {
    const x = cx(2);
    levels.forEach((y) => shelf(2, y));
    [1.0, 1.34, 1.66, 2.0, 2.3].forEach((y) => glow(x, y, 0.45, 0.6));
    const on = (k: number) => (k === 0 ? DRW_TOP + T : levels[k - 1] + 0.011);
    // a reed diffuser: a black bottle with thin sticks fanning out
    box(0.08, 0.1, 0.08, black, x + 0.06, on(0) + 0.05, 0);
    for (let k = 0; k < 6; k++) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.26, 6), cloth(0x2a2018));
      stick.position.set(x + 0.06, on(0) + 0.2, 0);
      stick.rotation.z = (k - 2.5) * 0.09;
      stick.rotation.x = ((k * 7) % 3 - 1) * 0.08;
      unit.add(stick);
    }
    box(0.12, 0.07, 0.12, leather(0x1a1a1a), x - 0.1, on(0) + 0.035, 0.02);   // a small box
    // a watch box and a perfume bottle
    box(0.14, 0.05, 0.1, leather(0x1a1a1a), x - 0.1, on(1) + 0.025, 0.02);
    box(0.05, 0.11, 0.05, new THREE.MeshPhysicalMaterial({ color: 0xc89a5a, roughness: 0.1, transmission: 0.3 }), x + 0.1, on(1) + 0.055, 0);
    // books, and a small vase
    [0x1a1a1a, 0xd8d0c2, 0x2b2b2e].forEach((c, k) => box(0.22, 0.03, 0.16, cloth(c), x - 0.05, on(2) + 0.015 + k * 0.03, 0));
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 24), black);
    vase.position.set(x + 0.13, on(2) + 0.07, 0); unit.add(vase);
    // a black sphere on a stack of books (the decorative globe)
    [0x26262a, 0x8a8782].forEach((c, k) => box(0.2, 0.03, 0.15, cloth(c), x, on(3) + 0.015 + k * 0.03, 0));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0x111114, roughness: 0.25, clearcoat: 1 }));
    ball.position.set(x, on(3) + 0.06 + 0.075, 0); unit.add(ball);
  }

  /* ---------- D: cabinet behind a fluted-glass door ---------- */
  {
    const x = cx(3), w = cw(3);
    levels.forEach((y) => shelf(3, y));
    [1.0, 1.34, 1.66, 2.0, 2.3].forEach((y) => glow(x, y, 0.5, 0.6));
    const on = (k: number) => (k === 0 ? DRW_TOP + T : levels[k - 1] + 0.011);
    const fold = [0x6b6b70, 0x3a3a3d, 0x8a8782, 0x2b2b2e];
    [0, 2, 3].forEach((lv, li) => {
      let yy = on(lv);
      for (let f = 0; f < 3 + (li % 2); f++) {
        const th = 0.04;
        const g = box(0.4, th, 0.3, cloth(fold[(f + li) % fold.length]), x, yy + th / 2, 0);
        g.rotation.y = (((f * 13 + li) % 5) - 2) * 0.012;
        yy += th;
      }
    });
    box(0.3, 0.18, 0.13, leather(0x4a2e1c), x, on(1) + 0.09, 0.02);           // a leather bag
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.005, 8, 24, Math.PI), leather(0x4a2e1c));
    strap.position.set(x, on(1) + 0.18, 0.02); unit.add(strap);

    // the door: a thin black frame + the fluted glass
    const gw = e[4] - e[3] - 0.01, gh = H - DRW_TOP - 0.01, gy = DRW_TOP + gh / 2 + 0.004;
    const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(gw - 0.03, gh - 0.03, 0.008), fluted);
    flutes.repeat.x = (gw - 0.03) / 0.014;                      // one rib every 14 mm
    glassDoor.position.set(x + T / 2, gy, FZ);
    glassDoor.renderOrder = 2;                                  // drawn after what's behind it
    unit.add(glassDoor);
    const fw = 0.016;
    box(gw, fw, 0.02, black, x + T / 2, gy + gh / 2 - fw / 2, FZ, false);
    box(gw, fw, 0.02, black, x + T / 2, gy - gh / 2 + fw / 2, FZ, false);
    box(fw, gh, 0.02, black, x + T / 2 - gw / 2 + fw / 2, gy, FZ, false);
    box(fw, gh, 0.02, black, x + T / 2 + gw / 2 - fw / 2, gy, FZ, false);
  }


  return scene;
}

export function buildKit(): THREE.Group {
  const scene = new THREE.Group();
  /* ======================================================================
     3. Materials: matte anthracite outside, deep oxblood inside (same as the dressing)
     ====================================================================== */
  const shell = new THREE.MeshPhysicalMaterial({ color: 0x1a1a1d, roughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.5 });
  // (no clearcoat here: up close, its white reflections turned the red pink)
  const red = new THREE.MeshStandardMaterial({ color: 0x4a0e17, roughness: 0.75 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, metalness: 0.7, roughness: 0.35 });   // handle, legs

  /* ======================================================================
     4. The module (metres): 0.3 wide, 0.72 high, 0.56 deep, on 0.12 legs
     ====================================================================== */
  const unit = new THREE.Group();
  scene.add(unit);

  const W = 0.3, H = 0.72, D = 0.56, LEG = 0.12, T = 0.018;
  const Y0 = LEG;                                // the carcass starts on top of the legs

  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, shadow = true) => {
    const r = Math.min(0.0015, w / 3, h / 3, d / 3);
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    unit.add(m);
    return m;
  };

  // --- carcass: two sides, a bottom, a back, and two rails on top (a base cabinet has no full top:
  //     the worktop goes there)
  box(T, H, D, shell, -W / 2 + T / 2, Y0 + H / 2, 0);                       // left side
  box(T, H, D, shell, W / 2 - T / 2, Y0 + H / 2, 0);                        // right side
  box(W - 2 * T, T, D, shell, 0, Y0 + T / 2, 0);                            // bottom
  box(W - 2 * T, 0.018, 0.09, shell, 0, Y0 + H - 0.009, D / 2 - 0.045);     // front rail
  box(W - 2 * T, 0.018, 0.09, shell, 0, Y0 + H - 0.009, -D / 2 + 0.045);    // back rail
  box(W - 2 * T, H - T, 0.008, red, 0, Y0 + T + (H - T) / 2, -D / 2 + 0.004);   // back panel (red)

  // --- the inside in red: thin liners on the inner faces, so the edges stay anthracite
  const L = 0.003, inD = D - 0.012;
  box(L, H - T - 0.002, inD, red, -W / 2 + T + L / 2, Y0 + T + (H - T) / 2, 0.002, false);
  box(L, H - T - 0.002, inD, red, W / 2 - T - L / 2, Y0 + T + (H - T) / 2, 0.002, false);
  box(W - 2 * T, L, inD, red, 0, Y0 + T + L / 2, 0.002, false);
  // one shelf, at mid height
  box(W - 2 * T - 0.004, T, D - 0.05, red, 0, Y0 + H * 0.52, -0.02);
  // a little warm light inside, so the red isn't flat
  const p = new THREE.PointLight(0xffc48a, 0.06, 0.6, 2);
  p.position.set(0, Y0 + H * 0.8, -0.1);
  unit.add(p);

  // --- 4 black legs with a wider foot
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (W / 2 - 0.035), z = sz * (D / 2 - 0.06);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, LEG - 0.02, 24), black);
    leg.position.set(x, 0.02 + (LEG - 0.02) / 2, z);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.02, 24), black);
    foot.position.set(x, 0.01, z);
    leg.castShadow = foot.castShadow = true;
    unit.add(leg, foot);
  }

  // --- the door: hinged on the left front edge, opened wide (like the photo).
  //     A pivot group sits on the hinge; the door lives inside it, so turning the group = opening.
  const hinge = new THREE.Group();
  hinge.position.set(-W / 2, Y0, D / 2 + 0.002);
  unit.add(hinge);
  const DT = 0.019;
  const door = new THREE.Mesh(new RoundedBoxGeometry(W - 0.003, H - 0.003, DT, 3, 0.0015), shell);
  door.position.set((W - 0.003) / 2, H / 2, DT / 2);
  door.castShadow = door.receiveShadow = true;
  hinge.add(door);
  // the black bar handle, across the top of the door (seen on the outer face)
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 16), black);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(W / 2, H - 0.05, DT + 0.025);
  hinge.add(bar);
  for (const o of [-0.09, 0.09]) {                                     // its two little feet
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.025, 12), black);
    f.rotation.x = Math.PI / 2;
    f.position.set(W / 2 + o, H - 0.05, DT + 0.0125);
    hinge.add(f);
  }
  hinge.rotation.y = -1.75;                                            // ~100° open


  return scene;
}
