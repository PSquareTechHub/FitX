export type NavRoute =
  | 'dashboard'
  | 'workouts'
  | 'exercises'
  | 'food'
  | 'weight'
  | 'water'
  | 'analytics'
  | 'journal'
  | 'settings';

export type ExerciseCategory =
  | 'Warm-up'
  | 'Strength'
  | 'Cardio'
  | 'Yoga'
  | 'Stretch'
  | 'Cool-down';

export type ExercisePoseId =
  | 'jumping_jacks'
  | 'arm_circles'
  | 'neck_shoulder_roll'
  | 'high_knees'
  | 'squat'
  | 'lunge'
  | 'glute_bridge'
  | 'pushup'
  | 'plank'
  | 'dead_bug'
  | 'bicycle_crunch'
  | 'mountain_climber'
  | 'butt_kicks'
  | 'skater_hop'
  | 'cat_cow'
  | 'downward_dog'
  | 'warrior_two'
  | 'tree_pose'
  | 'childs_pose'
  | 'standing_quad_stretch'
  | 'hamstring_stretch'
  | 'figure_four_stretch'
  | 'cobra_stretch'
  | 'seated_twist'
  | 'deep_breathing';

export interface ExerciseDefinition {
  id: string;
  name: string;
  category: ExerciseCategory;
  targetMuscles: string;
  difficulty: 'Gentle' | 'Moderate' | 'Energizing';
  defaultDurationSec: number;
  defaultReps: number;
  repCycleSec: number;
  poseId: ExercisePoseId;
  instructions: string[];
  breathingTip: string;
  equipment: string;
  isCustom?: boolean;
}

export interface PlannedExercise {
  id: string;
  exerciseId: string;
  name: string;
  category: ExerciseCategory;
  sets: number;
  reps: number;
  durationSec: number;
  restSec: number;
  notes?: string;
}

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface WorkoutPlan {
  id: string;
  name: string;
  focus: string;
  estimatedMinutes: number;
  scheduledDays: Weekday[];
  exercises: PlannedExercise[];
  createdAt: string;
  updatedAt: string;
}

export interface CompletedWorkout {
  id: string;
  planId?: string;
  planName: string;
  date: string; // YYYY-MM-DD
  completedAt: string; // ISO timestamp
  durationMinutes: number;
  exercisesCompleted: number;
  totalSets: number;
  notes?: string;
}

export type MealCategory = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

export interface FoodEntry {
  id: string;
  name: string;
  category: MealCategory;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface WeightEntry {
  id: string;
  weightKg: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
}

export interface WaterEntry {
  id: string;
  amountMl: number;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export type JournalMood =
  | 'Energized'
  | 'Calm'
  | 'Proud'
  | 'Tired'
  | 'Stressed'
  | 'Grateful';

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  mood: JournalMood;
  energyLevel: number; // 1-5
  sleepHours?: number;
  gratitude?: string;
  body: string;
  photoAssetId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfileGoals {
  displayName: string;
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  dailyCarbsGoal: number;
  dailyFatGoal: number;
  dailyWaterGoalMl: number;
  weeklyWorkoutGoal: number;
  targetWeightKg: number | null;
}

export type CoachLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CoachRecoveryStatus = 'Fresh' | 'Moderate' | 'Fatigued';
export type CoachEquipment =
  | 'Dumbbells'
  | 'Exercise cycle'
  | 'Exercise mat'
  | 'Bodyweight training';
export type CoachGoal =
  | 'Fat loss'
  | 'Muscle building'
  | 'Body toning'
  | 'Strength development'
  | 'Cardiovascular endurance'
  | 'Core strengthening';

export interface CoachConfig {
  daysPerWeek: number;
  recoveryDay: 'Sunday';
  durationMinutes: number;
  level: CoachLevel;
  recoveryStatus: CoachRecoveryStatus;
  equipment: CoachEquipment[];
  goals: CoachGoal[];
  currentWeek: number;
}

export interface CoachExercise {
  id: string;
  exercise_name: string;
  exercise_category: 'Warm-up' | 'Strength' | 'Cardio' | 'Core' | 'Mobility' | 'Cooldown' | 'Push-up';
  target_muscle_groups: string[];
  sets: number;
  repetitions: string;
  rest_duration: string;
  rest_seconds: number;
  exercise_duration_minutes: number;
  exercise_duration_seconds: number;
  equipment_required: string[];
  difficulty_level: CoachLevel;
  technique_instructions: string[];
  common_mistakes: string[];
  beginner_modifications: string;
  reference_image_url: string;
  poseId: ExercisePoseId;
  mappedExerciseId: string;
}

export interface CoachSection {
  name: 'Warm-up' | 'Strength Training' | 'Cardio' | 'Cooldown' | 'Active Recovery';
  duration: number;
  exercises: CoachExercise[];
}

export interface CoachDay {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  shortDay: Weekday;
  focus: string;
  total_duration: number;
  is_rest_day?: boolean;
  sections: CoachSection[];
  completion_status: 'pending' | 'completed' | 'rest';
}

export interface CoachWeekPlan {
  week: number;
  goal: string;
  duration_minutes: number;
  days: CoachDay[];
}

export interface CoachState {
  config: CoachConfig;
  completedExercises: Record<string, string[]>; // key: "w{week}_{day}" -> exercise ids
  completedDays: Record<string, string>; // key: "w{week}_{day}" -> YYYY-MM-DD
  restDayDates: string[]; // YYYY-MM-DD values logged as rest/recovery
}

export interface HerfitStoreData {
  schemaVersion: number;
  profile: UserProfileGoals;
  workoutPlans: WorkoutPlan[];
  completedWorkouts: CompletedWorkout[];
  customExercises: ExerciseDefinition[];
  foodEntries: FoodEntry[];
  weightEntries: WeightEntry[];
  waterEntries: WaterEntry[];
  journalEntries: JournalEntry[];
  coachState?: CoachState;
}

export interface HerfitExportPayload {
  app: 'HERFIT';
  schemaVersion: number;
  exportedAt: string;
  data: HerfitStoreData;
}

export interface StorageDiagnostics {
  available: boolean;
  bytesUsed: number;
  lastError: string | null;
}
