(function (V) {
  'use strict';
  // ==========================================
  // LOUNGE CHAIR  (S-curve ribbon, puffy faces)
  // ==========================================

  // Centre-line of the ribbon, side view: [x = front->back, y = height]
  const CHAIR_PATH = [
    [0.14, 0.10],   // front foot (end)
    [0.14, 0.22],
    [0.18, 0.32],
    [0.30, 0.36],   // front curl (highest point of the front)
    [0.50, 0.32],   // seat starts going down
    [0.70, 0.26],
    [0.88, 0.22],   // lowest point of the seat
    [1.00, 0.30],   // backrest starts rising
    [1.08, 0.48],
    [1.17, 0.66],   // slanted backrest
    [1.26, 0.77],
    [1.37, 0.81],   // top of the backrest
    [1.48, 0.77],
    [1.534, 0.684], // top curl going down
    [1.54, 0.60],
    [1.54, 0.36],   // back slab
    [1.54, 0.10]    // back foot (end)
  ];

  const CHAIR = {
    width:     0.95,   // chair width (extrusion)
    thickness: 0.09,   // ribbon thickness (final ≈ thickness + 2*bevel)
    bevel:     0.03,   // soft edge size
    bulge:     0.03,   // puff amount (0 = flat)
    round:     0.6     // lower = fuller bubble
  };

  // ---------- helper 1: puffs the ribbon faces outward ----------
  function chairPuff(geometry, shape, depth, bulge, round, bevel) {
    if (bulge <= 0) return;

    const pts = shape.getPoints(1);
    if (pts.length > 1 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-6) pts.pop();

    const n = pts.length;
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      area += a.x * b.y - b.x * a.y;
    }
    const sign = area > 0 ? 1 : -1;

    const segs = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const dx = b.x - a.x, dy = b.y - a.y;
      const l = Math.hypot(dx, dy) || 1e-9;
      segs.push({ ax: a.x, ay: a.y, dx, dy, l2: l * l, nx: sign * dy / l, ny: -sign * dx / l });
    }

    const pos = geometry.attributes.position;
    const total = depth + 2 * bevel;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);

      let best = null, bd = Infinity;
      for (const s of segs) {
        const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2));
        const ex = x - (s.ax + t * s.dx), ey = y - (s.ay + t * s.dy);
        const d = ex * ex + ey * ey;
        if (d < bd) { bd = d; best = s; }
      }

      const u = Math.max(0, Math.min(1, (z + bevel) / total));
      const w = Math.pow(Math.max(0, Math.sin(Math.PI * u)), round) * bulge;

      pos.setXY(i, x + best.nx * w, y + best.ny * w);
    }
    pos.needsUpdate = true;
  }

  // ---------- helper 2: smooth normals (removes uv) ----------
  function chairWeld(geo) {
    geo.deleteAttribute('normal');
    geo.deleteAttribute('uv');

    const p = geo.attributes.position;
    const map = new Map(), out = [], idx = [];

    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = Math.round(x * 1e4) + '_' + Math.round(y * 1e4) + '_' + Math.round(z * 1e4);
      let j = map.get(k);
      if (j === undefined) { j = out.length / 3; map.set(k, j); out.push(x, y, z); }
      idx.push(j);
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    geo.setIndex(idx);
  }

  // ---------- main: builds the chair ----------
  function createLoungeChair(options = {}) {

    const {
      name      = 'lounge-chair',
      material  = new THREE.MeshStandardMaterial({ color: 0x8a9b68, roughness: 0.92 }), // placeholder
      x = 0, y = 0, z = 0,
      rotationY = 0,
      scale     = 1,
      parent    = null          // e.g. pass `sofa` or `scene` to auto-add
    } = options;

    const T = CHAIR.thickness, BS = CHAIR.bevel, h = T / 2;

    // 1) centre-line -> smooth curve
    const curve = new THREE.CatmullRomCurve3(
      CHAIR_PATH.map(p => new THREE.Vector3(p[0], p[1], 0)),
      false, 'centripetal'
    );
    const c = curve.getPoints(220);
    const n = c.length;

    // 2) offset both sides to give the ribbon thickness
    const left = [], right = [];
    for (let i = 0; i < n; i++) {
      const a = c[Math.max(i - 1, 0)], b = c[Math.min(i + 1, n - 1)];
      const tx = b.x - a.x, ty = b.y - a.y;
      const l = Math.hypot(tx, ty) || 1e-9;
      const nx = -ty / l, ny = tx / l;
      left.push(new THREE.Vector2(c[i].x + nx * h, c[i].y + ny * h));
      right.push(new THREE.Vector2(c[i].x - nx * h, c[i].y - ny * h));
    }

    // 3) closed outline with rounded end caps (the two feet)
    const K = 12;
    const outline = [...left];

    const e0 = c[n - 2], e1 = c[n - 1];
    const th1 = Math.atan2(e1.y - e0.y, e1.x - e0.x);
    for (let k = 1; k < K; k++) {
      const a = th1 + Math.PI / 2 - Math.PI * k / K;
      outline.push(new THREE.Vector2(e1.x + Math.cos(a) * h, e1.y + Math.sin(a) * h));
    }

    for (let i = n - 1; i >= 0; i--) outline.push(right[i]);

    const s0 = c[0], s1 = c[1];
    const th0 = Math.atan2(s1.y - s0.y, s1.x - s0.x);
    for (let k = 1; k < K; k++) {
      const a = th0 - Math.PI / 2 - Math.PI * k / K;
      outline.push(new THREE.Vector2(s0.x + Math.cos(a) * h, s0.y + Math.sin(a) * h));
    }

    const shape = new THREE.Shape(outline);

    // 4) extrude across the chair width
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: CHAIR.width,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 16,
      bevelSize: BS,
      bevelThickness: BS
    });

    // 5) puffy faces + smooth shading
    chairPuff(geometry, shape, CHAIR.width, CHAIR.bulge, CHAIR.round, BS);
    chairWeld(geometry);

    // 6) centre on origin, feet on the floor
    geometry.computeBoundingBox();
    const bb = geometry.boundingBox;
    geometry.translate(
      -(bb.min.x + bb.max.x) / 2,
      -bb.min.y,
      -(bb.min.z + bb.max.z) / 2
    );
    geometry.computeVertexNormals();

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotationY;
    mesh.scale.setScalar(scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    if (parent) parent.add(mesh);
    return mesh;
  }

  // ==========================================
  // BUILD ROOM
  // ==========================================
  V.buildRoom = function buildRoom() {

    const T = V.textures;
    const root = new THREE.Group(); root.name = 'veyra-room';

    // ---- key dimensions (m) ----
    const H = 2.84, TOP = 3.05;           // ceiling underside (dropped panel) / top of walls
    const REC = 2.94;                     // underside of the higher, recessed ceiling (tray ceiling)
    const WIN_X0 = 0.38, WIN_X1 = 3.31;   // window opening along x (wall at z 5.95–6.21)

    // ---- materials ----
    const mats = {};
    const mat = (name, o) => (mats[name] = new THREE.MeshStandardMaterial(Object.assign({ name, roughness: 0.9, metalness: 0 }, o)));
    const plaster = (rx, ry) => T.get('plaster', rx, ry);
    mats.plaster = mat('wall lime', { map: plaster(3, 1.3) });
    mat('wood', { map: T.get('wood', 1, 1) });
    mat('Beauford Flagstone Natural Stone Flooring', { map: T.get('stone', 5, 3) });
    mat('painting', { map: T.get('painting', 1, 1), roughness: 0.8 });
    mat('Glass_Basic_1', { color: 0xfffafa, transparent: true, opacity: 0.25, roughness: 0, side: THREE.DoubleSide });
    mat('[Color_009]', { color: 0x151515, roughness: 0.5, metalness: 0.4 });
    mat('curtain', { color: 0xf3ece0, transparent: true, opacity: 0.62, side: THREE.DoubleSide });
    mat('sofa', { color: "#a89978", roughness: 0.95 });
    mat('armchair', { color: "#abcc52", roughness: 0.95 });
    mat('JianE_Mtl_2021914957202752_1__Marble', { color: 0xf1ece4, roughness: 0.18 });
    mat('table base', { color: 0xc9a77a, roughness: 0.6 });
    mat('centre table lamp', { color: 0xffefc2 });
    mat('SDT-2800 K', { color: 0xffb25b });
    mat('Steel_ Copper_ Metal_ Aluminium', { color: 0x222222, roughness: 0.4, metalness: 0.8 });
    mat('spotlight', { color: 0xffd6a5 });
    mat('Emissive WALL', { color: 0xffc98a });
    mat('Licuala_Grandis_Leaf2', { map: T.get('leaf', 1, 1), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });
    mat('trunk', { color: 0x6c5a3c, roughness: 0.9 });
    mat('[Color_F13]', { color: 0x77994f });

    const loadTex = (file, rx, ry) => {
      const t = new THREE.TextureLoader().load('./MODELSWEBSITE/' + file);
      t.encoding = THREE.sRGBEncoding;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      return t;
    };

    mat('left wall', { map: loadTex('wall_lime.jpg', 2, 2), roughness: 0.9 });

    // painting artwork (cropped to the frame, never stretched)
    mats.painting.map = new THREE.TextureLoader().load('./MODELSWEBSITE/Color_A01.jpg', (t) => {
      const r = (t.image.width / t.image.height) / (0.84 / 1.28);   // image shape / frame shape
      t.repeat.set(Math.min(1, 1 / r), Math.min(1, r));
      t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2);
    });
    mats.painting.map.encoding = THREE.sRGBEncoding;

    // right wall + brown arch panel (wood)
    mat('adjacent wall', { map: loadTex('wood.jpg', 2, 2), bumpMap: loadTex('wood.jpg', 2, 2), bumpScale: 0, roughness: 0.9 });

    // ceiling
    mat('ceiling wall', { map: loadTex('wall_lime.jpg', 2, 2), roughness: 0.9 });

    // courtyard stone wall (also used for the brown fins on the right wall)
    mat('court wall', { map: loadTex('Beauford_Flagstone_Natural_Stone_Flooring.jpg', 0.5, 0.5), roughness: 0.9 });

    // floor  (name must contain "Dunstone" so material.js makes it glossy)
    mat('Dunstone floor', { map: loadTex('Dunstone___Contract__limestone_stone_effect_ceramic___Ceramiche_Keope.jpg', 2, 2) });
    mat('ground floor', { map: loadTex('_56_ground_texture-seamless.webp', 1, 1), roughness: 0.9 });

    // rug  (centre must be set, otherwise the rotation drags the image sideways)
    {
      const rugTex = loadTex('rug.webp', 1, 1);
      rugTex.center.set(0.5, 0.5);
      rugTex.rotation = Math.PI / -2;
      mat('rug', { map: rugTex, roughness: 1 });
    }

    // ---- helpers ----
    const add = (mesh, name, parent) => { mesh.name = name; (parent || root).add(mesh); return mesh; };
    const slab = (x0, x1, y0, y1, z0, z1, m, name, parent) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
      mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      return add(mesh, name, parent);
    };
    const withRepeat = (m, rx, ry) => { const c = m.clone(); if (m.map) { c.map = m.map.clone(); c.map.needsUpdate = true; c.map.repeat.set(rx, ry); } c.name = m.name; return c; };

    // ================= FLOOR, CEILING, OUTER WALLS =================
    slab(0, 8.5, -0.1, 0, 0, 6.0, mats['Dunstone floor'], 'floor');
    slab(0.23, 5.85, -0.1, 0, 6.0, 9.18, withRepeat(mats['Dunstone floor'], 5, 3), 'courtyard-floor');

    // ================= COURTYARD PLANTER (banana plant, fan palms, grasses, rocks) =================
    {
      const gr = new THREE.Group(); gr.name = 'courtyard-planter'; root.add(gr);
      const std = (name, color, o) => new THREE.MeshStandardMaterial(Object.assign(
        { name, color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.8 }, o));
      const keep = (mesh) => { mesh.userData.noOutline = true; return mesh; };

      // positions, sizes and shapes measured from plants.glb (cm). The GLB itself is NOT loaded.
      const DATA = {"blades":[[[116,287,775,129,270,765],[104,256,769,139,243,757],[107,206,775,138,208,750],[109,196,778,140,192,750],[120,156,791,142,147,751],[129,132,799,140,121,758],[148,103,797,142,112,760],[145,95,810,156,75,770],[163,51,812,160,55,780]],[[159,38,802,174,45,816],[157,50,785,173,67,801],[158,57,776,175,77,792],[161,62,767,175,94,777],[166,82,744,177,99,772],[172,87,735,180,111,756],[176,99,723,181,119,747],[188,107,712,186,130,731],[195,118,703,191,138,718]],[[126,309,755,166,314,756],[126,288,764,178,290,762],[130,279,769,187,269,764],[141,244,779,193,246,768],[146,224,781,193,232,773],[150,193,791,198,192,780],[150,165,794,197,184,782],[158,139,798,195,144,788],[158,133,799,193,130,786]],[[118,30,870,129,23,876],[122,50,862,136,30,874],[124,55,857,142,39,872],[131,60,848,147,36,867],[136,64,842,151,41,862],[137,64,840,158,45,855],[143,66,835,168,55,848],[151,61,827,173,53,841],[161,53,822,177,50,831]],[[223,96,793,204,102,780],[230,112,794,204,116,779],[242,132,793,212,141,771],[246,144,791,214,147,770],[259,168,785,221,164,768],[263,177,782,238,190,761],[274,200,774,243,204,758],[278,207,771,256,222,749],[286,222,762,262,229,745]],[[226,112,766,240,110,800],[236,124,758,251,122,800],[242,128,754,266,128,797],[260,150,747,278,143,792],[266,159,746,291,156,785],[281,174,740,309,173,775],[300,198,733,318,182,772],[314,206,729,330,199,764],[326,214,725,344,211,753]],[[176,93,774,213,95,783],[175,106,763,218,114,778],[176,111,758,224,112,768],[181,134,744,227,128,758],[184,145,740,230,141,748],[191,172,720,233,160,731],[193,183,714,235,170,724],[199,193,703,236,187,714],[204,202,693,237,201,698]],[[118,158,855,138,159,872],[120,154,848,148,151,860],[127,138,835,155,142,853],[128,129,830,158,136,848],[134,123,826,167,118,839],[145,100,814,172,113,838],[145,97,814,178,96,831],[153,84,811,180,88,825],[160,71,810,182,78,822]],[[99,238,841,108,241,870],[112,226,830,122,230,861],[118,210,820,128,208,857],[124,192,814,136,195,853],[129,186,813,155,173,845],[138,170,808,161,160,840],[145,149,804,165,148,839],[154,131,803,170,130,831],[159,116,805,171,112,828]],[[81,201,765,84,204,794],[93,187,763,91,197,796],[97,180,764,106,180,797],[110,159,764,110,167,798],[114,151,765,126,143,804],[126,129,768,132,127,806],[130,118,768,133,122,806],[138,99,775,141,106,804],[141,85,779,144,87,802]],[[202,42,802,201,43,782],[212,48,807,208,44,780],[221,50,809,217,44,780],[224,51,809,228,36,781],[234,50,809,238,35,785],[240,46,808,244,27,781],[246,40,810,251,28,782],[258,36,805,257,21,784],[265,18,800,262,14,788]],[[59,26,836,75,13,865],[66,38,825,81,34,875],[69,42,824,94,46,874],[80,54,816,98,53,872],[89,48,812,112,63,868],[94,65,810,118,69,865],[117,55,801,125,73,861],[127,53,802,141,77,848],[145,35,804,149,70,844]],[[176,132,775,206,126,797],[177,138,774,207,140,799],[178,163,765,216,178,797],[184,190,763,220,186,796],[192,219,753,226,224,787],[194,238,747,232,237,784],[199,272,732,234,259,776],[202,281,726,232,280,768],[210,300,720,232,304,754]],[[62,107,807,70,107,848],[72,117,799,74,111,851],[84,125,796,88,120,853],[90,128,794,94,125,852],[98,121,792,110,132,852],[117,137,789,117,136,851],[125,128,787,135,140,844],[138,117,791,144,138,840],[147,103,792,152,130,837]],[[38,189,831,29,185,799],[50,180,832,46,173,793],[64,172,832,58,157,789],[82,149,831,67,148,788],[96,138,830,86,132,784],[106,123,830,98,119,782],[120,106,829,110,105,781],[126,102,828,121,109,782],[137,90,822,130,91,785]],[[216,85,762,232,93,790],[218,88,752,240,98,787],[226,91,744,251,100,781],[232,95,740,257,103,776],[242,101,735,273,110,763],[256,109,726,280,113,758],[263,114,721,289,120,750],[274,120,715,297,123,743],[287,123,710,299,131,736]]],"ribs":[[[136,328,740],[154,253,748],[166,192,760],[177,99,787],[180,35,801],[178,-24,802]],[[132,37,864],[158,56,837],[161,54,834],[172,43,822],[175,36,817],[178,23,811],[181,4,807]],[[182,-28,797],[192,20,795],[208,68,786],[216,84,780],[264,180,752],[289,231,738]],[[187,-2,797],[201,46,792],[214,75,786],[248,116,773],[275,144,763],[303,173,751],[334,202,738]],[[182,-12,802],[183,31,796],[189,73,781],[195,100,764],[203,130,742],[210,161,719],[219,193,693]],[[123,158,871],[137,128,855],[146,106,844],[170,52,815],[180,14,803],[179,-18,798]],[[93,239,864],[114,196,850],[128,164,841],[164,85,817],[178,29,807],[179,-17,801]],[[61,208,779],[87,161,782],[135,73,791],[143,59,791],[160,15,793],[165,-28,794]],[[177,4,790],[184,23,793],[192,33,792],[203,39,793],[215,43,793],[252,25,794]],[[89,31,847],[122,56,830],[139,47,820],[152,32,814],[158,19,810],[164,-1,806],[171,-32,801]],[[169,-23,796],[177,35,796],[193,96,785],[218,184,758],[226,243,741],[231,317,720]],[[33,177,817],[64,149,813],[93,121,810],[119,94,808],[151,55,806],[163,27,804],[175,-17,803]],[[181,30,798],[194,55,788],[204,69,780],[229,85,764],[249,96,752],[270,107,738],[292,116,723]]],"palm":[[103,48,712,16,20,-30,-31,22,-2],[100,38,743,15,-7,-15,-11,1,-11],[136,60,731,-2,-23,-42,-26,-36,21]]};
      gr.scale.setScalar(0.83);                      // fits the whole planter inside the window
      gr.position.set(-0.047, 0.012, 1.084);

      const soil = std('planter soil', 0x42372f), edge = std('planter edge', 0x3d3a3c);
      keep(slab(0.89, 4.0, -0.012, -0.002, 7.16, 8.3, soil, 'soil', gr));
      [[0.84, 4.05, 7.12, 7.16], [0.84, 4.05, 8.3, 8.34], [0.84, 0.89, 7.16, 8.3], [4.0, 4.05, 7.16, 8.3]]
        .forEach((b) => keep(slab(b[0], b[1], -0.012, 0.008, b[2], b[3], edge, 'border', gr)));

      // all foliage goes into ONE mesh (vertex colours) = one draw call
      const P = [], C = [];
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
      const tri = (a, b, c, col) => [a, b, c].forEach((v) => { P.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b); });
      const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
      const tone = (hex) => new THREE.Color(hex).offsetHSL(0, 0, (rnd() - 0.5) * 0.06).convertSRGBToLinear();
      const stalk = (from, to, r, col) => {
        const s = V3(r, 0, 0), t = V3(0, 0, r);
        [s, t].forEach((o) => quad(from.clone().sub(o), from.clone().add(o),
          to.clone().addScaledVector(o, 0.4), to.clone().addScaledVector(o, -0.4), col));
      };

      const pt = (r, o) => V3(r[o] / 100, r[o + 1] / 100, r[o + 2] / 100);

      // banana leaves: blade strips + pale midribs
      DATA.blades.forEach((blade) => {
        const col = tone(0x566b32), col2 = col.clone().multiplyScalar(0.82);
        const n = blade.length - 1;
        const edgeAt = (i, o) => {                   // pointed ends
          const p = pt(blade[i], o);
          return (i === 0 || i === n) ? p.lerp(pt(blade[i], 0).add(pt(blade[i], 3)).multiplyScalar(0.5), 0.75) : p;
        };
        for (let i = 0; i < n; i++) {
          [[0, col], [3, col2]].forEach(([o, c]) => {
            const E = edgeAt(i, o), E2 = edgeAt(i + 1, o);
            const M = edgeAt(i, 0).add(edgeAt(i, 3)).multiplyScalar(0.5);
            const M2 = edgeAt(i + 1, 0).add(edgeAt(i + 1, 3)).multiplyScalar(0.5);
            const gap = rnd() < 0.35 ? 0.2 : 1;      // narrow tear near the far end of a segment
            const A = E.clone().lerp(E2, 0.8), Mm = M.clone().lerp(M2, 0.8);
            quad(M, E, A, Mm, c);
            quad(Mm, Mm.clone().lerp(A, gap), E2, M2, c);
          });
        }
      });
      DATA.ribs.forEach((rib) => {
        const col = tone(0xa5aa72);
        for (let i = 0; i < rib.length - 1; i++) stalk(pt(rib[i], 0), pt(rib[i + 1], 0), 0.018 - i * 0.0026, col);
      });

      // thin grey-green palm (right)
      const fans = (list, base, hex, jag) => list.forEach((f) => {
        const c = pt(f, 0), u = pt(f, 3), v = pt(f, 6), n = 30;
        const col = tone(hex), dark = col.clone().multiplyScalar(0.75);
        const rim = (k) => {
          const a = (k / n) * Math.PI * 2, r = k % 2 ? 1 : jag;
          return c.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r);
        };
        const hub = c.clone().lerp(base, 0.12);
        for (let k = 0; k < n; k++) tri(hub, rim(k), rim(k + 1), k % 2 ? col : dark);
        stalk(base, hub, 0.012, tone(0x5d7044));
      });
      fans(DATA.palm, V3(1.2, 0.02, 7.5), 0x5f8062, 0.35);

      // grass clumps and spiky silver bushes
      const clump = (x, z, n, len, spread, hex) => {
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.283, s = spread * (0.3 + rnd());
          const base = V3(x, 0, z);
          const tip = V3(x + Math.cos(a) * s, len * (0.4 + rnd() * 0.6), z + Math.sin(a) * s * 0.7);
          const w = V3(-Math.sin(a) * 0.012, 0, Math.cos(a) * 0.012);
          const mid = base.clone().lerp(tip, 0.55); mid.y += len * 0.18;
          const col = tone(hex);
          quad(base.clone().sub(w), base.clone().add(w), mid.clone().add(w), mid.clone().sub(w), col);
          tri(mid.clone().sub(w), mid.clone().add(w), tip, col);
        }
      };
      // silver-cream spiky bushes, dark grass, ground cover, yellow shrub, white flowers
      [[1.72, 7.62], [2.07, 7.41]].forEach(([x, z]) => {
        clump(x, z, 110, 0.36, 0.24, 0xf1f0c4);
        clump(x, z, 50, 0.22, 0.22, 0xb4ca8d);
      });
      [[2.1, 8.04], [2.36, 7.39], [3.81, 7.35], [1.1, 7.31], [1.26, 8.07]]
        .forEach(([x, z]) => clump(x, z, 80, 0.3, 0.22, 0x2c441c));
      [[1.87, 7.52], [2.82, 7.52], [3.55, 7.89]].forEach(([x, z]) => clump(x, z, 70, 0.13, 0.26, 0x84913f));
      for (let i = 0; i < 420; i++) {                // small leaves of the yellow shrub
        const p = V3(1.02 + (rnd() - 0.5) * 0.34, 0.2 + rnd() * 0.52, 7.8 + (rnd() - 0.5) * 0.3);
        tri(p, p.clone().add(V3(0.035, 0.012, 0)), p.clone().add(V3(0.01, 0.038, 0.012)), tone(i % 4 ? 0x77861a : 0x6b3d14));
      }
      for (let i = 0; i < 90; i++) {
        const p = V3(1.95 + rnd() * 1.75, 0.02 + rnd() * 0.09, 7.5 + rnd() * 0.5);
        tri(p, p.clone().add(V3(0.022, 0, 0)), p.clone().add(V3(0.011, 0.022, 0)), tone(0xf6f3e8));
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      geo.computeVertexNormals();
      add(keep(new THREE.Mesh(geo, std('planter foliage', 0xffffff, {
        vertexColors: true, side: THREE.DoubleSide, roughness: 0.65, emissive: new THREE.Color(0x030602)
      }))), 'foliage', gr);

      const rock = std('planter rock', 0xb8b4aa, { flatShading: true });
      [[3.26, 7.48, 0.09], [3.52, 8.18, 0.09], [1.38, 7.5, 0.09]].forEach(([x, y, r]) => {
        const m = keep(new THREE.Mesh(new THREE.DodecahedronGeometry(r), rock));
        m.position.set(x, r * 0.7, y); m.scale.y = 0.85; add(m, 'rock', gr);
      });
    }

    // tray ceiling: higher outer slab + thin dropped panel in the middle, LED strip hides in the gap
    slab(0, 6.11, REC, TOP, 0, 6.21, mats['ceiling wall'], 'ceiling');
    slab(0.38, 5.73, H, 2.90, 0.38, 5.77, mats['ceiling wall'], 'ceiling-drop');
    slab(WIN_X0, WIN_X1, H, REC, 5.95, 6.21, mats['ceiling wall'], 'window-lintel');   // closes the strip above the glass

    slab(0, 0.23, 0, TOP, 0, 9.18, mats['left wall'], 'wall-left');
    slab(5.85, 6.11, 0, TOP, 6.0, 9.18, withRepeat(mats.plaster, 2, 1.4), 'courtyard-wall-right');
    slab(0.23, 5.85, 0, TOP, 8.95, 9.18, withRepeat(mats['court wall'], 6, 3), 'courtyard-stone-wall');
    // a plain warm wall behind the arch so the orbit never shows a void
    slab(8.5, 8.6, 0, TOP, 0, 3.2, withRepeat(mats.plaster, 3, 1.4), 'adjacent-room-wall');

    // ================= RIGHT WALL: base wall with an arch opening =================
    {
      const s = new THREE.Shape();
      s.moveTo(0, 0); s.lineTo(0.45, 0); s.lineTo(0.45, 1.75); s.absarc(1.0, 1.75, 0.55, Math.PI, 0, true); s.lineTo(1.55, 0);
      s.lineTo(6.0, 0); s.lineTo(6.0, TOP); s.lineTo(0, TOP); s.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: false, curveSegments: 24 });
      g.rotateY(-Math.PI / 2); g.translate(6.11, 0, 0);          // shape x -> world z, extrusion -> -x
      add(new THREE.Mesh(g, withRepeat(mats['adjacent wall'], 1, 1)), 'wall-right-arch');
    }

    // ================= BROWN RAISED ARCH PANEL (frame around the arch) =================
    {
      const outer = new THREE.Shape();
      outer.moveTo(0, 0); outer.lineTo(0.45, 0); outer.lineTo(0.45, 1.75); outer.absarc(1.0, 1.75, 0.55, Math.PI, 0, true); outer.lineTo(1.55, 0);
      outer.lineTo(2.25, 0); outer.lineTo(2.25, TOP); outer.lineTo(0, TOP); outer.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(outer, { depth: 0.08, bevelEnabled: false, curveSegments: 48 });
      g.rotateY(-Math.PI / 2); g.translate(5.85, 0, 0);
      const m = mats['adjacent wall'].clone(); m.side = THREE.DoubleSide;
      add(new THREE.Mesh(g, m), 'brown-raised-arch-panel');
    }

    // ================= RIGHT WALL PANELLING =================
    // RULE: the room side of the right wall ends at z = 5.95 (window wall). Keep  z + width  <= 5.95.

    // beige stone/plaster panels
    const wallPanels = [
      { z: 2.1,  width: 1.35 },
      { z: 4.15, width: 0.4 }
    ];
    wallPanels.forEach((p, i) => {
      slab(5.845, 5.85, 0, TOP, p.z, p.z + p.width, mats['left wall'], 'wall-accent-panel-' + i);
    });

    // brown fins (each is  { z: start, width })
    const brownPanels = [
      { z: 3.45,  width: 0.70 },
      { z: 4.47,  width: 0.065 },
      { z: 4.555, width: 0.065 },
      { z: 4.64,  width: 0.13 },
      { z: 4.81,  width: 0.066 },
      { z: 4.896, width: 0.066 },
      { z: 4.982, width: 0.066 },
      { z: 5.068, width: 0.15 },
      { z: 5.238, width: 0.066 },
      { z: 5.324, width: 0.066 },
      { z: 5.41,  width: 0.066 },
      { z: 5.496, width: 0.066 },
      { z: 5.582, width: 0.13 },
      { z: 5.732, width: 0.066 },
      { z: 5.818, width: 0.066 },
      { z: 5.904, width: 0.046 }       // ends exactly at 5.95
    ];
    brownPanels.forEach((p, i) => {
      slab(5.805, 5.85, 0, 2.95, p.z, p.z + p.width, mats['adjacent wall'], 'brown-wall-panel-' + i);
    });

    // ================= WINDOW WALL (z 5.95–6.21) =================
    slab(WIN_X1, 6.11, 0, TOP, 5.95, 6.21, withRepeat(mats['adjacent wall'], (6.11 - WIN_X1) / 0.8, 1 / TOP), 'window-wall-wood');

    // ================= WINDOW WALL — BROWN VERTICAL PANELS =================
    const windowBrownPanels = [
      { x: 3.31, width: 0.7 },
      { x: 4.41, width: 0.44 },
      { x: 4.89, width: 0.06 },
      { x: 4.99, width: 0.06 },
      { x: 5.09, width: 0.06 },
      { x: 5.19, width: 0.92 }
    ];
    windowBrownPanels.forEach((p, i) => {
      slab(p.x, p.x + p.width, 0, 2.95, 5.90, 5.95, mats['adjacent wall'], 'window-brown-panel-' + i);
    });

    const windowBeigePanels = [
      { x: 4.01, width: 0.4 }
    ];
    windowBeigePanels.forEach((p, i) => {
      slab(p.x, p.x + p.width, 0, TOP, 5.945, 5.95, mats['left wall'], 'window-beige-panel-' + i);
    });

    slab(0, WIN_X0, 0, TOP, 5.95, 6.21, withRepeat(mats.plaster, 0.5, 1.4), 'window-wall-left');
    const frame = mats['[Color_009]'];
    [WIN_X0, 1.37, 2.33, WIN_X1].forEach((x, i) => slab(x - 0.025, x + 0.025, 0, H, 6.02, 6.1, frame, 'sliding door_' + i));
    slab(WIN_X0, WIN_X1, H - 0.05, H, 6.02, 6.1, frame, 'sliding door_top');
    slab(WIN_X0, WIN_X1, 0, 0.05, 6.02, 6.1, frame, 'sliding door_bottom');
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN_X1 - WIN_X0, H), mats['Glass_Basic_1']);
    glass.position.set((WIN_X0 + WIN_X1) / 2, H / 2, 6.06); add(glass, 'window glass');

    // ================= LED COVE (disabled) =================
    // {
    //   const cove = mats['Emissive WALL'], cy0 = REC - 0.025, cy1 = REC - 0.005;
    //   slab(0.26, 0.34, cy0, cy1, 0.26, 5.86, cove, 'cove-left');
    //   slab(5.77, 5.82, cy0, cy1, 0.26, 5.86, cove, 'cove-right');
    //   slab(0.26, 5.82, cy0, cy1, 5.79, 5.86, cove, 'cove-back');
    //   slab(0.26, 5.82, cy0, cy1, 0.26, 0.34, cove, 'cove-front');
    // }

    // ================= CEILING DOWNLIGHTS =================
    [[0.74, 0.8], [0.74, 3.08], [0.74, 5.37], [5.37, 0.8], [5.37, 3.08], [5.37, 5.37], [3.05, 1.92], [3.05, 4.21]].forEach(([x, z], i) => {
      const gr = new THREE.Group(); gr.name = 'Spotlight_' + i; root.add(gr);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), mats.spotlight);
      m.position.set(x, H - 0.01, z); add(m, 'fixture', gr);
    });

    // ================= PAINTING on the right wall =================
    slab(5.8, 5.85, 0.78, 2.12, 2.365, 3.265, frame, 'painting-frame');
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.28), mats.painting);
    art.rotation.y = -Math.PI / 2;
    art.position.set(5.795, 1.45, 2.815);
    add(art, 'painting');

    // ================= RUG =================
    slab(1.96, 5.15, 0, 0.01, 1.72, 5.72, mats.rug, 'rug');

    // ================= CURTAIN =================
    {
      const x0 = 0.23, x1 = 1.63, pleats = 26, amp = 0.045, z = 5.86, yTop = H;
      const P = [];
      for (let i = 0; i <= pleats * 2; i++) P.push([x0 + (x1 - x0) * i / (pleats * 2), z + (i % 2 ? amp : -amp)]);
      const pos = [], uv = [];
      for (let i = 0; i < P.length - 1; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1], u0 = i / (P.length - 1), u1 = (i + 1) / (P.length - 1);
        pos.push(ax, 0, az, bx, 0, bz, bx, yTop, bz, ax, 0, az, bx, yTop, bz, ax, yTop, az);
        uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      add(new THREE.Mesh(g, mats.curtain), 'cortina');                 // node name + material "curtain" = what curtains.js looks for
      slab(x0, x1, yTop - 0.05, yTop, z - 0.06, z + 0.06, frame, 'rail-top');
    }

    // ================= BUBBLE FLOOR LAMP =================
    {
      const gr = new THREE.Group(); gr.name = 'bubble-lamp'; root.add(gr);
      const LX = 3.58, LZ = 5.75;           // lamp position
      const RX = 0.12, RY = 0.134;          // globe half-width / half-height

      // warm lamp globes: side shading + darker edges give the round 3D look (no reflections)
      const opal = new THREE.ShaderMaterial({
        name: 'bubble opal',
        vertexShader: `
          varying vec3 vN; varying vec3 vV; varying float vY;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vN = normalMatrix * normal; vV = -mv.xyz; vY = position.y / ${RY.toFixed(3)};
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          varying vec3 vN; varying vec3 vV; varying float vY;
          void main() {
            vec3 n = normalize(vN);
            float side = dot(n, normalize(vec3(-0.45, 0.35, 0.82))) * 0.5 + 0.5;   // light from upper left
            float face = max(dot(n, normalize(vV)), 0.0);
            vec3 col = mix(vec3(0.70, 0.62, 0.51), vec3(0.92, 0.85, 0.73), smoothstep(0.2, 0.75, side));
            col = mix(col, vec3(0.99, 0.95, 0.86), smoothstep(0.7, 1.0, side));
            col *= mix(0.74, 1.0, smoothstep(0.0, 0.7, face));                      // round edge
            col *= 1.0 - 0.22 * smoothstep(0.6, 1.0, abs(vY));                      // gap between globes
            gl_FragColor = vec4(col, 1.0);
          }`
      });
      // solid rough silver: fixed matte shading with fine grain, so the top never turns white
      const silver = new THREE.ShaderMaterial({
        name: 'lamp silver matte',
        vertexShader: `
          varying vec3 vW; varying vec3 vP;
          void main() {
            vW = mat3(modelMatrix) * normal; vP = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          varying vec3 vW; varying vec3 vP;
          void main() {
            vec3 n = normalize(vW);
            float d = dot(n, normalize(vec3(-0.6, 0.45, -0.65))) * 0.5 + 0.5;
            float grain = fract(sin(dot(floor(vP * 250.0), vec3(12.99, 78.23, 37.72))) * 43758.55) - 0.5;
            vec3 col = mix(vec3(0.36, 0.37, 0.39), vec3(0.66, 0.67, 0.69), d) + grain * 0.06;
            gl_FragColor = vec4(col, 1.0);
          }`
      });

      const part = (geo, material, y, name) => {
        const m = new THREE.Mesh(geo, material);
        m.position.set(LX, y, LZ);
        m.userData.noOutline = true;        // keeps the black edge lines off the lamp
        add(m, name, gr);
      };
      const globe = new THREE.SphereGeometry(RX, 40, 28);
      globe.scale(1, RY / RX, 1);
      for (let i = 0; i < 5; i++) part(globe.clone(), opal, 0.165 + i * 0.26, 'bubble_' + i);

      part(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 48), silver, 0.0175, 'base');
      part(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 12), silver, 1.385, 'stem');
    }

    // ================= COURTYARD PLANTING (disabled — remove the /* and */ lines to turn it back on) =================
    
    // {
    //      const gr = new THREE.Group();
    //   gr.name = 'courtyard-plants';
    //   root.add(gr);

    //   // Create leaf geometry only once and reuse it
    //   const leafGeometry = new THREE.PlaneGeometry(0.55, 1.8, 1, 8);
    //   const leafPositions = leafGeometry.attributes.position;

    //   for (let k = 0; k < leafPositions.count; k++) {
    //     const t = (leafPositions.getY(k) + 0.9) / 1.8;
    //     leafPositions.setZ(k, -0.25 * t * t);
    //   }

    //   leafGeometry.translate(0, 0.9, 0);
    //   leafGeometry.computeVertexNormals();

    //   const palm = (x, z, scale, leaves) => {
    //     const trunk = new THREE.Mesh(
    //       new THREE.CylinderGeometry(0.05, 0.08, 1.0, 10),
    //       mats.trunk
    //     );

    //     trunk.position.set(x, 0.5 * scale, z);
    //     trunk.scale.setScalar(scale);
    //     add(trunk, 'trunk', gr);

    //     for (let i = 0; i < leaves; i++) {
    //       const leaf = new THREE.Mesh(
    //         leafGeometry,
    //         mats['Licuala_Grandis_Leaf2']
    //       );

    //       leaf.position.set(x, 0.95 * scale, z);
    //       leaf.rotation.order = 'YXZ';
    //       leaf.rotation.y = i * 2.399963;
    //       leaf.rotation.x = -(0.25 + (i % 5) * 0.16);
    //       leaf.scale.setScalar(scale * (0.8 + (i % 3) * 0.12));

    //       add(leaf, 'leaf', gr);
        
      
    //     }
    //   };
    //   palm(2.15, 7.8, 1, 14); palm(1.0, 7.4, 0.55, 8); palm(3.9, 7.6, 0.7, 9);
    //   const rock = mats['Beauford Flagstone Natural Stone Flooring'];
    //   [[1.5, 7.2, 0.18], [3.3, 7.2, 0.14], [3.6, 8.2, 0.2], [0.8, 8.3, 0.12], [2.6, 8.4, 0.16]].forEach(([x, z, r]) => {
    //     const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), rock); m.position.set(x, r * 0.55, z); m.scale.y = 0.65; add(m, 'rock', gr);
    //   });
    // }
    

  
