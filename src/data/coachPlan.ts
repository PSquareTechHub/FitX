import {
  CoachConfig,
  CoachDay,
  CoachEquipment,
  CoachExercise,
  CoachGoal,
  CoachLevel,
  CoachRecoveryStatus,
  CoachSection,
  CoachState,
  CoachWeekPlan,
  CompletedWorkout,
  PlannedExercise,
  WorkoutPlan,
} from '../types/herfit';

// Existing local 3D fitness girl renders for offline-ready reference images
const IMG = {
  squatBottom: '/assets/aistudio/image_54c6287b.png',
  squatTop: '/src/assets/images/girl_squat_top_1798654733650.jpg',
  lunge: '/src/assets/images/girl_lunge_pose_1798654733949.jpg',
  gluteBridge: '/src/assets/images/girl_glute_bridge_1798654734038.jpg',
  plank: '/src/assets/images/girl_plank_pose_1798654734516.jpg',
  cardio: '/src/assets/images/girl_cardio_jump_1798654734976.jpg',
  yoga: '/src/assets/images/girl_yoga_stretch_1798654735574.jpg',
};

export const ALL_COACH_EQUIPMENT: CoachEquipment[] = [
  'Dumbbells',
  'Exercise cycle',
  'Exercise mat',
  'Bodyweight training',
];

export const ALL_COACH_GOALS: CoachGoal[] = [
  'Fat loss',
  'Muscle building',
  'Body toning',
  'Strength development',
  'Cardiovascular endurance',
  'Core strengthening',
];

export const DEFAULT_COACH_CONFIG: CoachConfig = {
  daysPerWeek: 6,
  recoveryDay: 'Sunday',
  durationMinutes: 45,
  level: 'Beginner',
  recoveryStatus: 'Fresh',
  equipment: [...ALL_COACH_EQUIPMENT],
  goals: [...ALL_COACH_GOALS],
  currentWeek: 1,
};

export function createInitialCoachState(): CoachState {
  return {
    config: {
      ...DEFAULT_COACH_CONFIG,
      equipment: [...DEFAULT_COACH_CONFIG.equipment],
      goals: [...DEFAULT_COACH_CONFIG.goals],
    },
    completedExercises: {},
    completedDays: {},
    restDayDates: [],
  };
}

export interface PushUpLadderStep {
  index: number;
  name: string;
  target: string;
  cue: string;
  levelLabel: CoachLevel;
}

export const PUSHUP_LADDER: PushUpLadderStep[] = [
  {
    index: 0,
    name: 'Wall Push-ups',
    target: 'Chest, front shoulders, gentle triceps activation',
    cue: 'Stand arm-length from a wall, elbows angled ~45°, lower chest gently toward the wall.',
    levelLabel: 'Beginner',
  },
  {
    index: 1,
    name: 'Incline Push-ups',
    target: 'Lower chest, shoulders, core bracing',
    cue: 'Hands on a sturdy bench or sofa, straight body line from head to heels.',
    levelLabel: 'Beginner',
  },
  {
    index: 2,
    name: 'Knee Push-ups',
    target: 'Chest, triceps, anterior core control',
    cue: 'Knees grounded on a mat, hips tucked gently so torso moves as one plank.',
    levelLabel: 'Intermediate',
  },
  {
    index: 3,
    name: 'Standard Push-ups',
    target: 'Full chest, deltoids, triceps, deep core',
    cue: 'High plank stance, lower until chest hovers above mat, press smoothly back up.',
    levelLabel: 'Intermediate',
  },
  {
    index: 4,
    name: 'Close-grip Push-ups',
    target: 'Triceps, inner chest, scapular stability',
    cue: 'Hands placed just inside shoulder width, elbows brush close to ribs.',
    levelLabel: 'Advanced',
  },
];

export function selectPushUpIndex(
  level: CoachLevel,
  week: number,
  recovery: CoachRecoveryStatus
): number {
  let base = level === 'Beginner' ? 0 : level === 'Intermediate' ? 2 : 3;
  if (week >= 3) base += 1;
  if (week >= 6) base += 1;
  if (recovery === 'Fatigued') base -= 1;
  return Math.max(0, Math.min(PUSHUP_LADDER.length - 1, base));
}

function formatRest(seconds: number): string {
  if (seconds <= 0) return 'No rest';
  if (seconds % 60 === 0) return `${seconds / 60} min`;
  return `${seconds} sec`;
}

function adjustSets(base: number, level: CoachLevel, recovery: CoachRecoveryStatus, week: number): number {
  if (recovery === 'Fatigued') return Math.max(2, base - 1);
  let sets = base;
  if (level === 'Advanced' && week >= 2) sets += 1;
  return Math.min(4, sets);
}

function adjustRest(baseSec: number, level: CoachLevel, recovery: CoachRecoveryStatus): number {
  if (recovery === 'Fatigued') return baseSec + 15;
  if (level === 'Beginner') return baseSec + 15;
  if (level === 'Advanced') return Math.max(20, baseSec - 10);
  return baseSec;
}

function repRange(
  low: number,
  high: number,
  level: CoachLevel,
  week: number,
  recovery: CoachRecoveryStatus
): string {
  const bump = recovery === 'Fatigued' ? -2 : Math.min(4, Math.floor((week - 1) / 2) * 2) + (level === 'Advanced' ? 2 : 0);
  return `${Math.max(6, low + bump)}–${Math.max(8, high + bump)} reps`;
}

function goalSummary(goals: CoachGoal[]): string {
  if (goals.length === 0) return 'Balanced Fitness & Toning';
  if (goals.length <= 2) return goals.join(' & ');
  return `${goals[0]}, ${goals[1]} & ${goals[2]}`;
}

function buildPushUpExercise(
  id: string,
  level: CoachLevel,
  week: number,
  recovery: CoachRecoveryStatus,
  durationMin: number,
  stepOffset = 0
): CoachExercise {
  const idx = Math.max(
    0,
    Math.min(PUSHUP_LADDER.length - 1, selectPushUpIndex(level, week, recovery) + stepOffset)
  );
  const step = PUSHUP_LADDER[idx];
  const restSec = adjustRest(45, level, recovery);
  const sets = adjustSets(3, level, recovery, week);
  return {
    id,
    exercise_name: step.name,
    exercise_category: 'Push-up',
    target_muscle_groups: step.target.split(', '),
    sets,
    repetitions: repRange(8, 12, level, week, recovery),
    rest_duration: formatRest(restSec),
    rest_seconds: restSec,
    exercise_duration_minutes: durationMin,
    exercise_duration_seconds: durationMin * 60,
    equipment_required: idx >= 2 ? ['Exercise mat', 'Bodyweight training'] : ['Bodyweight training'],
    difficulty_level: step.levelLabel,
    technique_instructions: [
      step.cue,
      'Brace your core and squeeze your glutes gently before lowering.',
      'Lower with a controlled 2-second tempo, exhale as you press away.',
      'Keep neck neutral and gaze just ahead of your fingertips.',
    ],
    common_mistakes: [
      'Letting the lower back sag or hips pike up high.',
      'Flaring elbows out to 90 degrees instead of tucking ~45°.',
      'Rushing the lowering phase and dropping into the shoulders.',
    ],
    beginner_modifications:
      idx === 0
        ? 'Bring your feet closer to the wall to reduce resistance and focus on form.'
        : `Step back to ${PUSHUP_LADDER[idx - 1].name} for cleaner range and control.`,
    reference_image_url: IMG.plank,
    poseId: 'pushup',
    mappedExerciseId: 'ex_modified_pushup',
  };
}

