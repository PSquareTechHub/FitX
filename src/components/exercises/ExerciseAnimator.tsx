import React, { useEffect, useRef, useState } from 'react';
import { ExercisePoseId } from '../../types/herfit';

/**
 * 3D Fitness Girl Character Assets matching the user's uploaded reference
 * character (pink sports bra with white trim, pink leggings with white side
 * stripe, glossy brown ponytail, white sneakers on clean white backdrop).
 */
export const GIRL_3D_ASSETS = {
  squatBottom: '/assets/aistudio/image_54c6287b.png',
  squatTop: '/src/assets/images/girl_squat_top_1798654733650.jpg',
  lunge: '/src/assets/images/girl_lunge_pose_1798654733949.jpg',
  gluteBridge: '/src/assets/images/girl_glute_bridge_1798654734038.jpg',
  plank: '/src/assets/images/girl_plank_pose_1798654734516.jpg',
  cardio: '/src/assets/images/girl_cardio_jump_1798654734976.jpg',
  yoga: '/src/assets/images/girl_yoga_stretch_1798654735574.jpg',
} as const;

type MotionStyle =
  | 'squat_pair'
  | 'lunge_dip'
  | 'bridge_lift'
  | 'plank_press'
  | 'plank_hold'
  | 'cardio_bounce'
  | 'cardio_flip'
  | 'yoga_breathe'
  | 'yoga_sway';

function getCoachConfig(poseId: ExercisePoseId): {
  primaryImg: string;
  secondaryImg?: string;
  motion: MotionStyle;
} {
  switch (poseId) {
    case 'squat':
      return {
        primaryImg: GIRL_3D_ASSETS.squatTop,
        secondaryImg: GIRL_3D_ASSETS.squatBottom,
        motion: 'squat_pair',
      };
    case 'lunge':
    case 'standing_quad_stretch':
      return {
        primaryImg: GIRL_3D_ASSETS.lunge,
        motion: 'lunge_dip',
      };
    case 'glute_bridge':
    case 'dead_bug':
    case 'figure_four_stretch':
    case 'bicycle_crunch':
      return {
        primaryImg: GIRL_3D_ASSETS.gluteBridge,
        motion: 'bridge_lift',
      };
    case 'pushup':
    case 'mountain_climber':
    case 'cat_cow':
    case 'downward_dog':
    case 'cobra_stretch':
      return {
        primaryImg: GIRL_3D_ASSETS.plank,
        motion: 'plank_press',
      };
    case 'plank':
    case 'childs_pose':
      return {
        primaryImg: GIRL_3D_ASSETS.plank,
        motion: 'plank_hold',
      };
    case 'high_knees':
    case 'butt_kicks':
    case 'skater_hop':
      return {
        primaryImg: GIRL_3D_ASSETS.cardio,
        motion: 'cardio_flip',
      };
    case 'jumping_jacks':
    case 'arm_circles':
      return {
        primaryImg: GIRL_3D_ASSETS.cardio,
        motion: 'cardio_bounce',
      };
    case 'warrior_two':
    case 'tree_pose':
    case 'seated_twist':
      return {
        primaryImg: GIRL_3D_ASSETS.yoga,
        motion: 'yoga_sway',
      };
    case 'hamstring_stretch':
    case 'neck_shoulder_roll':
    case 'deep_breathing':
    default:
      return {
        primaryImg: GIRL_3D_ASSETS.yoga,
        motion: 'yoga_breathe',
      };
  }
}

interface ExerciseAnimatorProps {
  poseId: ExercisePoseId;
  isPlaying?: boolean;
  cycleSec?: number;
  speed?: number;
  resetNonce?: number;
  onRepComplete?: () => void;
  className?: string;
  showBackdropArch?: boolean;
  showCycleRing?: boolean;
  mode?: '3d' | 'guide';
}

