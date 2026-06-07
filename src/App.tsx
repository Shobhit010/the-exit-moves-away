/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  GameStage, 
  LevelConfig, 
  EscapePattern, 
  Position, 
  GameMetrics, 
  ControlPreset, 
  DecoyExit 
} from './types';
import { SoundEngine } from './audio';
import GameBoard from './components/GameBoard';
import GameUI from './components/GameUI';
import MainMenu from './components/MainMenu';
import { 
  Trophy, 
  Play, 
  Shuffle, 
  RotateCcw, 
  Sparkles, 
  HelpCircle, 
  ArrowRight,
  Shield,
  Activity,
  Award
} from 'lucide-react';

const DEFAULT_LEVELS: LevelConfig[] = [
  // Phase 1: Simple movement
  {
    id: 1,
    name: "Sector Alpha-1: Core Calibration",
    phase: 1,
    phaseTitle: "Evasive Radial Motion",
    gridSize: 10,
    exitEscapePattern: EscapePattern.NEAREST_SAFE,
    detectionRadius: 2.0,
    speedMultiplier: 1.0,
    exitResponseRate: 0.5,
    decoyCount: 0,
    isPredictive: false,
    trapCooldown: 4,
    description: "The exit core relocates step-by-step within a 10x10 grid on proximity approach. Observe its defensive retreats."
  },
  {
    id: 2,
    name: "Sector Alpha-2: Spiral Helix",
    phase: 1,
    phaseTitle: "Evasive Radial Motion",
    gridSize: 11,
    exitEscapePattern: EscapePattern.SPIRAL,
    detectionRadius: 2.5,
    speedMultiplier: 1.0,
    exitResponseRate: 0.6,
    decoyCount: 0,
    isPredictive: false,
    trapCooldown: 4,
    description: "The exit retreats along circular spiral curves around the central coordinates. Trap it against boundaries."
  },
  // Phase 2: Predictive movement
  {
    id: 3,
    name: "Sector Beta-1: Kinetic Projection",
    phase: 2,
    phaseTitle: "Predictive Trajectory Escape",
    gridSize: 12,
    exitEscapePattern: EscapePattern.PREDICTIVE,
    detectionRadius: 3.0,
    speedMultiplier: 1.1,
    exitResponseRate: 0.8,
    decoyCount: 0,
    isPredictive: true,
    trapCooldown: 5,
    description: "The exit looks at your kinetic direction of movement and steps out of bounds BEFORE you fully arrive."
  },
  {
    id: 4,
    name: "Sector Beta-2: Glide Barrier Matrix",
    phase: 2,
    phaseTitle: "Predictive Trajectory Escape",
    gridSize: 12,
    exitEscapePattern: EscapePattern.SLIDING,
    detectionRadius: 3.0,
    speedMultiplier: 1.15,
    exitResponseRate: 0.85,
    decoyCount: 0,
    isPredictive: true,
    trapCooldown: 5,
    description: "The core slides swiftly along walls. Plan your movements strategically to force it into narrow dead-ends."
  },
  // Phase 3: Holographic decoys
  {
    id: 5,
    name: "Sector Gamma-1: Holographic Decoys",
    phase: 3,
    phaseTitle: "Mirror Holograms & Decoys",
    gridSize: 13,
    exitEscapePattern: EscapePattern.NEAREST_SAFE,
    detectionRadius: 3.0,
    speedMultiplier: 1.2,
    exitResponseRate: 0.9,
    decoyCount: 1,
    isPredictive: false,
    trapCooldown: 5,
    description: "Triggering a proximity breach causes a hologram decoy cell to split. Choose which portal coordinate to block."
  },
  {
    id: 6,
    name: "Sector Gamma-2: Multi-Quadrant Decoys",
    phase: 3,
    phaseTitle: "Mirror Holograms & Decoys",
    gridSize: 14,
    exitEscapePattern: EscapePattern.OPPOSITE_SIDE,
    detectionRadius: 3.5,
    speedMultiplier: 1.25,
    exitResponseRate: 0.9,
    decoyCount: 2,
    isPredictive: false,
    trapCooldown: 6,
    description: "Dual holographic baits appear on opposite sides of the sector to throw off your grid route calculations."
  },
  // Phase 4: Teleport
  {
    id: 7,
    name: "Sector Delta-1: Quantum Portal Bleeds",
    phase: 4,
    phaseTitle: "Quantum Teleport Escapes",
    gridSize: 13,
    exitEscapePattern: EscapePattern.TELEPORT,
    detectionRadius: 3.0,
    speedMultiplier: 1.25,
    exitResponseRate: 0.95,
    decoyCount: 0,
    isPredictive: false,
    trapCooldown: 6,
    description: "The exit doesn't step on adjacent blocks—it teleports instantly to safer, far quadrants upon proximity limits."
  },
  {
    id: 8,
    name: "Sector Delta-2: Traversal Barriers",
    phase: 4,
    phaseTitle: "Quantum Teleport Escapes",
    gridSize: 14,
    exitEscapePattern: EscapePattern.TELEPORT,
    detectionRadius: 4.0,
    speedMultiplier: 1.3,
    exitResponseRate: 0.95,
    decoyCount: 1,
    isPredictive: false,
    trapCooldown: 6,
    description: "Barricades partition the grid. Block teleport patterns against solid obstacles or trigger decoy cleanups."
  },
  // Phase 5: Mind Reader
  {
    id: 9,
    name: "Sector Omega-1: Neural Intercept Core",
    phase: 5,
    phaseTitle: "Quantum Mind Reader AI",
    gridSize: 15,
    exitEscapePattern: EscapePattern.MIND_READER,
    detectionRadius: 4.0,
    speedMultiplier: 1.35,
    exitResponseRate: 1.0,
    decoyCount: 1,
    isPredictive: true,
    trapCooldown: 6,
    description: "Direct behavioral modeling. The exit reads your click navigation trajectories and moves to maximize safe buffers."
  },
  {
    id: 10,
    name: "Sector Omega-2: Hyper AI Ultimate Core",
    phase: 5,
    phaseTitle: "Quantum Mind Reader AI",
    gridSize: 16,
    exitEscapePattern: EscapePattern.PANIC,
    detectionRadius: 5.0,
    speedMultiplier: 1.45,
    exitResponseRate: 1.0,
    decoyCount: 2,
    isPredictive: true,
    trapCooldown: 7,
    description: "The ultimate challenge. Packed barricades, double decoys, and hectic escape rhythms. Use Dash and Pulse traps strategically."
  }
];