function buildWarmupSection(dayKey: string, focus: 'upper' | 'lower' | 'core' | 'full'): CoachSection {
  const baseExercises: CoachExercise[] = [
    {
      id: `${dayKey}_wu1`,
      exercise_name: 'Neck & Shoulder Rolls',
      exercise_category: 'Warm-up',
      target_muscle_groups: ['Neck', 'Shoulders', 'Upper Back'],
      sets: 1,
      repetitions: '10 slow circles each way',
      rest_duration: 'No rest',
      rest_seconds: 0,
      exercise_duration_minutes: 1,
      exercise_duration_seconds: 60,
      equipment_required: ['Bodyweight training'],
      difficulty_level: 'Beginner',
      technique_instructions: [
        'Stand tall with relaxed knees and chest lifted.',
        'Roll shoulders upward, back, and smoothly down away from your ears.',
        'Tilt head softly side to side without forcing tension.',
      ],
      common_mistakes: ['Shrugging shoulders forward instead of opening the chest.', 'Holding breath.'],
      beginner_modifications: 'Perform seated on a chair with feet flat on the floor.',
      reference_image_url: IMG.yoga,
      poseId: 'neck_shoulder_roll',
      mappedExerciseId: 'ex_neck_shoulder_roll',
    },
    {
      id: `${dayKey}_wu2`,
      exercise_name: focus === 'lower' ? 'Rhythmic High Knees March' : 'Graceful Arm Circles',
      exercise_category: 'Warm-up',
      target_muscle_groups: focus === 'lower' ? ['Hips', 'Quads', 'Core'] : ['Shoulders', 'Chest', 'Upper Back'],
      sets: 2,
      repetitions: focus === 'lower' ? '20 marches' : '15 circles each direction',
      rest_duration: '15 sec',
      rest_seconds: 15,
      exercise_duration_minutes: 2,
      exercise_duration_seconds: 120,
      equipment_required: ['Bodyweight training'],
      difficulty_level: 'Beginner',
      technique_instructions:
        focus === 'lower'
          ? [
              'Stand tall and drive one knee up smoothly toward hip height.',
              'Swing opposite arm lightly and keep torso upright.',
              'Step gently through the balls of your feet.',
            ]
          : [
              'Extend arms straight out at shoulder height with palms soft.',
              'Draw steady medium circles forward for half the set, then reverse.',
              'Keep ribs stacked over hips and core gently engaged.',
            ],
      common_mistakes: ['Leaning backward during lifts.', 'Moving too fast with shrugged traps.'],
      beginner_modifications: 'Keep range smaller and tempo relaxed until joints feel warm.',
      reference_image_url: IMG.cardio,
      poseId: focus === 'lower' ? 'high_knees' : 'arm_circles',
      mappedExerciseId: focus === 'lower' ? 'ex_high_knees' : 'ex_arm_circles',
    },
    {
      id: `${dayKey}_wu3`,
      exercise_name: focus === 'core' ? 'Cat-Cow Spine Warm-up' : 'Soft Jumping Jacks',
      exercise_category: 'Warm-up',
      target_muscle_groups: focus === 'core' ? ['Spine', 'Core', 'Shoulders'] : ['Full Body', 'Calves', 'Shoulders'],
      sets: 2,
      repetitions: focus === 'core' ? '10 slow cycles' : '25 light jacks',
      rest_duration: '15 sec',
      rest_seconds: 15,
      exercise_duration_minutes: 2,
      exercise_duration_seconds: 120,
      equipment_required: focus === 'core' ? ['Exercise mat'] : ['Bodyweight training'],
      difficulty_level: 'Beginner',
      technique_instructions:
        focus === 'core'
          ? [
              'Start on hands and knees with wrists directly under shoulders.',
              'Inhale, soften belly and lift chest for Cow.',
              'Exhale, tuck tailbone and round spine gently for Cat.',
            ]
          : [
              'Begin with feet together and knees soft.',
              'Jump lightly or step one foot out while sweeping arms overhead.',
              'Land softly and maintain a steady breathing rhythm.',
            ],
      common_mistakes: ['Hard heel landings.', 'Over-arching the neck on Cat-Cow.'],
      beginner_modifications:
        focus === 'core'
          ? 'Place a folded towel under knees for extra cushion.'
          : 'Step one foot out at a time (low-impact jacks) with zero jumping.',
      reference_image_url: focus === 'core' ? IMG.yoga : IMG.cardio,
      poseId: focus === 'core' ? 'cat_cow' : 'jumping_jacks',
      mappedExerciseId: focus === 'core' ? 'ex_cat_cow' : 'ex_jumping_jacks',
    },
  ];
  return { name: 'Warm-up', duration: 5, exercises: baseExercises };
}