export const ExerciseAnimator: React.FC<ExerciseAnimatorProps> = ({
  poseId,
  isPlaying = true,
  cycleSec = 2.6,
  speed = 1,
  resetNonce = 0,
  onRepComplete,
  className = '',
  showBackdropArch = true,
  showCycleRing = false,
  mode = '3d',
}) => {
  const [phase, setPhase] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const phaseRef = useRef(0);
  const onRepRef = useRef(onRepComplete);

  useEffect(() => {
    onRepRef.current = onRepComplete;
  }, [onRepComplete]);

  useEffect(() => {
    phaseRef.current = 0;
    lastTimeRef.current = null;
    setPhase(0);
  }, [resetNonce, poseId]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!isPlaying || prefersReduced) {
      lastTimeRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = now;

      const effectiveCycle = Math.max(0.75, cycleSec / Math.max(0.4, speed));
      const nextRaw = phaseRef.current + dt / effectiveCycle;

      if (nextRaw >= 1) {
        phaseRef.current = nextRaw - Math.floor(nextRaw);
        onRepRef.current?.();
      } else {
        phaseRef.current = nextRaw;
      }
      setPhase(phaseRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
    };
  }, [isPlaying, cycleSec, speed]);

  if (mode === 'guide') {
    return (
      <JointMotionGuide
        poseId={poseId}
        phase={phase}
        showBackdropArch={showBackdropArch}
        showCycleRing={showCycleRing}
        className={className}
      />
    );
  }

  const config = getCoachConfig(poseId);
  const pingPong = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2); // 0 -> 1 -> 0 smooth
  const wave = Math.sin(phase * Math.PI * 2); // -1 -> 1

  let translateY = 0;
  let translateX = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotate = 0;
  let flipX = false;
  let bottomOpacity = 0;
  let topOpacity = 1;
  let shadowScale = 1;

  switch (config.motion) {
    case 'squat_pair': {
      // Smoothly crossfade between standing barbell squat & deep squat bottom!
      const blend = Math.max(0, Math.min(1, (pingPong - 0.15) / 0.7));
      bottomOpacity = blend;
      topOpacity = 1 - blend * 0.92;
      translateY = pingPong * 10;
      scaleX = 1 + pingPong * 0.035;
      scaleY = 1 - pingPong * 0.035;
      shadowScale = 0.92 + pingPong * 0.25;
      break;
    }
    case 'lunge_dip': {
      translateY = pingPong * 14;
      scaleY = 1 - pingPong * 0.04;
      scaleX = 1 + pingPong * 0.025;
      rotate = wave * 1.4;
      shadowScale = 0.92 + pingPong * 0.22;
      break;
    }
    case 'bridge_lift': {
      translateY = -pingPong * 11;
      scaleY = 1 + pingPong * 0.05;
      rotate = -pingPong * 2.2;
      shadowScale = 1.05 - pingPong * 0.18;
      break;
    }
    case 'plank_press': {
      translateY = pingPong * 10;
      scaleY = 1 - pingPong * 0.04;
      scaleX = 1 + pingPong * 0.02;
      shadowScale = 1 + pingPong * 0.15;
      break;
    }
    case 'plank_hold': {
      translateY = -pingPong * 3;
      scaleY = 1 + pingPong * 0.018;
      shadowScale = 1 + pingPong * 0.04;
      break;
    }
    case 'cardio_flip': {
      flipX = phase >= 0.5;
      const bounce = Math.abs(Math.sin(phase * Math.PI * 2));
      translateY = -bounce * 16;
      translateX = wave * 8;
      scaleY = 1 + bounce * 0.035;
      rotate = wave * 3.5;
      shadowScale = 1.08 - bounce * 0.28;
      break;
    }
    case 'cardio_bounce': {
      const bounce = Math.abs(Math.sin(phase * Math.PI * 2));
      translateY = -bounce * 18;
      scaleX = 1 + (1 - bounce) * 0.03;
      scaleY = 1 - (1 - bounce) * 0.03;
      rotate = wave * 2.5;
      shadowScale = 1.05 - bounce * 0.26;
      break;
    }
    case 'yoga_sway': {
      translateX = wave * 8;
      translateY = -pingPong * 4;
      rotate = wave * 2.6;
      scaleY = 1 + pingPong * 0.02;
      shadowScale = 1 + pingPong * 0.08;
      break;
    }
    case 'yoga_breathe':
    default: {
      translateY = -pingPong * 5;
      scaleX = 1 + pingPong * 0.025;
      scaleY = 1 + pingPong * 0.03;
      shadowScale = 0.96 + pingPong * 0.1;
      break;
    }
  }

  const ringCircumference = 2 * Math.PI * 46;

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none rounded-2xl ${className}`}
    >
      {/* Soft luminous pink studio backdrop */}
      {showBackdropArch && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #FFFFFF 36%, #FFF1F6 76%, #FCE0EC 100%)',
          }}
        />
      )}

      {/* Subtle pulsing aura ring */}
      <div
        aria-hidden="true"
        className="absolute rounded-full pointer-events-none"
        style={{
          width: '68%',
          height: '68%',
          background:
            'radial-gradient(circle, rgba(255,94,142,0.16) 0%, rgba(252,228,238,0) 70%)',
          transform: `scale(${0.9 + pingPong * 0.22})`,
          opacity: 0.45 + pingPong * 0.35,
        }}
      />

      {/* Cycle progress ring around the 3D character */}
      {showCycleRing && (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none p-1"
        >
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="#F8BBD0"
            strokeOpacity="0.45"
            strokeWidth="1.6"
          />
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="#E91E7C"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringCircumference * (1 - phase)}
          />
        </svg>
      )}

      {/* Dynamic soft floor shadow */}
      <div
        aria-hidden="true"
        className="absolute bottom-[8%] h-3 w-[48%] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(216,27,115,0.22) 0%, rgba(216,27,115,0) 75%)',
          transform: `scaleX(${shadowScale})`,
        }}
      />

      {/* Animated 3D Fitness Girl Layers */}
      <div
        className="relative z-10 w-[86%] h-[86%] flex items-center justify-center will-change-transform"
        style={{
          transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${
            flipX ? -scaleX : scaleX
          }, ${scaleY}) rotate(${rotate}deg)`,
        }}
      >
        <img
          src={config.primaryImg}
          alt={`3D fitness coach demonstrating ${poseId.replace(/_/g, ' ')}`}
          className="w-full h-full object-contain mix-blend-multiply pointer-events-none"
          style={{ opacity: topOpacity }}
          draggable={false}
        />
        {config.secondaryImg && (
          <img
            src={config.secondaryImg}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-contain mix-blend-multiply pointer-events-none"
            style={{ opacity: bottomOpacity }}
            draggable={false}
          />
        )}
      </div>
    </div>
  );
};