// ==========================================
// VEYRA — CUSTOM CURVY MARBLE COFFEE TABLE
// WHITE + BLACK MARBLE / GOLD C-SHAPED LEGS
// ==========================================

function createCoffeeTable(o = {}) {

  const {
    x = 3.2,
    z = 4.2,
    rotationY = 0,
    scale = 1,
    legH = 0.28,
    topT = 0.03,
    parent = root
  } = o;

  function veinTex(bg, vein, n) {

    const cv = document.createElement('canvas');
    cv.width = cv.height = 512;

    const c = cv.getContext('2d');

    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 512);
    c.lineCap = 'round';

    let s = 7;

    const rnd = () =>
      (s = (s * 16807) % 2147483647) / 2147483647;

    for (let i = 0; i < n; i++) {

      c.strokeStyle = vein;
      c.globalAlpha = 0.15 + rnd() * 0.35;
      c.lineWidth = 0.6 + rnd() * 2.2;

      c.beginPath();

      let px = rnd() * 512;
      let py = rnd() * 512;

      c.moveTo(px, py);

      for (let k = 0; k < 8; k++) {

        px += (rnd() - 0.3) * 70;
        py += (rnd() - 0.5) * 70 + 30;

        c.lineTo(px, py);
      }

      c.stroke();
    }

    const t = new THREE.CanvasTexture(cv);

    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.7, 0.7);
    t.encoding = THREE.sRGBEncoding;

    return t;
  }

  // MATERIALS


