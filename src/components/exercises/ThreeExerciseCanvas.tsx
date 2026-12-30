import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ExercisePoseId } from '../../types/herfit';
import {
  FitnessGirlRig,
  TrainerExpression,
  buildFitnessGirl,
} from '../../three/buildFitnessGirl';
import { StudioPoseId, applyStudioPose } from '../../three/exercisePoses';

export type StudioCameraPreset = 'threeQuarter' | 'front' | 'side' | 'back' | 'face';

const CAMERA_PRESETS: Record<StudioCameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  threeQuarter: { pos: [1.55, 1.38, 2.75], target: [0, 0.85, 0] },
  front: { pos: [0, 1.15, 3.05], target: [0, 0.86, 0] },
  side: { pos: [3.0, 1.15, 0.12], target: [0, 0.84, 0] },
  back: { pos: [0, 1.2, -3.05], target: [0, 0.86, 0] },
  face: { pos: [0.16, 1.44, 0.92], target: [0, 1.42, 0.04] },
};

const FLOOR_POSES = new Set<StudioPoseId>([
  'glute_bridge',
  'dead_bug',
  'bicycle_crunch',
  'pushup',
  'plank',
  'mountain_climber',
  'cat_cow',
  'downward_dog',
  'figure_four_stretch',
  'cobra_stretch',
  'childs_pose',
  'seated_twist',
]);

// Pre-allocated vectors to avoid GC pressure inside render loop
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface ThreeExerciseCanvasProps {
  poseId: StudioPoseId | ExercisePoseId;
  isPlaying?: boolean;
  cycleSec?: number;
  speed?: number;
  resetNonce?: number;
  onRepComplete?: () => void;
  showCameraPills?: boolean;
  showExtendedPresets?: boolean;
  expression?: TrainerExpression;
  mouthOpen?: number;
  autoBlink?: boolean;
  blinkTrigger?: number;
  meshVisibility?: Partial<Record<keyof FitnessGirlRig['meshGroups'], boolean>>;
  showSkeletonOverlay?: boolean;
  onRigReady?: (rig: FitnessGirlRig | null) => void;
  className?: string;
}

