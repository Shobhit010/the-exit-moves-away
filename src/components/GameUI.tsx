/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  LevelConfig, 
  GameMetrics, 
  ControlPreset, 
  EscapePattern 
} from '../types';
import { 
  Activity, 
  Zap, 
  ShieldAlert, 
  RefreshCw, 
  Footprints, 
  Timer, 
  Skull, 
  Compass, 
  Eye, 
  Accessibility, 
  VolumeX, 
  Volume2, 
  HelpCircle,
  EyeOff,
  Gauge
} from 'lucide-react';
import { SoundEngine } from '../audio';

interface GameUIProps {
  level: LevelConfig;
  metrics: GameMetrics;
  distance: number;
  activePattern: EscapePattern;
  aiPanicIndex: number; // 0 to 100 based on proximity & escape attempts
  controlPreset: ControlPreset;
  onUpdatePreset: (p: Partial<ControlPreset>) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  dashCooldown: number; // 0 to 1 ratio
  trapCooldown: number; // 0 to 1 ratio
  onTriggerDash: () => void;
  onTriggerTrap: () => void;
  onRestartLevel: () => void;
  onBackToMenu: () => void;
  playerPos: Position;
  exitPos: Position;
}

interface Position {
  x: number;
  y: number;
}

export default function GameUI({
  level,
  metrics,
  distance,
  activePattern,
  aiPanicIndex,
  controlPreset,
  onUpdatePreset,
  isMuted,
  onToggleMute,
  dashCooldown,
  trapCooldown,
  onTriggerDash,
  onTriggerTrap,
  onRestartLevel,
  onBackToMenu,
  playerPos,
  exitPos
}: GameUIProps) {

  // Dynamic status color mappings based on proximity distance
  const distanceColor = () => {
    if (distance <= 1.5) return 'text-rose-500 animate-pulse';
    if (distance <= 3.0) return 'text-amber-500';
    return 'text-cyan-400';
  };

  // Human descriptive text for current active relocation mechanism
  const getPatternTitle = (pat: EscapePattern) => {
    switch (pat) {
      case EscapePattern.NEAREST_SAFE: return 'Dynamic Radial Safespace';
      case EscapePattern.FURTHEST_VISIBLE: return 'Maximal Visibility Jump';
      case EscapePattern.OPPOSITE_SIDE: return 'Quadrant Reflection Vector';
      case EscapePattern.SPIRAL: return 'Curved Spiral Deceleration';
      case EscapePattern.TELEPORT: return 'Quantum Void Teleportation';
      case EscapePattern.SLIDING: return 'Proximity Border Glide';
      case EscapePattern.PREDICTIVE: return 'Linear Kinetic Extrapolation';
      case EscapePattern.MIND_READER: return 'Quantum Path Intersection';
      case EscapePattern.PANIC: return 'Rapid Chaotic Acceleration';
      default: return 'Dynamic Relocation AI';
    }
  };

  // Real-time calculation of visual proximity percentage
  const proximityProgress = Math.max(0, Math.min(100, 100 - (distance / (level.gridSize * 0.7)) * 100));

  // Psychological frustration index calculations
  const calculateFrustrationScale = () => {
    const baseline = metrics.relocationCount * 8 + (metrics.stepsTaken > level.gridSize ? (metrics.stepsTaken - level.gridSize) * 3 : 0);
    return Math.min(100, Math.round(baseline));
  };

  const frustration = calculateFrustrationScale();

  const getFrustrationMood = (score: number) => {
    if (score >= 80) return { label: 'Rage Mode 🔥', color: 'text-rose-500 border-rose-500/20 bg-rose-500/5' };
    if (score >= 50) return { label: 'Heavy Frustration 😰', color: 'text-amber-500 border-amber-500/20 bg-amber-500/5' };
    if (score >= 25) return { label: 'Suspicious Tension 🤔', color: 'text-purple-400 border-purple-500/20 bg-purple-500/5' };
    return { label: 'Confident Focus 🧘‍♂️', color: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5' };
  };

  const currentMood = getFrustrationMood(frustration);

  return (
    <div className="w-full flex flex-col gap-5 select-none" id="dashboard-ui-container">
      
      {/* 1. UPPER UTILITY TOOLBAR (Mute, Accessibility, Modes) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#050505] border border-[#444444] p-3 rounded-none shadow-2xl">
        <div className="flex items-center gap-2">
          <button 
            onClick={onBackToMenu}
            className="px-3 py-1.5 rounded-none border border-[#444444] hover:bg-white hover:text-[#050505] hover:border-white text-xs text-white font-mono uppercase bg-transparent transition-all duration-300 cursor-pointer"
          >
            ← LEAVE
          </button>
          <div className="h-5 w-[1px] bg-[#444444]" />
          <span className="text-[10px] font-mono text-[#888888] tracking-widest uppercase">PHASE 0{level.phase}:</span>
          <span className="text-xs font-bold text-white tracking-widest uppercase">{level.phaseTitle}</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Mute Synthesizer Options */}
          <button
            onClick={() => {
              SoundEngine.playClick();
              onToggleMute();
            }}
            title={isMuted ? "Enable Interactive Audio" : "Mute Sound Synthesis"}
            className="p-1.5 rounded-none border border-[#444444] hover:bg-white hover:text-black bg-[#050505] text-white transition-all duration-300 cursor-pointer"
          >
            {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>

          {/* Accessibility Settings Palette */}
          <button
            onClick={() => {
              SoundEngine.playClick();
              const schemes: ('DEFAULT' | 'HIGH_CONTRAST' | 'COLOR_BLIND')[] = ['DEFAULT', 'HIGH_CONTRAST', 'COLOR_BLIND'];
              const currentIdx = schemes.indexOf(controlPreset.accessibilityMode);
              const nextIdx = (currentIdx + 1) % schemes.length;
              onUpdatePreset({ accessibilityMode: schemes[nextIdx] });
            }}
            title="Cycling Color Accessibility Modes"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-none border border-[#444444] hover:border-white hover:bg-white hover:text-black bg-[#050505] text-xs text-white font-mono uppercase transition-all duration-300 cursor-pointer"
          >
            <Accessibility size={13} />
            <span className="capitalize text-[10px] hidden sm:inline">
              {controlPreset.accessibilityMode}
            </span>
          </button>

          {/* Reduced Motion Toggle */}
          <button
            onClick={() => {
              SoundEngine.playClick();
              onUpdatePreset({ reducedMotion: !controlPreset.reducedMotion });
            }}
            title="Toggle CSS motion scaling effects"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-none border border-[#444444] bg-[#050505] text-xs text-white hover:bg-[#444444] font-mono uppercase transition-all duration-300 cursor-pointer"
          >
            {controlPreset.reducedMotion ? <EyeOff size={13} /> : <Eye size={13} />}
            <span className="text-[10px] hidden sm:inline">{controlPreset.reducedMotion ? 'MOTION OFF' : 'MOTION ON'}</span>
          </button>
        </div>
      </div>

      {/* 2. THREE-PANEL CORE HEADS-UP METRIC BOARD (Grid layout) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="heads-up-metrics-grid">
        
        {/* PANEL A: ADAPTIVE EXIT TELEMETRY */}
        <div className="flex flex-col justify-between p-4 rounded-none bg-[#050505] border border-[#444444] shadow-2xl transition-all hover:border-[#00f2ff]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-mono text-[#888888] tracking-widest flex items-center gap-1.5 uppercase">
              <Skull size={11} className="text-[#ff0055]" />
              EXIT SENSOR TELEMETRY
            </span>
            <span className="px-2 py-0.5 rounded-none text-[8px] font-mono bg-[#ff0055] text-white animate-pulse">
              LIVE
            </span>
          </div>

          <div className="my-1.5">
            <div className="text-[10px] text-[#888888] font-mono uppercase mb-1">Grid Coordinates</div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-mono font-bold text-white tracking-widest">
                [{exitPos.x}, {exitPos.y}]
              </span>
              <span className="text-[10px] text-[#888888] font-mono">
                P: [{playerPos.x},{playerPos.y}]
              </span>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-[#444444]">
            <div className="text-[9px] text-[#484848] font-mono uppercase mb-1 flex items-center gap-1">
              <Compass size={10} /> VECTOR SCHEME
            </div>
            <div className="text-xs font-black text-[#00f2ff] font-mono uppercase truncate">
              {getPatternTitle(activePattern)}
            </div>
          </div>
        </div>

        {/* PANEL B: PROXIMITY WARPGAP (THE DISTANCE BAR) */}
        <div className="flex flex-col justify-between p-4 rounded-none bg-[#050505] border border-[#444444] shadow-2xl transition-all hover:border-[#00f2ff]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-mono text-[#888888] tracking-widest flex items-center gap-1.5 uppercase">
              <Activity size={11} className="text-[#00f2ff]" />
              SPATIAL WARP GAP
            </span>
            <span className="text-[9px] font-mono text-[#888888] uppercase">
              RAD: {level.detectionRadius}
            </span>
          </div>

          <div className="my-1.5">
            <div className="text-[10px] text-[#888888] font-mono uppercase mb-1">Relative Distance</div>
            <div className="flex items-baseline gap-1">
              <span className={`text-3xl font-mono font-black tracking-tighter ${distance <= 1.5 ? 'text-[#ff0055] animate-pulse' : 'text-[#00f2ff]'}`}>
                {distance.toFixed(2)}
              </span>
              <span className="text-[10px] text-[#888888] font-mono uppercase">meters</span>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-[#444444]">
            {/* Visual dynamic warp progress bar */}
            <div className="w-full h-2 bg-[#1d1d1d] rounded-none overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-[#00f2ff] to-[#ff0055] transition-all duration-300"
                style={{ width: `${proximityProgress}%` }}
              />
            </div>
            <div className="flex justify-between text-[8px] font-mono text-[#888888] mt-1">
              <span>GAP NORMAL</span>
              <span>100% BREACHED</span>
            </div>
          </div>
        </div>

        {/* PANEL C: DIALECTIC BEHAVIOR (PANIC & MOOD METERS) */}
        <div className="flex flex-col justify-between p-4 rounded-none bg-[#050505] border border-[#444444] shadow-2xl transition-all hover:border-[#ff0055]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-mono text-[#888888] tracking-widest flex items-center gap-1.5 uppercase">
              <Gauge size={11} className="text-[#ff0055]" />
              AI DETECTION MOOD
            </span>
            <span className="text-[8px] font-mono bg-[#1d1d1d] text-[#888888] px-1.5 py-0.5 rounded-none">
              AWARE
            </span>
          </div>

          <div className="my-1">
            <div className="text-[10px] text-[#888888] font-mono uppercase mb-1">Exit Panic Index</div>
            <div className="flex items-center justify-between gap-2.5">
              <div className="text-xl font-mono font-black text-[#ff0055]">
                {Math.round(aiPanicIndex)}%
              </div>
              <div className="flex-1 max-w-[110px] h-3 bg-[#1d1d1d] rounded-none overflow-hidden p-0.5">
                <div 
                  className="h-full bg-[#ff0055] transition-all duration-300"
                  style={{ width: `${aiPanicIndex}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-2 pt-1 border-t border-[#444444] flex items-center justify-between">
            <span className="text-[9px] text-[#888888] font-mono uppercase">Pursuit Mood:</span>
            <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-none border border-current uppercase tracking-wider ${distance <= 2 ? 'text-[#ff0055] bg-[#ff0055]/10 animate-pulse' : 'text-white'}`}>
              {frustration >= 75 ? '🔥 PANIC_ESCAPE' : frustration >= 50 ? '⚠️ DETECTED' : '🧘 LOCKSTATE'}
            </span>
          </div>
        </div>

      </div>

      {/* 3. LOWER DOUBLE COLUMNS - ACTIVE TACTICAL ACTIONS & SYSTEM CHRONO STATS */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        
        {/* ACTION CARDS (3 COLS) */}
        <div className="lg:col-span-3 flex flex-col p-4 bg-[#050505] border border-[#444444] rounded-none shadow-2xl">
          <h4 className="text-xs font-mono text-[#888888] tracking-widest mb-4 uppercase flex items-center gap-1.5">
            <Zap size={12} className="text-[#00f2ff]" />
            TACTICAL ACTION MODIFIERS
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            
            {/* ABILITY 1: KINETIC MOMENTUM DASH */}
            <button
               onClick={onTriggerDash}
               disabled={dashCooldown > 0}
               className={`relative flex flex-col justify-between p-4 rounded-none border text-left transition-all duration-300 overflow-hidden ${
                 dashCooldown > 0 
                   ? 'bg-[#050505] border-[#1d1d1d] cursor-not-allowed opacity-40'
                   : 'bg-black border-[#444444] hover:border-[#00f2ff] group cursor-pointer'
               }`}
            >
              <div className="flex justify-between items-start w-full">
                <span className="p-1 px-1.5 rounded-none bg-[#050505] text-[9px] font-mono text-[#00f2ff] font-semibold border border-[#00f2ff]/30 uppercase tracking-widest">
                  WARP DASH
                </span>
                <span className="text-[#888888] font-mono text-[9px] uppercase tracking-wider">{dashCooldown > 0 ? 'CHARGING' : 'READY'}</span>
              </div>

              <div className="my-3">
                <div className="font-extrabold text-white text-sm uppercase tracking-wide group-hover:text-[#00f2ff] transition-colors">
                  Spatial Warp Dash
                </div>
                <div className="text-[10px] text-[#888888] font-mono leading-relaxed mt-1 uppercase">
                  Double your move capacity for 1 action to outpace predicative relocation algorithms.
                </div>
              </div>

              {/* Progress Cooldown bar */}
              <div className="w-full h-1 bg-[#1d1d1d] mt-1.5 overflow-hidden">
                <div 
                  className="h-full bg-[#00f2ff] transition-all duration-500" 
                  style={{ width: `${(1 - dashCooldown) * 100}%` }}
                />
              </div>
            </button>

            {/* ABILITY 2: GRAVITY IMPULSE TRAP */}
            <button
              onClick={onTriggerTrap}
              disabled={trapCooldown > 0}
              className={`relative flex flex-col justify-between p-4 rounded-none border text-left transition-all duration-300 overflow-hidden ${
                trapCooldown > 0 
                  ? 'bg-[#050505] border-[#1d1d1d] cursor-not-allowed opacity-40'
                  : 'bg-black border-[#444444] hover:border-white group cursor-pointer'
              }`}
            >
              <div className="flex justify-between items-start w-full">
                <span className="p-1 px-1.5 rounded-none bg-[#050505] text-[9px] font-mono text-white font-semibold border border-white/30 uppercase tracking-widest">
                  IMPULSE CORE
                </span>
                <span className="text-[#888888] font-mono text-[9px] uppercase tracking-wider">{trapCooldown > 0 ? 'SAFEGUARD' : 'READY'}</span>
              </div>

              <div className="my-3">
                <div className="font-extrabold text-white text-sm uppercase tracking-wide group-hover:text-neutral-300 transition-colors">
                  Inhibitor Trap
                </div>
                <div className="text-[10px] text-[#888888] font-mono leading-relaxed mt-1 uppercase">
                  Lock surrounding quadrant coordinates to force exit immobilization during relocation checks.
                </div>
              </div>

              <div className="w-full h-1 bg-[#1d1d1d] mt-1.5 overflow-hidden">
                <div 
                  className="h-full bg-white transition-all duration-500" 
                  style={{ width: `${(1 - trapCooldown) * 100}%` }}
                />
              </div>
            </button>

          </div>
        </div>

        {/* CHRONO STATS CARD (2 COLS) */}
        <div className="lg:col-span-2 flex flex-col justify-between p-4 bg-[#050505] border border-[#444444] rounded-none shadow-2xl">
          <div>
            <h4 className="text-xs font-mono text-[#888888] tracking-widest mb-4 uppercase flex items-center gap-1.5">
              <RefreshCw size={12} className="text-white animate-spin-slow" />
              SESSION METRIC MONITOR
            </h4>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between border-b border-[#1d1d1d] pb-2">
                <span className="text-xs font-mono text-[#888888] flex items-center gap-1 uppercase">
                  <Footprints size={11} /> Total Footsteps
                </span>
                <span className="text-xs font-bold text-white font-mono">{metrics.stepsTaken}</span>
              </div>

              <div className="flex items-center justify-between border-b border-[#1d1d1d] pb-2">
                <span className="text-xs font-mono text-[#888888] flex items-center gap-1 uppercase">
                  <Timer size={11} /> Chronometer
                </span>
                <span className="text-xs font-bold text-white font-mono">
                  {(metrics.timeElapsed / 1000).toFixed(1)}s
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-[#1d1d1d] pb-2">
                <span className="text-xs font-mono text-[#888888] flex items-center gap-1 uppercase">
                  <ShieldAlert size={11} /> AI Escapes
                </span>
                <span className="text-xs font-bold text-[#ff0055] font-mono">{metrics.relocationCount}</span>
              </div>

              <div className="flex items-center justify-between pb-1">
                <span className="text-xs font-mono text-[#888888] flex items-center gap-1 uppercase">
                  <Zap size={11} /> Near Catch Index
                </span>
                <span className="text-xs font-bold text-[#00f2ff] font-mono">{metrics.nearCatchCount}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-2 mt-4 pt-3 border-t border-[#444444]">
            <button
              onClick={onRestartLevel}
              className="flex-1 py-2 text-center rounded-none border border-[#444444] bg-[#050505] hover:bg-white hover:text-black hover:border-white text-xs font-mono text-white uppercase transition-colors cursor-pointer"
            >
              Reset Sector
            </button>
            <button
              onClick={() => {
                SoundEngine.playClick();
                alert("🎮 Controls Guide:\n\n• WASD or Arrow Keys: Grid Move\n• Mouse-Click / Mobile-Tap on nodes: Path-finding trajectory planning!\n• Key R: Reset sector\n• Spacebar: Kinetic momentum dash\n• Key T: Trap Inhibitor pulse field");
              }}
              className="px-2.5 py-1.5 rounded-none border border-[#444444] bg-[#050505] text-white hover:bg-[#1d1d1d] hover:text-white transition-colors cursor-pointer"
              title="Gameplay Controls Info"
            >
              <HelpCircle size={14} />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