// ==========================================
// IMAGE BASED MARBLE TEXTURES
// ==========================================

const textureLoader = new THREE.TextureLoader();

// WHITE MARBLE IMAGE
const whiteTexture = textureLoader.load(
  './MODELSWEBSITE/JianE_Mtl_2021914957202752_1__Marble.jpg'
);

// BLACK MARBLE IMAGE
const blackTexture = textureLoader.load(
  './MODELSWEBSITE/JianE_Mtl_2021914957202752_2__Marble.jpg'
);

// TEXTURE SETTINGS
[whiteTexture, blackTexture].forEach(tex => {

  tex.encoding = THREE.sRGBEncoding;

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;

  tex.repeat.set(1, 1);

});

// WHITE MATERIAL
const whiteMat = new THREE.MeshStandardMaterial({
  map: whiteTexture,
  roughness: 0.65,
  metalness: 0
});

// BLACK MATERIAL
const blackMat = new THREE.MeshStandardMaterial({
  map: blackTexture,
  roughness: 0.65,
  metalness: 0
});

  const legMat = new THREE.MeshStandardMaterial({
    color: 0xc9a77a,
    roughness: 0.45,
    metalness: 0.3
  });

  const grp = new THREE.Group();
  grp.name = 'custom-table';

  // TOP OUTLINE

  const OUTLINE = [
    [-0.69,  0.00, 0.07],
    [-0.66, -0.51, 0.06],
    [ 0.36, -0.46, 0.08],
    [ 0.69,  0.19, 0.09],
    [ 0.21,  0.51, 0.08]
  ];

  const CUT = {
    nx: 0.951,
    nz: 0.308,
    d: 0.057
  };

  // ROUNDED OUTLINE

  function fillet(P, seg = 8) {

    const out = [];
    const n = P.length;

    for (let i = 0; i < n; i++) {

      const p = new THREE.Vector2(
        P[(i + n - 1) % n][0],
        P[(i + n - 1) % n][1]
      );

      const c = new THREE.Vector2(P[i][0], P[i][1]);

      const q = new THREE.Vector2(
        P[(i + 1) % n][0],
        P[(i + 1) % n][1]
      );

      const a = p.sub(c);
      const b = q.sub(c);

      const r = Math.min(
        P[i][2],
        a.length() * 0.45,
        b.length() * 0.45
      );

      a.normalize();
      b.normalize();

      const s = c.clone().addScaledVector(a, r);
      const e = c.clone().addScaledVector(b, r);

      out.push(
        ...new THREE.QuadraticBezierCurve(s, c, e).getPoints(seg)
      );
    }

    return out;
  }

  // SPLIT WHITE AND BLACK MARBLE

  function clip(poly, sgn) {

    const out = [];
    const n = poly.length;

    const f = p =>
      sgn * (
        CUT.nx * p.x +
        CUT.nz * p.y -
        CUT.d
      );

    for (let i = 0; i < n; i++) {

      const a = poly[i];
      const b = poly[(i + 1) % n];

      const fa = f(a);
      const fb = f(b);

      if (fa >= 0) out.push(a);

      if ((fa >= 0) !== (fb >= 0)) {

        const t = fa / (fa - fb);

        out.push(
          new THREE.Vector2(
            a.x + (b.x - a.x) * t,
            a.y + (b.y - a.y) * t
          )
        );
      }
    }

    return out;
  }

  // CREATE MARBLE PLATES

  function plate(poly, material, name) {

    const bv = 0.006;

    const shape = new THREE.Shape(
      poly.map(p => new THREE.Vector2(p.x, -p.y))
    );

    const g = new THREE.ExtrudeGeometry(shape, {

      depth: topT - 2 * bv,

      bevelEnabled: true,
      bevelSize: bv,
      bevelThickness: bv,
      bevelSegments: 3

    });

    g.rotateX(-Math.PI / 2);

    const m = new THREE.Mesh(g, material);

    m.position.y = legH + bv;
    m.name = name;

    m.castShadow = true;
    m.receiveShadow = true;

    grp.add(m);
  }

  const outline = fillet(OUTLINE);

  plate(
    clip(outline, -1),
    whiteMat,
    'table-top-white'
  );

  plate(
    clip(outline, +1),
    blackMat,
    'table-top-black'
  );

  // C-SHAPED LEGS

  function leg(
    name,
    lx,
    lz,
    dir,
    rx = 0.20,
    rz = 0.24,
    t = 0.06
  ) {

    const pts = [];
    const N = 20;

    for (let i = 0; i <= N; i++) {

      const a = Math.PI / 2 + Math.PI * i / N;

      pts.push([
        rx * Math.cos(a),
        rz * Math.sin(a)
      ]);
    }

    for (let i = N; i >= 0; i--) {

      const a = Math.PI / 2 + Math.PI * i / N;

      pts.push([
        (rx - t) * Math.cos(a),
        (rz - t) * Math.sin(a)
      ]);
    }

    const shape = new THREE.Shape(
      pts.map(p =>
        new THREE.Vector2(dir * p[0], p[1])
      )
    );

    const g = new THREE.ExtrudeGeometry(shape, {

      depth: legH - 0.02,

      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2

    });

    g.rotateX(-Math.PI / 2);

    const m = new THREE.Mesh(g, legMat);

    m.position.set(lx, 0.01, lz);
    m.name = name;

    m.castShadow = true;
    m.receiveShadow = true;

    grp.add(m);
  }

  leg('table-leg-1', -0.38, -0.15,  1);
  leg('table-leg-2',  0.38,  0.00, -1);
  // =====================================================
