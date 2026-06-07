/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { 
  Position, 
  LevelConfig, 
  EscapePattern, 
  Particle, 
  TrailPoint, 
  DecoyExit, 
  ControlPreset 
} from '../types';
import { SoundEngine } from '../audio';

interface GameBoardProps {
  level: LevelConfig;
  playerPos: Position;
  exitPos: Position;
  decoys: DecoyExit[];
  activeDecoyTriggeredId: string | null;
  obstacles: Position[];
  setPlayerPos: React.Dispatch<React.SetStateAction<Position>>;
  setExitPos: React.Dispatch<React.SetStateAction<Position>>;
  onExitRelocated: (patternUsed: EscapePattern, previousPos: Position, newPos: Position) => void;
  onNearCatch: () => void;
  onLevelWin: () => void;
  controlPreset: ControlPreset;
  dashUsed: boolean;
  trapActive: boolean;
  trapTriggeredNodes: Position[];
  onTriggerDecoy: (id: string) => void;
}

export default function GameBoard({
  level,
  playerPos,
  exitPos,
  decoys,
  activeDecoyTriggeredId,
  obstacles,
  setPlayerPos,
  setExitPos,
  onExitRelocated,
  onNearCatch,
  onLevelWin,
  controlPreset,
  dashUsed,
  trapActive,
  trapTriggeredNodes,
  onTriggerDecoy
}: GameBoardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // High fidelity dimensions
  const [dimensions, setDimensions] = useState({ width: 500, height: 500 });
  const [hoverGridPos, setHoverGridPos] = useState<Position | null>(null);
  
  // Real-time animation states
  const particlesRef = useRef<Particle[]>([]);
  const playerTrailRef = useRef<TrailPoint[]>([]);
  const exitTrailRef = useRef<TrailPoint[]>([]);
  const predictionLineAlphaRef = useRef<number>(0);
  const portalAnimationAngleRef = useRef<number>(0);
  const pulseScaleRef = useRef<number>(1);
  const pulseDirRef = useRef<number>(1);

  // Path planned by mouse
  const [plannedPath, setPlannedPath] = useState<Position[]>([]);
  const [pathStepIndex, setPathStepIndex] = useState<number>(0);

  // Tracking movement vectors for prediction line
  const lastPlayerMovementsRef = useRef<Position[]>([]);

  // Calculate cell size
  const cellSize = useMemo(() => {
    return Math.min(dimensions.width, dimensions.height) / level.gridSize;
  }, [dimensions, level.gridSize]);

  // Accessibility Color Palette Mapping
  const colors = useMemo(() => {
    const isBlind = controlPreset.accessibilityMode === 'COLOR_BLIND';
    const isConty = controlPreset.accessibilityMode === 'HIGH_CONTRAST';

    if (isConty) {
      return {
        bg: '#000000',
        grid: '#444444',
        player: '#FFFFFF',
        playerGlow: 'rgba(255,255,255,0.7)',
        exit: '#FF3333',
        exitGlow: 'rgba(255,51,51,0.8)',
        decoy: '#00FFFF',
        text: '#FFFFFF',
        obstacle: '#888888',
        prediction: '#FFFF00',
        safetyField: 'rgba(255,0,0,0.15)',
        trap: '#00FF00',
        pathLine: '#FFFFFF'
      };
    }

    if (isBlind) {
      // Color-blind safe (Deuteranopia/Protanopia friendly: Blues, Oranges)
      return {
        bg: '#0a0f1d',
        grid: '#1e2942',
        player: '#0072B2', // Sky Blue safe
        playerGlow: 'rgba(0,114,178,0.6)',
        exit: '#E69F00', // Saffron/Orange safe
        exitGlow: 'rgba(230,159,0,0.73)',
        decoy: '#F0E442', // Pale Yellow decoy
        text: '#F8fafc',
        obstacle: '#999999',
        prediction: '#CC79A7', // Reddish Purple
        safetyField: 'rgba(230,159,0,0.08)',
        trap: '#56B4E9',
        pathLine: '#009E73' // Bluish Green for cursor path
      };
    }

    // Default "Bold Typography" design theme aesthetic
    return {
      bg: '#050505',
      grid: 'rgba(255,255,255,0.05)',
      player: '#ffffff', // Crisp ink white
      playerGlow: 'rgba(255, 255, 255, 0.35)',
      exit: '#00f2ff', // Bold electric cyan
      exitGlow: 'rgba(0, 242, 255, 0.5)',
      decoy: '#ff0055', // Bold danger crimson/pink
      text: '#ffffff',
      obstacle: '#444444', // Stout dark grey border blocks
      prediction: '#ff0055', // High impact danger crimson
      safetyField: 'rgba(0, 242, 255, 0.04)',
      trap: '#ffffff', // Clean stark trap line
      pathLine: '#00f2ff' // Electric cyan trail coordinate planner
    };
  }, [controlPreset]);

  // Handle ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    
    const handler = (entries: ResizeObserverEntry[]) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const size = Math.min(width, height, 600); // Caps size for gameplay balance
        setDimensions({ width: size, height: size });
      }
    };
    
    const observer = new ResizeObserver(handler);
    observer.observe(containerRef.current);
    
    return () => observer.disconnect();
  }, []);

  // Update sound engine tension based on distance
  useEffect(() => {
    const dx = playerPos.x - exitPos.x;
    const dy = playerPos.y - exitPos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxGridDist = level.gridSize * 1.414;
    // Calculate ratio (closer player is, closer to 1)
    const proximityRatio = Math.max(0, Math.min(1, 1 - (dist / (level.gridSize * 0.5))));
    SoundEngine.updateTension(proximityRatio);
  }, [playerPos, exitPos, level.gridSize]);

  // Handle Level Victory Condition checking (Exact Coordinate Overlap)
  useEffect(() => {
    if (playerPos.x === exitPos.x && playerPos.y === exitPos.y) {
      SoundEngine.playVictory();
      createParticleExplosion(exitPos.x, exitPos.y, colors.exit, 62);
      onLevelWin();
    }
  }, [playerPos, exitPos, colors]);

  // Listen to decoy coordination (if player steps on a active decoy)
  useEffect(() => {
    decoys.forEach(decoy => {
      if (decoy.isActive && playerPos.x === decoy.x && playerPos.y === decoy.y) {
        createParticleExplosion(decoy.x, decoy.y, colors.decoy, 25);
        onTriggerDecoy(decoy.id);
      }
    });
  }, [playerPos, decoys]);

  // Particle explosion helper
  const createParticleExplosion = (gx: number, gy: number, color: string, count: number = 20) => {
    const startX = (gx + 0.5) * cellSize;
    const startY = (gy + 0.5) * cellSize;
    
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.5;
      particlesRef.current.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: color,
        size: 1.5 + Math.random() * 3.5,
        life: 0,
        maxLife: 25 + Math.floor(Math.random() * 25),
        glowing: true
      });
    }
  };

  // Trajectory history capture for predictive rendering
  useEffect(() => {
    const hist = [...lastPlayerMovementsRef.current, playerPos];
    if (hist.length > 5) {
      hist.shift();
    }
    lastPlayerMovementsRef.current = hist;
  }, [playerPos]);

  // Trigger escape AI logic when proximity rules are breached
  const handleExitDecision = (currentExit: Position, currentDecoys: DecoyExit[], nextPlayer: Position): Position => {
    const dx = nextPlayer.x - currentExit.x;
    const dy = nextPlayer.y - currentExit.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // If outside sensing radius, stay put
    if (distance > level.detectionRadius) {
      return currentExit;
    }

    // Near miss scoring notification
    if (distance === 1) {
      onNearCatch();
    }

    // Capture the escape mechanism
    const pattern = level.exitEscapePattern;
    const previousExitPos = { ...currentExit };
    const candidates: Position[] = [];

    // Map boundary logic & obstacle checking helper
    const isValidPos = (pos: Position) => {
      // Check limits
      if (pos.x < 0 || pos.x >= level.gridSize || pos.y < 0 || pos.y >= level.gridSize) return false;
      // Check environment obstacles
      const hitWall = obstacles.some(obs => obs.x === pos.x && obs.y === pos.y);
      if (hitWall) return false;
      // Decoys don't block, but active trap nodes might slow/prevent exit landing
      const trapped = trapTriggeredNodes.some(node => node.x === pos.x && node.y === pos.y);
      if (trapped && Math.random() < 0.8) return false; // Exit avoids landing directly in active player traps if possible
      return true;
    };

    // Evaluate standard 8 compass moves
    const directions = [
      { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 },
      { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }
    ];

    directions.forEach(dir => {
      const p = { x: currentExit.x + dir.x, y: currentExit.y + dir.y };
      if (isValidPos(p)) {
        candidates.push(p);
      }
    });

    if (candidates.length === 0) {
      // Trapped! Cannot move. Highlight visual satisfaction for player trapping exit.
      return currentExit;
    }

    let optimalExit = currentExit;

    if (pattern === EscapePattern.NEAREST_SAFE) {
      // Evaluate options and find candidate that maintains safe gap, but minimizes motion
      let bestDist = -1;
      candidates.forEach(cand => {
        const px = nextPlayer.x - cand.x;
        const py = nextPlayer.y - cand.y;
        const d = Math.sqrt(px * px + py * py);
        if (d > bestDist) {
          bestDist = d;
          optimalExit = cand;
        }
      });
    } 
    else if (pattern === EscapePattern.FURTHEST_VISIBLE || pattern === EscapePattern.SLIDING) {
      // Jump/slide to maximum valid distance cell
      let bestDist = -1;
      candidates.forEach(cand => {
        const px = nextPlayer.x - cand.x;
        const py = nextPlayer.y - cand.y;
        const d = Math.sqrt(px * px + py * py);
        if (d > bestDist) {
          bestDist = d;
          optimalExit = cand;
        }
      });
    } 
    else if (pattern === EscapePattern.OPPOSITE_SIDE) {
      // Reflect to coordinates in opposite quadrant
      const targetX = level.gridSize - 1 - nextPlayer.x;
      const targetY = level.gridSize - 1 - nextPlayer.y;
      
      // Let's find the valid candidate closest to this opposite side reflection
      let minGap = Infinity;
      candidates.forEach(cand => {
        const gapX = cand.x - targetX;
        const gapY = cand.y - targetY;
        const gap = Math.sqrt(gapX * gapX + gapY * gapY);
        if (gap < minGap) {
          minGap = gap;
          optimalExit = cand;
        }
      });
    }
    else if (pattern === EscapePattern.TELEPORT || pattern === EscapePattern.PANIC) {
      // Select non-adjacent distant cell on the grid randomly
      const distantSpots: Position[] = [];
      for (let x = 0; x < level.gridSize; x++) {
        for (let y = 0; y < level.gridSize; y++) {
          const testPos = { x, y };
          if (isValidPos(testPos)) {
            const gapPlayer = Math.sqrt((nextPlayer.x - x) ** 2 + (nextPlayer.y - y) ** 2);
            const gapExit = Math.sqrt((currentExit.x - x) ** 2 + (currentExit.y - y) ** 2);
            if (gapPlayer >= 4 && gapExit >= 2) {
              distantSpots.push(testPos);
            }
          }
        }
      }

      if (distantSpots.length > 0) {
        optimalExit = distantSpots[Math.floor(Math.random() * distantSpots.length)];
        SoundEngine.playTeleport();
        createParticleExplosion(previousExitPos.x, previousExitPos.y, colors.exit, 30);
      } else {
        // Fallback to furthest adjacent candidate
        let bestDist = -1;
        candidates.forEach(cand => {
          const d = Math.sqrt((nextPlayer.x - cand.x) ** 2 + (nextPlayer.y - cand.y) ** 2);
          if (d > bestDist) {
            bestDist = d;
            optimalExit = cand;
          }
        });
      }
    } 
    else if (pattern === EscapePattern.PREDICTIVE || pattern === EscapePattern.MIND_READER) {
      // Exit extrapolates your movement!
      // Look at the trail history to locate your direction vector
      let vx = 0;
      let vy = 0;
      const history = lastPlayerMovementsRef.current;
      if (history.length >= 2) {
        const prev = history[history.length - 2];
        const latest = history[history.length - 1];
        vx = latest.x - prev.x;
        vy = latest.y - prev.y;
      }

      // Predicted player spot: 2 cells forward in their flow
      const predictedPlayerPos = {
        x: Math.max(0, Math.min(level.gridSize - 1, nextPlayer.x + vx * 2)),
        y: Math.max(0, Math.min(level.gridSize - 1, nextPlayer.y + vy * 2))
      };

      // Find the exit node that feels safest from that future point
      let maxDist = -1;
      candidates.forEach(cand => {
        const pDist = Math.sqrt((predictedPlayerPos.x - cand.x) ** 2 + (predictedPlayerPos.y - cand.y) ** 2);
        const actualDist = Math.sqrt((nextPlayer.x - cand.x) ** 2 + (nextPlayer.y - cand.y) ** 2);
        const blendedScore = pDist * 0.7 + actualDist * 0.3; // prioritization blend
        if (blendedScore > maxDist) {
          maxDist = blendedScore;
          optimalExit = cand;
        }
      });
    }

    // Apply movement block or check if blocked by trap
    const isTrapEffect = trapActive && trapTriggeredNodes.some(n => n.x === optimalExit.x && n.y === optimalExit.y);
    if (isTrapEffect && Math.random() < 0.65) {
      // Trap inhibits exit relocation!
      SoundEngine.playNearMiss();
      createParticleExplosion(currentExit.x, currentExit.y, colors.trap, 20);
      return currentExit; // stays where it is
    }

    if (optimalExit.x !== currentExit.x || optimalExit.y !== currentExit.y) {
      onExitRelocated(pattern, previousExitPos, optimalExit);
      createParticleExplosion(optimalExit.x, optimalExit.y, colors.exit, 15);
      
      // Portal swoosh audio depending on pattern style
      if (pattern === EscapePattern.TELEPORT) {
        SoundEngine.playTeleport();
      } else {
        SoundEngine.playTriggerCharge();
      }
    }

    return optimalExit;
  };

  // Human key input handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Deny standard gameplay inputs during automated planned paths
      if (plannedPath.length > 0) return;

      let dx = 0;
      let dy = 0;

      switch(e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          dy = -1;
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          dy = 1;
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          dx = -1;
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          dx = 1;
          break;
        default:
          return; // Ignore other buttons
      }

      e.preventDefault();

      // Implement movement factor with option to DASH (doubles jump space)
      let stepSize = 1;
      if (dashUsed) {
        stepSize = 2;
        SoundEngine.playDash();
      }

      const nextTarget = {
        x: playerPos.x + dx * stepSize,
        y: playerPos.y + dy * stepSize
      };

      // Wrap-around bounds or clamp? Clamp feels more puzzle-strategic!
      nextTarget.x = Math.max(0, Math.min(level.gridSize - 1, nextTarget.x));
      nextTarget.y = Math.max(0, Math.min(level.gridSize - 1, nextTarget.y));

      // Guard checking wall collision
      const hitsWall = obstacles.some(obs => obs.x === nextTarget.x && obs.y === nextTarget.y);
      if (hitsWall) {
        SoundEngine.playFailure();
        return;
      }

      if (nextTarget.x !== playerPos.x || nextTarget.y !== playerPos.y) {
        // Trigger exit relocator
        setExitPos(prev => {
          const nextExit = handleExitDecision(prev, decoys, nextTarget);
          return nextExit;
        });

        setPlayerPos(nextTarget);
        SoundEngine.playClick();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerPos, exitPos, level, obstacles, dashUsed, trapActive, trapTriggeredNodes, plannedPath]);

  // Handle pathfinder movement interval execution (smooth navigation for clicks)
  useEffect(() => {
    if (plannedPath.length === 0) return;
    
    // Smooth grid navigation speed
    const intervalTime = level.isPredictive ? 160 : 220; 
    
    const timer = setTimeout(() => {
      if (pathStepIndex >= plannedPath.length) {
        // Path complete
        setPlannedPath([]);
        setPathStepIndex(0);
        return;
      }

      const nextStep = plannedPath[pathStepIndex];
      
      // Let the exit react to this progressive step index
      setExitPos(prev => {
        return handleExitDecision(prev, decoys, nextStep);
      });

      setPlayerPos(nextStep);
      SoundEngine.playClick();
      setPathStepIndex(prev => prev + 1);

    }, intervalTime);

    return () => clearTimeout(timer);
  }, [plannedPath, pathStepIndex, playerPos, exitPos]);

  // Simple BFS pathfinder for intelligent navigation to clicked nodes
  const findPath = (start: Position, end: Position): Position[] => {
    const queue: Position[][] = [[start]];
    const visited = new Set<string>();
    visited.add(`${start.x},${start.y}`);

    const dirOptions = [
      { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }
    ];

    while (queue.length > 0) {
      const path = queue.shift()!;
      const current = path[path.length - 1];

      if (current.x === end.x && current.y === end.y) {
        // Return full path excluding the starting point
        return path.slice(1);
      }

      for (const dir of dirOptions) {
        const nextNode = { x: current.x + dir.x, y: current.y + dir.y };
        
        // Bounds checking
        if (
          nextNode.x >= 0 && nextNode.x < level.gridSize &&
          nextNode.y >= 0 && nextNode.y < level.gridSize
        ) {
          const key = `${nextNode.x},${nextNode.y}`;
          const isObstacle = obstacles.some(obs => obs.x === nextNode.x && obs.y === nextNode.y);

          if (!visited.has(key) && !isObstacle) {
            visited.add(key);
            queue.push([...path, nextNode]);
          }
        }
      }
    }

    return []; // No path found
  };

  // Canvas Click / Mouse Interactions
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    
    // Calculate node coordinates click index
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const clickedX = Math.floor(x / cellSize);
    const clickedY = Math.floor(y / cellSize);

    if (
      clickedX >= 0 && clickedX < level.gridSize &&
      clickedY >= 0 && clickedY < level.gridSize
    ) {
      // Block click on exact obstacle
      const hitObstacle = obstacles.some(obs => obs.x === clickedX && obs.y === clickedY);
      if (hitObstacle) {
        SoundEngine.playFailure();
        return;
      }

      // Compute tactical path
      const path = findPath(playerPos, { x: clickedX, y: clickedY });
      if (path.length > 0) {
        setPlannedPath(path);
        setPathStepIndex(0);
      } else {
        SoundEngine.playFailure();
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Basic Touch drag coordinate helper for robust mobile experience
    if (controlPreset.inputType !== 'TOUCH') return;
    
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const gx = Math.floor(x / cellSize);
    const gy = Math.floor(y / cellSize);

    if (gx >= 0 && gx < level.gridSize && gy >= 0 && gy < level.gridSize) {
      const path = findPath(playerPos, { x: gx, y: gy });
      if (path.length > 0) {
        setPlannedPath(path);
        setPathStepIndex(0);
      }
    }
  };

  // Mouse hover listener to track future target and project light trails
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const gx = Math.floor(x / cellSize);
    const gy = Math.floor(y / cellSize);

    if (gx >= 0 && gx < level.gridSize && gy >= 0 && gy < level.gridSize) {
      setHoverGridPos({ x: gx, y: gy });
    } else {
      setHoverGridPos(null);
    }
  };

  const handleMouseLeave = () => {
    setHoverGridPos(null);
  };

  // Active loop for Particle System, Prediction vector, Floating mesh grids
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      // Clear
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, dimensions.width, dimensions.height);

      // --- 1. RENDER FUTURISTIC ANIMATED METRIC GRID LINES ---
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      
      // Horizontal lines
      for (let i = 0; i <= level.gridSize; i++) {
        const y = i * cellSize;
        ctx.beginPath();
        // Dynamic horizontal sweep illumination
        ctx.moveTo(0, y);
        ctx.lineTo(dimensions.width, y);
        ctx.stroke();
      }
      
      // Vertical lines
      for (let i = 0; i <= level.gridSize; i++) {
        const x = i * cellSize;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, dimensions.height);
        ctx.stroke();
      }

      // --- 2. RENDER TRAPS & ACTIVE FIELD OBSTACLES ---
      obstacles.forEach(obs => {
        // Block shadow
        ctx.fillStyle = colors.obstacle;
        ctx.fillRect(
          obs.x * cellSize + 2, 
          obs.y * cellSize + 2, 
          cellSize - 4, 
          cellSize - 4
        );
        // Highlight stroke border
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.strokeRect(
          obs.x * cellSize + 2, 
          obs.y * cellSize + 2, 
          cellSize - 4, 
          cellSize - 4
        );
      });

      // Render Active slow Trap Nodes
      if (trapActive) {
        ctx.strokeStyle = colors.trap;
        ctx.lineWidth = 2;
        trapTriggeredNodes.forEach(node => {
          const cx = (node.x + 0.5) * cellSize;
          const cy = (node.y + 0.5) * cellSize;
          ctx.beginPath();
          ctx.arc(cx, cy, cellSize * 0.4, 0, Math.PI * 2);
          ctx.stroke();
          
          ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
          ctx.beginPath();
          ctx.arc(cx, cy, cellSize * 0.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // --- 3. PATH PLANNING INDICATOR (GLOWING MOUSE LINE PATH) ---
      if (hoverGridPos && (hoverGridPos.x !== playerPos.x || hoverGridPos.y !== playerPos.y)) {
        const path = findPath(playerPos, hoverGridPos);
        if (path.length > 0) {
          ctx.strokeStyle = colors.pathLine;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([4, 4]);
          
          ctx.beginPath();
          ctx.moveTo((playerPos.x + 0.5) * cellSize, (playerPos.y + 0.5) * cellSize);
          path.forEach(pt => {
            ctx.lineTo((pt.x + 0.5) * cellSize, (pt.y + 0.5) * cellSize);
          });
          ctx.stroke();
          ctx.setLineDash([]); // Reset line style
          
          // Outer selector highlight
          ctx.strokeStyle = colors.pathLine;
          ctx.lineWidth = 1;
          ctx.strokeRect(
            hoverGridPos.x * cellSize + 4, 
            hoverGridPos.y * cellSize + 4, 
            cellSize - 8, 
            cellSize - 8
          );
        }
      }

      // --- 4. RENDER PREDICTION RADAR / SENSOR FORCEFIELD around exit ---
      const pulsate = 1 + Math.sin(Date.now() * 0.005) * 0.1;
      const sensorRadiusPx = level.detectionRadius * cellSize;
      const exitCx = (exitPos.x + 0.5) * cellSize;
      const exitCy = (exitPos.y + 0.5) * cellSize;
      
      // Glowing aura
      const safeGrad = ctx.createRadialGradient(
        exitCx, exitCy, 10,
        exitCx, exitCy, sensorRadiusPx * pulsate
      );
      safeGrad.addColorStop(0, colors.exitGlow);
      safeGrad.addColorStop(0.3, colors.safetyField);
      safeGrad.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = safeGrad;
      ctx.beginPath();
      ctx.arc(exitCx, exitCy, sensorRadiusPx * pulsate, 0, Math.PI * 2);
      ctx.fill();

      // Outer Radar ring border
      ctx.strokeStyle = colors.exitGlow;
      ctx.lineWidth = 0.5;
      ctx.setLineDash([6, 12]);
      ctx.beginPath();
      ctx.arc(exitCx, exitCy, sensorRadiusPx * pulsate, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // --- 5. REAL-TIME TRAJECTORY PREDICTION LINE LOGIC ---
      // Draw predictive intercept ray from player pointing in direction of their inertia
      if (lastPlayerMovementsRef.current.length >= 2) {
        const hist = lastPlayerMovementsRef.current;
        const p1 = hist[hist.length - 2];
        const p2 = hist[hist.length - 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;

        if (dx !== 0 || dy !== 0) {
          // Slowly fade prediction line in to represent the AI computing trajectory
          predictionLineAlphaRef.current = Math.min(0.6, predictionLineAlphaRef.current + 0.02);
          
          ctx.strokeStyle = colors.prediction;
          ctx.globalAlpha = predictionLineAlphaRef.current;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 5]);

          const pCx = (p2.x + 0.5) * cellSize;
          const pCy = (p2.y + 0.5) * cellSize;
          
          ctx.beginPath();
          ctx.moveTo(pCx, pCy);
          // Draw projected vector arrow
          ctx.lineTo(pCx + dx * cellSize * 2, pCy + dy * cellSize * 2);
          ctx.stroke();
          
          // Draw prediction intersection target
          ctx.fillStyle = colors.prediction;
          ctx.beginPath();
          ctx.arc(pCx + dx * cellSize * 2, pCy + dy * cellSize * 2, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.setLineDash([]);
          ctx.globalAlpha = 1.0;
        }
      } else {
        predictionLineAlphaRef.current = Math.max(0, predictionLineAlphaRef.current - 0.02);
      }

      // --- 6. RENDER DECOY PORTALS (Phase 3+) ---
      decoys.forEach(decoy => {
        if (!decoy.isActive) return;
        const dCx = (decoy.x + 0.5) * cellSize;
        const dCy = (decoy.y + 0.5) * cellSize;

        // Decoys pulsating rings
        ctx.strokeStyle = colors.decoy;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const decoyPulse = 1 + Math.sin(Date.now() * 0.007) * 0.08;
        ctx.arc(dCx, dCy, cellSize * 0.28 * decoyPulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(234, 179, 8, 0.1)';
        ctx.beginPath();
        ctx.arc(dCx, dCy, cellSize * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      });

      // --- 7. RENDER THE LIVING PORTAL EXIT CORE (Floating Shape/Mesh) ---
      portalAnimationAngleRef.current += 0.025;
      const angle = portalAnimationAngleRef.current;
      
      // Floating geometrical beacons inside exit portal
      ctx.strokeStyle = colors.exit;
      ctx.lineWidth = 2.5;
      
      // Draw rotating shifting triangle/nested pentagrams
      ctx.save();
      ctx.translate(exitCx, exitCy);
      ctx.rotate(angle);
      
      ctx.beginPath();
      const radius = cellSize * 0.35 * pulsate;
      // Drawing nested diamond / vector geometric matrix
      for (let i = 0; i < 4; i++) {
        const theta = (i * Math.PI) / 2;
        const targetX = Math.cos(theta) * radius;
        const targetY = Math.sin(theta) * radius;
        if (i === 0) ctx.moveTo(targetX, targetY);
        else ctx.lineTo(targetX, targetY);
      }
      ctx.closePath();
      ctx.stroke();

      // Core anchor beam
      ctx.fillStyle = colors.text;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.25, 0, Math.PI*2);
      ctx.fill();

      ctx.restore();

      // --- 8. RENDER ACTIVE PLAYER AVATAR ---
      const playerCx = (playerPos.x + 0.5) * cellSize;
      const playerCy = (playerPos.y + 0.5) * cellSize;
      
      // Outer aura sweep depending on dash cooldown or speed mode
      ctx.fillStyle = colors.playerGlow;
      ctx.beginPath();
      const dashScale = dashUsed ? 1.4 : 1.0;
      ctx.arc(playerCx, playerCy, cellSize * 0.38 * dashScale, 0, Math.PI * 2);
      ctx.fill();

      // Center vector node
      ctx.fillStyle = colors.player;
      ctx.beginPath();
      ctx.arc(playerCx, playerCy, cellSize * 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Interactive clean layout border
      ctx.strokeStyle = colors.text;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(playerCx, playerCy, cellSize * 0.22, 0, Math.PI * 2);
      ctx.stroke();

      // --- 9. RENDER DYNAMIC PARTICLE BUFFER ---
      particlesRef.current.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life++;

        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        // Custom glow overlay
        if (p.glowing) {
          ctx.strokeStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 4;
        }

        // Wipe dead particles
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(idx, 1);
        }
      });
      ctx.globalAlpha = 1.0;
      ctx.shadowBlur = 0; // reset blur

      // Frame loop recursion
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [playerPos, exitPos, decoys, obstacles, dimensions, cellSize, colors, level, hoverGridPos, trapActive, trapTriggeredNodes]);

  return (
    <div 
      ref={containerRef} 
      className="relative w-full h-full flex items-center justify-center p-2 overflow-hidden"
      style={{ minHeight: '380px' }}
      id="gameboard-canvas-wrapper"
    >
      <canvas 
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        onClick={handleCanvasClick}
        onPointerDown={handlePointerDown}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="rounded-none cursor-crosshair border border-[#444444] bg-[#050505] shadow-2xl touch-none transition-all duration-300"
        id="cyber-gameboard-canvas"
      />

      {/* Floating active sensor notifications */}
      {trapActive && (
        <div className="absolute top-4 left-4 bg-[#050505] border border-white px-3 py-1 rounded-none text-xs text-white font-mono select-none pointer-events-none animate-pulse flex items-center gap-1.5 shadow-lg">
          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          <span>TRAP IMPULSE FIELD ACTIVE</span>
        </div>
      )}

      {dashUsed && (
        <div className="absolute top-4 right-4 bg-[#050505] border border-[#00f2ff] px-3 py-1 rounded-none text-xs text-[#00f2ff] font-mono select-none pointer-events-none animate-pulse flex items-center gap-1.5 shadow-lg">
          <span className="w-2 h-2 rounded-full bg-[#00f2ff] animate-ping" />
          <span>MOMENTUM BOOST ACTIVATED</span>
        </div>
      )}
    </div>
  );
}
