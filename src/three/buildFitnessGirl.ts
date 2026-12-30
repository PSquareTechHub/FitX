import * as THREE from 'three';

export type TrainerExpression = 'happy' | 'encouraging' | 'focused' | 'wink' | 'neutral';

export interface FitnessGirlRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  ponytail: THREE.Group;
  ponytailMid: THREE.Group;
  ponytailTip: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftWrist: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightWrist: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  // Facial rig controls
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthSmile: THREE.Mesh;
  mouthOpen: THREE.Group;
  // Outfit & hair named groups for studio mesh inspection
  meshGroups: {
    body: THREE.Object3D[];
    hair: THREE.Object3D[];
    sportsBra: THREE.Object3D[];
    leggings: THREE.Object3D[];
    footwear: THREE.Object3D[];
  };
  barbell: THREE.Group;
  yogaMat: THREE.Group;
  shadowDisc: THREE.Mesh;
  applyExpression: (expr: TrainerExpression, blinkLeft?: number, blinkRight?: number, mouthOpenAmt?: number) => void;
  setGroupVisibility: (group: keyof FitnessGirlRig['meshGroups'], visible: boolean) => void;
  dispose: () => void;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(180, 32, 96, 0.22)');
    grad.addColorStop(0.55, 'rgba(180, 32, 96, 0.08)');
    grad.addColorStop(1, 'rgba(180, 32, 96, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIrisTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    // Soft white sclera surround (fallback)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Rich dark brown outer limbal ring matching reference portrait
    const irisGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 112);
    irisGrad.addColorStop(0, '#1C0E0A');
    irisGrad.addColorStop(0.32, '#2B160E');
    irisGrad.addColorStop(0.55, '#6B3E22');
    irisGrad.addColorStop(0.78, '#8B542E');
    irisGrad.addColorStop(0.92, '#3B1E12');
    irisGrad.addColorStop(1, '#1E0E09');

    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.fillStyle = irisGrad;
    ctx.fill();

    // Fine warm radial iris fibers
    ctx.strokeStyle = 'rgba(220, 152, 86, 0.26)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
      ctx.lineTo(cx + Math.cos(a) * 94, cy + Math.sin(a) * 94);
      ctx.stroke();
    }

    // Crisp pupil
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#120806';
    ctx.fill();

    // Primary & secondary bright catchlights (Pixar soul!)
    ctx.beginPath();
    ctx.arc(cx + 34, cy - 32, 22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - 28, cy + 30, 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlushTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(244, 128, 152, 0.62)');
    grad.addColorStop(0.55, 'rgba(246, 146, 168, 0.28)');
    grad.addColorStop(1, 'rgba(248, 160, 180, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMatTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#FFB5CD');
    g.addColorStop(0.5, '#FF9AB9');
    g.addColorStop(1, '#F882A8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 20, w - 48, h - 40);
    ctx.beginPath();
    ctx.moveTo(w / 2, 20);
    ctx.lineTo(w / 2, h - 20);
    ctx.moveTo(24, h / 2);
    ctx.lineTo(w - 24, h / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Production-ready stylized 3D female fitness trainer for HERFIT (~165 cm tall).
 * Matches user references: baby-pink sports bra with white trim, high-waisted
 * baby-pink leggings with crisp white side stripes, white sneakers, warm peach
 * skin with rosy blush, large expressive dark brown eyes with warm amber iris
 * & animated eyelids, dark brown layered front bangs, and 3-joint high ponytail
 * rig with pink scrunchie.
 *
 * Separated named meshes are grouped under Body, Hair, SportsBra, Leggings,
 * and Footwear for clean GLB export and rigging workflows.
 */
export function buildFitnessGirl(): FitnessGirlRig {
  const root = new THREE.Group();
  root.name = 'HERFIT_Trainer_Rig_165cm';

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const meshGroups: FitnessGirlRig['meshGroups'] = {
    body: [],
    hair: [],
    sportsBra: [],
    leggings: [],
    footwear: [],
  };

  const addTo = <T extends THREE.Object3D>(
    obj: T,
    groupKey: keyof FitnessGirlRig['meshGroups'],
    name?: string
  ): T => {
    if (name) obj.name = name;
    meshGroups[groupKey].push(obj);
    return obj;
  };

  // PBR Materials (warm stylized animated-movie shading)
  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf9d5c6,
      roughness: 0.52,
      metalness: 0.0,
      sheen: 0.32,
      sheenColor: new THREE.Color(0xffd7df),
      sheenRoughness: 0.65,
    })
  );

  const pinkTopMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff9ec2, // Soft baby-pink matching reference
      roughness: 0.45,
      metalness: 0.02,
      sheen: 0.42,
      sheenColor: new THREE.Color(0xffdce9),
      sheenRoughness: 0.5,
    })
  );

  const pinkLeggingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff91b8,
      roughness: 0.44,
      metalness: 0.02,
      sheen: 0.38,
      sheenColor: new THREE.Color(0xffd4e4),
      sheenRoughness: 0.55,
    })
  );

  const whiteTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfefcfd,
      roughness: 0.38,
      metalness: 0.0,
    })
  );

  const sneakerSoleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1e8ec,
      roughness: 0.68,
      metalness: 0.0,
    })
  );

  const hairMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b2218, // Deep rich dark chestnut-brown matching portrait
      roughness: 0.28,
      metalness: 0.06,
      clearcoat: 0.48,
      clearcoatRoughness: 0.3,
    })
  );

  const lashMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e110c,
      roughness: 0.5,
      metalness: 0.0,
    })
  );

  const scrunchieMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6658c,
      roughness: 0.58,
      metalness: 0.0,
      sheen: 0.5,
      sheenColor: new THREE.Color(0xffc2d7),
    })
  );

  const eyeWhiteMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.05,
    })
  );

  const irisMat = track(
    new THREE.MeshPhysicalMaterial({
      map: track(createIrisTexture()),
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.04,
    })
  );

  const blushMat = track(
    new THREE.MeshBasicMaterial({
      map: track(createBlushTexture()),
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    })
  );

  const lipMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe06b7f,
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.28,
    })
  );

  const innerMouthMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x6e2330,
      roughness: 0.8,
    })
  );

  const teethMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffaf8,
      roughness: 0.25,
    })
  );

  const chromeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6e8ee,
      metalness: 0.94,
      roughness: 0.16,
      clearcoat: 0.35,
    })
  );

  const plateMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x41444c,
      metalness: 0.35,
      roughness: 0.58,
    })
  );

  const plateRingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x626670,
      metalness: 0.45,
      roughness: 0.42,
    })
  );

  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: track(createSoftShadowTexture()),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    })
  );

  const matSurfaceMat = track(
    new THREE.MeshStandardMaterial({
      map: track(createMatTexture()),
      roughness: 0.82,
      metalness: 0.0,
    })
  );

  const setShadow = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // --- YOGA MAT (optional floor prop) ---
  const yogaMat = new THREE.Group();
  yogaMat.name = 'Prop_YogaMat';
  const matMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.84, 0.018, 1.85)),
    matSurfaceMat
  );
  matMesh.position.y = 0.009;
  matMesh.receiveShadow = true;
  yogaMat.add(matMesh);
  yogaMat.visible = false;
  root.add(yogaMat);

  // --- GROUND CONTACT SHADOW ---
  const shadowDisc = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.45, 1.45)),
    shadowMat
  );
  shadowDisc.name = 'FX_GroundContactShadow';
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.004;
  root.add(shadowDisc);

  // --- PELVIS / HIPS (Root Bone ~0.90m high for 1.65m total height) ---
  const pelvis = new THREE.Group();
  pelvis.name = 'Bone_Hips';
  pelvis.position.set(0, 0.9, 0);
  root.add(pelvis);

  const hipMesh = addTo(
    setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.145, 28, 22)), pinkLeggingMat)),
    'leggings',
    'Leggings_Pelvis_Mesh'
  );
  hipMesh.scale.set(1.18, 0.86, 0.9);
  hipMesh.position.y = 0.01;
  pelvis.add(hipMesh);

  const waistband = addTo(
    setShadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.123, 0.146, 0.068, 28)), pinkLeggingMat)),
    'leggings',
    'Leggings_HighWaistband_Mesh'
  );
  waistband.scale.set(1.12, 1, 0.84);
  waistband.position.y = 0.088;
  pelvis.add(waistband);

  // Crisp white hip side stripes connecting into leg stripes
  for (const side of [-1, 1]) {
    const hipStripe = addTo(
      setShadow(new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.11, 0.036)), whiteTrimMat)),
      'leggings',
      side < 0 ? 'Leggings_StripeHip_L' : 'Leggings_StripeHip_R'
    );
    hipStripe.position.set(side * 0.155, 0.022, 0);
    hipStripe.rotation.z = side * -0.18;
    pelvis.add(hipStripe);
  }

  // --- SPINE / MIDRIFF ---
  const spine = new THREE.Group();
  spine.name = 'Bone_Spine';
  spine.position.set(0, 0.118, 0);
  pelvis.add(spine);

  const waistMesh = addTo(
    setShadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.106, 0.105, 0.165, 26)), skinMat)),
    'body',
    'Body_Midriff_Mesh'
  );
  waistMesh.scale.set(1.06, 1, 0.78);
  waistMesh.position.y = 0.08;
  spine.add(waistMesh);

  // Subtle cute belly-button indentation accent
  const navel = addTo(
    new THREE.Mesh(track(new THREE.SphereGeometry(0.008, 8, 8)), blushMat),
    'body',
    'Body_Navel_Accent'
  );
  navel.position.set(0, 0.032, 0.082);
  spine.add(navel);

  // --- CHEST / SPORTS BRA ---
  const chest = new THREE.Group();
  chest.name = 'Bone_Chest';
  chest.position.set(0, 0.165, 0);
  spine.add(chest);

  const braBand = addTo(
    setShadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.123, 0.11, 0.044, 28)), whiteTrimMat)),
    'sportsBra',
    'SportsBra_WhiteUnderband_Mesh'
  );
  braBand.scale.set(1.08, 1, 0.84);
  braBand.position.y = 0.022;
  chest.add(braBand);

  const braBody = addTo(
    setShadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.132, 0.123, 0.162, 28)), pinkTopMat)),
    'sportsBra',
    'SportsBra_Body_Mesh'
  );
  braBody.scale.set(1.12, 1, 0.88);
  braBody.position.y = 0.122;
  chest.add(braBody);

  // Contoured bust cups
  for (const side of [-1, 1]) {
    const bust = addTo(
      setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 22, 18)), pinkTopMat)),
      'sportsBra',
      side < 0 ? 'SportsBra_Cup_L' : 'SportsBra_Cup_R'
    );
    bust.scale.set(1.0, 0.92, 0.96);
    bust.position.set(side * 0.056, 0.116, 0.068);
    chest.add(bust);
  }

  // Crisp white shoulder straps with neckline trim
  for (const side of [-1, 1]) {
    const strap = addTo(
      setShadow(new THREE.Mesh(track(new THREE.TorusGeometry(0.072, 0.013, 12, 22, Math.PI * 1.12)), whiteTrimMat)),
      'sportsBra',
      side < 0 ? 'SportsBra_Strap_L' : 'SportsBra_Strap_R'
    );
    strap.position.set(side * 0.084, 0.214, 0.0);
    strap.rotation.y = Math.PI / 2;
    strap.rotation.z = -0.22;
    chest.add(strap);
  }

  // Upper chest / collarbone skin cap
  const upperChest = addTo(
    setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.126, 26, 20)), skinMat)),
    'body',
    'Body_UpperChest_Mesh'
  );
  upperChest.scale.set(1.18, 0.62, 0.8);
  upperChest.position.y = 0.226;
  chest.add(upperChest);

  // --- NECK & HEAD ---
  const neck = new THREE.Group();
  neck.name = 'Bone_Neck';
  neck.position.set(0, 0.262, 0);
  chest.add(neck);

  const neckCyl = addTo(
    setShadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.044, 0.055, 0.092, 18)), skinMat)),
    'body',
    'Body_Neck_Mesh'
  );
  neckCyl.position.y = 0.044;
  neck.add(neckCyl);

  const head = new THREE.Group();
  head.name = 'Bone_Head';
  head.position.set(0, 0.094, 0.008);
  neck.add(head);

  // Stylized warm oval face with slightly fuller sweet cheeks matching reference portrait
  const headSphere = addTo(
    setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.156, 36, 30)), skinMat)),
    'body',
    'Body_Head_Mesh'
  );
  headSphere.scale.set(0.96, 1.02, 0.94);
  headSphere.position.y = 0.132;
  head.add(headSphere);

  // Soft chin contour
  const chin = addTo(
    setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.068, 18, 14)), skinMat)),
    'body',
    'Body_Chin_Mesh'
  );
  chin.scale.set(1.08, 0.78, 0.82);
  chin.position.set(0, 0.028, 0.088);
  head.add(chin);

  // Cute rounded ears
  for (const side of [-1, 1]) {
    const ear = addTo(
      setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 16, 14)), skinMat)),
      'body',
      side < 0 ? 'Body_Ear_L' : 'Body_Ear_R'
    );
    ear.scale.set(0.54, 1.0, 0.78);
    ear.position.set(side * 0.146, 0.125, -0.01);
    head.add(ear);
  }

  // Small cute stylized nose (matching portrait!)
  const nose = addTo(
    new THREE.Mesh(track(new THREE.SphereGeometry(0.018, 14, 12)), skinMat),
    'body',
    'Body_Nose_Mesh'
  );
  nose.scale.set(0.92, 0.86, 1.25);
  nose.position.set(0, 0.106, 0.147);
  head.add(nose);

  // --- EXPRESSIVE EYES WITH AMBER-BROWN IRIS, EYELASHES, AND ANIMATED EYELIDS ---
  const createEye = (side: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = side < 0 ? 'Face_Eye_L' : 'Face_Eye_R';
    eyeGroup.position.set(side * 0.056, 0.145, 0.122);
    eyeGroup.rotation.y = side * 0.18;

    const sclera = addTo(
      new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 20, 16)), eyeWhiteMat),
      'body',
      side < 0 ? 'Eye_Sclera_L' : 'Eye_Sclera_R'
    );
    sclera.scale.set(1.06, 1.02, 0.56);
    eyeGroup.add(sclera);

    const iris = addTo(
      new THREE.Mesh(track(new THREE.CircleGeometry(0.025, 24)), irisMat),
      'body',
      side < 0 ? 'Eye_Iris_L' : 'Eye_Iris_R'
    );
    iris.position.set(0, 0, 0.0206);
    eyeGroup.add(iris);

    // Sweeping upper dark eyelash arch
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * -0.028, 0.017, 0.014),
      new THREE.Vector3(0, 0.03, 0.021),
      new THREE.Vector3(side * 0.034, 0.018, 0.012),
      new THREE.Vector3(side * 0.044, 0.026, 0.005), // gentle wing
    ]);
    const lash = addTo(
      new THREE.Mesh(track(new THREE.TubeGeometry(lashCurve, 14, 0.0052, 8, false)), lashMat),
      'hair',
      side < 0 ? 'Eye_Lash_L' : 'Eye_Lash_R'
    );
    eyeGroup.add(lash);

    // Smooth upper eyelid for blinking & winking expressions
    const eyelid = addTo(
      new THREE.Mesh(
        track(new THREE.SphereGeometry(0.0385, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        skinMat
      ),
      'body',
      side < 0 ? 'Face_Eyelid_L' : 'Face_Eyelid_R'
    );
    eyelid.scale.set(1.07, 1.04, 0.6);
    eyelid.rotation.x = -1.2; // open by default
    eyeGroup.add(eyelid);

    // Soft arched dark brown eyebrow
    const brow = addTo(
      new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0058, 0.044, 6, 10)), hairMat),
      'hair',
      side < 0 ? 'Face_Brow_L' : 'Face_Brow_R'
    );
    brow.rotation.z = Math.PI / 2 + side * -0.14;
    brow.position.set(side * 0.004, 0.052, 0.016);
    eyeGroup.add(brow);

    head.add(eyeGroup);

    // Airbrushed rosy cheek blush
    const cheek = addTo(
      new THREE.Mesh(track(new THREE.PlaneGeometry(0.072, 0.048)), blushMat),
      'body',
      side < 0 ? 'Face_Blush_L' : 'Face_Blush_R'
    );
    cheek.position.set(side * 0.086, 0.095, 0.132);
    cheek.rotation.y = side * 0.44;
    head.add(cheek);

    return { eyelid, brow };
  };

  const eyeL = createEye(-1);
  const eyeR = createEye(1);

  // --- ARTICULATED MOUTH (Smile Curve + Open Happy Mouth w/ Teeth) ---
  const mouthSmile = addTo(
    new THREE.Mesh(track(new THREE.TorusGeometry(0.025, 0.0058, 8, 20, Math.PI)), lipMat),
    'body',
    'Face_Mouth_Smile'
  );
  mouthSmile.position.set(0, 0.074, 0.137);
  mouthSmile.rotation.z = Math.PI;
  mouthSmile.rotation.x = 0.22;
  head.add(mouthSmile);

  const mouthOpen = new THREE.Group();
  mouthOpen.name = 'Face_Mouth_OpenGroup';
  mouthOpen.position.set(0, 0.068, 0.136);
  mouthOpen.rotation.x = 0.16;

  const cavity = new THREE.Mesh(track(new THREE.CircleGeometry(0.022, 18, Math.PI, Math.PI)), innerMouthMat);
  mouthOpen.add(cavity);

  const teeth = new THREE.Mesh(track(new THREE.PlaneGeometry(0.032, 0.008)), teethMat);
  teeth.position.set(0, -0.004, 0.001);
  mouthOpen.add(teeth);

  const openLipRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.022, 0.0045, 8, 18, Math.PI)),
    lipMat
  );
  openLipRing.rotation.z = Math.PI;
  openLipRing.position.z = 0.001;
  mouthOpen.add(openLipRing);
  mouthOpen.scale.set(1, 0.01, 1);
  mouthOpen.visible = false;
  head.add(mouthOpen);

  // --- DARK BROWN HAIR WITH LAYERED FRONT BANGS & 3-JOINT HIGH PONYTAIL ---
  const hairCap = addTo(
    setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.168, 32, 26, 0, Math.PI * 2, 0, Math.PI * 0.65)), hairMat)),
    'hair',
    'Hair_ScalpCap_Mesh'
  );
  hairCap.scale.set(0.99, 1.04, 1.0);
  hairCap.position.set(0, 0.148, -0.015);
  hairCap.rotation.x = -0.3;
  head.add(hairCap);

  // Layered wispy side-swept front bangs matching portrait reference
  const bangSpecs: [THREE.Vector3[], number, string][] = [
    [
      [new THREE.Vector3(0.0, 0.285, 0.085), new THREE.Vector3(-0.075, 0.245, 0.132), new THREE.Vector3(-0.128, 0.165, 0.115)],
      0.03,
      'Hair_Bang_MainL',
    ],
    [
      [new THREE.Vector3(-0.03, 0.275, 0.095), new THREE.Vector3(-0.11, 0.215, 0.122), new THREE.Vector3(-0.155, 0.11, 0.075)],
      0.024,
      'Hair_Bang_SideL',
    ],
    [
      [new THREE.Vector3(0.015, 0.288, 0.086), new THREE.Vector3(0.085, 0.245, 0.13), new THREE.Vector3(0.138, 0.165, 0.105)],
      0.028,
      'Hair_Bang_MainR',
    ],
    [
      [new THREE.Vector3(0.04, 0.275, 0.09), new THREE.Vector3(0.12, 0.21, 0.118), new THREE.Vector3(0.158, 0.108, 0.07)],
      0.022,
      'Hair_Bang_SideR',
    ],
    [
      [new THREE.Vector3(0.0, 0.288, 0.09), new THREE.Vector3(-0.035, 0.242, 0.142), new THREE.Vector3(-0.068, 0.205, 0.138)],
      0.016,
      'Hair_Bang_WispCenter',
    ],
  ];

  for (const [pts, radius, name] of bangSpecs) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const strand = addTo(
      setShadow(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 16, radius, 10, false)), hairMat)),
      'hair',
      name
    );
    head.add(strand);
  }

  // 3-joint high ponytail rig for natural bouncy hair physics!
  const ponytail = new THREE.Group();
  ponytail.name = 'Bone_Ponytail_Base';
  ponytail.position.set(0, 0.255, -0.145);
  head.add(ponytail);

  // Scrunched pink hair tie matching close-up portrait
  const scrunchie = addTo(
    setShadow(new THREE.Mesh(track(new THREE.TorusGeometry(0.046, 0.02, 14, 24)), scrunchieMat)),
    'hair',
    'Hair_Scrunchie_Pink'
  );
  scrunchie.rotation.x = Math.PI / 2 - 0.55;
  ponytail.add(scrunchie);

  const tailTop = addTo(
    setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.088, 18, 16)), hairMat)),
    'hair',
    'Hair_Ponytail_VolumeTop'
  );
  tailTop.scale.set(0.95, 1.35, 1.1);
  tailTop.position.set(0, -0.045, -0.085);
  tailTop.rotation.x = -0.6;
  ponytail.add(tailTop);

  const ponytailMid = new THREE.Group();
  ponytailMid.name = 'Bone_Ponytail_Mid';
  ponytailMid.position.set(0, -0.12, -0.13);
  ponytail.add(ponytailMid);

  const tailMidMesh = addTo(
    setShadow(new THREE.Mesh(track(new THREE.ConeGeometry(0.078, 0.22, 18)), hairMat)),
    'hair',
    'Hair_Ponytail_MidMesh'
  );
  tailMidMesh.position.set(0, -0.09, -0.01);
  tailMidMesh.rotation.x = Math.PI + 0.16;
  ponytailMid.add(tailMidMesh);

  const ponytailTip = new THREE.Group();
  ponytailTip.name = 'Bone_Ponytail_Tip';
  ponytailTip.position.set(0, -0.175, -0.02);
  ponytailMid.add(ponytailTip);

  const tailBot = addTo(
    setShadow(new THREE.Mesh(track(new THREE.ConeGeometry(0.056, 0.2, 16)), hairMat)),
    'hair',
    'Hair_Ponytail_TipMesh'
  );
  tailBot.position.set(0, -0.08, 0.01);
  tailBot.rotation.x = Math.PI + 0.24;
  ponytailTip.add(tailBot);

  // --- ARMS HELPER (Shoulder -> Elbow -> Wrist/Hand) ---
  const buildArm = (side: -1 | 1) => {
    const label = side < 0 ? 'L' : 'R';
    const shoulder = new THREE.Group();
    shoulder.name = `Bone_Shoulder_${label}`;
    shoulder.position.set(side * 0.174, 0.21, 0);
    chest.add(shoulder);

    const shoulderCap = addTo(
      setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.05, 18, 16)), skinMat)),
      'body',
      `Body_Shoulder_${label}`
    );
    shoulder.add(shoulderCap);

    const upperArm = addTo(
      setShadow(new THREE.Mesh(track(new THREE.CapsuleGeometry(0.035, 0.195, 12, 18)), skinMat)),
      'body',
      `Body_UpperArm_${label}`
    );
    upperArm.position.y = -0.125;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.name = `Bone_Elbow_${label}`;
    elbow.position.set(0, -0.25, 0);
    shoulder.add(elbow);

    const forearm = addTo(
      setShadow(new THREE.Mesh(track(new THREE.CapsuleGeometry(0.029, 0.195, 12, 18)), skinMat)),
      'body',
      `Body_Forearm_${label}`
    );
    forearm.position.y = -0.115;
    elbow.add(forearm);

    const wrist = new THREE.Group();
    wrist.name = `Bone_Wrist_${label}`;
    wrist.position.set(0, -0.225, 0);
    elbow.add(wrist);

    const hand = addTo(
      setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 16, 14)), skinMat)),
      'body',
      `Body_Hand_${label}`
    );
    hand.scale.set(0.84, 1.18, 0.68);
    hand.position.y = -0.02;
    wrist.add(hand);

    const thumb = addTo(
      setShadow(new THREE.Mesh(track(new THREE.CapsuleGeometry(0.011, 0.028, 6, 8)), skinMat)),
      'body',
      `Body_Thumb_${label}`
    );
    thumb.position.set(side * -0.028, -0.015, 0.012);
    thumb.rotation.z = side * 0.65;
    wrist.add(thumb);

    return { shoulder, elbow, wrist };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // --- LEGS HELPER (Hip -> Knee -> Ankle -> White Sneakers) ---
  const buildLeg = (side: -1 | 1) => {
    const label = side < 0 ? 'L' : 'R';
    const hip = new THREE.Group();
    hip.name = `Bone_Hip_${label}`;
    hip.position.set(side * 0.095, -0.025, 0);
    pelvis.add(hip);

    const thigh = addTo(
      setShadow(new THREE.Mesh(track(new THREE.CapsuleGeometry(0.068, 0.30, 14, 20)), pinkLeggingMat)),
      'leggings',
      `Leggings_Thigh_${label}`
    );
    thigh.position.y = -0.19;
    hip.add(thigh);

    const thighStripe = addTo(
      setShadow(new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.32, 0.034)), whiteTrimMat)),
      'leggings',
      `Leggings_StripeThigh_${label}`
    );
    thighStripe.position.set(side * 0.062, -0.19, 0);
    hip.add(thighStripe);

    const knee = new THREE.Group();
    knee.name = `Bone_Knee_${label}`;
    knee.position.set(0, -0.4, 0);
    hip.add(knee);

    const kneeCap = addTo(
      setShadow(new THREE.Mesh(track(new THREE.SphereGeometry(0.056, 18, 16)), pinkLeggingMat)),
      'leggings',
      `Leggings_Knee_${label}`
    );
    knee.add(kneeCap);

    const calf = addTo(
      setShadow(new THREE.Mesh(track(new THREE.CapsuleGeometry(0.048, 0.3, 14, 20)), pinkLeggingMat)),
      'leggings',
      `Leggings_Calf_${label}`
    );
    calf.position.y = -0.185;
    knee.add(calf);

    const calfStripe = addTo(
      setShadow(new THREE.Mesh(track(new THREE.BoxGeometry(0.015, 0.31, 0.028)), whiteTrimMat)),
      'leggings',
      `Leggings_StripeCalf_${label}`
    );
    calfStripe.position.set(side * 0.045, -0.185, 0);
    knee.add(calfStripe);

    const ankle = new THREE.Group();
    ankle.name = `Bone_Ankle_${label}`;
    ankle.position.set(0, -0.385, 0);
    knee.add(ankle);

    // Warm peach ankle skin peek matching reference!
    const ankleSkin = addTo(
      setShadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.033, 0.033, 0.052, 16)), skinMat)),
      'body',
      `Body_Ankle_${label}`
    );
    ankleSkin.position.y = 0.005;
    ankle.add(ankleSkin);

    // Clean white low-top athletic sneaker
    const shoeGroup = new THREE.Group();
    shoeGroup.name = `Footwear_Sneaker_${label}`;

    const shoeUpper = setShadow(
      new THREE.Mesh(track(new THREE.BoxGeometry(0.094, 0.056, 0.21)), whiteTrimMat)
    );
    shoeUpper.position.set(0, -0.042, 0.052);
    shoeGroup.add(shoeUpper);

    const toeCap = setShadow(
      new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 18, 14)), whiteTrimMat)
    );
    toeCap.scale.set(1.0, 0.6, 1.0);
    toeCap.position.set(0, -0.042, 0.148);
    shoeGroup.add(toeCap);

    // Subtle white tongue & blush sole
    const sole = setShadow(
      new THREE.Mesh(track(new THREE.BoxGeometry(0.102, 0.026, 0.236)), sneakerSoleMat)
    );
    sole.position.set(0, -0.075, 0.056);
    shoeGroup.add(sole);

    addTo(shoeGroup, 'footwear');
    ankle.add(shoeGroup);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // --- DETACHABLE CHROME BARBELL ---
  const barbell = new THREE.Group();
  barbell.name = 'Prop_Barbell';
  barbell.position.set(0, 0.265, -0.075);

  const bar = setShadow(
    new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 1.72, 18)), chromeMat)
  );
  bar.rotation.z = Math.PI / 2;
  barbell.add(bar);

  for (const side of [-1, 1]) {
    const outerPlate = setShadow(
      new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.18, 0.042, 28)), plateMat)
    );
    outerPlate.rotation.z = Math.PI / 2;
    outerPlate.position.x = side * 0.66;
    barbell.add(outerPlate);

    const rim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.145, 0.014, 10, 28)),
      plateRingMat
    );
    rim.rotation.y = Math.PI / 2;
    rim.position.x = side * 0.682;
    barbell.add(rim);

    const innerPlate = setShadow(
      new THREE.Mesh(track(new THREE.CylinderGeometry(0.145, 0.145, 0.036, 26)), plateMat)
    );
    innerPlate.rotation.z = Math.PI / 2;
    innerPlate.position.x = side * 0.71;
    barbell.add(innerPlate);

    const collar = setShadow(
      new THREE.Mesh(track(new THREE.CylinderGeometry(0.029, 0.029, 0.04, 14)), chromeMat)
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.x = side * 0.755;
    barbell.add(collar);
  }
  barbell.visible = false;
  chest.add(barbell);

  // --- FACIAL EXPRESSION & BLEND-STYLE CONTROLS ---
  const applyExpression = (
    expr: TrainerExpression,
    blinkLeft = 0,
    blinkRight = 0,
    mouthOpenAmt = 0
  ) => {
    // Eyelid rotation: -1.25 = wide open, 0.0 = gently closed
    const openAngle = -1.22;
    const closedAngle = 0.02;
    const winkR = expr === 'wink' ? 1 : 0;

    eyeL.eyelid.rotation.x = THREE.MathUtils.lerp(openAngle, closedAngle, Math.min(1, Math.max(0, blinkLeft)));
    eyeR.eyelid.rotation.x = THREE.MathUtils.lerp(
      openAngle,
      closedAngle,
      Math.min(1, Math.max(blinkRight, winkR))
    );

    // Eyebrows
    if (expr === 'focused') {
      eyeL.brow.position.y = 0.045;
      eyeR.brow.position.y = 0.045;
      eyeL.brow.rotation.z = Math.PI / 2 + 0.24;
      eyeR.brow.rotation.z = Math.PI / 2 - 0.24;
    } else if (expr === 'encouraging') {
      eyeL.brow.position.y = 0.056;
      eyeR.brow.position.y = 0.056;
      eyeL.brow.rotation.z = Math.PI / 2 + 0.08;
      eyeR.brow.rotation.z = Math.PI / 2 - 0.08;
    } else if (expr === 'neutral') {
      eyeL.brow.position.y = 0.051;
      eyeR.brow.position.y = 0.051;
      eyeL.brow.rotation.z = Math.PI / 2;
      eyeR.brow.rotation.z = Math.PI / 2;
    } else {
      // happy / wink
      eyeL.brow.position.y = 0.055;
      eyeR.brow.position.y = 0.055;
      eyeL.brow.rotation.z = Math.PI / 2 + 0.14;
      eyeR.brow.rotation.z = Math.PI / 2 - 0.14;
    }

    // Mouth smile vs cheerful open laugh
    const effectiveOpen =
      mouthOpenAmt > 0.05 ? mouthOpenAmt : expr === 'happy' ? 0.52 : expr === 'focused' ? 0.22 : 0;

    if (effectiveOpen > 0.12) {
      mouthSmile.visible = false;
      mouthOpen.visible = true;
      mouthOpen.scale.set(
        expr === 'focused' ? 0.72 : 1.05,
        0.35 + effectiveOpen * 0.9,
        1
      );
    } else {
      mouthOpen.visible = false;
      mouthSmile.visible = true;
      mouthSmile.scale.set(expr === 'neutral' ? 0.85 : 1.12, expr === 'neutral' ? 0.35 : 1.0, 1);
    }
  };

  applyExpression('happy', 0, 0, 0.28);

  const setGroupVisibility = (
    group: keyof FitnessGirlRig['meshGroups'],
    visible: boolean
  ) => {
    for (const obj of meshGroups[group]) {
      obj.visible = visible;
    }
  };

  return {
    root,
    pelvis,
    spine,
    chest,
    neck,
    head,
    ponytail,
    ponytailMid,
    ponytailTip,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftWrist: leftArm.wrist,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightWrist: rightArm.wrist,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    leftEyelid: eyeL.eyelid,
    rightEyelid: eyeR.eyelid,
    leftBrow: eyeL.brow,
    rightBrow: eyeR.brow,
    mouthSmile,
    mouthOpen,
    meshGroups,
    barbell,
    yogaMat,
    shadowDisc,
    applyExpression,
    setGroupVisibility,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
