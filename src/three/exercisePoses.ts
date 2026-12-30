import { ExercisePoseId } from '../types/herfit';
import { FitnessGirlRig } from './buildFitnessGirl';

function pingPong(phase: number): number {
  return 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
}

export type StudioPoseId = ExercisePoseId | 'neutral_a_pose' | 'celebration_flex';

function resetRig(rig: FitnessGirlRig) {
  rig.pelvis.position.set(0, 0.9, 0);
  rig.pelvis.rotation.set(0, 0, 0);
  rig.spine.rotation.set(0, 0, 0);
  rig.chest.rotation.set(0, 0, 0);
  rig.neck.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.ponytail.rotation.set(0, 0, 0);
  rig.ponytailMid.rotation.set(0, 0, 0);
  rig.ponytailTip.rotation.set(0, 0, 0);

  rig.leftShoulder.rotation.set(0, 0, 0);
  rig.leftElbow.rotation.set(0, 0, 0);
  rig.leftWrist.rotation.set(0, 0, 0);
  rig.rightShoulder.rotation.set(0, 0, 0);
  rig.rightElbow.rotation.set(0, 0, 0);
  rig.rightWrist.rotation.set(0, 0, 0);

  rig.leftHip.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0, 0, 0);
  rig.leftAnkle.rotation.set(0, 0, 0);
  rig.rightHip.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0, 0, 0);
  rig.rightAnkle.rotation.set(0, 0, 0);

  rig.barbell.visible = false;
  rig.yogaMat.visible = false;
  rig.shadowDisc.scale.set(1, 1, 1);
  rig.shadowDisc.position.set(0, 0.004, 0);
}

/**
 * Apply studio poses (Neutral A-Pose, Celebration Flex) or any of the 25 exercises.
 */
export function applyStudioPose(
  rig: FitnessGirlRig,
  poseId: StudioPoseId,
  phase: number
): void {
  if (poseId === 'neutral_a_pose') {
    resetRig(rig);
    const breath = Math.sin(phase * Math.PI * 2) * 0.012;
    rig.chest.rotation.x = breath;
    // Standard clean rigging A-pose (arms angled ~36° from torso, feet hip-width)
    rig.leftShoulder.rotation.set(0, 0, -0.64);
    rig.leftElbow.rotation.set(0, 0, -0.06);
    rig.rightShoulder.rotation.set(0, 0, 0.64);
    rig.rightElbow.rotation.set(0, 0, 0.06);
    rig.leftHip.rotation.z = -0.05;
    rig.rightHip.rotation.z = 0.05;
    rig.ponytail.rotation.x = 0.05 + breath * 0.8;
    rig.ponytailMid.rotation.x = 0.04;
    rig.ponytailTip.rotation.x = -0.03;
    return;
  }

  if (poseId === 'celebration_flex') {
    resetRig(rig);
    const bounce = Math.sin(phase * Math.PI * 2);
    const breath = pingPong(phase);
    // Signature happy double-bicep flex matching uploaded full-body reference!
    rig.pelvis.position.set(0.02, 0.9 + bounce * 0.012, 0);
    rig.pelvis.rotation.z = -0.06;
    rig.spine.rotation.set(-0.04, 0.06, 0.05);
    rig.chest.rotation.set(-0.06, 0.04, 0.04);
    rig.head.rotation.set(-0.04, -0.06, -0.04);

    rig.leftHip.rotation.set(0, 0.08, -0.22);
    rig.leftKnee.rotation.x = 0.04;
    rig.leftAnkle.rotation.z = 0.16;

    rig.rightHip.rotation.set(0, -0.06, 0.12);
    rig.rightKnee.rotation.x = 0.02;
    rig.rightAnkle.rotation.z = -0.08;

    // Playful strong double-bicep flex
    rig.leftShoulder.rotation.set(-0.15, 0.25, -1.78 - breath * 0.08);
    rig.leftElbow.rotation.set(-1.72, 0, -0.25);
    rig.leftWrist.rotation.set(0, 0, -0.4);

    rig.rightShoulder.rotation.set(-0.15, -0.25, 1.78 + breath * 0.08);
    rig.rightElbow.rotation.set(-1.72, 0, 0.25);
    rig.rightWrist.rotation.set(0, 0, 0.4);

    rig.ponytail.rotation.x = 0.12 + bounce * 0.08;
    rig.ponytailMid.rotation.x = 0.08 - bounce * 0.08;
    rig.ponytailTip.rotation.x = -bounce * 0.12;
    rig.shadowDisc.scale.set(1.15, 0.95, 1);
    return;
  }

  applyExercisePose(rig, poseId, phase);
}