function buildCardioSection(
  dayKey: string,
  hasCycle: boolean,
  style: 'intervals' | 'steady_climb' | 'endurance' | 'hiit_light',
  level: CoachLevel,
  recovery: CoachRecoveryStatus
): CoachSection {
  if (hasCycle) {
    const restSec = adjustRest(30, level, recovery);
    const labelMap = {
      intervals: {
        name: 'Exercise Cycle — Fat-Burn Intervals',
        reps: recovery === 'Fatigued' ? '6 × 1 min easy-moderate / 1 min spin' : '8 × 45s brisk push / 45s recovery spin',
        target: ['Quads', 'Glutes', 'Heart & Lungs'],
        cue: 'Alternate brisk cadence (85–95 RPM) with smooth low-resistance recovery spins.',
      },
      steady_climb: {
        name: 'Exercise Cycle — Rolling Hills Climb',
        reps: recovery === 'Fatigued' ? 'Steady moderate resistance throughout' : '5 × 2 min moderate-heavy climb / 1 min easy',
        target: ['Glutes', 'Hamstrings', 'Quads', 'Cardiovascular System'],
        cue: 'Add slight resistance every 2 minutes while keeping shoulders dropped and breathing calm.',
      },
      endurance: {
        name: 'Exercise Cycle — Endurance Flow',
        reps: '12 min steady aerobic zone (RPE 6/10)',
        target: ['Legs', 'Cardiovascular Endurance', 'Core Stability'],
        cue: 'Hold a consistent, conversational pace that builds stamina without spiking exhaustion.',
      },
      hiit_light: {
        name: 'Exercise Cycle — Tempo Cadence Sprints',
        reps: recovery === 'Fatigued' ? 'Steady gentle spin, light tension' : '6 × 30s fast spin / 60s steady recovery',
        target: ['Quads', 'Calves', 'Cardiovascular System'],
        cue: 'Keep hips steady in the saddle, light grip on handlebars, push smoothly through full pedal circle.',
      },
    }[style];

    return {
      name: 'Cardio',
      duration: 15,
      exercises: [
        {
          id: `${dayKey}_cd1`,
          exercise_name: labelMap.name,
          exercise_category: 'Cardio',
          target_muscle_groups: labelMap.target,
          sets: 1,
          repetitions: labelMap.reps,
          rest_duration: formatRest(restSec),
          rest_seconds: restSec,
          exercise_duration_minutes: 12,
          exercise_duration_seconds: 720,
          equipment_required: ['Exercise cycle'],
          difficulty_level: recovery === 'Fatigued' ? 'Beginner' : level,
          technique_instructions: [
            'Adjust saddle height so your knee keeps a soft 20–30° bend at the bottom of each stroke.',
            labelMap.cue,
            'Relax your shoulders, keep chest lifted, and sip water during recovery intervals.',
          ],
          common_mistakes: [
            'Setting seat too low, causing excess knee strain.',
            'Hunching heavily over the handlebars or bouncing hips at high speed.',
          ],
          beginner_modifications: 'Keep resistance light and slow the cadence to a comfortable, conversational rhythm.',
          reference_image_url: IMG.cardio,
          poseId: 'high_knees',
          mappedExerciseId: 'ex_high_knees',
        },
        {
          id: `${dayKey}_cd2`,
          exercise_name: 'Exercise Cycle — Easy Spin Flush',
          exercise_category: 'Cardio',
          target_muscle_groups: ['Calves', 'Quads', 'Circulation'],
          sets: 1,
          repetitions: '3 min light spin',
          rest_duration: 'No rest',
          rest_seconds: 0,
          exercise_duration_minutes: 3,
          exercise_duration_seconds: 180,
          equipment_required: ['Exercise cycle'],
          difficulty_level: 'Beginner',
          technique_instructions: [
            'Lower resistance to an easy level and spin slowly to bring heart rate down smoothly.',
            'Focus on long exhales through the mouth.',
          ],
          common_mistakes: ['Stopping abruptly without letting your heart rate settle.'],
          beginner_modifications: 'Pause pedaling if dizzy and walk gently around the room instead.',
          reference_image_url: IMG.cardio,
          poseId: 'butt_kicks',
          mappedExerciseId: 'ex_butt_kicks',
        },
      ],
    };
  }

  // Fallback bodyweight cardio block totaling exactly 15 minutes when Exercise cycle is unselected
  const restSec = adjustRest(30, level, recovery);
  return {
    name: 'Cardio',
    duration: 15,
    exercises: [
      {
        id: `${dayKey}_cd1`,
        exercise_name: 'Low-Impact Skater Steps / Hops',
        exercise_category: 'Cardio',
        target_muscle_groups: ['Glutes', 'Outer Thighs', 'Cardio'],
        sets: 4,
        repetitions: '45 sec work',
        rest_duration: formatRest(restSec),
        rest_seconds: restSec,
        exercise_duration_minutes: 5,
        exercise_duration_seconds: 300,
        equipment_required: ['Bodyweight training'],
        difficulty_level: level,
        technique_instructions: [
          'Step or leap gently side to side while sweeping opposite arm across body.',
          'Land softly with knees bent and hips hinged slightly back.',
        ],
        common_mistakes: ['Landing with stiff knees.', 'Rounding lower back forward.'],
        beginner_modifications: 'Remove the hop and perform brisk side-to-side curtsy steps.',
        reference_image_url: IMG.cardio,
        poseId: 'skater_hop',
        mappedExerciseId: 'ex_skater_hop',
      },
      {
        id: `${dayKey}_cd2`,
        exercise_name: 'Rhythmic Butt Kicks',
        exercise_category: 'Cardio',
        target_muscle_groups: ['Hamstrings', 'Calves', 'Cardio'],
        sets: 4,
        repetitions: '45 sec work',
        rest_duration: formatRest(restSec),
        rest_seconds: restSec,
        exercise_duration_minutes: 5,
        exercise_duration_seconds: 300,
        equipment_required: ['Bodyweight training'],
        difficulty_level: 'Beginner',
        technique_instructions: [
          'Jog lightly in place, curling heels smoothly toward glutes.',
          'Pump bent arms comfortably at your sides and stay tall.',
        ],
        common_mistakes: ['Leaning forward at the waist.'],
        beginner_modifications: 'Alternate marching heel curls with zero bounce.',
        reference_image_url: IMG.cardio,
        poseId: 'butt_kicks',
        mappedExerciseId: 'ex_butt_kicks',
      },
      {
        id: `${dayKey}_cd3`,
        exercise_name: 'Steady Mountain Climbers',
        exercise_category: 'Cardio',
        target_muscle_groups: ['Core', 'Shoulders', 'Cardio'],
        sets: 4,
        repetitions: '40 sec work',
        rest_duration: formatRest(restSec),
        rest_seconds: restSec,
        exercise_duration_minutes: 5,
        exercise_duration_seconds: 300,
        equipment_required: ['Exercise mat', 'Bodyweight training'],
        difficulty_level: level,
        technique_instructions: [
          'Hold a firm high plank with hands stacked beneath shoulders.',
          'Drive one knee smoothly toward chest, switch with steady core control.',
        ],
        common_mistakes: ['Letting hips bounce up toward the ceiling.'],
        beginner_modifications: 'Elevate hands on a sturdy bench or slow to a step-in knee drive.',
        reference_image_url: IMG.plank,
        poseId: 'mountain_climber',
        mappedExerciseId: 'ex_mountain_climber',
      },
    ],
  };
}

