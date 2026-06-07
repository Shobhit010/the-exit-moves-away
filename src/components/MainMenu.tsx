/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { LevelConfig, EscapePattern } from '../types';
import { 
  Zap, 
  Settings2, 
  HelpCircle, 
  Maximize2, 
  Sliders, 
  Activity, 
  Skull,
  Gamepad2,
  GitBranch,
  Volume2,
  VolumeX,
  Play
} from 'lucide-react';
import { SoundEngine } from '../audio';

interface MainMenuProps {
  levels: LevelConfig[];
  onSelectLevel: (lvl: LevelConfig) => void;
  onStartOnboarding: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export default function MainMenu({
  levels,
  onSelectLevel,
  onStartOnboarding,
  isMuted,
  onToggleMute
}: MainMenuProps) {
  
  const [activeTab, setActiveTab] = useState<'levels' | 'sandbox' | 'philosophy'>('levels');
  
  // Custom Sandbox Config State
  const [sandboxGridSize, setSandboxGridSize] = useState<number>(12);
  const [sandboxPattern, setSandboxPattern] = useState<EscapePattern>(EscapePattern.PREDICTIVE);
  const [sandboxRadius, setSandboxRadius] = useState<number>(3);
  const [sandboxObstacles, setSandboxObstacles] = useState<number>(10);
  const [sandboxDecoys, setSandboxDecoys] = useState<number>(1);

  // Group levels by Phase
  const phases = useMemo(() => {
    const groups: { [key: number]: { title: string; levels: LevelConfig[] } } = {};
    levels.forEach(lvl => {
      if (!groups[lvl.phase]) {
        groups[lvl.phase] = { title: lvl.phaseTitle, levels: [] };
      }
      groups[lvl.phase].levels.push(lvl);
    });
    return Object.entries(groups).map(([phase, data]) => ({
      phaseNumber: Number(phase),
      title: data.title,
      levels: data.levels
    }));
  }, [levels]);

  // Handle custom sandbox level build
  const triggerSandboxRun = () => {
    SoundEngine.playVictory();
    const sandboxConfig: LevelConfig = {
      id: 999, // identifier for sandbox
      name: `Core Sandbox Unit`,
      phase: 6,
      phaseTitle: "Neural Sandbox Module",
      gridSize: sandboxGridSize,
      exitEscapePattern: sandboxPattern,
      detectionRadius: sandboxRadius,
      speedMultiplier: 1.2,
      exitResponseRate: 0.9,
      decoyCount: sandboxDecoys,
      isPredictive: sandboxPattern === EscapePattern.PREDICTIVE || sandboxPattern === EscapePattern.MIND_READER,
      trapCooldown: 5,
      description: `Custom neural entity operating on an adaptive grid with user configured parameters.`
    };
    onSelectLevel(sandboxConfig);
  };

  const currentLevelLabel = (pat: EscapePattern) => {
    switch (pat) {
      case EscapePattern.NEAREST_SAFE: return 'Evasive Run';
      case EscapePattern.FURTHEST_VISIBLE: return 'Max Gap Teleport';
      case EscapePattern.OPPOSITE_SIDE: return 'Quadrant Reflection';
      case EscapePattern.SPIRAL: return 'Spiral Retreat';
      case EscapePattern.TELEPORT: return 'Quantum Leap';
      case EscapePattern.SLIDING: return 'Glide Sweep';
      case EscapePattern.PREDICTIVE: return 'Extrapolation';
      case EscapePattern.MIND_READER: return 'Mind Reader AI';
      case EscapePattern.PANIC: return 'Choatic Escape';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-8 py-5 px-4 items-center justify-center animate-fade-in" id="main-menu-root">
      
      {/* 1. VISUALLY SPLENDID FLOATING DECO HEADER */}
      <div className="text-center flex flex-col items-center select-none" id="hero-display-typography">
        
        {/* Subtle decorative futuristic tagline */}
        <div className="flex items-center gap-1.5 px-3 py-1 bg-[#050505] border border-[#ff0055] text-[10px] tracking-[0.2em] font-mono text-[#ff0055] font-black rounded-none uppercase mb-4 shadow-xl">
          <span className="w-1.5 h-1.5 bg-[#ff0055] animate-ping" />
          SYSTEM STATE: ADAPTIVE AI ACTIVE
        </div>

        {/* Breathtaking High-Contrast Typography Title */}
        <h1 className="text-5xl md:text-7xl font-black text-white leading-[0.9] text-center tracking-[-2px] md:tracking-[-3px] uppercase mt-2 relative">
          The Exit<br />
          Moves Away<br />
          <span className="text-[#00f2ff]">From You</span>
        </h1>

        <p className="text-[#888888] max-w-md text-xs md:text-sm font-mono mt-4 leading-relaxed uppercase">
          A psychological chess game against a non-stationary goal. Standard expectations are broken: the closer you approach, the more the core retreats.
        </p>

        {/* Quick Backing Track controller */}
        <button
          onClick={() => {
            SoundEngine.playClick();
            onToggleMute();
          }}
          className="mt-6 flex items-center gap-2 px-3 py-1.5 bg-[#050505] border border-[#444444] hover:border-white text-[#888888] hover:text-white text-xs font-mono uppercase rounded-none transition-colors cursor-pointer"
        >
          {isMuted ? <VolumeX size={13} className="text-[#ff0055]" /> : <Volume2 size={13} className="text-[#00f2ff]" />}
          <span>{isMuted ? "Synth Offline" : "Ambient Synth Calibrated"}</span>
        </button>
      </div>

      {/* 2. THREE-TAB NAV CONTROLLER (Brutalist stark block tabs) */}
      <div className="w-full bg-[#050505] p-1.5 border border-[#444444] rounded-none flex max-w-lg shadow-2xl">
        <button
          onClick={() => { SoundEngine.playClick(); setActiveTab('levels'); }}
          className={`flex-1 py-2 text-center rounded-none text-xs font-mono uppercase tracking-widest transition-all duration-200 cursor-pointer ${
            activeTab === 'levels' 
              ? 'bg-white text-black font-black' 
              : 'text-[#888888] hover:text-white'
          }`}
        >
          Sectors
        </button>
        <button
          onClick={() => { SoundEngine.playClick(); setActiveTab('sandbox'); }}
          className={`flex-1 py-2 text-center rounded-none text-xs font-mono uppercase tracking-widest transition-all duration-200 cursor-pointer ${
            activeTab === 'sandbox' 
              ? 'bg-white text-black font-black' 
              : 'text-[#888888] hover:text-white'
          }`}
        >
          Sandbox
        </button>
        <button
          onClick={() => { SoundEngine.playClick(); setActiveTab('philosophy'); }}
          className={`flex-1 py-2 text-center rounded-none text-xs font-mono uppercase tracking-widest transition-all duration-200 cursor-pointer ${
            activeTab === 'philosophy' 
              ? 'bg-white text-black font-black' 
              : 'text-[#888888] hover:text-white'
          }`}
        >
          Philosophy
        </button>
      </div>

      {/* 3. CONDITIONAL TABS DISPLAY */}
      <div className="w-full max-w-3xl" id="tab-content-render-frame">
        
        {/* TAB 1: STORY LEVELS GRID */}
        {activeTab === 'levels' && (
          <div className="flex flex-col gap-6 animate-fade-in">
            {/* Quick Tutorial Onboarding Trigger Card */}
            <div className="relative overflow-hidden p-6 rounded-none border border-[#00f2ff]/60 bg-black shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-[9px] font-mono font-bold px-2 py-0.5 bg-[#00f2ff]/10 border border-[#00f2ff] text-[#00f2ff] uppercase tracking-widest">
                  RECOMMENDED SYSTEM START
                </span>
                <h3 className="text-base font-black text-white mt-3 uppercase tracking-wide">First Experience (Onboarding Unit)</h3>
                <p className="text-xs text-[#888888] font-mono mt-1 max-w-md leading-relaxed uppercase">
                  Start with a 10-second calibration. The exit starts stationary, then slowly adapts. Learn predictions and momentum tracking.
                </p>
              </div>
              <button
                onClick={() => {
                  SoundEngine.playVictory();
                  onStartOnboarding();
                }}
                className="w-full sm:w-auto px-6 py-3 bg-[#00f2ff] border border-[#00f2ff] text-black font-black text-xs font-mono uppercase hover:bg-white hover:text-black transition-all text-center cursor-pointer flex items-center justify-center gap-1.5 rounded-none"
              >
                <Play size={13} fill="black" />
                Initialize
              </button>
            </div>

            {/* Structured Level Sectors list */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {phases.map(ph => (
                <div key={ph.phaseNumber} className="flex flex-col gap-2 p-4 rounded-none bg-black border border-[#444444] shadow-xl">
                  <div className="flex items-center gap-1.5 border-b border-[#444444] pb-2 mb-2">
                    <span className="w-2 h-2 bg-[#00f2ff]" />
                    <span className="text-[10px] font-mono text-[#888888] font-black uppercase tracking-widest">
                      PHASE 0{ph.phaseNumber}:
                    </span>
                    <span className="text-xs font-bold text-white uppercase tracking-wider">{ph.title}</span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {ph.levels.map(lvl => (
                      <button
                        key={lvl.id}
                        onClick={() => {
                          SoundEngine.playClick();
                          onSelectLevel(lvl);
                        }}
                        className="group flex items-center justify-between p-2.5 rounded-none bg-[#050505] border border-[#1d1d1d] hover:border-white text-left transition-all cursor-pointer"
                      >
                        <div className="truncate max-w-[200px]">
                          <div className="text-xs font-bold text-white group-hover:text-[#00f2ff] transition-colors uppercase tracking-wider">
                            {lvl.name}
                          </div>
                          <div className="text-[10px] text-[#888888] font-mono truncate uppercase mt-0.5">{lvl.description}</div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-none bg-[#1d1d1d] text-[9px] font-mono text-[#888888] border border-[#444444] uppercase">
                            {currentLevelLabel(lvl.exitEscapePattern)}
                          </span>
                          <span className="text-[#444444] group-hover:text-white group-hover:translate-x-1 transition-all text-xs font-mono">
                            →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: NEURAL SANDBOX SECTOR */}
        {activeTab === 'sandbox' && (
          <div className="p-6 rounded-none bg-black border border-[#444444] shadow-2xl flex flex-col gap-6 animate-fade-in" id="interactive-sandbox-pane">
            <div className="border-b border-[#444444] pb-3">
              <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Sliders size={16} className="text-[#00f2ff]" />
                Neural Environment Sandbox
              </h3>
              <p className="text-xs text-[#888888] font-mono mt-1 uppercase">
                Configure your own parameters to test dynamic pathfinding algorithms, layout sizes, scale limits, and active decoy nodes.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Left Sandbox Column */}
              <div className="flex flex-col gap-4">
                {/* Sliders 1: Grid Size */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-mono uppercase text-[#888888]">
                    <span>Dimension Nodes List (Grid Size)</span>
                    <span className="text-[#00f2ff] font-bold">{sandboxGridSize}x{sandboxGridSize}</span>
                  </div>
                  <input 
                    type="range" 
                    min={8} 
                    max={16} 
                    step={1} 
                    value={sandboxGridSize}
                    onChange={(e) => setSandboxGridSize(Number(e.target.value))}
                    className="w-full h-1 bg-[#1d1d1d] accent-white cursor-pointer mt-1"
                  />
                  <span className="text-[9px] text-[#484848] font-mono uppercase mt-0.5">Higher values require more tactical movement blocks and patience.</span>
                </div>

                {/* Slider 2: Detection Radius */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-mono uppercase text-[#888888]">
                    <span>Proximity Range (Detection Radius)</span>
                    <span className="text-[#00f2ff] font-bold">{sandboxRadius} cells</span>
                  </div>
                  <input 
                    type="range" 
                    min={1} 
                    max={6} 
                    step={1} 
                    value={sandboxRadius}
                    onChange={(e) => setSandboxRadius(Number(e.target.value))}
                    className="w-full h-1 bg-[#1d1d1d] accent-white cursor-pointer mt-1"
                  />
                  <span className="text-[9px] text-[#484848] font-mono uppercase mt-0.5">Trigger threshold at which exit starts avoiding your coordinate.</span>
                </div>

                {/* Slider 3: Obstacle Count */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-mono uppercase text-[#888888]">
                    <span>Cybernetic Wall Blocks (Barricades)</span>
                    <span className="text-[#00f2ff] font-bold">{sandboxObstacles} nodes</span>
                  </div>
                  <input 
                    type="range" 
                    min={0} 
                    max={25} 
                    step={2} 
                    value={sandboxObstacles}
                    onChange={(e) => setSandboxObstacles(Number(e.target.value))}
                    className="w-full h-1 bg-[#1d1d1d] accent-white cursor-pointer mt-1"
                  />
                  <span className="text-[9px] text-[#484848] font-mono uppercase mt-0.5">Blocks both player movement and exit escape route candidates.</span>
                </div>
              </div>

              {/* Right Sandbox Column */}
              <div className="flex flex-col gap-4">
                {/* Select 1: Escape Pattern */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-mono text-[#888888] mb-1 uppercase">Exit Neural Relocation Pattern</label>
                  <select
                    value={sandboxPattern}
                    onChange={(e) => setSandboxPattern(e.target.value as EscapePattern)}
                    className="w-full p-2.5 rounded-none bg-black text-xs font-mono border border-[#444444] text-white focus:outline-none focus:border-white uppercase"
                  >
                    <option value={EscapePattern.NEAREST_SAFE}>Nearest Safe Cell (Defensive)</option>
                    <option value={EscapePattern.FURTHEST_VISIBLE}>Furthest Visible Cell (Speed Run)</option>
                    <option value={EscapePattern.OPPOSITE_SIDE}>Quadrant Mirror Reflection</option>
                    <option value={EscapePattern.SPIRAL}>Spiral Retreat (Circulatory)</option>
                    <option value={EscapePattern.TELEPORT}>Quantum Void Teleportation</option>
                    <option value={EscapePattern.SLIDING}>Border Gliding Sweep</option>
                    <option value={EscapePattern.PREDICTIVE}>Predictive Inertial Extrapolation</option>
                    <option value={EscapePattern.MIND_READER}>Mind Reader (Ultimate AI)</option>
                    <option value={EscapePattern.PANIC}>Chaotic Acceleration</option>
                  </select>
                </div>

                {/* Select 2: Holographic Decoys */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-mono uppercase text-[#888888]">
                    <span>Mirror Decoys (Holographic Baits)</span>
                    <span className="text-[#00f2ff] font-bold">{sandboxDecoys} decoy</span>
                  </div>
                  <input 
                    type="range" 
                    min={0} 
                    max={4} 
                    step={1} 
                    value={sandboxDecoys}
                    onChange={(e) => setSandboxDecoys(Number(e.target.value))}
                    className="w-full h-1 bg-[#1d1d1d] accent-white cursor-pointer mt-1"
                  />
                  <span className="text-[9px] text-[#484848] font-mono uppercase mt-0.5">Decoy portals that fake core feedback, distracting coordination.</span>
                </div>

                <div className="h-[1px] w-full bg-[#444444] my-1" />

                <button
                  onClick={triggerSandboxRun}
                  className="w-full py-3 bg-[#ff0055] border border-[#ff0055] text-white font-black text-xs font-mono uppercase rounded-none transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 hover:bg-white hover:text-black hover:border-white shadow-lg"
                >
                  <Activity size={13} className="animate-pulse" />
                  Synergize Sandbox Matrix
                </button>
              </div>

            </div>
          </div>
        )}

        {/* TAB 3: DESIGN LORE PHILOSOPHY */}
        {activeTab === 'philosophy' && (
          <div className="p-6 rounded-none bg-black border border-[#444444] shadow-2xl flex flex-col gap-5 text-left animate-fade-in" id="gameplay-philosophy-pane">
            <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
              <HelpCircle size={15} className="text-[#00f2ff]" />
              The Goal Doesn't Want To Be Found (Philosophy)
            </h3>

            <div className="text-xs text-[#888888] font-mono leading-relaxed uppercase flex flex-col gap-4">
              <p>
                In standard computer systems and video games, we are habituated to a simple, comforting expectation: <strong className="text-white font-black">the goal is a fixed anchor</strong>. It represents a steady coordinate in a map, patiently waiting to be cataloged.
              </p>

              <blockquote className="border-l-2 border-[#00f2ff] pl-3 italic text-xs text-white">
                "What happens to the human psyche when the finish line gains agency?"
              </blockquote>

              <p>
                This experience breaks the fundamental contract of game navigation. As your coordinates draw closer, the system registers your traction vector, models your velocity path, and relocates to avoid proximity overlap. It does not behave randomly—it optimizes safety coordinates step-by-step.
              </p>

              <div>
                <strong className="text-[#00f2ff]">🧩 Strategic Conquest Map:</strong>
                <ul className="list-disc list-inside mt-2 flex flex-col gap-1.5 pl-1">
                  <li><strong>Velocity Maps:</strong> Do not just move towards the exit coordinate. Plan pathfinders to block vectors against environmental walls.</li>
                  <li><strong>Momentum Dash:</strong> Conserve warp dash speed to jump unexpected distances before the exit AI evaluates safe buffers.</li>
                  <li><strong>Inhibitor Fields:</strong> Release gravity trap zones to immobilize coordinates, turning a dynamic pursuit into a tactical capture.</li>
                </ul>
              </div>

              <div className="pt-3 border-t border-[#444444] text-center text-[#484848] text-[9px] uppercase tracking-wider">
                Injected with Neural Pursuit Psychology • Inspired by minimalist Monument Valley UI & Portal systems.
              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