export const ThreeExerciseCanvas: React.FC<ThreeExerciseCanvasProps> = ({
  poseId,
  isPlaying = true,
  cycleSec = 2.6,
  speed = 1,
  resetNonce = 0,
  onRepComplete,
  showCameraPills = true,
  showExtendedPresets = false,
  expression = 'happy',
  mouthOpen = 0,
  autoBlink = true,
  blinkTrigger = 0,
  meshVisibility,
  showSkeletonOverlay = false,
  onRigReady,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [preset, setPreset] = useState<StudioCameraPreset>('threeQuarter');
  const [fallbackError, setFallbackError] = useState(false);

  // Store reactive props in refs so WebGL scene never tears down on state changes
  const stateRef = useRef({
    poseId,
    isPlaying,
    cycleSec,
    speed,
    onRepComplete,
    expression,
    mouthOpen,
    autoBlink,
    meshVisibility,
    showSkeletonOverlay,
    onRigReady,
    phase: 0,
    transitionActive: false,
    preset: 'threeQuarter' as StudioCameraPreset,
    blinkTimer: 2.2,
    blinkProgress: -1, // >= 0 while mid-blink (0..1)
  });

  useEffect(() => {
    stateRef.current.poseId = poseId;
    stateRef.current.isPlaying = isPlaying;
    stateRef.current.cycleSec = cycleSec;
    stateRef.current.speed = speed;
    stateRef.current.onRepComplete = onRepComplete;
    stateRef.current.expression = expression;
    stateRef.current.mouthOpen = mouthOpen;
    stateRef.current.autoBlink = autoBlink;
    stateRef.current.meshVisibility = meshVisibility;
    stateRef.current.showSkeletonOverlay = showSkeletonOverlay;
    stateRef.current.onRigReady = onRigReady;
  }, [
    poseId,
    isPlaying,
    cycleSec,
    speed,
    onRepComplete,
    expression,
    mouthOpen,
    autoBlink,
    meshVisibility,
    showSkeletonOverlay,
    onRigReady,
  ]);

  useEffect(() => {
    if (blinkTrigger > 0) {
      stateRef.current.blinkProgress = 0;
    }
  }, [blinkTrigger]);

  useEffect(() => {
    stateRef.current.phase = 0;
  }, [resetNonce, poseId]);

  useEffect(() => {
    if (showExtendedPresets) return; // Studio controls camera directly
    const idealPreset: StudioCameraPreset = FLOOR_POSES.has(poseId) ? 'side' : 'threeQuarter';
    setPreset(idealPreset);
    stateRef.current.preset = idealPreset;
    stateRef.current.transitionActive = true;
  }, [poseId, showExtendedPresets]);

  const selectPreset = (next: StudioCameraPreset) => {
    setPreset(next);
    stateRef.current.preset = next;
    stateRef.current.transitionActive = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 320, container.clientHeight || 320);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff4f8);
    scene.fog = new THREE.Fog(0xfff4f8, 6, 15);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 1) / (container.clientHeight || 1),
      0.1,
      40
    );
    const initialPreset = CAMERA_PRESETS[stateRef.current.preset];
    camera.position.set(...initialPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.65;
    controls.maxDistance = 5.4;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minPolarAngle = 0.25;
    controls.update();

    controls.addEventListener('start', () => {
      stateRef.current.transitionActive = false;
    });

    // Studio lighting rig (warm key + cool-pink sky hemisphere + rose rim)
    const hemiLight = new THREE.HemisphereLight(0xfff5fa, 0xf2c9d8, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6ed, 2.0);
    keyLight.position.set(2.8, 4.5, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff89b5, 0.9);
    rimLight.position.set(-2.6, 2.4, -2.5);
    scene.add(rimLight);

    // Subtle baby-pink studio cyclorama floor
    const floorGeo = new THREE.CircleGeometry(7, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xfce9f1,
      roughness: 0.9,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle floor stage ring under the girl
    const ringGeo = new THREE.RingGeometry(0.95, 1.0, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff85ad,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    scene.add(ring);

    // Mount our articulated 3D fitness girl!
    const girl = buildFitnessGirl();
    scene.add(girl.root);
    applyStudioPose(girl, stateRef.current.poseId, 0);
    stateRef.current.onRigReady?.(girl);

    // Optional clean joint marker spheres for rig inspection in Character Studio
    const jointNodes: THREE.Object3D[] = [
      girl.pelvis,
      girl.spine,
      girl.chest,
      girl.neck,
      girl.head,
      girl.ponytail,
      girl.ponytailMid,
      girl.ponytailTip,
      girl.leftShoulder,
      girl.leftElbow,
      girl.leftWrist,
      girl.rightShoulder,
      girl.rightElbow,
      girl.rightWrist,
      girl.leftHip,
      girl.leftKnee,
      girl.leftAnkle,
      girl.rightHip,
      girl.rightKnee,
      girl.rightAnkle,
    ];
    const jointGeo = new THREE.SphereGeometry(0.022, 10, 8);
    const jointMat = new THREE.MeshBasicMaterial({
      color: 0xd81b73,
      depthTest: false,
      transparent: true,
      opacity: 0.9,
    });
    const jointMarkers: THREE.Mesh[] = jointNodes.map((node) => {
      const m = new THREE.Mesh(jointGeo, jointMat);
      m.renderOrder = 99;
      m.visible = false;
      node.add(m);
      return m;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, entry.contentRect.width);
        const h = Math.max(100, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.08);
      lastNow = now;

      const s = stateRef.current;
      const prefersReduced =
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (s.isPlaying && !prefersReduced) {
        const cycle = Math.max(0.75, s.cycleSec / Math.max(0.4, s.speed));
        const nextPhase = s.phase + dt / cycle;
        if (nextPhase >= 1) {
          s.phase = nextPhase - Math.floor(nextPhase);
          s.onRepComplete?.();
        } else {
          s.phase = nextPhase;
        }
      }

      applyStudioPose(girl, s.poseId, s.phase);

      // Automatic lifelike eye blinking
      let blinkAmt = 0;
      if (s.autoBlink && !prefersReduced) {
        if (s.blinkProgress < 0) {
          s.blinkTimer -= dt;
          if (s.blinkTimer <= 0) {
            s.blinkProgress = 0;
            s.blinkTimer = 2.8 + Math.random() * 2.2;
          }
        }
      }
      if (s.blinkProgress >= 0) {
        s.blinkProgress += dt / 0.16;
        if (s.blinkProgress >= 1) {
          s.blinkProgress = -1;
          blinkAmt = 0;
        } else {
          blinkAmt = Math.sin(s.blinkProgress * Math.PI);
        }
      }
      girl.applyExpression(s.expression, blinkAmt, blinkAmt, s.mouthOpen);

      // Optional separated mesh visibility toggles
      if (s.meshVisibility) {
        (['body', 'hair', 'sportsBra', 'leggings', 'footwear'] as const).forEach((k) => {
          if (typeof s.meshVisibility?.[k] === 'boolean') {
            girl.setGroupVisibility(k, Boolean(s.meshVisibility[k]));
          }
        });
      }

      // Optional joint skeleton marker visibility
      for (const m of jointMarkers) {
        m.visible = s.showSkeletonOverlay;
      }

      // Smooth damped camera preset transitions
      if (s.transitionActive) {
        const targetPreset = CAMERA_PRESETS[s.preset];
        const isFloor = s.preset !== 'face' && FLOOR_POSES.has(s.poseId);
        const floorShiftY = isFloor ? 0.38 : targetPreset.target[1];
        _camGoalPos.set(
          targetPreset.pos[0],
          isFloor ? Math.max(0.9, targetPreset.pos[1] - 0.15) : targetPreset.pos[1],
          targetPreset.pos[2]
        );
        _camGoalTarget.set(targetPreset.target[0], floorShiftY, targetPreset.target[2]);

        const lambda = 7;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, lambda, dt);

        if (camera.position.distanceTo(_camGoalPos) < 0.015) {
          s.transitionActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      stateRef.current.onRigReady?.(null);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      jointGeo.dispose();
      jointMat.dispose();
      girl.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallbackError) {
    return (
      <div className={`flex items-center justify-center rounded-2xl bg-[#FFF4F8] p-6 text-center text-xs text-[#6E5B6B] ${className}`}>
        3D preview requires WebGL. Switch to Motion Guide to continue.
      </div>
    );
  }

  const presetButtons: { id: StudioCameraPreset; label: string }[] = showExtendedPresets
    ? [
        { id: 'front', label: 'Front' },
        { id: 'threeQuarter', label: '3/4' },
        { id: 'side', label: 'Side' },
        { id: 'back', label: 'Back' },
        { id: 'face', label: 'Face' },
      ]
    : [
        { id: 'threeQuarter', label: '3/4' },
        { id: 'front', label: 'Front' },
        { id: 'side', label: 'Side' },
      ];

  return (
    <div className={`relative w-full h-full rounded-2xl overflow-hidden bg-[#FFF4F8] ${className}`}>
      {/* Isolated WebGL mount container (no sibling HUD inside) */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal non-blurred bottom camera pills (zero side-panel occlusion) */}
      {showCameraPills && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex items-center justify-center px-2">
          <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1 rounded-full bg-white/95 px-1.5 py-1 shadow-sm border border-[#F2D8E4]">
            {presetButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => selectPreset(btn.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  preset === btn.id
                    ? 'bg-[#8C0E75] text-white'
                    : 'text-[#6E5B6B] hover:bg-[#FCE4EE]'
                }`}
              >
                {btn.label}
              </button>
            ))}
            <span className="px-2 text-[10px] text-[#927D8E] hidden sm:inline">
              Drag to rotate
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