function buildCooldownSection(dayKey: string, focus: 'upper' | 'lower' | 'core' | 'full'): CoachSection {
  return {
    name: 'Cooldown',
    duration: 5,
    exercises: [
      {
        id: `${dayKey}_cl1`,
        exercise_name: focus === 'lower' ? 'Standing Quad & Hip Stretch' : "Child's Pose & Chest Release",
        exercise_category: 'Cooldown',
        target_muscle_groups: focus === 'lower' ? ['Quads', 'Hip Flexors'] : ['Chest', 'Shoulders', 'Lower Back'],
        sets: 2,
        repetitions: '45 sec hold each side',
        rest_duration: 'No rest',
        rest_seconds: 0,
        exercise_duration_minutes: 2,
        exercise_duration_seconds: 120,
        equipment_required: ['Exercise mat'],
        difficulty_level: 'Beginner',
        technique_instructions:
          focus === 'lower'
            ? [
                'Hold a wall for balance, gently pull heel toward glute.',
                'Keep knees together and tuck tailbone slightly for a deep front-thigh stretch.',
              ]
            : [
                'Kneel on your mat, sit hips softly toward heels, extend arms forward.',
                'Melt forehead toward mat and breathe wide into the back of your ribs.',
              ],
        common_mistakes: ['Arching the lower back sharply.', 'Forcing stretch past mild tension.'],
        beginner_modifications: 'Place a pillow under hips or use a towel loop around the ankle.',
        reference_image_url: IMG.yoga,
        poseId: focus === 'lower' ? 'standing_quad_stretch' : 'childs_pose',
        mappedExerciseId: focus === 'lower' ? 'ex_quad_stretch' : 'ex_childs_pose',
      },
      {
        id: `${dayKey}_cl2`,
        exercise_name: focus === 'lower' ? 'Figure-Four Glute Stretch' : 'Seated Spinal Twist',
        exercise_category: 'Cooldown',
        target_muscle_groups: focus === 'lower' ? ['Glutes', 'Hips', 'Lower Back'] : ['Spine', 'Obliques', 'Upper Back'],
        sets: 2,
        repetitions: '45 sec each side',
        rest_duration: 'No rest',
        rest_seconds: 0,
        exercise_duration_minutes: 2,
        exercise_duration_seconds: 120,
        equipment_required: ['Exercise mat'],
        difficulty_level: 'Beginner',
        technique_instructions:
          focus === 'lower'
            ? [
                'Lie on back, cross right ankle above left knee.',
                'Thread hands behind left thigh and draw gently toward your chest.',
              ]
            : [
                'Sit tall on your mat, inhale to lengthen spine.',
                'Exhale and rotate ribs gently right, looking over shoulder without strain.',
              ],
        common_mistakes: ['Holding breath or lifting shoulders toward ears.'],
        beginner_modifications: 'Keep supporting foot flat on mat if pulling tight feels intense.',
        reference_image_url: IMG.yoga,
        poseId: focus === 'lower' ? 'figure_four_stretch' : 'seated_twist',
        mappedExerciseId: focus === 'lower' ? 'ex_figure_four' : 'ex_seated_twist',
      },
      {
        id: `${dayKey}_cl3`,
        exercise_name: 'Deep Parasympathetic Breathing',
        exercise_category: 'Cooldown',
        target_muscle_groups: ['Diaphragm', 'Nervous System Recovery'],
        sets: 1,
        repetitions: '5 slow breaths (4s in / 6s out)',
        rest_duration: 'No rest',
        rest_seconds: 0,
        exercise_duration_minutes: 1,
        exercise_duration_seconds: 60,
        equipment_required: ['Exercise mat'],
        difficulty_level: 'Beginner',
        technique_instructions: [
          'Sit comfortably with hands resting over lower ribs.',
          'Inhale slowly through the nose for 4 seconds, exhale softly for 6 seconds.',
        ],
        common_mistakes: ['Breathing high into the chest instead of expanding lower ribs.'],
        beginner_modifications: 'Lie flat on your back with knees bent for extra lower-back relief.',
        reference_image_url: IMG.yoga,
        poseId: 'deep_breathing',
        mappedExerciseId: 'ex_deep_breathing',
      },
    ],
  };
}