// VEYRA — LUXURY COFFEE TABLE ACCESSORIES
// ARCH LAMP + 3 STACKED BOOKS + GLASS VASE TREE
// =====================================================

const decor = new THREE.Group();
decor.name = 'coffee-table-decor';

// TABLE SURFACE HEIGHT
const SY = legH + topT;


// =====================================================
// MATERIALS
// =====================================================

// Lamp black metal
const lampBlack = new THREE.MeshStandardMaterial({
  color: 0x191917,
  roughness: 0.32,
  metalness: 0.75
});

// Gold detailing
const lampGold = new THREE.MeshStandardMaterial({
  color: 0xb39a70,
  roughness: 0.35,
  metalness: 0.7
});

// Warm cream lamp shade
const lampGlow = new THREE.MeshStandardMaterial({
  color: 0xffe8b8,
  emissive: 0xffd18a,
  emissiveIntensity: 0.65,
  roughness: 0.5
});

// Book pages
const pageMat = new THREE.MeshStandardMaterial({
  color: 0xeee7dc,
  roughness: 1
});

// Glass vase
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x77736b,
  roughness: 0.12,
  metalness: 0,
  transmission: 0.65,
  transparent: true,
  opacity: 0.4,
  thickness: 0.015,
  side: THREE.DoubleSide,
  depthWrite: false
});

