import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { FitnessGirlRig } from './buildFitnessGirl';
import { StudioPoseId, applyStudioPose } from './exercisePoses';

export interface ClipDefinition {
  id: StudioPoseId;
  label: string;
  durationSec: number;
  category: string;
}

export const STUDIO_CLIPS: ClipDefinition[] = [
  { id: 'neutral_a_pose', label: 'Neutral A-Pose', durationSec: 2.0, category: 'Rigging' },
  { id: 'celebration_flex', label: 'Flex Pose (Ref)', durationSec: 2.4, category: 'Showcase' },
  { id: 'squat', label: 'Barbell Squat', durationSec: 2.6, category: 'Strength' },
  { id: 'pushup', label: 'Push-Up', durationSec: 2.4, category: 'Strength' },
  { id: 'lunge', label: 'Reverse Lunge', durationSec: 2.8, category: 'Strength' },
  { id: 'glute_bridge', label: 'Glute Bridge', durationSec: 2.6, category: 'Strength' },
  { id: 'jumping_jacks', label: 'Jumping Jacks', durationSec: 1.4, category: 'Cardio' },
  { id: 'high_knees', label: 'High Knees', durationSec: 1.1, category: 'Cardio' },
  { id: 'plank', label: 'Forearm Plank', durationSec: 3.0, category: 'Core' },
  { id: 'warrior_two', label: 'Warrior II', durationSec: 3.2, category: 'Yoga' },
  { id: 'cat_cow', label: 'Cat-Cow Flow', durationSec: 3.0, category: 'Yoga' },
  { id: 'deep_breathing', label: 'Deep Breathing', durationSec: 3.6, category: 'Recovery' },
];

/**
 * Bake a reusable THREE.AnimationClip from any procedural pose across the rig's
 * full humanoid & hair skeleton hierarchy for GLB export.
 */
export function bakeStudioAnimationClip(
  rig: FitnessGirlRig,
  clipDef: ClipDefinition,
  samples = 24
): THREE.AnimationClip {
  const bones: THREE.Object3D[] = [
    rig.pelvis,
    rig.spine,
    rig.chest,
    rig.neck,
    rig.head,
    rig.ponytail,
    rig.ponytailMid,
    rig.ponytailTip,
    rig.leftShoulder,
    rig.leftElbow,
    rig.leftWrist,
    rig.rightShoulder,
    rig.rightElbow,
    rig.rightWrist,
    rig.leftHip,
    rig.leftKnee,
    rig.leftAnkle,
    rig.rightHip,
    rig.rightKnee,
    rig.rightAnkle,
  ];

  // Snapshot original transforms so baking never visibly snaps the viewport
  const snapshotPos = bones.map((b) => b.position.clone());
  const snapshotQuat = bones.map((b) => b.quaternion.clone());

  const times: number[] = [];
  const pelvisPositions: number[] = [];
  const quatData: number[][] = bones.map(() => []);

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    times.push(t * clipDef.durationSec);
    applyStudioPose(rig, clipDef.id, t % 1);
    pelvisPositions.push(rig.pelvis.position.x, rig.pelvis.position.y, rig.pelvis.position.z);
    bones.forEach((b, idx) => {
      quatData[idx].push(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    });
  }

  // Restore snapshot
  bones.forEach((b, idx) => {
    b.position.copy(snapshotPos[idx]);
    b.quaternion.copy(snapshotQuat[idx]);
  });

  const tracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack(`${rig.pelvis.name}.position`, times, pelvisPositions),
  ];

  bones.forEach((b, idx) => {
    tracks.push(new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, times, quatData[idx]));
  });

  return new THREE.AnimationClip(clipDef.label.replace(/\s+/g, '_'), clipDef.durationSec, tracks);
}

/**
 * Export the full-body rigged 3D character + embedded reusable animation clips
 * as a real binary `.glb` file directly in the browser.
 */
export async function exportCharacterToGlb(
  rig: FitnessGirlRig,
  clipIds: StudioPoseId[],
  filename: string
): Promise<void> {
  const clipsToExport = STUDIO_CLIPS.filter((c) => clipIds.includes(c.id)).map((c) =>
    bakeStudioAnimationClip(rig, c)
  );

  // Temporarily put model in clean Neutral A-Pose & hide floor shadow disc for clean asset export
  const shadowVis = rig.shadowDisc.visible;
  const matVis = rig.yogaMat.visible;
  rig.shadowDisc.visible = false;
  rig.yogaMat.visible = false;
  applyStudioPose(rig, 'neutral_a_pose', 0);
  rig.root.updateMatrixWorld(true);

  const exporter = new GLTFExporter();

  try {
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      exporter.parse(
        rig.root,
        (result) => {
          if (result instanceof ArrayBuffer) resolve(result);
          else {
            const jsonStr = JSON.stringify(result);
            resolve(new TextEncoder().encode(jsonStr).buffer);
          }
        },
        (err) => reject(err),
        {
          binary: true,
          animations: clipsToExport,
          includeCustomExtensions: false,
        }
      );
    });

    const blob = new Blob([buffer], { type: 'model/gltf-binary' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.glb') ? filename : `${filename}.glb`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } finally {
    rig.shadowDisc.visible = shadowVis;
    rig.yogaMat.visible = matVis;
  }
}
