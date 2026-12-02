
(function () {
  if (!window.THREE) return;
  const THREE = window.THREE;

  function createStudioEnvironment(renderer) {
    if (!THREE.PMREMGenerator) return null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();

      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');

      const skyGrad = ctx.createLinearGradient(0, 0, 0, 256);
      skyGrad.addColorStop(0.0, '#D7E5F5');
      skyGrad.addColorStop(0.44, '#FCF8F0');
      skyGrad.addColorStop(0.55, '#D4CBBF');
      skyGrad.addColorStop(1.0, '#62584D');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, 512, 256);

      const addGlow = (gx, gy, r, col) => {
        const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
      };
      addGlow(130, 68, 95, 'rgba(255, 249, 232, 0.96)');
      addGlow(390, 90, 88, 'rgba(220, 236, 255, 0.88)');
      addGlow(255, 48, 68, 'rgba(255, 252, 242, 0.78)');

      const eqTex = new THREE.CanvasTexture(c);
      eqTex.mapping = THREE.EquirectangularReflectionMapping;
      eqTex.encoding = THREE.sRGBEncoding;
      const envRT = pmrem.fromEquirectangular(eqTex);
      eqTex.dispose();
      pmrem.dispose();
      return envRT.texture;
    } catch {
      return null;
    }
  }

  function createBrickMaps() {
    const size = 512;
    const colorCanvas = document.createElement('canvas');
    const bumpCanvas = document.createElement('canvas');
    colorCanvas.width = bumpCanvas.width = size;
    colorCanvas.height = bumpCanvas.height = size;
    const cctx = colorCanvas.getContext('2d');
    const bctx = bumpCanvas.getContext('2d');

    cctx.fillStyle = '#979086';
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#242424';
    bctx.fillRect(0, 0, size, size);

    const rows = 24;
    const cols = 8;
    const bh = size / rows;
    const bw = size / cols;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const hash = ((r * 73 + c * 137) & 255) / 255;
        const tone = Math.round(192 + (hash - 0.5) * 34);
        const warmR = Math.min(242, tone + 8);
        const warmG = Math.min(238, tone + 4);
        const warmB = Math.max(122, tone - 6);

        const x = c * bw + offset + 1.5;
        const y = r * bh + 1.5;
        const w = bw - 3;
        const h = bh - 3;

        cctx.fillStyle = `rgb(${warmR}, ${warmG}, ${warmB})`;
        cctx.fillRect(x, y, w, h);
        cctx.fillStyle = 'rgba(0,0,0,0.065)';
        cctx.fillRect(x, y + h - 2.5, w, 2.5);

        const bVal = Math.round(188 + (hash - 0.5) * 44);
        bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
        bctx.fillRect(x, y, w, h);
      }
    }

    const map = new THREE.CanvasTexture(colorCanvas);
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    [map, bumpMap].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(5, 3);
    });
    map.encoding = THREE.sRGBEncoding;
    return { map, bumpMap };
  }

  function createRoofSlateMaps() {
    const size = 256;
    const colorCanvas = document.createElement('canvas');
    const bumpCanvas = document.createElement('canvas');
    colorCanvas.width = bumpCanvas.width = size;
    colorCanvas.height = bumpCanvas.height = size;
    const cctx = colorCanvas.getContext('2d');
    const bctx = bumpCanvas.getContext('2d');

    for (let x = 0; x < size; x++) {
      const wave = 0.5 + 0.5 * Math.sin((x / 14) * Math.PI * 2);
      const col = Math.round(74 + wave * 42);
      cctx.fillStyle = `rgb(${col}, ${col + 3}, ${col + 7})`;
      cctx.fillRect(x, 0, 1, size);
      const b = Math.round(85 + wave * 155);
      bctx.fillStyle = `rgb(${b},${b},${b})`;
      bctx.fillRect(x, 0, 1, size);
    }
    cctx.strokeStyle = 'rgba(20, 22, 24, 0.35)';
    cctx.lineWidth = 2;
    for (let y = 0; y < size; y += 64) {
      cctx.beginPath();
      cctx.moveTo(0, y);
      cctx.lineTo(size, y);
      cctx.stroke();
    }

    const map = new THREE.CanvasTexture(colorCanvas);
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    [map, bumpMap].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(4, 2);
    });
    map.encoding = THREE.sRGBEncoding;
    return { map, bumpMap };
  }

  function createGraniteMaps() {
    const size = 512;
    const colorCanvas = document.createElement('canvas');
    const bumpCanvas = document.createElement('canvas');
    colorCanvas.width = bumpCanvas.width = size;
    colorCanvas.height = bumpCanvas.height = size;
    const cctx = colorCanvas.getContext('2d');
    const bctx = bumpCanvas.getContext('2d');

    cctx.fillStyle = '#8E887D';
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 8500; i++) {
      const x = (i * 197 + (i % 13) * 31) % size;
      const y = (i * 313 + (i % 17) * 53) % size;
      const r = 1 + (i % 3);
      const v = i % 5;
      if (v === 0) {
        cctx.fillStyle = 'rgba(232, 226, 214, 0.34)';
        bctx.fillStyle = 'rgba(235,235,235,0.42)';
      } else if (v === 1 || v === 2) {
        cctx.fillStyle = 'rgba(58, 55, 50, 0.32)';
        bctx.fillStyle = 'rgba(32,32,32,0.45)';
      } else {
        cctx.fillStyle = 'rgba(136, 128, 116, 0.25)';
        bctx.fillStyle = 'rgba(145,145,145,0.32)';
      }
      cctx.fillRect(x, y, r, r);
      bctx.fillRect(x, y, r, r);
    }

    const map = new THREE.CanvasTexture(colorCanvas);
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    [map, bumpMap].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
    });
    map.encoding = THREE.sRGBEncoding;
    return { map, bumpMap };
  }

  function createCobbleMaps() {
    const size = 512;
    const colorCanvas = document.createElement('canvas');
    const bumpCanvas = document.createElement('canvas');
    colorCanvas.width = bumpCanvas.width = size;
    colorCanvas.height = bumpCanvas.height = size;
    const cctx = colorCanvas.getContext('2d');
    const bctx = bumpCanvas.getContext('2d');

    cctx.fillStyle = '#5A5E64';
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#2E2E2E';
    bctx.fillRect(0, 0, size, size);

    const rows = 16;
    const cols = 10;
    const bh = size / rows;
    const bw = size / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const h = ((r * 41 + c * 97) % 28) - 14;
        const g = 122 + h;
        cctx.fillStyle = `rgb(${g + 2}, ${g + 4}, ${g + 9})`;
        cctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
        bctx.fillStyle = `rgb(${182 + h}, ${182 + h}, ${182 + h})`;
        bctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }

    const map = new THREE.CanvasTexture(colorCanvas);
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    [map, bumpMap].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3.5, 3.5);
    });
    map.encoding = THREE.sRGBEncoding;
    return { map, bumpMap };
  }

  function createBirchBarkTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#F4F1EA';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#242322';
    for (let i = 0; i < 55; i++) {
      const y = (i * 17) % 250;
      const x = (i * 43) % 108;
      ctx.fillRect(x, y, 8 + (i % 18), 2 + (i % 2));
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createMonumentTextPlate() {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#2A231B';
    ctx.fillRect(0, 0, 768, 128);
    ctx.strokeStyle = '#C6A360';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 760, 120);

    ctx.font = '800 50px "Montserrat", "Arial", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#120E09';
    ctx.fillText('ВОЛОДИМИР ІВАСЮК', 386, 68);

    const grad = ctx.createLinearGradient(0, 20, 0, 106);
    grad.addColorStop(0, '#FAE6AE');
    grad.addColorStop(0.5, '#D7B065');
    grad.addColorStop(1, '#9E7D3C');
    ctx.fillStyle = grad;
    ctx.fillText('ВОЛОДИМИР ІВАСЮК', 384, 65);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSchoolBluePlateTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#15478F';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#DCE8FA';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 236, 300);

    ctx.fillStyle = '#F7C948';
    ctx.beginPath();
    ctx.arc(128, 72, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '700 22px sans-serif';
    ctx.fillText('ОЗ', 128, 145);
    ctx.fillText('КІЦМАНСЬКИЙ', 128, 182);
    ctx.fillText('ЛІЦЕЙ', 128, 218);
    ctx.font = '600 15px sans-serif';
    ctx.fillStyle = '#D5E3F8';
    ctx.fillText('ВУЛ. МИКОЛАЙЧУКА, 5', 128, 268);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createPavingTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#7D7B75';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(40, 40, 40, 0.22)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= size; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    for (let y = 0; y <= size; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 3);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeHipRoofMesh(width, depth, height, mat, ridgeMat) {
    const hw = width / 2;
    const hd = depth / 2;
    const ridgeHalf = Math.max(0.2, (depth - width) / 2);

    const pts = [
      [-hw, 0, hd],
      [hw, 0, hd],
      [hw, 0, -hd],
      [-hw, 0, -hd],
      [0, height, ridgeHalf],
      [0, height, -ridgeHalf]
    ];

    const triIdx = [

      0, 3, 5, 0, 5, 4,

      1, 4, 5, 1, 5, 2,

      0, 4, 1,

      2, 5, 3
    ];

    const posArr = [];
    const uvArr = [];
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const fn = new THREE.Vector3();
    const triCenter = new THREE.Vector3();

    for (let i = 0; i < triIdx.length; i += 3) {
      let a = pts[triIdx[i]];
      let b = pts[triIdx[i + 1]];
      let c = pts[triIdx[i + 2]];

      vA.set(a[0], a[1], a[2]);
      vB.set(b[0], b[1], b[2]);
      vC.set(c[0], c[1], c[2]);
      ab.subVectors(vB, vA);
      ac.subVectors(vC, vA);
      fn.crossVectors(ab, ac);
      triCenter.copy(vA).add(vB).add(vC).multiplyScalar(1 / 3);
      triCenter.y -= height * 0.25;
      if (fn.dot(triCenter) < 0) {
        const tmp = b; b = c; c = tmp;
      }

      posArr.push(...a, ...b, ...c);
      uvArr.push(a[0] * 0.35 + a[2] * 0.25, a[1] * 0.6);
      uvArr.push(b[0] * 0.35 + b[2] * 0.25, b[1] * 0.6);
      uvArr.push(c[0] * 0.35 + c[2] * 0.25, c[1] * 0.6);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    geo.computeVertexNormals();

    const roofGroup = new THREE.Group();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    roofGroup.add(mesh);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, ridgeHalf * 2 + 0.12), ridgeMat);
    ridge.position.set(0, height + 0.01, 0);
    roofGroup.add(ridge);

    return roofGroup;
  }

  function buildLyceumScene(scene, renderer) {
    const root = new THREE.Group();
    const animatedHooks = [];
    const litWindowMats = [];
    const registerTex = [];
    const eveningLights = [];

    scene.background = new THREE.Color(0xECEFF3);

    const brickMaps = createBrickMaps();
    const slateMaps = createRoofSlateMaps();
    const barkTex = createBirchBarkTexture();
    const pavingTex = createPavingTexture();
    const schoolPlateTex = createSchoolBluePlateTexture();
    registerTex.push(brickMaps.map, brickMaps.bumpMap, slateMaps.map, slateMaps.bumpMap, barkTex, pavingTex, schoolPlateTex);

    const brickMat = new THREE.MeshStandardMaterial({
      map: brickMaps.map,
      bumpMap: brickMaps.bumpMap,
      bumpScale: 0.05,
      roughness: 0.84,
      metalness: 0.04
    });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0xD2CEC5, roughness: 0.78 });
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xB35748,
      bumpMap: brickMaps.bumpMap,
      bumpScale: 0.04,
      roughness: 0.80
    });
    const plasterMat = new THREE.MeshStandardMaterial({ color: 0xE7CBB1, roughness: 0.76 });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x262422, roughness: 0.65, metalness: 0.15 });
    const gableMat = new THREE.MeshStandardMaterial({
      color: 0x2F343A,
      bumpMap: slateMaps.bumpMap,
      bumpScale: 0.03,
      roughness: 0.58,
      metalness: 0.18
    });
    const roofMat = new THREE.MeshStandardMaterial({
      map: slateMaps.map,
      bumpMap: slateMaps.bumpMap,
      bumpScale: 0.06,
      color: 0x7A7E85,
      roughness: 0.85,
      metalness: 0.06,
      envMapIntensity: 0.25
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.34 });
    const drainMat = new THREE.MeshStandardMaterial({ color: 0x5B6168, roughness: 0.40, metalness: 0.55 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xDFDCD5, roughness: 0.86 });
    const stairDarkSideMat = new THREE.MeshStandardMaterial({ color: 0x3A3D40, roughness: 0.78 });
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x4E6E3E, roughness: 0.94 });
    const yardMat = new THREE.MeshStandardMaterial({ map: pavingTex, roughness: 0.88 });

    const createWindowGlassMat = () => {
      const m = new THREE.MeshStandardMaterial({
        color: 0x1D2D3A,
        roughness: 0.08,
        metalness: 0.78,
        emissive: 0xFFB85C,
        emissiveIntensity: 0
      });
      litWindowMats.push(m);
      return m;
    };
    const glassMat = createWindowGlassMat();

    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(20.6, 0.42, 14.2),
      new THREE.MeshStandardMaterial({ color: 0xCEC8BC, roughness: 0.82 })
    );
    basePlinth.position.set(0, -0.21, 0);
    basePlinth.receiveShadow = true;
    root.add(basePlinth);

    const yard = new THREE.Mesh(new THREE.BoxGeometry(20.1, 0.07, 13.7), yardMat);
    yard.position.set(0, 0.035, 0);
    yard.receiveShadow = true;
    root.add(yard);

    function makeLawnWithCurb(x, z, w, d) {
      const lg = new THREE.Group();
      lg.position.set(x, 0.07, z);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.12, d + 0.18), concreteMat);
      curb.position.y = 0.05;
      curb.receiveShadow = true;
      const grass = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), lawnMat);
      grass.position.y = 0.06;
      grass.receiveShadow = true;
      lg.add(curb, grass);
      return lg;
    }
    root.add(makeLawnWithCurb(-4.95, 4.4, 4.2, 3.0));
    root.add(makeLawnWithCurb(4.95, 4.4, 4.2, 3.0));

    function makeDetailedWindow(w, h, withTransom = true) {
      const g = new THREE.Group();
      const recess = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x9C968D, roughness: 0.8 })
      );
      recess.position.z = -0.01;
      g.add(recess);

      const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.04), glassMat);
      glass.position.z = 0.01;
      g.add(glass);

      const t = 0.045;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, t, 0.07), frameMat);
      topBar.position.set(0, h / 2 - t / 2, 0.025);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.06, 0.14), beltMat);
      botBar.position.set(0, -h / 2 - 0.01, 0.04);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(t, h, 0.07), frameMat);
      leftBar.position.set(-w / 2 + t / 2, 0, 0.025);
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(t, h, 0.07), frameMat);
      rightBar.position.set(w / 2 - t / 2, 0, 0.025);
      g.add(topBar, botBar, leftBar, rightBar);

      if (withTransom) {
        const trans = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.07), frameMat);
        trans.position.set(0, h * 0.18, 0.025);
        g.add(trans);
      }
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.036, h, 0.07), frameMat);
      m1.position.set(-w * 0.18, 0, 0.025);
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.036, h, 0.07), frameMat);
      m2.position.set(w * 0.18, 0, 0.025);
      g.add(m1, m2);

      return g;
    }

    const leftWing = new THREE.Group();
    leftWing.position.set(-5.7, 0.07, -0.35);

    const lwPlinth = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.88, 9.7), plinthMat);
    lwPlinth.position.y = 0.44;
    lwPlinth.castShadow = true;
    lwPlinth.receiveShadow = true;
    leftWing.add(lwPlinth);

    const lwBody = new THREE.Mesh(new THREE.BoxGeometry(3.84, 6.25, 9.6), brickMat);
    lwBody.position.y = 4.00;
    lwBody.castShadow = true;
    lwBody.receiveShadow = true;
    leftWing.add(lwBody);

    [1.18, 2.66, 4.14, 5.62].forEach((by) => {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(3.90, 0.10, 9.66), beltMat);
      belt.position.y = by;
      leftWing.add(belt);
    });
    const lwCornice = new THREE.Mesh(new THREE.BoxGeometry(4.16, 0.20, 9.92), concreteMat);
    lwCornice.position.y = 7.20;
    lwCornice.castShadow = true;
    leftWing.add(lwCornice);

    const lwHipRoof = makeHipRoofMesh(4.18, 9.94, 1.32, roofMat, drainMat);
    lwHipRoof.position.y = 7.30;
    leftWing.add(lwHipRoof);

    [4.4, 0.0, -4.4].forEach((dz) => {
      const dp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 7.1, 10), drainMat);
      dp.position.set(1.94, 3.6, dz);
      leftWing.add(dp);
    });

    for (let wz = -3.7; wz <= 3.7; wz += 1.48) {
      const baseWin = makeDetailedWindow(0.68, 0.34, false);
      baseWin.rotation.y = Math.PI / 2;
      baseWin.position.set(1.96, 0.48, wz);
      leftWing.add(baseWin);
    }

    for (let floor = 0; floor < 4; floor++) {
      const y = 1.72 + floor * 1.48;
      for (let wz = -3.7; wz <= 3.7; wz += 1.48) {
        const winIn = makeDetailedWindow(0.88, 1.02, true);
        winIn.rotation.y = Math.PI / 2;
        winIn.position.set(1.93, y, wz);
        leftWing.add(winIn);

        const winOut = makeDetailedWindow(0.88, 1.02, true);
        winOut.rotation.y = -Math.PI / 2;
        winOut.position.set(-1.93, y, wz);
        leftWing.add(winOut);
      }
      for (let wx = -1.1; wx <= 1.1; wx += 1.1) {
        const winFront = makeDetailedWindow(0.76, 1.02, true);
        winFront.position.set(wx, y, 4.81);
        leftWing.add(winFront);
      }
    }

    const sidePorch = new THREE.Group();
    sidePorch.position.set(2.35, 0, 3.65);
    const spBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 1.56), concreteMat);
    spBase.position.y = 0.21;
    const spWall = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.05, 1.48), darkTrimMat);
    spWall.position.y = 0.94;
    spWall.castShadow = true;
    const spRoof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 1.72), roofMat);
    spRoof.position.set(0.06, 1.52, 0);
    spRoof.rotation.z = -0.25;
    spRoof.castShadow = true;
    sidePorch.add(spBase, spWall, spRoof);
    leftWing.add(sidePorch);

    root.add(leftWing);

    const centerBlock = new THREE.Group();
    centerBlock.position.set(0.05, 0.07, -1.6);

    const cbPlinth = new THREE.Mesh(new THREE.BoxGeometry(7.76, 0.80, 4.7), plinthMat);
    cbPlinth.position.y = 0.40;
    cbPlinth.receiveShadow = true;
    centerBlock.add(cbPlinth);

    const cbBody = new THREE.Mesh(new THREE.BoxGeometry(7.65, 2.38, 4.55), plasterMat);
    cbBody.position.y = 1.98;
    cbBody.castShadow = true;
    cbBody.receiveShadow = true;
    centerBlock.add(cbBody);

    [-3.72, -2.02, 0.0, 2.02, 3.72].forEach((px) => {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.40, 0.18), plasterMat);
      pilaster.position.set(px, 1.98, 2.28);
      pilaster.castShadow = true;
      centerBlock.add(pilaster);
    });

    [-1.88, -0.14, 0.14, 1.88].forEach((ax) => {
      const darkBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.22), darkTrimMat);
      darkBase.position.set(ax, 0.96, 2.30);
      centerBlock.add(darkBase);
    });

    function makeEntranceDoors(xPos) {
      const dg = new THREE.Group();
      dg.position.set(xPos, 1.66, 2.28);
      const panel = makeDetailedWindow(1.52, 1.66, true);
      const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.12), drainMat);
      h1.position.set(-0.08, -0.05, 0.06);
      const h2 = h1.clone();
      h2.position.x = 0.08;
      dg.add(panel, h1, h2);
      return dg;
    }
    centerBlock.add(makeEntranceDoors(-1.02), makeEntranceDoors(1.02));

    [-1.02, 1.02].forEach((lx) => {
      const pt = new THREE.PointLight(0xFFC16B, 0, 7);
      pt.position.set(lx, 2.85, 2.85);
      centerBlock.add(pt);
      eveningLights.push(pt);
    });

    const sideWinL = makeDetailedWindow(1.22, 1.48, true);
    sideWinL.position.set(-2.85, 1.78, 2.28);
    const sideWinR = makeDetailedWindow(1.22, 1.48, true);
    sideWinR.position.set(2.85, 1.78, 2.28);
    centerBlock.add(sideWinL, sideWinR);

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.50, 0.06),
      new THREE.MeshStandardMaterial({ map: schoolPlateTex, roughness: 0.32, metalness: 0.18 })
    );
    signBoard.position.set(0, 2.22, 2.38);
    centerBlock.add(signBoard);

    [-2.06, 2.06].forEach((gx) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.05, 10), drainMat);
      pipe.position.set(gx, 1.68, 2.34);
      pipe.castShadow = true;
      centerBlock.add(pipe);
    });

    const frontEave = new THREE.Mesh(new THREE.BoxGeometry(7.92, 0.14, 0.35), frameMat);
    frontEave.position.set(0, 3.22, 2.36);
    centerBlock.add(frontEave);

    const centerRoof = new THREE.Mesh(new THREE.BoxGeometry(7.90, 0.36, 4.9), roofMat);
    centerRoof.position.set(0, 3.34, -0.05);
    centerRoof.rotation.x = 0.08;
    centerRoof.castShadow = true;
    centerBlock.add(centerRoof);

    function makeTriangleGable(xPos) {
      const gGroup = new THREE.Group();
      const shape = new THREE.Shape();
      shape.moveTo(-1.16, 0);
      shape.lineTo(0, 1.48);
      shape.lineTo(1.16, 0);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 2.15, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 2
      });
      const mesh = new THREE.Mesh(geo, gableMat);
      mesh.position.set(xPos, 3.30, 0.25);
      mesh.castShadow = true;
      gGroup.add(mesh);

      const edgeLen = Math.hypot(1.16, 1.48);
      const angle = Math.atan2(1.48, 1.16);
      [-1, 1].forEach((side) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(edgeLen, 0.075, 0.09), beltMat);
        trim.position.set(xPos + side * 0.58, 3.30 + 0.74, 2.43);
        trim.rotation.z = -side * angle;
        gGroup.add(trim);
      });

      const innerTri = new THREE.Mesh(
        new THREE.ConeGeometry(0.62, 0.72, 3),
        new THREE.MeshStandardMaterial({ color: 0x454A52, roughness: 0.55 })
      );
      innerTri.rotation.y = Math.PI / 6;
      innerTri.scale.set(1, 1, 0.14);
      innerTri.position.set(xPos, 3.92, 2.42);
      gGroup.add(innerTri);

      return gGroup;
    }
    centerBlock.add(makeTriangleGable(-1.12), makeTriangleGable(1.12));

    const stepsCount = 7;
    for (let s = 0; s < stepsCount; s++) {
      const stepW = 5.5;
      const stepD = 0.30;
      const stepH = 0.115;
      const depth = stepD + (stepsCount - 1 - s) * 0.26;
      const zPos = 2.42 + (stepsCount - 1 - s) * 0.13;
      const step = new THREE.Mesh(new THREE.BoxGeometry(stepW, stepH, depth), concreteMat);
      step.position.set(0, s * stepH + 0.055, zPos);
      step.castShadow = true;
      step.receiveShadow = true;
      centerBlock.add(step);

      const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, stepH + 0.01, depth + 0.01), stairDarkSideMat);
      leftTrim.position.set(-2.42, s * stepH + 0.055, zPos);
      centerBlock.add(leftTrim);
    }

    [-2.82, 2.82].forEach((px) => {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 2.1), frameMat);
      parapet.position.set(px, 0.44, 3.3);
      parapet.rotation.x = 0.26;
      parapet.castShadow = true;
      centerBlock.add(parapet);
    });

    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 3.15, 10), drainMat);
    flagPole.position.set(-1.95, 1.92, 2.46);
    centerBlock.add(flagPole);

    const flagGeo = new THREE.PlaneGeometry(0.86, 0.56, 14, 6);
    const flagCanvas = document.createElement('canvas');
    flagCanvas.width = 128;
    flagCanvas.height = 84;
    const fctx = flagCanvas.getContext('2d');
    fctx.fillStyle = '#0057B7';
    fctx.fillRect(0, 0, 128, 42);
    fctx.fillStyle = '#FFD700';
    fctx.fillRect(0, 42, 128, 42);
    const flagTex = new THREE.CanvasTexture(flagCanvas);
    flagTex.encoding = THREE.sRGBEncoding;
    const flagMesh = new THREE.Mesh(
      flagGeo,
      new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.65 })
    );
    flagMesh.position.set(-1.52, 3.16, 2.46);
    centerBlock.add(flagMesh);

    const flagBasePos = flagGeo.attributes.position.array.slice();
    animatedHooks.push((t) => {
      const pos = flagGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = flagBasePos[i * 3];
        const dist = bx + 0.43;
        pos.setZ(i, Math.sin(t * 3.4 + dist * 5) * 0.055 * (dist / 0.86));
      }
      pos.needsUpdate = true;
    });

    root.add(centerBlock);

    const rightWing = new THREE.Group();
    rightWing.position.set(5.48, 0.07, -0.35);

    const rwPlinth = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.80, 8.7), plinthMat);
    rwPlinth.position.y = 0.40;
    rwPlinth.castShadow = true;
    rwPlinth.receiveShadow = true;
    rightWing.add(rwPlinth);

    const rwBody = new THREE.Mesh(new THREE.BoxGeometry(3.18, 3.30, 8.6), brickMat);
    rwBody.position.y = 2.45;
    rwBody.castShadow = true;
    rwBody.receiveShadow = true;
    rightWing.add(rwBody);

    const rwBelt = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.10, 8.68), beltMat);
    rwBelt.position.y = 2.22;
    rightWing.add(rwBelt);

    const rwCornice = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.18, 8.92), concreteMat);
    rwCornice.position.y = 4.18;
    rightWing.add(rwCornice);

    const rwHipRoof = makeHipRoofMesh(3.50, 8.94, 1.15, roofMat, drainMat);
    rwHipRoof.position.y = 4.26;
    rightWing.add(rwHipRoof);

    const rwCellar = makeDetailedWindow(0.68, 0.34, false);
    rwCellar.position.set(0, 0.44, 4.36);
    rightWing.add(rwCellar);

    for (let floor = 0; floor < 2; floor++) {
      const y = 1.62 + floor * 1.48;
      for (let wz = -3.1; wz <= 3.1; wz += 1.55) {
        const win = makeDetailedWindow(0.86, 0.98, true);
        win.rotation.y = -Math.PI / 2;
        win.position.set(-1.60, y, wz);
        rightWing.add(win);
      }
      const frontWin = makeDetailedWindow(0.88, 0.98, true);
      frontWin.position.set(0, y, 4.31);
      rightWing.add(frontWin);
    }
    root.add(rightWing);

    function makeFineBirch(tx, tz, scale) {
      const tree = new THREE.Group();
      tree.position.set(tx, 0.07, tz);
      tree.scale.setScalar(scale);

      const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.88 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.13, 3.9, 12), barkMat);
      trunk.position.y = 1.95;
      trunk.rotation.z = 0.035;
      trunk.castShadow = true;
      tree.add(trunk);

      const leafMats = [
        new THREE.MeshStandardMaterial({ color: 0x3E692D, roughness: 0.80 }),
        new THREE.MeshStandardMaterial({ color: 0x52803B, roughness: 0.80 }),
        new THREE.MeshStandardMaterial({ color: 0x6A9648, roughness: 0.80 })
      ];
      const leafGeom = new THREE.OctahedronGeometry(0.095, 0);

      const branches = [
        { a: 0.3, tilt: 0.62, len: 1.75, y: 2.35 },
        { a: 1.6, tilt: 0.56, len: 1.68, y: 2.55 },
        { a: 2.9, tilt: 0.58, len: 1.62, y: 2.75 },
        { a: 4.2, tilt: 0.52, len: 1.55, y: 2.95 },
        { a: 5.5, tilt: 0.45, len: 1.45, y: 3.15 },
        { a: 0.9, tilt: 0.28, len: 1.35, y: 3.50 }
      ];

      branches.forEach((b, bi) => {
        const bGroup = new THREE.Group();
        bGroup.position.set(0, b.y, 0);
        bGroup.rotation.y = b.a;

        const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.036, b.len, 7), barkMat);
        limb.position.set(Math.sin(b.tilt) * b.len * 0.5, Math.cos(b.tilt) * b.len * 0.5, 0);
        limb.rotation.z = -b.tilt;
        bGroup.add(limb);

        for (let k = 0; k < 32; k++) {
          const frac = 0.25 + (k / 32) * 0.80;
          const drop = ((k * 13 + bi * 5) % 10) * 0.085;
          const spread = (((k * 17 + bi * 7) % 9) - 4) * 0.11;
          const lx = Math.sin(b.tilt) * b.len * frac + ((k % 3) - 1) * 0.18;
          const ly = Math.cos(b.tilt) * b.len * frac - drop;
          const lz = spread;
          const leaf = new THREE.Mesh(leafGeom, leafMats[(k + bi) % leafMats.length]);
          leaf.scale.set(0.85, 1.55, 0.42);
          leaf.position.set(lx, ly, lz);
          leaf.rotation.set(k * 0.7, bi * 0.9, k * 0.4);
          leaf.castShadow = true;
          bGroup.add(leaf);
        }
        tree.add(bGroup);
      });

      return tree;
    }

    root.add(makeFineBirch(4.95, 4.45, 1.04));
    root.add(makeFineBirch(7.70, 3.85, 0.88));

    scene.add(root);

    return {
      textures: registerTex,
      defaultTarget: new THREE.Vector3(0, 2.55, 0),
      defaultCamera: new THREE.Vector3(9.4, 5.9, 13.5),
      presets: [
        { label: 'Загальний вигляд', pos: [9.4, 5.9, 13.5], target: [0, 2.55, 0] },
        { label: 'Фронтони і вхід', pos: [0.35, 2.35, 7.6], target: [0.05, 2.4, -0.4] },
        { label: '4-поверховий корпус', pos: [3.2, 4.0, 7.8], target: [-4.6, 3.8, -0.2] },
        { label: 'З висоти птаха', pos: [-11.5, 11.8, 12.2], target: [0, 2.2, -0.3] }
      ],
      toggleLabel: 'Вечірнє світло у вікнах',
      onToggle(isAlt) {
        scene.background = new THREE.Color(isAlt ? 0x1D2535 : 0xECEFF3);
        litWindowMats.forEach((m) => {
          m.emissiveIntensity = isAlt ? 1.05 : 0;
        });
        eveningLights.forEach((l) => {
          l.intensity = isAlt ? 1.6 : 0;
        });
      },
      update(t) {
        animatedHooks.forEach((fn) => fn(t));
      }
    };
  }

  function decodeBase64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function loadIvasyukGLB(onReady) {
    const loader = new THREE.GLTFLoader();

    const loadOfflineBundle = () => {
      if (window.__IVASYUK_GLB_B64__) {
        loader.parse(decodeBase64ToArrayBuffer(window.__IVASYUK_GLB_B64__), '', (gltf) => onReady(gltf.scene));
        return;
      }
      const s = document.createElement('script');
      s.src = 'js/models3d-ivasyuk.js';
      s.onload = () => {
        if (window.__IVASYUK_GLB_B64__) {
          loader.parse(decodeBase64ToArrayBuffer(window.__IVASYUK_GLB_B64__), '', (gltf) => onReady(gltf.scene));
        }
      };
      document.head.appendChild(s);
    };

    if (window.location.protocol === 'file:') {
      loadOfflineBundle();
      return;
    }

    loader.load(
      'models/ivasyuk_sculpt_final.glb',
      (gltf) => onReady(gltf.scene),
      undefined,
      () => loadOfflineBundle()
    );
  }

  function buildIvasyukScene(scene) {
    const root = new THREE.Group();
    const animatedHooks = [];
    const registerTex = [];

    scene.background = new THREE.Color(0xEFECE6);

    const graniteMaps = createGraniteMaps();
    const cobbleMaps = createCobbleMaps();
    const plateTex = createMonumentTextPlate();
    registerTex.push(graniteMaps.map, graniteMaps.bumpMap, cobbleMaps.map, cobbleMaps.bumpMap, plateTex);

    const cobbleMat = new THREE.MeshStandardMaterial({
      map: cobbleMaps.map,
      bumpMap: cobbleMaps.bumpMap,
      bumpScale: 0.04,
      roughness: 0.88
    });
    const graniteMat = new THREE.MeshStandardMaterial({
      map: graniteMaps.map,
      bumpMap: graniteMaps.bumpMap,
      bumpScale: 0.09,
      color: 0x7A746A,
      roughness: 0.90,
      metalness: 0.04
    });
    const plinthBronzeMat = new THREE.MeshStandardMaterial({
      color: 0x6D5A40,
      roughness: 0.34,
      metalness: 0.48,
      envMapIntensity: 1.05
    });

    const sculptMat = new THREE.MeshStandardMaterial({
      color: 0x6A573D,
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.50,
      envMapIntensity: 1.05
    });

    const plazaFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.8, 0.16, 48), cobbleMat);
    plazaFloor.position.y = -0.08;
    plazaFloor.receiveShadow = true;
    root.add(plazaFloor);

    const boulderShape = new THREE.Shape();
    const rockVerts = [
      [-1.42, -0.82], [-0.55, -1.04], [0.85, -0.96], [1.56, -0.45],
      [1.48, 0.42], [0.72, 0.98], [-0.65, 1.02], [-1.38, 0.62], [-1.58, -0.10]
    ];
    boulderShape.moveTo(rockVerts[0][0], rockVerts[0][1]);
    for (let i = 1; i < rockVerts.length; i++) boulderShape.lineTo(rockVerts[i][0], rockVerts[i][1]);
    boulderShape.closePath();

    const boulderGeo = new THREE.ExtrudeGeometry(boulderShape, {
      depth: 0.28, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.14, bevelSegments: 3
    });
    boulderGeo.rotateX(-Math.PI / 2);
    const boulder = new THREE.Mesh(boulderGeo, graniteMat);
    boulder.position.set(0, 0.08, 0);
    boulder.castShadow = true;
    boulder.receiveShadow = true;
    root.add(boulder);

    const stonePositions = [
      [-1.18, 0.16, 0.25, 0.55, 0.22, 0.68, 0.1, 0.4, 0.22],
      [1.15, 0.18, 0.20, 0.58, 0.24, 0.62, -0.1, -0.3, -0.24],
      [-0.45, 0.20, -0.82, 0.95, 0.26, 0.48, -0.18, 0.1, 0],
      [0.65, 0.16, -0.78, 0.85, 0.24, 0.52, -0.15, -0.2, 0.1],
      [-0.78, 0.44, 0.55, 0.16, 0.08, 0.14, 0.2, 0.5, 0.1],
      [0.82, 0.45, 0.42, 0.19, 0.09, 0.16, -0.1, 1.1, -0.2],
      [0.72, 0.44, -0.45, 0.18, 0.08, 0.15, 0.15, 0.2, 0.3],
      [-0.86, 0.44, -0.38, 0.20, 0.09, 0.15, -0.2, 0.7, 0.1]
    ];
    stonePositions.forEach(([x, y, z, sx, sy, sz, rx, ry, rz]) => {
      const ch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), graniteMat);
      ch.scale.set(sx, sy, sz);
      ch.position.set(x, y, z);
      ch.rotation.set(rx, ry, rz);
      ch.castShadow = true;
      ch.receiveShadow = true;
      root.add(ch);
    });

    const grassMat = new THREE.MeshStandardMaterial({ color: 0x627348, roughness: 0.78 });
    const grassGroups = [
      [-0.76, 0.43, 0.58],
      [0.80, 0.43, 0.46],
      [-0.68, 0.43, -0.52]
    ];
    grassGroups.forEach(([gx, gy, gz], gi) => {
      for (let b = 0; b < 9; b++) {
        const ang = (b / 9) * Math.PI * 2 + gi;
        const hBlade = 0.12 + (b % 3) * 0.04;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.012, hBlade, 5), grassMat);
        blade.position.set(gx + Math.cos(ang) * 0.03, gy + hBlade * 0.45, gz + Math.sin(ang) * 0.03);
        blade.rotation.set(Math.sin(ang) * 0.38, ang, -Math.cos(ang) * 0.38);
        blade.castShadow = true;
        root.add(blade);
      }
    });

    const topPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.11, 1.02), plinthBronzeMat);
    topPlinth.position.set(0.0, 0.495, 0.04);
    topPlinth.castShadow = true;
    topPlinth.receiveShadow = true;
    root.add(topPlinth);

    const textBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 0.19, 0.08),
      new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.30, metalness: 0.35, envMapIntensity: 1.2 })
    );
    textBar.position.set(0.0, 0.48, 0.59);
    textBar.rotation.x = -0.18;
    textBar.castShadow = true;
    root.add(textBar);

    const figureMount = new THREE.Group();
    figureMount.position.set(0.0, 0.545, 0.04);
    root.add(figureMount);

    loadIvasyukGLB((gltfScene) => {
      gltfScene.traverse((child) => {
        if (child.isMesh) {
          child.material = sculptMat;
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      const box = new THREE.Box3().setFromObject(gltfScene);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scale = 2.48 / (size.y || 1);
      gltfScene.scale.setScalar(scale);

      const boxScaled = new THREE.Box3().setFromObject(gltfScene);
      const center = new THREE.Vector3();
      boxScaled.getCenter(center);
      gltfScene.position.x -= center.x;
      gltfScene.position.z -= center.z;
      gltfScene.position.y -= boxScaled.min.y;

      figureMount.add(gltfScene);
    });

    animatedHooks.push((t) => {
      figureMount.rotation.y = Math.sin(t * 0.35) * 0.012;
    });

    scene.add(root);

    return {
      textures: registerTex,
      defaultTarget: new THREE.Vector3(0.0, 1.66, 0.0),
      defaultCamera: new THREE.Vector3(0.95, 2.02, 4.35),
      presets: [
        { label: 'Повний зріст (як на фото)', pos: [0.95, 2.02, 4.35], target: [0.0, 1.66, 0.0] },
        { label: 'Обличчя і комір', pos: [0.46, 2.74, 1.48], target: [0.0, 2.66, 0.04] },
        { label: 'Піджак і складки', pos: [1.65, 2.22, 1.65], target: [0.10, 2.05, 0.04] },
        { label: 'Граніт і напис', pos: [0.05, 0.92, 2.35], target: [0.0, 0.48, 0.45] }
      ],
      toggleLabel: 'Стиль: ZBrush Скульпт',
      onToggle(isZBrush) {
        if (isZBrush) {

          scene.background = new THREE.Color(0x36373B);
          sculptMat.color.setHex(0xB8B9BC);
          sculptMat.roughness = 0.72;
          sculptMat.metalness = 0.04;
          sculptMat.envMapIntensity = 0.25;
          plinthBronzeMat.color.setHex(0x9E9FA2);
          plinthBronzeMat.roughness = 0.75;
          plinthBronzeMat.metalness = 0.04;
          grassMat.color.setHex(0x8C8E91);
        } else {

          scene.background = new THREE.Color(0xECE8DF);
          sculptMat.color.setHex(0x6A573D);
          sculptMat.roughness = 0.34;
          sculptMat.metalness = 0.50;
          sculptMat.envMapIntensity = 1.05;
          plinthBronzeMat.color.setHex(0x6D5A40);
          plinthBronzeMat.roughness = 0.34;
          plinthBronzeMat.metalness = 0.48;
          grassMat.color.setHex(0x52643B);
        }
      },
      update(t) {
        animatedHooks.forEach((fn) => fn(t));
      }
    };
  }

  function mountScene(container) {
    const kind = container.getAttribute('data-3d-scene');
    const viewportEl = container.querySelector('.model3d-canvas-wrap');
    const presetsEl = container.querySelector('.model3d-presets');
    const autoRotateBtn = container.querySelector('[data-action="autorotate"]');
    const resetBtn = container.querySelector('[data-action="reset"]');
    const toggleBtn = container.querySelector('[data-action="toggle-style"]');

    if (!viewportEl) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      viewportEl.innerHTML = '<div class="model3d-fallback">Ваш браузер тимчасово не підтримує WebGL для 3D-перегляду.</div>';
      return;
    }

    const width = viewportEl.clientWidth || 640;
    const height = viewportEl.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;

    viewportEl.innerHTML = '';
    viewportEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer);
    if (envTex && kind === 'ivasyuk') scene.environment = envTex;

    const hemiLight = new THREE.HemisphereLight(0xFFFDF8, 0x564D43, 0.58);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xFFF7EA, 1.15);
    dirLight.position.set(8, 14, 11);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.bias = -0.0004;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 42;
    const frustum = kind === 'ivasyuk' ? 4.5 : 12.5;
    dirLight.shadow.camera.left = -frustum;
    dirLight.shadow.camera.right = frustum;
    dirLight.shadow.camera.top = frustum;
    dirLight.shadow.camera.bottom = -frustum;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xD3E5F8, 0.48);
    rimLight.position.set(-9, 7, -8);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    const descriptor = kind === 'ivasyuk' ? buildIvasyukScene(scene, renderer) : buildLyceumScene(scene, renderer);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4);
    if (descriptor.textures && maxAniso > 1) {
      descriptor.textures.forEach((tex) => {
        if (tex) {
          tex.anisotropy = maxAniso;
          tex.needsUpdate = true;
        }
      });
    }

    camera.position.copy(descriptor.defaultCamera);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.copy(descriptor.defaultTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 1.25;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.65;
    controls.update();

    let camAnim = null;
    function flyCameraTo(posArr, targetArr) {
      camAnim = {
        startPos: camera.position.clone(),
        endPos: new THREE.Vector3(...posArr),
        startTarget: controls.target.clone(),
        endTarget: new THREE.Vector3(...targetArr),
        progress: 0
      };
    }

    if (presetsEl && descriptor.presets) {
      presetsEl.innerHTML = '';
      descriptor.presets.forEach((p, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'model3d-preset-btn' + (idx === 0 ? ' is-active' : '');
        b.textContent = p.label;
        b.addEventListener('click', () => {
          presetsEl.querySelectorAll('.model3d-preset-btn').forEach((x) => x.classList.remove('is-active'));
          b.classList.add('is-active');
          controls.autoRotate = false;
          if (autoRotateBtn) autoRotateBtn.setAttribute('aria-pressed', 'false');
          flyCameraTo(p.pos, p.target);
        });
        presetsEl.appendChild(b);
      });
    }

    if (autoRotateBtn) {
      autoRotateBtn.setAttribute('aria-pressed', 'true');
      autoRotateBtn.addEventListener('click', () => {
        controls.autoRotate = !controls.autoRotate;
        autoRotateBtn.setAttribute('aria-pressed', String(controls.autoRotate));
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (presetsEl) {
          presetsEl.querySelectorAll('.model3d-preset-btn').forEach((x, idx) => x.classList.toggle('is-active', idx === 0));
        }
        flyCameraTo(descriptor.defaultCamera.toArray(), descriptor.defaultTarget.toArray());
      });
    }

    if (toggleBtn && descriptor.onToggle) {
      let isAlt = false;
      toggleBtn.textContent = descriptor.toggleLabel;
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.addEventListener('click', () => {
        isAlt = !isAlt;
        toggleBtn.setAttribute('aria-pressed', String(isAlt));
        descriptor.onToggle(isAlt);
      });
    }

    controls.addEventListener('start', () => {
      camAnim = null;
    });

    let inView = true;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      }, { threshold: 0.05 });
      io.observe(container);
    }

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          const nw = viewportEl.clientWidth;
          const nh = viewportEl.clientHeight;
          if (nw > 0 && nh > 0) {
            camera.aspect = nw / nh;
            camera.updateProjectionMatrix();
            renderer.setSize(nw, nh);
          }
        })
      : null;
    if (resizeObserver) resizeObserver.observe(viewportEl);

    const clock = new THREE.Clock();
    function tick() {
      requestAnimationFrame(tick);
      if (!inView) return;

      const t = clock.getElapsedTime();
      if (descriptor.update) descriptor.update(t);

      if (camAnim) {
        camAnim.progress = Math.min(1, camAnim.progress + 0.055);
        const ease = 1 - Math.pow(1 - camAnim.progress, 3);
        camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
        controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
        if (camAnim.progress >= 1) camAnim = null;
      }

      controls.update();
      renderer.render(scene, camera);
    }
    tick();
  }

  document.querySelectorAll('[data-3d-scene]').forEach((el) => {
    mountScene(el);
  });
})();