/* Clean secondary 2D anatomical guide mode (toggleable inside player) */
interface Point {
  x: number;
  y: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const JointMotionGuide: React.FC<{
  poseId: ExercisePoseId;
  phase: number;
  showBackdropArch: boolean;
  showCycleRing: boolean;
  className: string;
}> = ({ poseId, phase, showBackdropArch, showCycleRing, className }) => {
  const p = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
  const w = Math.sin(phase * Math.PI * 2);

  let hip: Point = { x: 114, y: 120 };
  let shoulder: Point = { x: 118, y: 74 };
  let head: Point = { x: 122, y: 48 };
  let kneeL: Point = { x: 120, y: 156 };
  let ankleL: Point = { x: 118, y: 192 };
  let kneeR: Point = { x: 126, y: 156 };
  let ankleR: Point = { x: 122, y: 192 };
  let elbowL: Point = { x: 126, y: 98 };
  let wristL: Point = { x: 140, y: 112 };
  let elbowR: Point = { x: 110, y: 98 };
  let wristR: Point = { x: 100, y: 116 };

  if (poseId === 'squat') {
    hip = { x: lerp(114, 88, p), y: lerp(120, 148, p) };
    shoulder = { x: lerp(118, 114, p), y: lerp(74, 106, p) };
    head = { x: lerp(122, 124, p), y: lerp(48, 82, p) };
    kneeL = { x: lerp(120, 134, p), y: 154 };
    kneeR = { x: lerp(126, 138, p), y: 154 };
    elbowL = { x: lerp(126, 140, p), y: lerp(98, 106, p) };
    wristL = { x: lerp(140, 166, p), y: lerp(112, 102, p) };
  } else if (poseId === 'lunge') {
    hip = { x: 114, y: lerp(120, 142, p) };
    shoulder = { x: 118, y: lerp(74, 98, p) };
    head = { x: 122, y: lerp(48, 72, p) };
    kneeL = { x: lerp(122, 148, p), y: lerp(156, 148, p) };
    ankleL = { x: lerp(118, 148, p), y: 192 };
    kneeR = { x: lerp(118, 94, p), y: lerp(156, 186, p) };
    ankleR = { x: lerp(114, 64, p), y: 190 };
  } else if (poseId === 'glute_bridge' || poseId === 'dead_bug') {
    head = { x: 56, y: 176 };
    shoulder = { x: 76, y: 184 };
    hip = { x: 124, y: lerp(186, 150, p) };
    kneeL = { x: 156, y: 142 };
    ankleL = { x: 178, y: 190 };
    kneeR = { x: 162, y: 142 };
    ankleR = { x: 184, y: 190 };
    elbowL = { x: 98, y: 188 };
    wristL = { x: 128, y: 190 };
    elbowR = { x: 102, y: 188 };
    wristR = { x: 132, y: 190 };
  } else if (poseId === 'plank' || poseId === 'pushup' || poseId === 'mountain_climber') {
    const drop = poseId === 'pushup' ? p * 20 : p * 3;
    head = { x: 178, y: 126 + drop };
    shoulder = { x: 156, y: 142 + drop };
    hip = { x: 108, y: 158 + drop * 0.6 };
    elbowL = { x: 156, y: 168 + drop * 0.2 };
    wristL = { x: 158, y: 190 };
    elbowR = { x: 162, y: 168 + drop * 0.2 };
    wristR = { x: 164, y: 190 };
    kneeL = { x: 78, y: 174 + drop * 0.3 };
    ankleL = { x: 48, y: 188 };
    kneeR = { x: 82, y: 176 + drop * 0.3 };
    ankleR = { x: 52, y: 188 };
  } else {
    // Rhythmic cardio / yoga motion
    const up = Math.max(0, w);
    head = { x: 120 + w * 4, y: 48 - up * 6 };
    shoulder = { x: 120 + w * 2, y: 74 - up * 4 };
    hip = { x: 120, y: 122 - up * 3 };
    elbowL = { x: 94, y: lerp(96, 62, p) };
    wristL = { x: 82, y: lerp(118, 36, p) };
    elbowR = { x: 146, y: lerp(96, 62, p) };
    wristR = { x: 158, y: lerp(118, 36, p) };
    kneeL = { x: 108, y: lerp(156, 128, up) };
    ankleL = { x: 106, y: lerp(192, 162, up) };
  }

  const ringCirc = 2 * Math.PI * 102;

  return (
    <svg
      viewBox="0 0 240 220"
      className={`w-full h-full select-none ${className}`}
      role="img"
      aria-label={`Motion guide: ${poseId.replace(/_/g, ' ')}`}
    >
      {showBackdropArch && (
        <path d="M36 196 L36 106 A84 84 0 0 1 204 106 L204 196 Z" fill="#FCE4EE" fillOpacity="0.65" />
      )}
      {showCycleRing && (
        <g transform="translate(120, 110) rotate(-90)">
          <circle r="102" fill="none" stroke="#F8BBD0" strokeWidth="2.5" strokeOpacity="0.4" />
          <circle
            r="102"
            fill="none"
            stroke="#D81B73"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={ringCirc}
            strokeDashoffset={ringCirc * (1 - phase)}
          />
        </g>
      )}
      <rect x="26" y="191" width="188" height="6" rx="3" fill="#FF87AC" fillOpacity="0.45" />
      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={`M ${shoulder.x} ${shoulder.y} L ${elbowL.x} ${elbowL.y} L ${wristL.x} ${wristL.y}`} stroke="#E9B8AC" strokeWidth="9" />
        <path d={`M ${hip.x} ${hip.y} L ${kneeL.x} ${kneeL.y} L ${ankleL.x} ${ankleL.y}`} stroke="#FF7AA4" strokeWidth="12" />
        <path d={`M ${hip.x} ${hip.y} L ${kneeR.x} ${kneeR.y} L ${ankleR.x} ${ankleR.y}`} stroke="#EC407A" strokeWidth="12.5" />
        <line x1={shoulder.x} y1={shoulder.y} x2={hip.x} y2={hip.y} stroke="#FF5E8E" strokeWidth="17" />
        <circle cx={head.x} cy={head.y} r="11" fill="#F2C8BC" />
        <circle cx={head.x - 10} cy={head.y - 4} r="6.5" fill="#5A392E" />
        <path d={`M ${shoulder.x} ${shoulder.y} L ${elbowR.x} ${elbowR.y} L ${wristR.x} ${wristR.y}`} stroke="#F2C8BC" strokeWidth="9.5" />
      </g>
    </svg>
  );
};