// Tree branches
const branchMat = new THREE.MeshStandardMaterial({
  color: 0x34291e,
  roughness: 1
});

// Leaves
const leafMat = new THREE.MeshStandardMaterial({
  color: 0x536d38,
  roughness: 0.9,
  side: THREE.DoubleSide
});

const leafMat2 = new THREE.MeshStandardMaterial({
  color: 0x788a50,
  roughness: 0.9,
  side: THREE.DoubleSide
});


// =====================================================
// 1. ARCH TABLE LAMP
// =====================================================

{
  const lamp = new THREE.Group();
  lamp.name = 'arch-table-lamp';

  const lx = -0.37;
  const lz = -0.2;


  // ---------------------------------
  // CIRCULAR BASE
  // ---------------------------------

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.087,
      0.095,
      0.018,
      48
    ),
    lampBlack
  );

  base.position.set(
    lx,
    SY + 0.009,
    lz
  );

  lamp.add(base);


  // BASE GOLD RING

  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(
      0.083,
      0.002,
      8,
      48
    ),
    lampGold
  );

  baseRing.rotation.x = Math.PI / 2;

  baseRing.position.set(
    lx,
    SY + 0.019,
    lz
  );

  lamp.add(baseRing);


  // ---------------------------------
  // CENTRAL STEM
  // ---------------------------------

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.035,
      0.045,
      0.105,
      24
    ),
    lampBlack
  );

  stem.position.set(
    lx,
    SY + 0.073,
    lz
  );

  lamp.add(stem);


  // ---------------------------------
  // CREAM GLOWING DOME
  // ---------------------------------

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.092,
      48,
      32,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2
    ),
    lampGlow
  );

  dome.position.set(
    lx,
    SY + 0.125,
    lz
  );

  lamp.add(dome);


  // ---------------------------------
  // BLACK ARCH FRAME
  // ---------------------------------

  const archPoints = [

    new THREE.Vector3(-0.075, 0.02, 0),
    new THREE.Vector3(-0.075, 0.19, 0),
    new THREE.Vector3(-0.068, 0.31, 0),
    new THREE.Vector3(-0.025, 0.375, 0),

    new THREE.Vector3(0.025, 0.375, 0),

    new THREE.Vector3(0.068, 0.31, 0),
    new THREE.Vector3(0.075, 0.19, 0),
    new THREE.Vector3(0.075, 0.02, 0)

  ];


  const archCurve = new THREE.CatmullRomCurve3(

    archPoints.map(p =>
      new THREE.Vector3(
        lx + p.x,
        SY + p.y,
        lz + p.z
      )
    )

  );


  const arch = new THREE.Mesh(
    new THREE.TubeGeometry(
      archCurve,
      80,
      0.008,
      10,
      false
    ),
    lampBlack
  );

  lamp.add(arch);


  // ---------------------------------
  // ARCH BOTTOM SUPPORTS
  // ---------------------------------

  [-1, 1].forEach(side => {

    const support = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.009,
        0.009,
        0.035,
        12
      ),
      lampBlack
    );

    support.position.set(
      lx + side * 0.075,
      SY + 0.018,
      lz
    );

    lamp.add(support);

  });


  // ---------------------------------
  // WARM LIGHT
  // ---------------------------------

  const light = new THREE.PointLight(
    0xffd79b,
    0.3,
    0.8
  );

  light.position.set(
    lx,
    SY + 0.15,
    lz
  );

  lamp.add(light);


  decor.add(lamp);
}