export default function App() {
  // Game Setup State
  const [stage, setStage] = useState<GameStage>(GameStage.MENU);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [activeLevel, setActiveLevel] = useState<LevelConfig | null>(null);

  // Position Vectors
  const [playerPos, setPlayerPos] = useState<Position>({ x: 1, y: 1 });
  const [exitPos, setExitPos] = useState<Position>({ x: 5, y: 5 });
  const [decoys, setDecoys] = useState<DecoyExit[]>([]);
  const [activeDecoyIdTriggered, setActiveDecoyIdTriggered] = useState<string | null>(null);
  const [obstacles, setObstacles] = useState<Position[]>([]);

  // Cooldown metrics (turns units)
  const [dashTicksLeft, setDashTicksLeft] = useState<number>(0); // active dash counts
  const [dashCooldownLeft, setDashCooldownLeft] = useState<number>(0); // cooldown counts
  const [trapTicksLeft, setTrapTicksLeft] = useState<number>(0); // active trap duration
  const [trapCooldownLeft, setTrapCooldownLeft] = useState<number>(0); // trap cooldown counts
  const [trapTriggeredNodes, setTrapTriggeredNodes] = useState<Position[]>([]);

  // High-performance metrics tracking
  const [metrics, setMetrics] = useState<GameMetrics>({
    stepsTaken: 0,
    dashCount: 0,
    nearCatchCount: 0,
    timeElapsed: 0,
    optimalSteps: 10,
    relocationCount: 0,
    frustrationScore: 0
  });

  const [lastRelocationPattern, setLastRelocationPattern] = useState<EscapePattern>(EscapePattern.NEAREST_SAFE);
  const [aiPanicIndex, setAiPanicIndex] = useState<number>(0);

  // Keyboard shortcut listener to restart level using 'R' key
  useEffect(() => {
    const handleKeyShortcut = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        if (stage === GameStage.PLAYING && activeLevel) {
          restartLevel();
        }
      }
    };
    window.addEventListener('keydown', handleKeyShortcut);
    return () => window.removeEventListener('keydown', handleKeyShortcut);
  }, [stage, activeLevel]);

  // Global Clock Timer for current running loop
  const timerRef = useRef<number | null>(null);
  const startTimestampRef = useRef<number>(0);

  useEffect(() => {
    if (stage === GameStage.PLAYING) {
      startTimestampRef.current = Date.now() - metrics.timeElapsed;
      timerRef.current = window.setInterval(() => {
        setMetrics(prev => ({
          ...prev,
          timeElapsed: Date.now() - startTimestampRef.current
        }));
      }, 100);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage]);

  // ONBOARDING SPEECH TUTORIAL TRACK UNIT
  const [onboardingStep, setOnboardingStep] = useState<number>(0);
  const onboardingLevel: LevelConfig = {
    id: 0,
    name: "Sector Zero: Neural Onboarding",
    phase: 0,
    phaseTitle: "System Calibration",
    gridSize: 8,
    exitEscapePattern: EscapePattern.NEAREST_SAFE,
    detectionRadius: 1.5,
    speedMultiplier: 0.8,
    exitResponseRate: 0.4,
    decoyCount: 0,
    isPredictive: false,
    trapCooldown: 3,
    description: "Introductory calibration node."
  };

  const startOnboardingFlow = () => {
    SoundEngine.startAmbientTensionMusic();
    setOnboardingStep(0);
    setActiveLevel(onboardingLevel);
    
    // Spawn player at top left, exit at bottom right
    setPlayerPos({ x: 1, y: 1 });
    setExitPos({ x: 6, y: 6 });
    setDecoys([]);
    setObstacles([]);
    
    // Reset indicators
    setDashTicksLeft(0);
    setDashCooldownLeft(0);
    setTrapTicksLeft(0);
    setTrapCooldownLeft(0);
    setTrapTriggeredNodes([]);
    
    setMetrics({
      stepsTaken: 0,
      dashCount: 0,
      nearCatchCount: 0,
      timeElapsed: 0,
      optimalSteps: 5,
      relocationCount: 0,
      frustrationScore: 0
    });
    setAiPanicIndex(0);
    setStage(GameStage.PLAYING);
  };

  // Onboarding progressive visual cues
  useEffect(() => {
    if (activeLevel?.id === 0 && stage === GameStage.PLAYING) {
      if (metrics.stepsTaken === 0) {
        setOnboardingStep(0); // "Exit is stationary. Walk on it."
      } else if (metrics.stepsTaken === 2 && onboardingStep === 0) {
        // Relocate exit to mock sensor awareness
        setOnboardingStep(1); // "Sensing radius breached! It relocates now."
        setExitPos({ x: 4, y: 5 });
        SoundEngine.playTeleport();
      } else if (metrics.stepsTaken >= 4 && onboardingStep === 1) {
        setOnboardingStep(2); // "Dynamic escape algorithm fully online. Try using Space to Dash!"
      }
    }
  }, [metrics.stepsTaken, activeLevel, stage]);

  const [controlPreset, setControlPreset] = useState<ControlPreset>({
    inputType: 'KEYBOARD',
    accessibilityMode: 'DEFAULT',
    reducedMotion: false
  });

  // Dynamic Obstacle placement (Generates safe paths)
  const generateLevelGrid = (level: LevelConfig) => {
    const obstacleCount = level.id === 999 
      ? Math.max(0, Math.min(30, Math.floor(level.gridSize * level.gridSize * 0.15))) // Sandbox
      : level.id === 0 ? 0 // Onboarding
      : Math.floor(level.gridSize * 0.7); // Story Levels

    const tempObstacles: Position[] = [];
    const playerStart = { x: 1, y: 1 };
    
    // Place exit always far away
    const exitX = level.gridSize - 2;
    const exitY = level.gridSize - 2;
    const exitStart = { x: exitX, y: exitY };

    let attempts = 0;
    while (tempObstacles.length < obstacleCount && attempts < 100) {
      attempts++;
      const ox = Math.floor(Math.random() * level.gridSize);
      const oy = Math.floor(Math.random() * level.gridSize);

      // Exclude player coordinate, exit coordinate, and immediate neighbors
      const isReserved = 
        Math.abs(ox - playerStart.x) <= 1 && Math.abs(oy - playerStart.y) <= 1 ||
        Math.abs(ox - exitStart.x) <= 1 && Math.abs(oy - exitStart.y) <= 1;

      const alreadyExists = tempObstacles.some(obs => obs.x === ox && obs.y === oy);

      if (!isReserved && !alreadyExists) {
        tempObstacles.push({ x: ox, y: oy });
      }
    }

    setObstacles(tempObstacles);
    setPlayerPos(playerStart);
    setExitPos(exitStart);

    // Generate decoy coordinate lists (Phase 3+)
    const tempDecoys: DecoyExit[] = [];
    if (level.decoyCount > 0) {
      for (let i = 0; i < level.decoyCount; i++) {
        // Place decoys at other distant coordinates
        let dx = Math.floor(Math.random() * level.gridSize);
        let dy = Math.floor(Math.random() * level.gridSize);
        const hitPlayer = Math.abs(dx - playerStart.x) <= 1 && Math.abs(dy - playerStart.y) <= 1;
        const hitExit = Math.abs(dx - exitStart.x) <= 1 && Math.abs(dy - exitStart.y) <= 1;
        const hitObs = tempObstacles.some(obs => obs.x === dx && obs.y === dy);

        if (!hitPlayer && !hitExit && !hitObs) {
          tempDecoys.push({
            id: `decoy-${i}-${Date.now()}`,
            x: dx,
            y: dy,
            isActive: true
          });
        }
      }
    }
    setDecoys(tempDecoys);
    setActiveDecoyIdTriggered(null);
  };

  const handleSelectLevel = (level: LevelConfig) => {
    SoundEngine.startAmbientTensionMusic();
    setActiveLevel(level);
    
    // Setup vectors
    generateLevelGrid(level);

    // Reset ticks cooldown limits
    setDashTicksLeft(0);
    setDashCooldownLeft(0);
    setTrapTicksLeft(0);
    setTrapCooldownLeft(0);
    setTrapTriggeredNodes([]);

    // Reset performance logs
    setMetrics({
      stepsTaken: 0,
      dashCount: 0,
      nearCatchCount: 0,
      timeElapsed: 0,
      optimalSteps: level.gridSize + 2,
      relocationCount: 0,
      frustrationScore: 0
    });
    setAiPanicIndex(0);
    setLastRelocationPattern(level.exitEscapePattern);
    setStage(GameStage.PLAYING);
  };

  const restartLevel = () => {
    if (!activeLevel) return;
    SoundEngine.playTriggerCharge();
    generateLevelGrid(activeLevel);

    setDashTicksLeft(0);
    setDashCooldownLeft(0);
    setTrapTicksLeft(0);
    setTrapCooldownLeft(0);
    setTrapTriggeredNodes([]);

    setMetrics({
      stepsTaken: 0,
      dashCount: 0,
      nearCatchCount: 0,
      timeElapsed: 0,
      optimalSteps: activeLevel.gridSize + 2,
      relocationCount: 0,
      frustrationScore: 0
    });
    setAiPanicIndex(0);
    setLastRelocationPattern(activeLevel.exitEscapePattern);
    setStage(GameStage.PLAYING);
  };

  const returnToMenu = () => {
    SoundEngine.playClick();
    SoundEngine.stopAmbientMusic();
    setActiveLevel(null);
    setStage(GameStage.MENU);
  };

  // Cooldown ticking and Step updates
  const handlePlayerMoveUpdate = (nextPos: Position) => {
    setPlayerPos(nextPos);
    
    setMetrics(prev => ({
      ...prev,
      stepsTaken: prev.stepsTaken + 1
    }));

    // Tick active ability duration down
    if (dashTicksLeft > 0) {
      setDashTicksLeft(prev => prev - 1);
    }
    if (trapTicksLeft > 0) {
      const nextTrapTicks = trapTicksLeft - 1;
      setTrapTicksLeft(nextTrapTicks);
      if (nextTrapTicks === 0) {
        setTrapTriggeredNodes([]); // Clear the nodes
      }
    }

    // Tick ability cooling down
    if (dashCooldownLeft > 0) setDashCooldownLeft(prev => prev - 1);
    if (trapCooldownLeft > 0) setTrapCooldownLeft(prev => prev - 1);
  };

  const handleExitRelocation = (pattern: EscapePattern, previousPos: Position, newPos: Position) => {
    setLastRelocationPattern(pattern);
    
    // Rapidly ramp AI panic meter on successful escapes
    setAiPanicIndex(prev => {
      const added = 100 / (activeLevel?.gridSize || 10);
      return Math.min(100, prev + added);
    });

    setMetrics(prev => ({
      ...prev,
      relocationCount: prev.relocationCount + 1
    }));
  };

  const handleNearCatchTrigger = () => {
    SoundEngine.playNearMiss();
    setMetrics(prev => ({
      ...prev,
      nearCatchCount: prev.nearCatchCount + 1
    }));

    setAiPanicIndex(100); // Max panic index when caught in closest proximity cells!
  };

  const triggerDynamicDash = () => {
    if (dashCooldownLeft > 0 || !activeLevel) return;
    SoundEngine.playDash();
    setDashTicksLeft(1); // lasts 1 steps
    setDashCooldownLeft(activeLevel.trapCooldown || 5); // Cooldown cycles
    
    setMetrics(prev => ({
      ...prev,
      dashCount: prev.dashCount + 1
    }));
  };

  const triggerDynamicTrap = () => {
    if (trapCooldownLeft > 0 || !activeLevel) return;
    SoundEngine.playTeleport();
    
    // Capture surrounding grid cells of player pos
    const rNodes: Position[] = [];
    const directions = [
      { x: 0, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 },
      { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }
    ];

    directions.forEach(dir => {
      const np = { x: playerPos.x + dir.x, y: playerPos.y + dir.y };
      if (np.x >= 0 && np.x < activeLevel.gridSize && np.y >= 0 && np.y < activeLevel.gridSize) {
        rNodes.push(np);
      }
    });

    setTrapTriggeredNodes(rNodes);
    setTrapTicksLeft(3); // lasts 3 footsteps
    setTrapCooldownLeft(activeLevel.trapCooldown + 2); // Tarp has slightly longer CD
  };

  const handleHolographicDecoyTriggered = (decoyId: string) => {
    SoundEngine.playFailure();
    setActiveDecoyIdTriggered(decoyId);
    
    // Remove the decoy from the list
    setDecoys(prev => prev.map(d => d.id === decoyId ? { ...d, isActive: false } : d));

    // Decoy penalty: increase ai panic and relocation ticks!
    setAiPanicIndex(prev => Math.min(100, prev + 25));
  };

  const handleToggleMuteGlobal = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    SoundEngine.setMute(nextMute);
  };

  // Keyboard Space to trigger dash shortcuts
  useEffect(() => {
    const handleActionShortcuts = (e: KeyboardEvent) => {
      if (stage !== GameStage.PLAYING) return;
      if (e.code === 'Space') {
        e.preventDefault();
        triggerDynamicDash();
      }
      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        triggerDynamicTrap();
      }
    };
    window.addEventListener('keydown', handleActionShortcuts);
    return () => window.removeEventListener('keydown', handleActionShortcuts);
  }, [stage, dashCooldownLeft, trapCooldownLeft, playerPos]);

  // Real-time grid distance formulas
  const dx = playerPos.x - exitPos.x;
  const dy = playerPos.y - exitPos.y;
  const rawDist = Math.sqrt(dx * dx + dy * dy);

  // Next level progress triggering
  const triggerNextStoryLevel = () => {
    if (!activeLevel) return;
    const currentIdx = DEFAULT_LEVELS.findIndex(l => l.id === activeLevel.id);
    if (currentIdx !== -1 && currentIdx < DEFAULT_LEVELS.length - 1) {
      handleSelectLevel(DEFAULT_LEVELS[currentIdx + 1]);
    } else {
      returnToMenu();
    }
  };

  // Cooldown ratios
  const maxCDFactor = activeLevel ? activeLevel.trapCooldown : 5;
  const dashCooldownRatio = dashCooldownLeft > 0 ? dashCooldownLeft / maxCDFactor : 0;
  const trapCooldownRatio = trapCooldownLeft > 0 ? trapCooldownLeft / (maxCDFactor + 2) : 0;

  return (
    <div className="min-h-screen bg-[#050505] text-slate-100 flex flex-col justify-between overflow-x-hidden relative select-none">
      
      {/* Dynamic Cybernetic particle grid details on whole page */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#151515_1px,transparent_1px),linear-gradient(to_bottom,#151515_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_70%,transparent_100%)] pointer-events-none opacity-45" />

      {/* RENDER STAGE 1: MAIN MENU SELECTION CARD */}
      <AnimatePresence mode="wait">
        {stage === GameStage.MENU && (
          <motion.div 
            key="menu-stage"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="flex-1 flex items-center justify-center py-8 z-10"
          >
            <MainMenu 
              levels={DEFAULT_LEVELS}
              onSelectLevel={handleSelectLevel}
              onStartOnboarding={startOnboardingFlow}
              isMuted={isMuted}
              onToggleMute={handleToggleMuteGlobal}
            />
          </motion.div>
        )}

        {/* RENDER STAGE 2: ACTIVE GAME INTRUSION MATRIX */}
        {stage === GameStage.PLAYING && activeLevel && (
          <motion.div 
            key="playing-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 md:p-6 items-start z-10"
          >
            
            {/* Left Canvas Display Container (7 Columns) */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="bg-black p-4 rounded-none border border-[#444444] shadow-2xl flex flex-col gap-4">
                
                {/* Onboarding progressive prompt bubble if active */}
                {activeLevel.id === 0 && (
                  <motion.div 
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="p-3.5 bg-black border border-[#00f2ff] text-white rounded-none text-xs font-mono leading-relaxed relative flex items-start gap-2.5 shadow-lg animate-pulse"
                  >
                    <Sparkles className="text-[#00f2ff] shrink-0 animate-pulse" size={16} />
                    <div className="uppercase">
                      {onboardingStep === 0 && (
                        <span>🎯 <strong>STEP 01:</strong> THE EXIT PORTAL IS STATIONARY. WALK INTO IT USING WASD OR GRAPH NODE CLICKS TO CALIBRATE CODES!</span>
                      )}
                      {onboardingStep === 1 && (
                        <span>🚨 <strong>STEP 02:</strong> PROXIMITY BREACH INTRUSION! THE AI DETECTED SENSORY VECTORS AND APPLIED REAL-TIME RELOCATION. TRAP THE CORE COORDINATES!</span>
                      )}
                      {onboardingStep === 2 && (
                        <span>⚡ <strong>STEP 03:</strong> SYNTAX INTRUSION SUCCESSFUL! PRESS <strong>SPACEBAR TO WARP DASH</strong> OR DOUBLE-CLICK NODES. BOX IN THE ESCAPE CORE!</span>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* Main active gameboard */}
                <GameBoard 
                  level={activeLevel}
                  playerPos={playerPos}
                  exitPos={exitPos}
                  decoys={decoys}
                  activeDecoyTriggeredId={activeDecoyIdTriggered}
                  obstacles={obstacles}
                  setPlayerPos={handlePlayerMoveUpdate}
                  setExitPos={setExitPos}
                  onExitRelocated={handleExitRelocation}
                  onNearCatch={handleNearCatchTrigger}
                  onLevelWin={() => setStage(GameStage.LEVEL_COMPLETE)}
                  controlPreset={controlPreset}
                  dashUsed={dashTicksLeft > 0}
                  trapActive={trapTicksLeft > 0}
                  trapTriggeredNodes={trapTriggeredNodes}
                  onTriggerDecoy={handleHolographicDecoyTriggered}
                />
              </div>

              {/* Decoy trigger status panels if hit */}
              {activeDecoyIdTriggered && (
                <div className="p-3 bg-red-950/20 border border-red-500/30 text-red-300 rounded-2xl text-xs font-mono text-center animate-ping-once shadow-md">
                  ⚠️ SYSTEM OVERLOADED: Traced Holographic Bait. Exit AI relocator stability increased!
                </div>
              )}
            </div>

            {/* Right Dashboard metrics column (5 Columns) */}
            <div className="lg:col-span-5 flex flex-col gap-4 h-full">
              <GameUI 
                level={activeLevel}
                metrics={metrics}
                distance={rawDist}
                activePattern={lastRelocationPattern}
                aiPanicIndex={aiPanicIndex}
                controlPreset={controlPreset}
                onUpdatePreset={(p) => setControlPreset(prev => ({ ...prev, ...p }))}
                isMuted={isMuted}
                onToggleMute={handleToggleMuteGlobal}
                dashCooldown={dashCooldownRatio}
                trapCooldown={trapCooldownRatio}
                onTriggerDash={triggerDynamicDash}
                onTriggerTrap={triggerDynamicTrap}
                onRestartLevel={restartLevel}
                onBackToMenu={returnToMenu}
                playerPos={playerPos}
                exitPos={exitPos}
              />
            </div>

          </motion.div>
        )}

        {/* RENDER STAGE 3: LEVEL SUCCESS / REPORT SCORE CARD */}
        {stage === GameStage.LEVEL_COMPLETE && activeLevel && (
          <motion.div 
            key="success-stage"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex items-center justify-center py-10 px-4 z-10"
          >
            <div className="w-full max-w-lg p-6 md:p-8 bg-black border border-[#444444] rounded-none shadow-2xl text-center flex flex-col gap-6 relative overflow-hidden">
              
              <div className="mx-auto p-4 bg-black border border-[#00f2ff] rounded-none text-[#00f2ff]">
                <Trophy size={42} />
              </div>

              <div>
                <span className="text-[10px] tracking-[0.2em] font-mono text-[#00f2ff] font-bold uppercase">
                  VECTOR COORDINATE SOLVED
                </span>
                <h1 className="text-3xl font-black text-white mt-2 uppercase tracking-tight">
                  {activeLevel.id === 0 ? "CALIBRATION OK" : "CORE INTRUDED"}
                </h1>
                <p className="text-xs text-[#888888] font-mono mt-2 uppercase tracking-wide truncate">
                  Sector: {activeLevel.name}
                </p>
              </div>

              {/* Advanced metrics analytics panel */}
              <div className="p-4 rounded-none bg-[#050505] border border-[#2d2d2d] text-left flex flex-col gap-3 font-mono uppercase text-xs">
                <div className="flex justify-between items-center text-[#888888] border-b border-[#1d1d1d] pb-2">
                  <span>Total Steps Taken:</span>
                  <span className="text-white font-bold">{metrics.stepsTaken} steps</span>
                </div>
                <div className="flex justify-between items-center text-[#888888] border-b border-[#1d1d1d] pb-2">
                  <span>Infiltration Duration:</span>
                  <span className="text-[#00f2ff] font-bold">{(metrics.timeElapsed / 1000).toFixed(2)} seconds</span>
                </div>
                <div className="flex justify-between items-center text-[#888888] border-b border-[#1d1d1d] pb-2">
                  <span>Evasive AI Relocations:</span>
                  <span className="text-white font-bold">{metrics.relocationCount} iterates</span>
                </div>
                <div className="flex justify-between items-center text-[#888888]">
                  <span>Panic Index Score:</span>
                  <span className="text-[#ff0055] font-bold text-sm">
                    {Math.min(100, Math.round(metrics.relocationCount * 7 + (metrics.stepsTaken * 1.5)))}%
                  </span>
                </div>
              </div>

              {/* Next navigation routes */}
              <div className="flex flex-col sm:flex-row gap-3 mt-2">
                <button
                  onClick={returnToMenu}
                  className="flex-1 py-3 border border-[#444444] bg-black hover:bg-white hover:text-black hover:border-white rounded-none text-xs font-mono text-white uppercase tracking-wider transition-colors cursor-pointer"
                >
                  ← RETURN TO SECTORS
                </button>
                <button
                  onClick={activeLevel.id === 0 ? returnToMenu : triggerNextStoryLevel}
                  className="flex-1 py-3 bg-[#00f2ff] border border-[#00f2ff] text-black rounded-none text-xs font-mono font-black uppercase tracking-widest hover:bg-white hover:text-black hover:border-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{activeLevel.id === 0 ? "SELECT PRIMARY SECTOR" : "INITIALIZE NEXT SECTOR"}</span>
                  <ArrowRight size={13} />
                </button>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DESIGN FOOTER ACCENTS (Awwwards design minimalism) */}
      <footer className="w-full text-center py-4 text-[9px] text-[#484848] font-mono tracking-[0.2em] mt-auto z-10 uppercase">
        THE EXIT MOVES AWAY FROM YOU • DESIGN LABS MMXVI • ALL RIGHTS SEGMENTED
      </footer>

    </div>
  );
}