export function generateCoachWeekPlan(config: CoachConfig): CoachWeekPlan {
  const { level, recoveryStatus, equipment, goals, currentWeek } = config;
  const hasDB = equipment.includes('Dumbbells');
  const hasCycle = equipment.includes('Exercise cycle');
  const week = Math.max(1, currentWeek);
  const restBase = adjustRest(45, level, recoveryStatus);

  const days: CoachDay[] = [
    // MONDAY — Chest, Shoulders, Triceps & Push-ups (45 min)
    {
      day: 'Monday',
      shortDay: 'Mon',
      focus: 'Chest, Shoulders, Triceps & Push-ups',
      total_duration: 45,
      completion_status: 'pending',
      sections: [
        buildWarmupSection('mon', 'upper'),
        {
          name: 'Strength Training',
          duration: 20,
          exercises: [
            buildPushUpExercise('mon_s1', level, week, recoveryStatus, 5, 0),
            {
              id: 'mon_s2',
              exercise_name: hasDB ? 'Dumbbell Floor Chest Press' : 'Tempo Wide-Hand Push-Up Hold',
              exercise_category: 'Strength',
              target_muscle_groups: ['Chest', 'Front Shoulders', 'Triceps'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(10, 12, level, week, recoveryStatus),
              rest_duration: formatRest(restBase),
              rest_seconds: restBase,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells', 'Exercise mat'] : ['Exercise mat', 'Bodyweight training'],
              difficulty_level: level,
              technique_instructions: hasDB
                ? [
                    'Lie on mat with knees bent and dumbbells held over chest, wrists stacked.',
                    'Lower elbows gently at a 45° angle until upper arms lightly tap the mat.',
                    'Press straight back up without clanking weights together.',
                  ]
                : [
                    'Lower slowly halfway into a knee or wall push-up.',
                    'Pause 2 seconds at the bottom with chest open, then press smoothly up.',
                  ],
              common_mistakes: ['Flaring elbows straight out sideways.', 'Bouncing elbows off the floor.'],
              beginner_modifications: 'Use lighter dumbbells (2–3 kg) or focus on controlled tempo with zero weight.',
              reference_image_url: IMG.gluteBridge,
              poseId: hasDB ? 'glute_bridge' : 'pushup',
              mappedExerciseId: hasDB ? 'ex_glute_bridge' : 'ex_modified_pushup',
            },
            {
              id: 'mon_s3',
              exercise_name: hasDB ? 'Dumbbell Standing Shoulder Press' : 'Pike Shoulder Tap',
              exercise_category: 'Strength',
              target_muscle_groups: ['Shoulders', 'Triceps', 'Upper Core'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(10, 12, level, week, recoveryStatus),
              rest_duration: formatRest(restBase),
              rest_seconds: restBase,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Exercise mat', 'Bodyweight training'],
              difficulty_level: level,
              technique_instructions: hasDB
                ? [
                    'Stand hip-width with ribs stacked and dumbbells at ear height.',
                    'Press smoothly overhead until biceps frame your ears, lower with control.',
                  ]
                : [
                    'Lift hips into a soft downward dog shape and tap opposite shoulder steadily.',
                    'Keep neck relaxed and core gently drawn in.',
                  ],
              common_mistakes: ['Arching the lower back to push weights overhead.', 'Shrugging shoulders up.'],
              beginner_modifications: 'Alternate one arm at a time while seated upright for extra back support.',
              reference_image_url: IMG.plank,
              poseId: 'downward_dog',
              mappedExerciseId: 'ex_downward_dog',
            },
            {
              id: 'mon_s4',
              exercise_name: hasDB ? 'Overhead Dumbbell Tricep Extension' : 'Tricep Plank Hold',
              exercise_category: 'Strength',
              target_muscle_groups: ['Triceps', 'Core Stability'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: hasDB ? repRange(10, 14, level, week, recoveryStatus) : '35–45 sec hold',
              rest_duration: formatRest(adjustRest(40, level, recoveryStatus)),
              rest_seconds: adjustRest(40, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Exercise mat', 'Bodyweight training'],
              difficulty_level: level,
              technique_instructions: hasDB
                ? [
                    'Hold one dumbbell overhead with both hands and elbows pointing forward.',
                    'Bend elbows smoothly to lower weight behind head, then extend straight up.',
                  ]
                : ['Hold a steady forearm or knee plank drawing elbows softly back toward toes.'],
              common_mistakes: ['Letting elbows drift wide apart.', 'Flaring ribcage forward.'],
              beginner_modifications: 'Reduce weight or keep reps lower while elbows stay tucked snugly.',
              reference_image_url: IMG.plank,
              poseId: 'plank',
              mappedExerciseId: 'ex_forearm_plank',
            },
          ],
        },
        buildCardioSection('mon', hasCycle, 'intervals', level, recoveryStatus),
        buildCooldownSection('mon', 'upper'),
      ],
    },

    // TUESDAY — Legs, Glutes & Cycling (45 min)
    {
      day: 'Tuesday',
      shortDay: 'Tue',
      focus: 'Legs, Glutes & Cycling',
      total_duration: 45,
      completion_status: 'pending',
      sections: [
        buildWarmupSection('tue', 'lower'),
        {
          name: 'Strength Training',
          duration: 20,
          exercises: [
            {
              id: 'tue_s1',
              exercise_name: hasDB ? 'Dumbbell Goblet Squat' : 'Tempo Bodyweight Squat',
              exercise_category: 'Strength',
              target_muscle_groups: ['Glutes', 'Quads', 'Hamstrings', 'Core'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(12, 15, level, week, recoveryStatus),
              rest_duration: formatRest(restBase),
              rest_seconds: restBase,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Bodyweight training'],
              difficulty_level: level,
              technique_instructions: [
                hasDB ? 'Hold one dumbbell vertically at chest height.' : 'Clasp hands lightly in front of chest.',
                'Sit hips back and down until thighs near parallel, knees tracking over toes.',
                'Press through whole feet to rise and squeeze glutes gently at top.',
              ],
              common_mistakes: ['Knees caving inward.', 'Heels lifting off the floor.'],
              beginner_modifications: 'Squat to a sturdy chair and drop weight until depth feels balanced.',
              reference_image_url: IMG.squatBottom,
              poseId: 'squat',
              mappedExerciseId: 'ex_bodyweight_squat',
            },
            {
              id: 'tue_s2',
              exercise_name: hasDB ? 'Dumbbell Reverse Lunges' : 'Alternating Reverse Lunges',
              exercise_category: 'Strength',
              target_muscle_groups: ['Glutes', 'Quads', 'Balance'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: `${repRange(8, 12, level, week, recoveryStatus)} each leg`,
              rest_duration: formatRest(restBase),
              rest_seconds: restBase,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Bodyweight training'],
              difficulty_level: level,
              technique_instructions: [
                'Stand tall and step one foot behind you cleanly.',
                'Bend both knees smoothly toward 90°, keeping front knee above ankle.',
                'Drive through front heel to stand and alternate sides.',
              ],
              common_mistakes: ['Front knee pushing sharply inward.', 'Rushing balance on the step back.'],
              beginner_modifications: 'Lightly hold a wall or chair back for steady balance.',
              reference_image_url: IMG.lunge,
              poseId: 'lunge',
              mappedExerciseId: 'ex_reverse_lunge',
            },
            {
              id: 'tue_s3',
              exercise_name: hasDB ? 'Weighted Glute Bridge' : 'Pilates Glute Bridge Pulse',
              exercise_category: 'Strength',
              target_muscle_groups: ['Glutes', 'Hamstrings', 'Lower Core'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(12, 16, level, week, recoveryStatus),
              rest_duration: formatRest(adjustRest(40, level, recoveryStatus)),
              rest_seconds: adjustRest(40, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells', 'Exercise mat'] : ['Exercise mat', 'Bodyweight training'],
              difficulty_level: 'Beginner',
              technique_instructions: [
                'Lie on mat with knees bent and feet flat hip-width apart.',
                'Press through heels to lift hips until shoulders-to-knees form one straight line.',
                'Pause 1 second squeezing glutes, then roll spine gently down.',
              ],
              common_mistakes: ['Over-arching lower back at the top.', 'Pushing through toes instead of heels.'],
              beginner_modifications: 'Skip extra weight and focus on slow 2-second top squeezes.',
              reference_image_url: IMG.gluteBridge,
              poseId: 'glute_bridge',
              mappedExerciseId: 'ex_glute_bridge',
            },
            {
              id: 'tue_s4',
              exercise_name: hasDB ? 'Dumbbell Romanian Deadlift' : 'Single-Leg Balance Hinge',
              exercise_category: 'Strength',
              target_muscle_groups: ['Hamstrings', 'Glutes', 'Lower Back'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(10, 12, level, week, recoveryStatus),
              rest_duration: formatRest(restBase),
              rest_seconds: restBase,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Bodyweight training'],
              difficulty_level: level,
              technique_instructions: [
                'Stand tall with soft knees, hinge hips straight back keeping spine flat.',
                'Slide weights close down front of thighs until you feel a soft hamstring stretch.',
                'Squeeze glutes to stand back tall.',
              ],
              common_mistakes: ['Rounding upper or lower back.', 'Squatting instead of hinging hips back.'],
              beginner_modifications: 'Reduce depth to knee height and keep core warmly braced.',
              reference_image_url: IMG.squatTop,
              poseId: 'hamstring_stretch',
              mappedExerciseId: 'ex_hamstring_stretch',
            },
          ],
        },
        buildCardioSection('tue', hasCycle, 'steady_climb', level, recoveryStatus),
        buildCooldownSection('tue', 'lower'),
      ],
    },

    // WEDNESDAY — Back, Biceps & Core (45 min)
    {
      day: 'Wednesday',
      shortDay: 'Wed',
      focus: 'Back, Biceps & Core',
      total_duration: 45,
      completion_status: 'pending',
      sections: [
        buildWarmupSection('wed', 'core'),
        {
          name: 'Strength Training',
          duration: 20,
          exercises: [
            {
              id: 'wed_s1',
              exercise_name: hasDB ? 'Bent-Over Dumbbell Row' : 'Prone Cobra Back Squeeze',
              exercise_category: 'Strength',
              target_muscle_groups: ['Upper Back', 'Lats', 'Rear Shoulders'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(10, 14, level, week, recoveryStatus),
              rest_duration: formatRest(restBase),
              rest_seconds: restBase,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Exercise mat', 'Bodyweight training'],
              difficulty_level: level,
              technique_instructions: hasDB
                ? [
                    'Hinge hips back ~45° with flat spine and soft knees.',
                    'Pull elbows cleanly back toward hips, squeezing shoulder blades softly.',
                    'Lower weights slowly without rounding back.',
                  ]
                : [
                    'Lie face down on mat, lift chest softly while squeezing shoulder blades together.',
                    'Hold 2 seconds, exhale down with neck neutral.',
                  ],
              common_mistakes: ['Jerking torso upright to pull weight.', 'Shrugging shoulders toward ears.'],
              beginner_modifications: 'Use one hand braced on a chair for single-arm rows.',
              reference_image_url: IMG.yoga,
              poseId: 'cobra_stretch',
              mappedExerciseId: 'ex_cobra_stretch',
            },
            {
              id: 'wed_s2',
              exercise_name: hasDB ? 'Dumbbell Bicep Hammer Curl' : 'Towel Isometric Arm Curl',
              exercise_category: 'Strength',
              target_muscle_groups: ['Biceps', 'Forearms'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(10, 14, level, week, recoveryStatus),
              rest_duration: formatRest(adjustRest(40, level, recoveryStatus)),
              rest_seconds: adjustRest(40, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Bodyweight training'],
              difficulty_level: 'Beginner',
              technique_instructions: [
                'Stand tall with elbows resting gently beside your ribs.',
                'Curl weights smoothly up with palms facing inward, lower slowly on a 2-count.',
              ],
              common_mistakes: ['Swinging hips to lift.', 'Cutting the lowering phase short.'],
              beginner_modifications: 'Alternate arms and choose lighter weights for crisp posture.',
              reference_image_url: IMG.squatTop,
              poseId: 'arm_circles',
              mappedExerciseId: 'ex_arm_circles',
            },
            {
              id: 'wed_s3',
              exercise_name: 'Pilates Dead Bug Core Control',
              exercise_category: 'Core',
              target_muscle_groups: ['Deep Core', 'Lower Abs', 'Hip Flexors'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: `${repRange(8, 12, level, week, recoveryStatus)} each side`,
              rest_duration: formatRest(adjustRest(35, level, recoveryStatus)),
              rest_seconds: adjustRest(35, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: ['Exercise mat', 'Bodyweight training'],
              difficulty_level: 'Beginner',
              technique_instructions: [
                'Lie on back with arms up and knees bent 90° directly above hips.',
                'Slowly extend opposite arm and leg while pressing lower back softly into the mat.',
                'Return smoothly and alternate sides.',
              ],
              common_mistakes: ['Letting lower back arch off the mat.', 'Moving both limbs too fast.'],
              beginner_modifications: 'Tap heel gently close to hips instead of extending leg straight out.',
              reference_image_url: IMG.gluteBridge,
              poseId: 'dead_bug',
              mappedExerciseId: 'ex_dead_bug',
            },
            {
              id: 'wed_s4',
              exercise_name: 'Slow Bicycle Crunch',
              exercise_category: 'Core',
              target_muscle_groups: ['Obliques', 'Abs'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: `${repRange(10, 14, level, week, recoveryStatus)} each side`,
              rest_duration: formatRest(adjustRest(35, level, recoveryStatus)),
              rest_seconds: adjustRest(35, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: ['Exercise mat', 'Bodyweight training'],
              difficulty_level: level,
              technique_instructions: [
                'Hands rest lightly behind ears, curl shoulder blade toward opposite knee.',
                'Rotate from your ribcage rather than tugging on your neck.',
              ],
              common_mistakes: ['Pulling hard on neck.', 'Flailing legs quickly without control.'],
              beginner_modifications: 'Keep opposite foot grounded on mat between rotations.',
              reference_image_url: IMG.gluteBridge,
              poseId: 'bicycle_crunch',
              mappedExerciseId: 'ex_bicycle_crunch',
            },
          ],
        },
        buildCardioSection('wed', hasCycle, 'endurance', level, recoveryStatus),
        buildCooldownSection('wed', 'core'),
      ],
    },

    // THURSDAY — Full-Body Strength & Push-Up Variations (45 min)
    {
      day: 'Thursday',
      shortDay: 'Thu',
      focus: 'Full-Body Strength & Push-Up Variations',
      total_duration: 45,
      completion_status: 'pending',
      sections: [
        buildWarmupSection('thu', 'full'),
        {
          name: 'Strength Training',
          duration: 20,
          exercises: [
            buildPushUpExercise('thu_s1', level, week, recoveryStatus, 5, 0),
            {
              id: 'thu_s2',
              exercise_name: hasDB ? 'Dumbbell Squat to Press (Thruster)' : 'Squat to Overhead Reach',
              exercise_category: 'Strength',
              target_muscle_groups: ['Full Body', 'Glutes', 'Quads', 'Shoulders'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(10, 12, level, week, recoveryStatus),
              rest_duration: formatRest(restBase),
              rest_seconds: restBase,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Bodyweight training'],
              difficulty_level: level,
              technique_instructions: [
                'Lower into a controlled squat with hands/dumbbells at shoulder height.',
                'Drive up through heels and smoothly press arms overhead in one connected flow.',
              ],
              common_mistakes: ['Pressing arms before legs finish driving.', 'Over-arching back overhead.'],
              beginner_modifications: 'Pause briefly at the top of the squat before pressing overhead.',
              reference_image_url: IMG.squatBottom,
              poseId: 'squat',
              mappedExerciseId: 'ex_bodyweight_squat',
            },
            buildPushUpExercise('thu_s3', level, week, recoveryStatus, 5, level === 'Beginner' ? 0 : 1),
            {
              id: 'thu_s4',
              exercise_name: 'Warrior II Isometric Hold & Core Plank',
              exercise_category: 'Strength',
              target_muscle_groups: ['Legs', 'Core', 'Shoulders', 'Balance'],
              sets: 2,
              repetitions: '40 sec hold each side',
              rest_duration: formatRest(adjustRest(35, level, recoveryStatus)),
              rest_seconds: adjustRest(35, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: ['Exercise mat', 'Bodyweight training'],
              difficulty_level: 'Beginner',
              technique_instructions: [
                'Step feet wide, bend front knee smoothly above ankle, extend arms long.',
                'Keep shoulders relaxed above hips and breathe steadily.',
              ],
              common_mistakes: ['Leaning chest forward over front leg.', 'Collapsing inner front knee.'],
              beginner_modifications: 'Shorten stance width for comfortable hip alignment.',
              reference_image_url: IMG.yoga,
              poseId: 'warrior_two',
              mappedExerciseId: 'ex_warrior_two',
            },
          ],
        },
        buildCardioSection('thu', hasCycle, 'hiit_light', level, recoveryStatus),
        buildCooldownSection('thu', 'full'),
      ],
    },

    // FRIDAY — Legs, Glutes, Abs & Cardio (45 min)
    {
      day: 'Friday',
      shortDay: 'Fri',
      focus: 'Legs, Glutes, Abs & Cardio',
      total_duration: 45,
      completion_status: 'pending',
      sections: [
        buildWarmupSection('fri', 'lower'),
        {
          name: 'Strength Training',
          duration: 20,
          exercises: [
            {
              id: 'fri_s1',
              exercise_name: hasDB ? 'Sumo Dumbbell Squat' : 'Wide-Stance Sumo Squat',
              exercise_category: 'Strength',
              target_muscle_groups: ['Inner Thighs', 'Glutes', 'Quads'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(12, 16, level, week, recoveryStatus),
              rest_duration: formatRest(restBase),
              rest_seconds: restBase,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Bodyweight training'],
              difficulty_level: level,
              technique_instructions: [
                'Set feet wide with toes pointed softly out ~45°.',
                'Lower hips straight down with tall chest, squeezing glutes gently as you rise.',
              ],
              common_mistakes: ['Rounding lower back forward.', 'Allowing knees to roll inward.'],
              beginner_modifications: 'Use bodyweight only and pause halfway down if hips feel tight.',
              reference_image_url: IMG.squatBottom,
              poseId: 'squat',
              mappedExerciseId: 'ex_bodyweight_squat',
            },
            {
              id: 'fri_s2',
              exercise_name: hasDB ? 'Split Squat Hold with Dumbbells' : 'Curtsy Reverse Lunge',
              exercise_category: 'Strength',
              target_muscle_groups: ['Glutes', 'Quads', 'Hip Stabilizers'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: `${repRange(8, 12, level, week, recoveryStatus)} each leg`,
              rest_duration: formatRest(restBase),
              rest_seconds: restBase,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Bodyweight training'],
              difficulty_level: level,
              technique_instructions: [
                'Step back smoothly into a lunge keeping front foot planted solidly.',
                'Lower back knee softly toward floor and rise steadily through front heel.',
              ],
              common_mistakes: ['Twisting front knee past toes sideways.'],
              beginner_modifications: 'Hold a stable surface and reduce lowering depth.',
              reference_image_url: IMG.lunge,
              poseId: 'lunge',
              mappedExerciseId: 'ex_reverse_lunge',
            },
            {
              id: 'fri_s3',
              exercise_name: 'Elevated Glute Bridge March',
              exercise_category: 'Strength',
              target_muscle_groups: ['Glutes', 'Hamstrings', 'Lower Abs'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: `${repRange(10, 14, level, week, recoveryStatus)} total marches`,
              rest_duration: formatRest(adjustRest(40, level, recoveryStatus)),
              rest_seconds: adjustRest(40, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: ['Exercise mat', 'Bodyweight training'],
              difficulty_level: 'Beginner',
              technique_instructions: [
                'Lift hips into a glute bridge and keep pelvis level.',
                'Slowly lift one foot 2 inches off mat, lower gently, alternate.',
              ],
              common_mistakes: ['Letting hip drop on the lifted side.'],
              beginner_modifications: 'Hold a standard static bridge for 30–40 seconds instead.',
              reference_image_url: IMG.gluteBridge,
              poseId: 'glute_bridge',
              mappedExerciseId: 'ex_glute_bridge',
            },
            {
              id: 'fri_s4',
              exercise_name: 'Forearm Plank with Slow Knee Taps',
              exercise_category: 'Core',
              target_muscle_groups: ['Abs', 'Obliques', 'Shoulders'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: '35–45 sec hold',
              rest_duration: formatRest(adjustRest(35, level, recoveryStatus)),
              rest_seconds: adjustRest(35, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: ['Exercise mat', 'Bodyweight training'],
              difficulty_level: level,
              technique_instructions: [
                'Align elbows beneath shoulders and press forearms softly into mat.',
                'Keep body straight from crown to heels while gently lowering knees to tap.',
              ],
              common_mistakes: ['Dropping belly toward floor.', 'Holding breath.'],
              beginner_modifications: 'Hold plank comfortably from knees keeping hips tucked.',
              reference_image_url: IMG.plank,
              poseId: 'plank',
              mappedExerciseId: 'ex_forearm_plank',
            },
          ],
        },
        buildCardioSection('fri', hasCycle, 'intervals', level, recoveryStatus),
        buildCooldownSection('fri', 'lower'),
      ],
    },

    // SATURDAY — Upper-Body Conditioning, Push-Ups & Endurance (45 min)
    {
      day: 'Saturday',
      shortDay: 'Sat',
      focus: 'Upper-Body Conditioning, Push-ups & Endurance',
      total_duration: 45,
      completion_status: 'pending',
      sections: [
        buildWarmupSection('sat', 'upper'),
        {
          name: 'Strength Training',
          duration: 20,
          exercises: [
            buildPushUpExercise('sat_s1', level, week, recoveryStatus, 5, -1),
            {
              id: 'sat_s2',
              exercise_name: hasDB ? 'Dumbbell Lateral Shoulder Raise' : 'Wide Arm Endurance Pulses',
              exercise_category: 'Strength',
              target_muscle_groups: ['Side Shoulders', 'Upper Back'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: repRange(12, 15, level, week, recoveryStatus),
              rest_duration: formatRest(adjustRest(35, level, recoveryStatus)),
              rest_seconds: adjustRest(35, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Bodyweight training'],
              difficulty_level: 'Beginner',
              technique_instructions: [
                'Lift arms softly out to shoulder height with a tiny elbow bend.',
                'Pause briefly at shoulder level, lower calmly over 2 seconds.',
              ],
              common_mistakes: ['Swinging hips to lift weights.', 'Raising traps near ears.'],
              beginner_modifications: 'Use light dumbbells (1–2 kg) or perform bodyweight pulses.',
              reference_image_url: IMG.squatTop,
              poseId: 'arm_circles',
              mappedExerciseId: 'ex_arm_circles',
            },
            {
              id: 'sat_s3',
              exercise_name: 'Controlled Mountain Climber Conditioning',
              exercise_category: 'Core',
              target_muscle_groups: ['Shoulders', 'Core', 'Chest', 'Endurance'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: '35–45 sec steady tempo',
              rest_duration: formatRest(adjustRest(40, level, recoveryStatus)),
              rest_seconds: adjustRest(40, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: ['Exercise mat', 'Bodyweight training'],
              difficulty_level: level,
              technique_instructions: [
                'Strong high plank position, fingers spread wide.',
                'Draw alternating knees toward chest steadily without bouncing hips.',
              ],
              common_mistakes: ['Shifting weight too far behind wrists.'],
              beginner_modifications: 'Place hands on a raised bench or wall for gentler wrist load.',
              reference_image_url: IMG.plank,
              poseId: 'mountain_climber',
              mappedExerciseId: 'ex_mountain_climber',
            },
            {
              id: 'sat_s4',
              exercise_name: hasDB ? 'Dumbbell Curl to Press Flow' : 'Standing Tree Pose Balance Reset',
              exercise_category: 'Strength',
              target_muscle_groups: hasDB ? ['Biceps', 'Shoulders', 'Core'] : ['Core', 'Posture', 'Stabilizers'],
              sets: adjustSets(3, level, recoveryStatus, week),
              repetitions: hasDB ? repRange(10, 12, level, week, recoveryStatus) : '30 sec each leg',
              rest_duration: formatRest(adjustRest(40, level, recoveryStatus)),
              rest_seconds: adjustRest(40, level, recoveryStatus),
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: hasDB ? ['Dumbbells'] : ['Bodyweight training'],
              difficulty_level: 'Beginner',
              technique_instructions: hasDB
                ? ['Curl dumbbells up to shoulders, rotate palms, press gently overhead, reverse smoothly.']
                : ['Press foot gently inside calf or ankle, lift hands to prayer or overhead, breathe tall.'],
              common_mistakes: ['Rushing transitions or flaring lower ribs.'],
              beginner_modifications: 'Keep toe lightly grounded like a kickstand during balance.',
              reference_image_url: IMG.yoga,
              poseId: hasDB ? 'arm_circles' : 'tree_pose',
              mappedExerciseId: hasDB ? 'ex_arm_circles' : 'ex_tree_pose',
            },
          ],
        },
        buildCardioSection('sat', hasCycle, 'endurance', level, recoveryStatus),
        buildCooldownSection('sat', 'upper'),
      ],
    },

    // SUNDAY — Rest & Recovery
    {
      day: 'Sunday',
      shortDay: 'Sun',
      focus: 'Rest & Recovery',
      total_duration: 0,
      is_rest_day: true,
      completion_status: 'rest',
      sections: [
        {
          name: 'Active Recovery',
          duration: 15,
          exercises: [
            {
              id: 'sun_r1',
              exercise_name: 'Gentle Cat-Cow Mobility Flow',
              exercise_category: 'Mobility',
              target_muscle_groups: ['Spine', 'Hips', 'Shoulders'],
              sets: 1,
              repetitions: '12 unhurried breath cycles',
              rest_duration: 'No rest',
              rest_seconds: 0,
              exercise_duration_minutes: 5,
              exercise_duration_seconds: 300,
              equipment_required: ['Exercise mat'],
              difficulty_level: 'Beginner',
              technique_instructions: [
                'Move slowly with breath to nourish spine stiffness from the week.',
                'Stop anywhere that feels soothing and avoid pushing into pain.',
              ],
              common_mistakes: ['Treating recovery day like a hard workout.'],
              beginner_modifications: 'Skip or perform seated spine waves if wrists feel tired.',
              reference_image_url: IMG.yoga,
              poseId: 'cat_cow',
              mappedExerciseId: 'ex_cat_cow',
            },
            {
              id: 'sun_r2',
              exercise_name: 'Optional Easy Walk & Hydration Reset',
              exercise_category: 'Cooldown',
              target_muscle_groups: ['Circulation', 'Joint Recovery', 'Mindset'],
              sets: 1,
              repetitions: '10 min casual stroll + 500 ml water',
              rest_duration: 'No rest',
              rest_seconds: 0,
              exercise_duration_minutes: 10,
              exercise_duration_seconds: 600,
              equipment_required: ['Bodyweight training'],
              difficulty_level: 'Beginner',
              technique_instructions: [
                'Enjoy a relaxed walk outdoors or gentle indoor stretching.',
                'Prioritize 7–9 hours of sleep, protein-rich meals, and light hydration.',
              ],
              common_mistakes: ['Feeling guilty about resting — muscles rebuild on recovery days!'],
              beginner_modifications: 'Total couch rest is completely fine whenever you feel sore or tired.',
              reference_image_url: IMG.yoga,
              poseId: 'deep_breathing',
              mappedExerciseId: 'ex_deep_breathing',
            },
          ],
        },
      ],
    },
  ];

  return {
    week,
    goal: goalSummary(goals),
    duration_minutes: 45,
    days,
  };
}

export function getOverloadRecommendation(
  config: CoachConfig,
  completedWorkouts: CompletedWorkout[]
): { title: string; detail: string; tone: 'push' | 'steady' | 'recover' } {
  const pushUpStep = PUSHUP_LADDER[selectPushUpIndex(config.level, config.currentWeek, config.recoveryStatus)];
  const recent7 = completedWorkouts.filter((w) => {
    const diffMs = Date.now() - new Date(w.completedAt).getTime();
    return diffMs >= 0 && diffMs <= 7 * 86400000;
  }).length;

  if (config.recoveryStatus === 'Fatigued') {
    return {
      title: 'Recovery Priority — Ease Off Intensity',
      tone: 'recover',
      detail: `Your status is set to Fatigued. We stepped push-ups back to ${pushUpStep.name}, trimmed sets by 1, and added +15s rest so you rebuild safely without overtraining.`,
    };
  }

  if (recent7 >= 5 && config.recoveryStatus === 'Fresh') {
    return {
      title: 'Ready for Progressive Overload',
      tone: 'push',
      detail: `Great consistency (${recent7} sessions logged this week). Advance push-ups to ${pushUpStep.name}, aim for the top of each rep range, or add +0.5–1 kg on dumbbells next session.`,
    };
  }

  return {
    title: 'Steady Form Progression',
    tone: 'steady',
    detail: `Focus on clean 2-second lowering reps with ${pushUpStep.name}. Once you hit all prescribed sets easily across two sessions, step up one week or add 2 reps per set.`,
  };
}

/**
 * Convert a CoachDay into a playable HERFIT WorkoutPlan so users can run the
 * exact 45-minute day in the live 3D Active Workout Session Runner or save it to My Plans.
 */
export function coachDayToWorkoutPlan(day: CoachDay, week: number): Omit<WorkoutPlan, 'createdAt' | 'updatedAt'> {
  const exercises: PlannedExercise[] = [];
  for (const section of day.sections) {
    for (const ex of section.exercises) {
      exercises.push({
        id: `coach_pex_w${week}_${ex.id}`,
        exerciseId: ex.mappedExerciseId,
        name: `[${section.name}] ${ex.exercise_name}`,
        category:
          section.name === 'Warm-up'
            ? 'Warm-up'
            : section.name === 'Cardio'
              ? 'Cardio'
              : section.name === 'Cooldown' || section.name === 'Active Recovery'
                ? 'Cool-down'
                : 'Strength',
        sets: Math.max(1, ex.sets),
        reps: parseInt(ex.repetitions, 10) || 12,
        durationSec: Math.max(30, ex.exercise_duration_seconds),
        restSec: ex.rest_seconds,
        notes: `${ex.repetitions} · ${ex.equipment_required.join(', ')}`,
      });
    }
  }

  return {
    id: `coach_plan_w${week}_${day.shortDay.toLowerCase()}`,
    name: `${day.day} · 45m Coach`,
    focus: day.focus,
    estimatedMinutes: day.is_rest_day ? 15 : 45,
    scheduledDays: [day.shortDay],
    exercises,
  };
}

/**
 * Export clean JSON matching the exact schema requested by the user.
 */
export function exportCoachPlanJson(
  plan: CoachWeekPlan,
  completedDays: Record<string, string>,
  week: number
): string {
  const formatted = {
    week: plan.week,
    goal: plan.goal,
    duration_minutes: plan.duration_minutes,
    days: plan.days.map((d) => ({
      day: d.day,
      focus: d.focus,
      total_duration: d.total_duration,
      sections: d.sections.map((s) => ({
        name: s.name,
        duration: s.duration,
        exercises: s.exercises.map((e) => ({
          exercise_name: e.exercise_name,
          category: e.exercise_category,
          target_muscle_groups: e.target_muscle_groups,
          sets: e.sets,
          repetitions: e.repetitions,
          rest_duration: e.rest_duration,
          exercise_duration_minutes: e.exercise_duration_minutes,
          equipment_required: e.equipment_required,
          difficulty_level: e.difficulty_level,
          technique_instructions: e.technique_instructions,
          common_mistakes: e.common_mistakes,
          beginner_modifications: e.beginner_modifications,
          reference_image_url: e.reference_image_url,
        })),
      })),
      completion_status: d.is_rest_day
        ? 'rest'
        : completedDays[`w${week}_${d.day}`]
          ? 'completed'
          : 'pending',
    })),
  };
  return JSON.stringify(formatted, null, 2);
}