// =====================================================
// 2. THREE STACKED COFFEE TABLE BOOKS
// =====================================================

{
  const books = new THREE.Group();
  books.name = 'stacked-coffee-books';


  // BOOK COVER MATERIALS

  const covers = [

    new THREE.MeshStandardMaterial({
      color: 0xcfc3af,
      roughness: 0.95
    }),

    new THREE.MeshStandardMaterial({
      color: 0x817563,
      roughness: 0.95
    }),

    new THREE.MeshStandardMaterial({
      color: 0xe0d5c3,
      roughness: 0.95
    })

  ];


  // ---------------------------------
  // BOOK CREATION FUNCTION
  // ---------------------------------

  function createBook(
    name,
    x,
    z,
    w,
    d,
    h,
    mat,
    stackY,
    rotation
  ) {

    const book = new THREE.Group();
    book.name = name;


    // PAGES

    const page = new THREE.Mesh(
      new THREE.BoxGeometry(
        w - 0.014,
        h - 0.012,
        d - 0.012
      ),
      pageMat
    );

    page.position.y = h / 2;

    book.add(page);


    // BOTTOM COVER

    const bottom = new THREE.Mesh(
      new THREE.BoxGeometry(
        w,
        0.006,
        d
      ),
      mat
    );

    bottom.position.y = 0.003;

    book.add(bottom);


    // TOP COVER

    const top = new THREE.Mesh(
      new THREE.BoxGeometry(
        w,
        0.006,
        d
      ),
      mat
    );

    top.position.y = h - 0.003;

    book.add(top);


    // SPINE

    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(
        0.009,
        h,
        d
      ),
      mat
    );

    spine.position.set(
      -w / 2 + 0.0045,
      h / 2,
      0
    );

    book.add(spine);


    // GOLD COVER DETAIL

    const line = new THREE.Mesh(
      new THREE.BoxGeometry(
        w * 0.36,
        0.0015,
        0.002
      ),
      lampGold
    );

    line.position.set(
      0.025,
      h + 0.001,
      0
    );

    book.add(line);


    // FINAL BOOK POSITION

    book.position.set(
      x,
      stackY,
      z
    );

    book.rotation.y = rotation;


    book.traverse(obj => {

      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }

    });


    books.add(book);

    return book;
  }


  // ---------------------------------
  // BOTTOM BOOK
  // ---------------------------------

  createBook(
    'book-bottom',
    0.025,
    0.17,
    0.39,
    0.25,
    0.038,
    covers[0],
    0,
    0.015
  );


  // ---------------------------------
  // MIDDLE BOOK
  // ---------------------------------

  createBook(
    'book-middle',
    -0.005,
    0.16,
    0.35,
    0.23,
    0.036,
    covers[1],
    0.038,
    -0.025
  );


  // ---------------------------------
  // TOP BOOK
  // ---------------------------------

  createBook(
    'book-top',
    -0.025,
    5,
    0.31,
    0.21,
    0.034,
    covers[2],
    0.074,
    0.02
  );


 // Move entire book stack onto table surface
books.position.y = SY;

decor.add(books);
}


// =====================================================
// 3. GLASS VASE + DECORATIVE TREE
// =====================================================


// =====================================================
// FINAL ACCESSORIES SETTINGS
// =====================================================

decor.traverse(obj => {

  if (obj.isMesh) {

    obj.castShadow = true;
    obj.receiveShadow = true;

  }

});

grp.add(decor);

  // FINAL POSITION

  grp.position.set(x, 0, z);
  grp.rotation.y = rotationY;
  grp.scale.setScalar(scale);

  parent.add(grp);

  return grp;
}


// CREATE TABLE IN ROOM