/**
 * Apply real-time biomechanical joint rotations for all 25 exercises.
 * phase is continuous in [0, 1).
 */
export function applyExercisePose(
  rig: FitnessGirlRig,
  poseId: ExercisePoseId,
  phase: number
): void {
  resetRig(rig);

  const p = pingPong(phase); // smooth 0 -> 1 -> 0
  const w = Math.sin(phase * Math.PI * 2); // -1 -> 1
  const c = Math.cos(phase * Math.PI * 2); // 1 -> -1 -> 1

  // Natural cascading 3-joint ponytail bounce helper
  const ponyWave = (amp: number, bias = 0.06) => {
    rig.ponytail.rotation.x = bias + w * amp;
    rig.ponytailMid.rotation.x = w * -amp * 0.45 + 0.06;
    rig.ponytailTip.rotation.x = -w * amp * 0.85;
  };

  switch (poseId) {
    case 'squat': {
      // Exact barbell squat matching the user's uploaded 3D girl!
      rig.barbell.visible = true;
      rig.pelvis.position.set(0, 0.9 - p * 0.34, -p * 0.14);
      rig.spine.rotation.x = p * 0.42;
      rig.chest.rotation.x = p * 0.12;
      rig.head.rotation.x = -p * 0.42; // keeps gaze forward!

      // Wide squat stance
      rig.leftHip.rotation.set(-p * 1.15, 0.18, -0.16);
      rig.leftKnee.rotation.x = p * 1.48;
      rig.leftAnkle.rotation.x = -p * 0.34;

      rig.rightHip.rotation.set(-p * 1.15, -0.18, 0.16);
      rig.rightKnee.rotation.x = p * 1.48;
      rig.rightAnkle.rotation.x = -p * 0.34;

      // Hands gripping barbell behind shoulders
      rig.leftShoulder.rotation.set(-0.32, 0.25, -1.25);
      rig.leftElbow.rotation.set(-1.55, 0, -0.35);
      rig.rightShoulder.rotation.set(-0.32, -0.25, 1.25);
      rig.rightElbow.rotation.set(-1.55, 0, 0.35);

      rig.shadowDisc.scale.set(1 + p * 0.32, 1 + p * 0.2, 1);
      ponyWave(0.18, 0.22 + p * 0.28);
      break;
    }

    case 'jumping_jacks': {
      const jump = Math.max(0, p);
      rig.pelvis.position.y = 0.9 + jump * 0.22;

      rig.leftShoulder.rotation.z = -0.12 - jump * 2.65;
      rig.rightShoulder.rotation.z = 0.12 + jump * 2.65;
      rig.leftElbow.rotation.x = -0.25;
      rig.rightElbow.rotation.x = -0.25;

      rig.leftHip.rotation.z = -jump * 0.42;
      rig.rightHip.rotation.z = jump * 0.42;
      rig.leftKnee.rotation.x = 0.06 + (1 - jump) * 0.08;
      rig.rightKnee.rotation.x = 0.06 + (1 - jump) * 0.08;

      rig.shadowDisc.scale.set(1 - jump * 0.22, 1 - jump * 0.22, 1);
      ponyWave(0.35, 0.18 + jump * 0.25);
      break;
    }

    case 'arm_circles': {
      rig.pelvis.position.y = 0.9 + w * 0.015;
      rig.leftShoulder.rotation.set(w * 0.55, c * 0.55, -1.52);
      rig.rightShoulder.rotation.set(w * 0.55, -c * 0.55, 1.52);
      rig.leftElbow.rotation.x = -0.12;
      rig.rightElbow.rotation.x = -0.12;
      rig.leftHip.rotation.z = -0.07;
      rig.rightHip.rotation.z = 0.07;
      ponyWave(0.1, 0.08);
      break;
    }

    case 'neck_shoulder_roll': {
      rig.spine.rotation.x = p * 0.06;
      rig.leftShoulder.position.y = 0.21 + p * 0.035;
      rig.rightShoulder.position.y = 0.21 + p * 0.035;
      rig.head.rotation.z = w * 0.28;
      rig.head.rotation.y = c * 0.22;
      rig.leftShoulder.rotation.z = -0.14;
      rig.rightShoulder.rotation.z = 0.14;
      ponyWave(0.08, 0.1);
      break;
    }

    case 'high_knees': {
      const lUp = Math.max(0, w);
      const rUp = Math.max(0, -w);
      const bounce = Math.abs(w);
      rig.pelvis.position.y = 0.9 + bounce * 0.09;
      rig.spine.rotation.x = 0.1;

      rig.leftHip.rotation.x = -lUp * 1.45 + rUp * 0.28;
      rig.leftKnee.rotation.x = lUp * 1.55 + 0.08;
      rig.leftAnkle.rotation.x = lUp * 0.35;

      rig.rightHip.rotation.x = -rUp * 1.45 + lUp * 0.28;
      rig.rightKnee.rotation.x = rUp * 1.55 + 0.08;
      rig.rightAnkle.rotation.x = rUp * 0.35;

      rig.leftShoulder.rotation.x = rUp * -1.05 + lUp * 0.55;
      rig.leftElbow.rotation.x = -1.35;
      rig.rightShoulder.rotation.x = lUp * -1.05 + rUp * 0.55;
      rig.rightElbow.rotation.x = -1.35;

      rig.shadowDisc.scale.set(1 - bounce * 0.15, 1 - bounce * 0.15, 1);
      ponyWave(0.32, 0.28);
      break;
    }

    case 'butt_kicks': {
      const lKick = Math.max(0, w);
      const rKick = Math.max(0, -w);
      rig.pelvis.position.y = 0.9 + Math.abs(w) * 0.07;
      rig.spine.rotation.x = 0.12;

      rig.leftKnee.rotation.x = lKick * 1.95;
      rig.rightKnee.rotation.x = rKick * 1.95;
      rig.leftHip.rotation.x = lKick * 0.25 - rKick * 0.15;
      rig.rightHip.rotation.x = rKick * 0.25 - lKick * 0.15;

      rig.leftShoulder.rotation.x = rKick * -0.9 + lKick * 0.5;
      rig.leftElbow.rotation.x = -1.3;
      rig.rightShoulder.rotation.x = lKick * -0.9 + rKick * 0.5;
      rig.rightElbow.rotation.x = -1.3;

      ponyWave(0.36, 0.26);
      break;
    }

    case 'skater_hop': {
      const hop = Math.abs(w);
      rig.pelvis.position.set(w * 0.38, 0.85 + hop * 0.12, 0);
      rig.pelvis.rotation.z = -w * 0.12;
      rig.spine.rotation.x = 0.35;

      const rightLand = Math.max(0, w);
      const leftLand = Math.max(0, -w);

      rig.rightHip.rotation.set(-0.35 - rightLand * 0.25, 0, leftLand * 0.45);
      rig.rightKnee.rotation.x = 0.45 + rightLand * 0.35;
      rig.leftHip.rotation.set(-0.35 - leftLand * 0.25, 0, -rightLand * 0.45);
      rig.leftKnee.rotation.x = 0.45 + leftLand * 0.35;

      rig.leftShoulder.rotation.set(-0.55, w * 0.65, -0.35);
      rig.leftElbow.rotation.x = -1.1;
      rig.rightShoulder.rotation.set(-0.55, w * 0.65, 0.35);
      rig.rightElbow.rotation.x = -1.1;

      rig.shadowDisc.position.x = w * 0.38;
      ponyWave(0.32, 0.22);
      break;
    }

    case 'lunge': {
      rig.pelvis.position.set(0, 0.9 - p * 0.28, 0);
      rig.spine.rotation.x = p * 0.1;

      // Front left leg bends 90°
      rig.leftHip.rotation.x = -p * 1.15;
      rig.leftKnee.rotation.x = p * 1.25;
      rig.leftAnkle.rotation.x = -p * 0.1;

      // Back right leg steps back & lowers knee near floor
      rig.rightHip.rotation.x = p * 0.55;
      rig.rightKnee.rotation.x = p * 1.15;
      rig.rightAnkle.rotation.x = -p * 0.65;

      // Hands clasped lightly at chest
      rig.leftShoulder.rotation.set(-0.78, 0.38, -0.15);
      rig.leftElbow.rotation.x = -1.35;
      rig.rightShoulder.rotation.set(-0.78, -0.38, 0.15);
      rig.rightElbow.rotation.x = -1.35;

      rig.shadowDisc.scale.set(1.15, 1.35, 1);
      ponyWave(0.16, 0.15);
      break;
    }

    case 'glute_bridge': {
      rig.yogaMat.visible = true;
      // Rotate horizontally lying on back along Z axis
      rig.pelvis.rotation.x = -Math.PI / 2 + 0.08 + p * 0.38;
      rig.pelvis.position.set(0, 0.16 + p * 0.22, 0.08);
      rig.spine.rotation.x = -p * 0.2;
      rig.head.rotation.x = 0.25;

      // Knees bent, feet planted flat on mat
      rig.leftHip.rotation.x = -1.15 - p * 0.35;
      rig.leftKnee.rotation.x = 1.65 - p * 0.05;
      rig.leftAnkle.rotation.x = -0.5;

      rig.rightHip.rotation.x = -1.15 - p * 0.35;
      rig.rightKnee.rotation.x = 1.65 - p * 0.05;
      rig.rightAnkle.rotation.x = -0.5;

      // Arms resting flat on mat beside body
      rig.leftShoulder.rotation.set(0.05, 0, -0.25);
      rig.rightShoulder.rotation.set(0.05, 0, 0.25);

      rig.shadowDisc.scale.set(0.95, 1.55, 1);
      break;
    }

    case 'dead_bug': {
      rig.yogaMat.visible = true;
      rig.pelvis.rotation.x = -Math.PI / 2;
      rig.pelvis.position.set(0, 0.17, 0.08);
      const extR = Math.max(0, w);
      const extL = Math.max(0, -w);

      // Opposite arm & leg extend smoothly
      rig.leftShoulder.rotation.x = -1.65 - extL * 1.15;
      rig.rightShoulder.rotation.x = -1.65 - extR * 1.15;

      rig.leftHip.rotation.x = -1.55 + extR * 1.15;
      rig.leftKnee.rotation.x = 1.45 - extR * 1.2;

      rig.rightHip.rotation.x = -1.55 + extL * 1.15;
      rig.rightKnee.rotation.x = 1.45 - extL * 1.2;

      rig.shadowDisc.scale.set(0.95, 1.6, 1);
      break;
    }

    case 'bicycle_crunch': {
      rig.yogaMat.visible = true;
      rig.pelvis.rotation.x = -Math.PI / 2;
      rig.pelvis.position.set(0, 0.17, 0.08);
      rig.spine.rotation.x = 0.42;
      rig.chest.rotation.y = w * 0.45;
      rig.head.rotation.x = 0.25;

      // Hands behind head
      rig.leftShoulder.rotation.set(-1.7, 0.45, -0.9);
      rig.leftElbow.rotation.x = -1.85;
      rig.rightShoulder.rotation.set(-1.7, -0.45, 0.9);
      rig.rightElbow.rotation.x = -1.85;

      const rExt = (w + 1) / 2;
      const lExt = 1 - rExt;
      rig.leftHip.rotation.x = -1.7 + lExt * 1.15;
      rig.leftKnee.rotation.x = 1.65 - lExt * 1.3;
      rig.rightHip.rotation.x = -1.7 + rExt * 1.15;
      rig.rightKnee.rotation.x = 1.65 - rExt * 1.3;

      rig.shadowDisc.scale.set(0.95, 1.6, 1);
      break;
    }

    case 'pushup': {
      rig.yogaMat.visible = true;
      const lower = p;
      rig.pelvis.rotation.x = Math.PI / 2 - 0.18 + lower * 0.16;
      rig.pelvis.position.set(0, 0.42 - lower * 0.2, 0.08);

      rig.leftShoulder.rotation.set(-1.4 + lower * 0.55, 0, -0.25 - lower * 0.45);
      rig.leftElbow.rotation.x = -0.15 - lower * 1.35;
      rig.rightShoulder.rotation.set(-1.4 + lower * 0.55, 0, 0.25 + lower * 0.45);
      rig.rightElbow.rotation.x = -0.15 - lower * 1.35;

      rig.leftAnkle.rotation.x = 1.2;
      rig.rightAnkle.rotation.x = 1.2;
      rig.head.rotation.x = -0.45;
      rig.shadowDisc.scale.set(0.95, 1.65, 1);
      ponyWave(0.12, 0.15);
      break;
    }

    case 'plank': {
      rig.yogaMat.visible = true;
      rig.pelvis.rotation.x = Math.PI / 2 - 0.12;
      rig.pelvis.position.set(0, 0.34 + p * 0.025, 0.05);
      rig.spine.rotation.x = -p * 0.05;

      rig.leftShoulder.rotation.set(-1.45, 0, -0.12);
      rig.leftElbow.rotation.x = -1.45;
      rig.rightShoulder.rotation.set(-1.45, 0, 0.12);
      rig.rightElbow.rotation.x = -1.45;

      rig.leftAnkle.rotation.x = 1.2;
      rig.rightAnkle.rotation.x = 1.2;
      rig.head.rotation.x = -0.5;
      rig.shadowDisc.scale.set(0.95, 1.7, 1);
      ponyWave(0.05, 0.12);
      break;
    }

    case 'mountain_climber': {
      rig.yogaMat.visible = true;
      const lIn = Math.max(0, w);
      const rIn = Math.max(0, -w);
      rig.pelvis.rotation.x = Math.PI / 2 - 0.2;
      rig.pelvis.position.set(0, 0.44, 0.05);
      rig.head.rotation.x = -0.45;

      rig.leftShoulder.rotation.x = -1.35;
      rig.rightShoulder.rotation.x = -1.35;

      rig.leftHip.rotation.x = -lIn * 1.35;
      rig.leftKnee.rotation.x = lIn * 1.35;
      rig.rightHip.rotation.x = -rIn * 1.35;
      rig.rightKnee.rotation.x = rIn * 1.35;

      rig.shadowDisc.scale.set(0.95, 1.65, 1);
      ponyWave(0.14, 0.2);
      break;
    }

    case 'cat_cow': {
      rig.yogaMat.visible = true;
      rig.pelvis.rotation.x = Math.PI / 2;
      rig.pelvis.position.set(0, 0.49, 0.15);

      // Cow (-1) arch vs Cat (+1) round
      rig.spine.rotation.x = w * 0.45;
      rig.chest.rotation.x = w * 0.25;
      rig.head.rotation.x = -0.5 - w * 0.45;

      rig.leftHip.rotation.x = -1.55;
      rig.leftKnee.rotation.x = 1.55;
      rig.rightHip.rotation.x = -1.55;
      rig.rightKnee.rotation.x = 1.55;

      rig.leftShoulder.rotation.x = -1.55;
      rig.rightShoulder.rotation.x = -1.55;

      rig.shadowDisc.scale.set(0.95, 1.5, 1);
      break;
    }

    case 'downward_dog': {
      rig.yogaMat.visible = true;
      rig.pelvis.position.set(0, 0.72 + p * 0.04, 0);
      rig.pelvis.rotation.x = 1.95;
      rig.spine.rotation.x = 0.22;
      rig.head.rotation.x = 0.2;

      rig.leftHip.rotation.x = -1.2;
      rig.leftKnee.rotation.x = p * 0.18;
      rig.rightHip.rotation.x = -1.2;
      rig.rightKnee.rotation.x = (1 - p) * 0.18;

      rig.leftShoulder.rotation.x = -2.45;
      rig.rightShoulder.rotation.x = -2.45;

      rig.shadowDisc.scale.set(1.05, 1.5, 1);
      break;
    }

    case 'warrior_two': {
      rig.yogaMat.visible = true;
      rig.pelvis.position.set(0, 0.74 - p * 0.07, 0);
      rig.pelvis.rotation.y = Math.PI / 2;
      rig.head.rotation.y = -Math.PI / 2;

      // Front left leg bent, back right leg long
      rig.leftHip.rotation.set(-0.55 - p * 0.2, 0.2, -0.55);
      rig.leftKnee.rotation.x = 0.75 + p * 0.25;
      rig.rightHip.rotation.set(0.1, 0, 0.65);

      // Arms gracefully extended at shoulder height
      rig.leftShoulder.rotation.z = -1.52;
      rig.rightShoulder.rotation.z = 1.52;
      rig.shadowDisc.scale.set(1.35, 0.95, 1);
      ponyWave(0.08, 0.08);
      break;
    }

    case 'tree_pose': {
      rig.pelvis.position.y = 0.9;
      rig.spine.rotation.z = w * 0.04;

      // Bent right sole placed against left inner calf
      rig.rightHip.rotation.set(-0.6, -0.85, 0.65);
      rig.rightKnee.rotation.x = 1.65;

      // Arms float gracefully overhead
      rig.leftShoulder.rotation.z = -1.2 - p * 1.55;
      rig.leftElbow.rotation.z = -0.3;
      rig.rightShoulder.rotation.z = 1.2 + p * 1.55;
      rig.rightElbow.rotation.z = 0.3;
      ponyWave(0.06, 0.06);
      break;
    }

    case 'standing_quad_stretch': {
      rig.rightHip.rotation.x = 0.15;
      rig.rightKnee.rotation.x = 1.9 + p * 0.15;
      rig.rightShoulder.rotation.x = 0.55;
      rig.leftShoulder.rotation.z = -0.35 - p * 0.2;
      ponyWave(0.06, 0.08);
      break;
    }

    case 'hamstring_stretch': {
      rig.yogaMat.visible = true;
      rig.pelvis.position.y = 0.9 - p * 0.06;
      rig.spine.rotation.x = 0.45 + p * 0.95;
      rig.chest.rotation.x = 0.25 + p * 0.35;
      rig.leftShoulder.rotation.x = -1.2 - p * 0.55;
      rig.rightShoulder.rotation.x = -1.2 - p * 0.55;
      rig.leftKnee.rotation.x = 0.08;
      rig.rightKnee.rotation.x = 0.08;
      ponyWave(0.18, 0.35);
      break;
    }

    case 'figure_four_stretch': {
      rig.yogaMat.visible = true;
      rig.pelvis.rotation.x = -Math.PI / 2;
      rig.pelvis.position.set(0, 0.17, 0.08);
      rig.leftHip.rotation.x = -1.25 - p * 0.35;
      rig.leftKnee.rotation.x = 1.45;
      rig.rightHip.rotation.set(-1.35 - p * 0.3, -0.75, 0.55);
      rig.rightKnee.rotation.x = 1.65;
      rig.leftShoulder.rotation.x = -1.1;
      rig.rightShoulder.rotation.x = -1.1;
      break;
    }

    case 'cobra_stretch': {
      rig.yogaMat.visible = true;
      rig.pelvis.rotation.x = Math.PI / 2;
      rig.pelvis.position.set(0, 0.13, 0.05);
      rig.spine.rotation.x = -0.32 - p * 0.55;
      rig.chest.rotation.x = -0.15 - p * 0.25;
      rig.head.rotation.x = -0.25;

      rig.leftShoulder.rotation.set(-0.9 - p * 0.3, 0, -0.18);
      rig.leftElbow.rotation.x = -0.95 + p * 0.55;
      rig.rightShoulder.rotation.set(-0.9 - p * 0.3, 0, 0.18);
      rig.rightElbow.rotation.x = -0.95 + p * 0.55;
      rig.shadowDisc.scale.set(0.95, 1.75, 1);
      break;
    }

    case 'childs_pose': {
      rig.yogaMat.visible = true;
      rig.pelvis.position.set(0, 0.22, -0.35);
      rig.pelvis.rotation.x = 1.38 + p * 0.08;
      rig.spine.rotation.x = 0.25;
      rig.leftHip.rotation.x = -1.65;
      rig.leftKnee.rotation.x = 2.45;
      rig.rightHip.rotation.x = -1.65;
      rig.rightKnee.rotation.x = 2.45;
      rig.leftShoulder.rotation.x = -2.65;
      rig.rightShoulder.rotation.x = -2.65;
      rig.shadowDisc.scale.set(1.05, 1.55, 1);
      break;
    }

    case 'seated_twist': {
      rig.yogaMat.visible = true;
      rig.pelvis.position.set(0, 0.15, 0);
      rig.spine.rotation.y = w * 0.45;
      rig.chest.rotation.y = w * 0.28;
      rig.head.rotation.y = w * 0.22;

      rig.leftHip.rotation.set(-1.55, 0.55, -0.65);
      rig.leftKnee.rotation.x = 1.95;
      rig.rightHip.rotation.set(-1.55, -0.55, 0.65);
      rig.rightKnee.rotation.x = 1.95;

      rig.leftShoulder.rotation.set(-0.65, 0.3, -0.45);
      rig.rightShoulder.rotation.set(-0.65, -0.3, 0.45);
      break;
    }

    case 'deep_breathing':
    default: {
      rig.pelvis.position.y = 0.9 + p * 0.015;
      rig.spine.rotation.x = -p * 0.06;
      rig.leftShoulder.rotation.set(-0.35, 0, -0.25 - p * 1.45);
      rig.leftElbow.rotation.x = -0.35;
      rig.rightShoulder.rotation.set(-0.35, 0, 0.25 + p * 1.45);
      rig.rightElbow.rotation.x = -0.35;
      ponyWave(0.05, 0.08);
      break;
    }
  }
}
