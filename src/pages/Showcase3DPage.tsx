import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  RotateCw,
  SlidersHorizontal,
} from 'lucide-react';
import { StudioSceneManager, CameraPreset } from '../three/StudioSceneManager';
import type { FinishPreset } from '../three/architecturalSculpture';

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'hero', label: 'Hero 3/4' },
  { id: 'top', label: 'Top Plan' },
  { id: 'detail', label: 'Prism Core' },
];

const FINISH_PRESETS: Array<{
  id: FinishPreset;
  label: string;
  swatch: string;
}> = [
  { id: 'cobalt', label: 'Obsidian Cobalt', swatch: '#4263EB' },
  { id: 'brass', label: 'Architectural Brass', swatch: '#d97706' },
  { id: 'titanium', label: 'Frosted Titanium', swatch: '#38bdf8' },
];

export function Showcase3DPage() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<StudioSceneManager | null>(null);

  const [controlsOpen, setControlsOpen] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPreset>('hero');
  const [activeFinish, setActiveFinish] = useState<FinishPreset>('cobalt');
  const [explode, setExplode] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [snapshotStatus, setSnapshotStatus] = useState('');

  useEffect(() => {
    document.title = 'Kinetic Growth Pavilion — 3D Showcase | NEEVEX';
    if (!mountRef.current) return;

    const manager = new StudioSceneManager(mountRef.current);
    managerRef.current = manager;

    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (event.key === 'h' || event.key === 'H') {
        setControlsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handlePresetChange = (preset: CameraPreset) => {
    setActivePreset(preset);
    managerRef.current?.setCameraPreset(preset);
  };

  const handleFinishChange = (finish: FinishPreset) => {
    setActiveFinish(finish);
    managerRef.current?.setFinish(finish);
  };

  const handleExplodeChange = (value: number) => {
    setExplode(value);
    managerRef.current?.setExplode(value);
  };

  const handleAutoRotateToggle = () => {
    const next = !autoRotate;
    setAutoRotate(next);
    managerRef.current?.setAutoRotate(next);
  };

  const handleSnapshot = () => {
    if (!managerRef.current) return;
    const dataUrl = managerRef.current.captureSnapshotDataUrl();
    const anchor = document.createElement('a');
    anchor.href = dataUrl;
    anchor.download = `neevex-pavilion-${activeFinish}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setSnapshotStatus('PNG saved');
    window.setTimeout(() => setSnapshotStatus(''), 2000);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0c1222] text-white select-none">
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal top-left back navigation & scene identifier */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between gap-4 z-20">
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-[#10172A]/95 border border-slate-700/80 px-3.5 py-2 shadow-lg">
          <Link
            to="/labs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Labs
          </Link>
          <span className="h-4 w-px bg-slate-700" aria-hidden="true" />
          <div>
            <h1 className="font-display text-sm font-bold text-white leading-tight">
              Kinetic Growth Pavilion
            </h1>
            <p className="text-[11px] text-slate-400">
              Drag to orbit · Scroll to zoom · Press H to toggle controls
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setControlsOpen((prev) => !prev)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-[#10172A]/95 border border-slate-700/80 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white transition-colors shadow-lg"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#748ffc]" />
          {controlsOpen ? 'Hide Controls' : 'Show Controls'}
          {controlsOpen ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Single compact collapsible bottom dock */}
      {controlsOpen && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(94vw,860px)] rounded-xl bg-[#10172A]/95 border border-slate-700/90 px-4 py-3.5 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Camera Presets */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                View
              </span>
              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetChange(preset.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    activePreset === preset.id
                      ? 'bg-[#4263EB] text-white'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Material Swatches */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                Finish
              </span>
              {FINISH_PRESETS.map((finish) => (
                <button
                  key={finish.id}
                  type="button"
                  onClick={() => handleFinishChange(finish.id)}
                  title={finish.label}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors border ${
                    activeFinish === finish.id
                      ? 'border-white bg-slate-800 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: finish.swatch }}
                  />
                  <span className="hidden sm:inline">{finish.label.split(' ')[1]}</span>
                </button>
              ))}
            </div>

            {/* Explode Kinematics Slider */}
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Explode
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => handleExplodeChange(Number(e.target.value))}
                className="w-24 accent-[#4263EB] cursor-pointer"
              />
              <span className="w-8 text-right font-mono text-[11px] text-slate-300">
                {Math.round(explode * 100)}%
              </span>
            </label>

            {/* Orbit & Snapshot Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAutoRotateToggle}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  autoRotate
                    ? 'bg-[#805AD5] text-white'
                    : 'bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                Orbit
              </button>

              <button
                type="button"
                onClick={handleSnapshot}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-sky-400" />
                {snapshotStatus || 'Snapshot'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