createCoffeeTable({
  x: 3.6,
  z: 3.0,
  rotationY: 80,
  scale: 0.8,
  parent: root
});
  

    // ================= VEYRA CUSTOM ORGANIC SOFA =================
    {
      const sofa = new THREE.Group();
      sofa.name = 'placeholder-sofa';
      root.add(sofa);

      // ==========================================
      // BUBBLE SIDE-FACE SETTINGS
      // ==========================================
      const SIDE_BULGE = 0.035; // how far the faces puff out (0 = straight / old look)
      const SIDE_ROUND = 1.2;   // lower = fuller bubble, higher = more pillow-in-the-middle
      const BEVEL_T    = 0.045; // must match bevelThickness in createSofaShape

      // HELPER 1: puffs the whole side face outward
      function puffySideWalls(geometry, shape, depth, bulge, round) {
        if (bulge <= 0) return;

        const pts = shape.getPoints(32);
        if (pts.length > 1 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-6) pts.pop();

        const n = pts.length;
        let area = 0;
        for (let i = 0; i < n; i++) {
          const a = pts[i], b = pts[(i + 1) % n];
          area += a.x * b.y - b.x * a.y;
        }
        const sign = area > 0 ? 1 : -1;

        const segs = [];
        for (let i = 0; i < n; i++) {
          const a = pts[i], b = pts[(i + 1) % n];
          const dx = b.x - a.x, dy = b.y - a.y;
          const l = Math.hypot(dx, dy) || 1e-9;
          segs.push({
            ax: a.x, ay: a.y, dx, dy, l2: l * l,
            nx: sign * dy / l,
            ny: -sign * dx / l
          });
        }

        const pos = geometry.attributes.position;
        const total = depth + 2 * BEVEL_T;

        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);

          let best = null, bd = Infinity;
          for (const s of segs) {
            const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2));
            const ex = x - (s.ax + t * s.dx), ey = y - (s.ay + t * s.dy);
            const d = ex * ex + ey * ey;
            if (d < bd) { bd = d; best = s; }
          }

          const u = Math.max(0, Math.min(1, (z + BEVEL_T) / total));
          const w = Math.pow(Math.max(0, Math.sin(Math.PI * u)), round) * bulge;

          pos.setXY(i, x + best.nx * w, y + best.ny * w);
        }
        pos.needsUpdate = true;
      }

      // HELPER 2: merges duplicate vertices so normals are smooth
      function weldGeometry(geo) {
        geo.deleteAttribute('normal');
        geo.deleteAttribute('uv');

        const p = geo.attributes.position;
        const map = new Map(), out = [], idx = [];

        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const k = Math.round(x * 1e4) + '_' + Math.round(y * 1e4) + '_' + Math.round(z * 1e4);
          let j = map.get(k);
          if (j === undefined) {
            j = out.length / 3;
            map.set(k, j);
            out.push(x, y, z);
          }
          idx.push(j);
        }

        geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
        geo.setIndex(idx);
      }

      // createSofaShape  (used by left / right / middle)
      function createSofaShape(name, x, z, y, height, material, drawShape) {

        const shape = new THREE.Shape();
        drawShape(shape);

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: height,
          bevelEnabled: true,
          bevelSegments: 8,
          steps: 12,
          bevelSize: 0.045,
          bevelThickness: BEVEL_T,
          curveSegments: 32
        });

        puffySideWalls(geometry, shape, height, SIDE_BULGE, SIDE_ROUND);
        weldGeometry(geometry);

        geometry.rotateX(-Math.PI / 2);
        geometry.computeVertexNormals();

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.name = name;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        sofa.add(mesh);
        return mesh;
      }

      // ==========================================
      // 1. LEFT SOFA
      // ==========================================
      createSofaShape(
        'sofa-left',
        5.1, 2.45, 0.02, 0.23,
        mats.sofa,

        function (s) {
          s.moveTo(-0.22, -0.45);
          s.lineTo(0.27, -0.45);
          s.bezierCurveTo(0.33, -0.45, 0.35, -0.42, 0.35, -0.36);
          s.lineTo(0.35, 0.36);
          s.bezierCurveTo(0.35, 0.43, 0.32, 0.46, 0.25, 0.48);
          s.lineTo(-0.25, 0.62);
          s.bezierCurveTo(-0.32, 0.64, -0.35, 0.60, -0.35, 0.54);
          s.lineTo(-0.35, -0.37);
          s.bezierCurveTo(-0.35, -0.43, -0.31, -0.45, -0.22, -0.45);
          s.closePath();
        }
      );

      // ==========================================
      // 2. RIGHT SOFA
      // ==========================================
      createSofaShape(
        'sofa-right',
        4.25, 4.17, 0.02, 0.23,
        mats.sofa,

        function (s) {
          s.moveTo(-0.27, -0.35);
          s.lineTo(0.27, -0.35);
          s.bezierCurveTo(0.33, -0.35, 0.35, -0.32, 0.35, -0.26);
          s.lineTo(0.35, 0.45);
          s.bezierCurveTo(0.35, 0.51, 0.32, 0.55, 0.26, 0.54);
          s.lineTo(-0.26, 0.35);
          s.bezierCurveTo(-0.33, 0.33, -0.35, 0.31, -0.35, 0.25);
          s.lineTo(-0.35, -0.25);
          s.bezierCurveTo(-0.35, -0.32, -0.33, -0.35, -0.27, -0.35);
          s.closePath();
        }
      );

      // ==========================================
      // 3. LONG MIDDLE SOFA
      // ==========================================
      createSofaShape(
        'sofa-middle',
        5.05, 3.60, 0.02, 0.23,
        mats.sofa,

        function (s) {
          s.moveTo(-0.30, -0.80);
          s.quadraticCurveTo(-0.30, -0.90, -0.223, -0.836);
          s.lineTo(0.223, -0.464);
          s.quadraticCurveTo(0.30, -0.40, 0.30, -0.30);
          s.lineTo(0.30, 0.50);
          s.quadraticCurveTo(0.30, 0.60, 0.20, 0.60);
          s.lineTo(-0.20, 0.60);
          s.quadraticCurveTo(-0.30, 0.60, -0.30, 0.50);
          s.closePath();
        }
      );

      // ==========================================
      // 4. MIDDLE SOFA BACK SUPPORT
      // HELPERS: smooth surface fitting (thin-plate spline)
      // ==========================================
      function solveLinear(A, b) {
        const n = b.length;

        for (let i = 0; i < n; i++) {
          let p = i;
          for (let r = i + 1; r < n; r++) {
            if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
          }
          [A[i], A[p]] = [A[p], A[i]];
          [b[i], b[p]] = [b[p], b[i]];

          for (let r = i + 1; r < n; r++) {
            const f = A[r][i] / A[i][i];
            if (!f) continue;
            for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
            b[r] -= f * b[i];
          }
        }

        const x = new Array(n).fill(0);
        for (let i = n - 1; i >= 0; i--) {
          let s = b[i];
          for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
          x[i] = s / A[i][i];
        }
        return x;
      }

      const tpsPhi = r => (r > 1e-12 ? r * r * Math.log(r) : 0);

      // Fits a smooth surface Z(x, y) that passes through the boundary points
      function tpsFit(X, Y, Z) {
        const n = X.length, M = n + 3;
        const A = Array.from({ length: M }, () => new Array(M).fill(0));
        const b = new Array(M).fill(0);

        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            A[i][j] = tpsPhi(Math.hypot(X[i] - X[j], Y[i] - Y[j]));
          }
          A[i][i] += 1e-9;
          A[i][n] = 1;      A[n][i] = 1;
          A[i][n + 1] = X[i]; A[n + 1][i] = X[i];
          A[i][n + 2] = Y[i]; A[n + 2][i] = Y[i];
          b[i] = Z[i];
        }

        const w = solveLinear(A, b);

        return (x, y) => {
          let f = w[n] + w[n + 1] * x + w[n + 2] * y;
          for (let i = 0; i < n; i++) {
            f += w[i] * tpsPhi(Math.hypot(x - X[i], y - Y[i]));
          }
          return f;
        };
      }

      // MAIN FUNCTION
      function createSofaXYZShape(
        name, x, y, z, points, material,
        cornerRadius = 0.25
      ) {

        // 0. CLEAN INPUT POINTS (remove near-duplicates)
        const EPS = 0.05;
        const O = [];

        points.forEach(p => {
          const v = new THREE.Vector3(...p);
          if (!O.length || v.distanceTo(O[O.length - 1]) > EPS) O.push(v);
        });

        if (O.length > 1 && O[0].distanceTo(O[O.length - 1]) < EPS) O.pop();

        const n0 = O.length;

        // 1. SURFACE NORMAL (Newell)
        const normal = new THREE.Vector3();

        for (let i = 0; i < n0; i++) {
          const a = O[i], b = O[(i + 1) % n0];
          normal.x += (a.y - b.y) * (a.z + b.z);
          normal.y += (a.z - b.z) * (a.x + b.x);
          normal.z += (a.x - b.x) * (a.y + b.y);
        }
        normal.normalize();

        // 2. ROUND CORNERS (BEZIER)
        let pts = [];

        for (let i = 0; i < n0; i++) {
          const prev = O[(i - 1 + n0) % n0];
          const cur  = O[i];
          const next = O[(i + 1) % n0];

          const radius = Math.min(
            cornerRadius,
            cur.distanceTo(prev) * 0.4,
            cur.distanceTo(next) * 0.4
          );

          const s = cur.clone().add(
            prev.clone().sub(cur).normalize().multiplyScalar(radius)
          );
          const e = cur.clone().add(
            next.clone().sub(cur).normalize().multiplyScalar(radius)
          );

          pts.push(...new THREE.QuadraticBezierCurve3(s, cur, e).getPoints(12));
        }

        pts = pts.filter((p, i) =>
          p.distanceTo(pts[(i - 1 + pts.length) % pts.length]) > 1e-4
        );

        const count = pts.length;
        const origin = O[0];

        // 3. LOCAL FRAME (u, v, normal)
        const u = new THREE.Vector3().subVectors(O[1], O[0]);
        u.addScaledVector(normal, -u.dot(normal)).normalize();

        const v = new THREE.Vector3().crossVectors(normal, u).normalize();

        const local = pts.map(p => {
          const r = p.clone().sub(origin);
          return { u: r.dot(u), v: r.dot(v), n: r.dot(normal) };
        });

        // 4. BEVEL SETTINGS
        const thickness = 0.175;
        const bevelSize = 0.045;
        const bevelDepth = 0.03;
        const bevelSegments = 8;
        const capSubdivisions = 4;   // higher = smoother face (slower)

        // 5. TRUE INWARD OFFSET OF THE OUTLINE
        function offsetContour(d) {
          return local.map((c, i) => {
            const p = local[(i - 1 + count) % count];
            const q = local[(i + 1) % count];

            const e1 = new THREE.Vector2(c.u - p.u, c.v - p.v).normalize();
            const e2 = new THREE.Vector2(q.u - c.u, q.v - c.v).normalize();

            const n1 = new THREE.Vector2(-e1.y, e1.x);
            const n2 = new THREE.Vector2(-e2.y, e2.x);

            const bis = n1.clone().add(n2);
            if (bis.length() < 1e-6) bis.copy(n1); else bis.normalize();

            const k = d / Math.max(bis.dot(n1), 0.5);

            return { u: c.u + bis.x * k, v: c.v + bis.y * k, n: c.n };
          });
        }

        // 6. BEVEL PROFILE
        const front = [];
        for (let i = 0; i <= bevelSegments; i++) {
          const t = (i / bevelSegments) * Math.PI / 2;
          front.push({
            d:   bevelSize * (1 - Math.sin(t)),
            off: -bevelDepth * (1 - Math.cos(t))
          });
        }

        const back = front.slice().reverse().map(p => ({
          d: p.d,
          off: -thickness - p.off
        }));

        const profile = [...front, ...back];

        // 7. RING VERTICES
        const vertices = [];
        const indices = [];

        const toWorld = (c, off) =>
          origin.clone()
            .addScaledVector(u, c.u)
            .addScaledVector(v, c.v)
            .addScaledVector(normal, c.n + off);

        const rc = profile.map(p => offsetContour(p.d));

        profile.forEach((p, r) => {
          rc[r].forEach(c => {
            const w = toWorld(c, p.off);
            vertices.push(w.x, w.y, w.z);
          });
        });

        const rings = profile.length;

        // 8. SIDE STRIPS
        for (let r = 0; r < rings - 1; r++) {
          const cur = r * count;
          const nxt = (r + 1) * count;

          for (let i = 0; i < count; i++) {
            const j = (i + 1) % count;
            const a = cur + i, b = cur + j, c = nxt + j, d = nxt + i;
            indices.push(a, c, b, a, d, c);
          }
        }

        // 9. FRONT + BACK FACES (smooth surface)
        const caps = [];

        function addCap(ri, facing) {

          const contour = rc[ri];
          const off = profile[ri].off;
          const base = vertices.length / 3;

          const U = contour.map(c => c.u);
          const V2 = contour.map(c => c.v);
          const N = contour.map(c => c.n);

          let tris = THREE.ShapeUtils.triangulateShape(
            contour.map(c => new THREE.Vector2(c.u, c.v)), []
          );

          // subdivide into many small triangles
          for (let lv = 0; lv < capSubdivisions; lv++) {
            const mid = new Map(), nt = [];

            const gm = (a, b) => {
              const k = a < b ? a + '_' + b : b + '_' + a;
              if (mid.has(k)) return mid.get(k);
              const i = U.length;
              U.push((U[a] + U[b]) / 2);
              V2.push((V2[a] + V2[b]) / 2);
              N.push(0);
              mid.set(k, i);
              return i;
            };

            tris.forEach(t => {
              const a = t[0], b = t[1], c = t[2];
              const ab = gm(a, b), bc = gm(b, c), ca = gm(c, a);
              nt.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
            });

            tris = nt;
          }

          // one smooth surface through the outline
          const f = tpsFit(
            contour.map(c => c.u),
            contour.map(c => c.v),
            contour.map(c => c.n)
          );

          for (let i = 0; i < U.length; i++) N[i] = f(U[i], V2[i]);

          caps.push({ base, ri });

          for (let i = 0; i < U.length; i++) {
            const w = toWorld({ u: U[i], v: V2[i], n: N[i] }, off);
            vertices.push(w.x, w.y, w.z);
          }

          tris.forEach(t => {
            const a = t[0], b = t[1], c = t[2];
            const cr = (U[b] - U[a]) * (V2[c] - V2[a]) - (V2[b] - V2[a]) * (U[c] - U[a]);

            if (cr * facing >= 0) indices.push(base + a, base + b, base + c);
            else                  indices.push(base + a, base + c, base + b);
          });
        }

        addCap(0, +1);            // front
        addCap(rings - 1, -1);    // back

        // 10. GEOMETRY
        const geometry = new THREE.BufferGeometry();

        geometry.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(vertices, 3)
        );

        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        // blend face edge normals with the bevel -> no visible seam line
        const nrm = geometry.attributes.normal.array;

        caps.forEach(c => {
          for (let i = 0; i < count; i++) {
            const a = (c.base + i) * 3;
            const b = (c.ri * count + i) * 3;

            const nx = nrm[a]     + nrm[b];
            const ny = nrm[a + 1] + nrm[b + 1];
            const nz = nrm[a + 2] + nrm[b + 2];
            const l = Math.hypot(nx, ny, nz) || 1;

            nrm[a] = nrm[b] = nx / l;
            nrm[a + 1] = nrm[b + 1] = ny / l;
            nrm[a + 2] = nrm[b + 2] = nz / l;
          }
        });

        geometry.attributes.normal.needsUpdate = true;

        // 11. MESH
        const meshMaterial = material.clone();
        meshMaterial.side = THREE.DoubleSide;

        const mesh = new THREE.Mesh(geometry, meshMaterial);

        mesh.position.set(x, y, z);
        mesh.name = name;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        sofa.add(mesh);

        return mesh;
      }

      createSofaXYZShape(
        'sofa-middle-backsupport',

        2.23, 0.01, 5.17,

        [
          [2.45, 0, -0.67],
          [2.45, 0.5, -0.67],
          [3.3, 0.73, -1],
          [3.2, 0.5, -2.21],
          [3.2, 0, -2.21],
          [3.2, 0, -1],
          [2.46, 0, -0.669]
        ],

        mats.sofa,

        0.25
      );

      // ================= SOFA PILLOWS =================
      const pillowDark = mats.sofa.clone();
      pillowDark.name = 'pillow dark';
      pillowDark.color.set('#5f564e');          // dark greyish middle pillow

      function addPillow(name, material, w, h, x, z, lean, turn, roll) {
        const geo = new THREE.BoxGeometry(w, h, 0.19, 24, 24, 2);
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2);
          const puff = Math.pow(Math.max(0, (1 - u * u) * (1 - v * v)), 0.4);
          p.setXYZ(i,
            p.getX(i) * (1 - 0.07 * (1 - v * v)),        // sides pulled in a little
            p.getY(i) * (1 - 0.07 * (1 - u * u)),
            p.getZ(i) * Math.max(0.06, puff));          // thick centre, thin edges
        }
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, material);
        m.name = name;
        m.userData.noOutline = true;
        m.rotation.order = 'YXZ';
        m.rotation.set(-lean, -Math.PI / 2 + turn, roll);
        m.position.set(x, 0.29 + h * 0.47, z);         // 0.29 = seat top
        sofa.add(m);
      }
      // placed from the reference render
      //        name            colour         width height   x     z    lean  turn   roll
      addPillow('pillow-green', mats.armchair, 0.41, 0.37,  5.06, 4.15, 0.28, -0.4, -0.08);
      addPillow('pillow-dark',  pillowDark,    0.46, 0.41,  5.3, 4.0, 0.24, -0.55,  0.02);
      addPillow('pillow-sofa',  mats.sofa,     0.40, 0.33,  5.3, 3.60, 0.32, -0.40,  0.10);

      // ================= LOUNGE CHAIR =================
      createLoungeChair({
        material: mats.armchair,
        x: 2.8, y: 0, z: 4.3,
        rotationY: (Math.PI / -1.45),
        scale: 0.69,
        parent: root
      });
    }

    return root;
  };
})((window.VEYRA = window.VEYRA || {}));