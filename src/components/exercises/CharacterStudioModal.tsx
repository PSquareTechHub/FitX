import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Box,
  Download,
  Eye,
  Layers,
  Pause,
  Play,
  Smile,
  Sparkles,
  X,
} from 'lucide-react';
import { ThreeExerciseCanvas } from './ThreeExerciseCanvas';
import { FitnessGirlRig, TrainerExpression } from '../../three/buildFitnessGirl';
import { STUDIO_CLIPS, exportCharacterToGlb } from '../../three/animationClips';
import { StudioPoseId } from '../../three/exercisePoses';

interface CharacterStudioModalProps {
  open: boolean;
  onClose: () => void;
  onNotify?: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

type StudioPanelTab = 'clips' | 'face' | 'rig' | 'refs';

const MESH_LABELS: { key: keyof FitnessGirlRig['meshGroups']; label: string }[] = [
  { key: 'body', label: 'Body & Face Skin' },
  { key: 'hair', label: 'Hair & Scrunchie Rig' },
  { key: 'sportsBra', label: 'Baby-Pink Sports Bra' },
  { key: 'leggings', label: 'Pink Striped Leggings' },
  { key: 'footwear', label: 'White Sneakers' },
];

export const CharacterStudioModal: React.FC<CharacterStudioModalProps> = ({
  open,
  onClose,
  onNotify,
}) => {
  const rigRef = useRef<FitnessGirlRig | null>(null);
  const [activeClip, setActiveClip] = useState<StudioPoseId>('celebration_flex');
  const [isPlaying, setIsPlaying] = useState(true);
  const [panelTab, setPanelTab] = useState<StudioPanelTab>('clips');
  const [expression, setExpression] = useState<TrainerExpression>('happy');
  const [mouthOpen, setMouthOpen] = useState(0);
  const [autoBlink, setAutoBlink] = useState(true);
  const [blinkTrigger, setBlinkTrigger] = useState(0);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [meshVisibility, setMeshVisibility] = useState<
    Record<keyof FitnessGirlRig['meshGroups'], boolean>
  >({
    body: true,
    hair: true,
    sportsBra: true,
    leggings: true,
    footwear: true,
  });

  const activeClipDef =
    STUDIO_CLIPS.find((c) => c.id === activeClip) || STUDIO_CLIPS[0];

  const handleToggleMesh = (key: keyof FitnessGirlRig['meshGroups']) => {
    setMeshVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExport = async (mode: 'all' | 'single') => {
    const rig = rigRef.current;
    if (!rig) {
      onNotify?.('3D rig is still loading, please try again.', 'info');
      return;
    }
    setExporting(true);
    try {
      const clipIds =
        mode === 'all' ? STUDIO_CLIPS.map((c) => c.id) : [activeClip];
      const fileName =
        mode === 'all'
          ? 'HERFIT_Trainer_165cm_Rigged_AllClips.glb'
          : `HERFIT_Trainer_${activeClip}.glb`;
      await exportCharacterToGlb(rig, clipIds, fileName);
      onNotify?.(
        mode === 'all'
          ? 'Exported full rigged character GLB with 12 clips!'
          : `Exported GLB with ${activeClipDef.label} clip!`,
        'success'
      );
    } catch {
      onNotify?.('Could not export GLB in this browser.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="character-studio-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#2E232D]/50 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-6xl max-h-[92dvh] overflow-y-auto rounded-[28px] bg-white shadow-2xl grid grid-cols-1 lg:grid-cols-12"
          >
            {/* LEFT: Interactive 3D Viewport */}
            <div className="lg:col-span-7 bg-[#FFF4F8] p-4 sm:p-6 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D81B73]">
                    HERFIT 3D Character Studio
                  </p>
                  <h2
                    id="character-studio-title"
                    className="font-display text-xl sm:text-2xl font-medium text-[#2E232D]"
                  >
                    Stylized Trainer · 165 cm Rigged Model
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-medium text-[#2E232D] shadow-sm hover:bg-[#FCE4EE]"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5 text-[#D81B73]" /> : <Play className="h-3.5 w-3.5 text-[#D81B73]" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close Character Studio"
                    className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-full bg-white text-[#6E5B6B]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="w-full aspect-square sm:aspect-[4/3] lg:aspect-auto lg:h-[520px]">
                <ThreeExerciseCanvas
                  poseId={activeClip}
                  isPlaying={isPlaying}
                  cycleSec={activeClipDef.durationSec}
                  showExtendedPresets={true}
                  expression={expression}
                  mouthOpen={mouthOpen}
                  autoBlink={autoBlink}
                  blinkTrigger={blinkTrigger}
                  meshVisibility={meshVisibility}
                  showSkeletonOverlay={showSkeleton}
                  onRigReady={(rig) => {
                    rigRef.current = rig;
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E5B6B] px-1">
                <span>
                  Active Clip: <strong className="text-[#2E232D]">{activeClipDef.label}</strong>
                </span>
                <span>20 Humanoid & Hair Joints · 5 Separated Mesh Groups</span>
              </div>
            </div>

            {/* RIGHT: Inspector, Expressions, Clips & GLB Export */}
            <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="hidden lg:flex items-center justify-between">
                  <span className="text-xs font-medium text-[#927D8E]">
                    Character Controls & Deliverables
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close Character Studio"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Panel Tabs */}
                <div className="grid grid-cols-4 gap-1 rounded-full bg-[#FFF4F8] p-1">
                  {(
                    [
                      { id: 'clips', label: 'Poses', icon: Sparkles },
                      { id: 'face', label: 'Face', icon: Smile },
                      { id: 'rig', label: 'Rig', icon: Layers },
                      { id: 'refs', label: 'Refs', icon: Eye },
                    ] as { id: StudioPanelTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
                  ).map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPanelTab(t.id)}
                        className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-full text-xs font-medium transition-colors ${
                          panelTab === t.id
                            ? 'bg-[#8C0E75] text-white'
                            : 'text-[#6E5B6B] hover:bg-[#FCE4EE]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* TAB: POSES & REUSABLE CLIPS */}
                {panelTab === 'clips' && (
                  <div className="space-y-3">
                    <p className="text-xs text-[#6E5B6B]">
                      Inspect the clean rigging A-pose, signature flex pose, or reusable exercise clips.
                    </p>
                    <div className="grid grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1">
                      {STUDIO_CLIPS.map((clip) => (
                        <button
                          key={clip.id}
                          type="button"
                          onClick={() => setActiveClip(clip.id)}
                          className={`rounded-2xl p-3 text-left border transition-colors ${
                            activeClip === clip.id
                              ? 'bg-[#FCE4EE] border-[#D81B73] text-[#2E232D]'
                              : 'bg-[#FFF8FB] border-[#F2D8E4] text-[#6E5B6B] hover:bg-[#FCE4EE]/60'
                          }`}
                        >
                          <p className="text-[10px] font-medium uppercase tracking-wider text-[#8C0E75]">
                            {clip.category}
                          </p>
                          <p className="text-xs font-semibold text-[#2E232D] mt-0.5">
                            {clip.label}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB: FACIAL EXPRESSIONS & BLINK */}
                {panelTab === 'face' && (
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-[#2E232D] mb-2">
                        Expressions (switch camera to Face for close-up)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(['happy', 'encouraging', 'focused', 'wink', 'neutral'] as TrainerExpression[]).map(
                          (expr) => (
                            <button
                              key={expr}
                              type="button"
                              onClick={() => setExpression(expr)}
                              className={`min-h-[36px] rounded-full px-3.5 text-xs font-medium capitalize transition-colors ${
                                expression === expr
                                  ? 'bg-[#D81B73] text-white'
                                  : 'bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]'
                              }`}
                            >
                              {expr}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 rounded-2xl bg-[#FFF8FB] border border-[#F2D8E4] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#2E232D]">
                          Mouth Open Control
                        </span>
                        <span className="font-mono-num text-xs text-[#8C0E75]">
                          {Math.round(mouthOpen * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={mouthOpen}
                        onChange={(e) => setMouthOpen(parseFloat(e.target.value))}
                        className="w-full accent-[#D81B73]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAutoBlink((b) => !b)}
                        className={`min-h-[38px] rounded-full px-4 text-xs font-medium transition-colors ${
                          autoBlink
                            ? 'bg-[#8C0E75] text-white'
                            : 'bg-[#FFF4F8] text-[#6E5B6B] hover:bg-[#FCE4EE]'
                        }`}
                      >
                        Auto-Blink: {autoBlink ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlinkTrigger((n) => n + 1)}
                        className="min-h-[38px] rounded-full bg-[#FCE4EE] px-4 text-xs font-medium text-[#8C0E75] hover:bg-[#F8BBD0]"
                      >
                        Blink Now
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB: SEPARATED MESHES & SKELETON */}
                {panelTab === 'rig' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between rounded-2xl bg-[#FFF4F8] p-3.5 border border-[#F2D8E4]">
                      <div>
                        <p className="text-xs font-semibold text-[#2E232D]">
                          Skeleton Joints Overlay
                        </p>
                        <p className="text-[11px] text-[#6E5B6B]">
                          Show all 20 humanoid + 3-joint ponytail bones
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSkeleton((s) => !s)}
                        className={`min-h-[34px] rounded-full px-3.5 text-xs font-medium transition-colors ${
                          showSkeleton
                            ? 'bg-[#D81B73] text-white'
                            : 'bg-white text-[#6E5B6B] shadow-sm'
                        }`}
                      >
                        {showSkeleton ? 'Shown' : 'Hidden'}
                      </button>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#2E232D]">
                        Separated Named Mesh Groups
                      </p>
                      {MESH_LABELS.map((item) => {
                        const visible = meshVisibility[item.key];
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handleToggleMesh(item.key)}
                            className="w-full flex items-center justify-between rounded-2xl bg-[#FFF8FB] border border-[#F2D8E4] px-3.5 py-2.5 text-left hover:bg-[#FCE4EE]/50 transition-colors"
                          >
                            <span className="inline-flex items-center gap-2 text-xs font-medium text-[#2E232D]">
                              <Box className="h-3.5 w-3.5 text-[#D81B73]" />
                              {item.label}
                            </span>
                            <span
                              className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${
                                visible
                                  ? 'bg-[#FCE4EE] text-[#8C0E75]'
                                  : 'bg-white text-[#927D8E]'
                              }`}
                            >
                              {visible ? 'Visible' : 'Hidden'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB: UPLOADED REFERENCES & SPECS */}
                {panelTab === 'refs' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-[#FFF4F8] p-2 border border-[#F2D8E4]">
                        <img
                          src="/assets/aistudio/image_683039d6.png"
                          alt="Full body outfit reference"
                          className="w-full h-36 object-contain rounded-xl bg-white"
                        />
                        <p className="mt-1.5 text-[10px] font-medium text-[#6E5B6B] text-center">
                          Full-Body Outfit Ref
                        </p>
                      </div>
                      <div className="rounded-2xl bg-[#FFF4F8] p-2 border border-[#F2D8E4]">
                        <img
                          src="/assets/aistudio/image_46909a6e.png"
                          alt="Close-up face and hairstyle reference"
                          className="w-full h-36 object-cover rounded-xl bg-white"
                        />
                        <p className="mt-1.5 text-[10px] font-medium text-[#6E5B6B] text-center">
                          Face & Ponytail Ref
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#FFF8FB] border border-[#F2D8E4] p-3.5 text-xs text-[#6E5B6B] space-y-1">
                      <p>
                        <strong className="text-[#2E232D]">Height:</strong> ~165 cm (1.65 units, grounded at y=0)
                      </p>
                      <p>
                        <strong className="text-[#2E232D]">Outfit:</strong> Baby-pink sports bra (#FF9EC2) + white trim, pink high-waisted leggings (#FF91B8) + white side stripe, white sneakers
                      </p>
                      <p>
                        <strong className="text-[#2E232D]">Hair Rig:</strong> Dark brown crown, layered front bangs, pink scrunchie, 3-joint ponytail
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Export Deliverables Footer */}
              <div className="space-y-2.5 pt-4 border-t border-[#F2D8E4]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void handleExport('all')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#D81B73] px-4 py-2 text-xs font-medium text-white hover:bg-[#B91562] disabled:opacity-60 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>{exporting ? 'Exporting...' : 'Export Rigged GLB'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void handleExport('single')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#FCE4EE] px-4 py-2 text-xs font-medium text-[#8C0E75] hover:bg-[#F8BBD0] disabled:opacity-60 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>Export Clip GLB</span>
                  </button>
                </div>
                <p className="text-[10px] leading-relaxed text-[#927D8E]">
                  Direct browser export creates a binary <strong>.glb</strong> in Neutral A-Pose with separated meshes and animation clips. For <strong>.fbx</strong>, open the .glb in Blender (<em>File → Import → glTF 2.0</em>) and choose <em>File → Export → FBX</em>.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
