import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Palette,
  Play,
  RotateCcw,
  RotateCw,
  Save,
  ShoppingBag,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CERAMIC_GLAZES,
  CupStyleId,
  DRINK_BASES,
  DUST_POWDERS,
  DrinkBaseId,
  DustPowderId,
  GuidePatternId,
  PourAction,
  PourToolId,
  STENCIL_PATTERNS,
  SavedPour,
  StencilPatternId,
  VesselConfig,
} from '../types/coffee';
import {
  LatteFluidEngine,
  SnapshotState,
  drawStencilShape,
  generateDemoPourActions,
} from '../engine/LatteFluidEngine';
import { coffeeSound } from '../engine/SoundFX';

export interface ActiveCupExport {
  baseId: DrinkBaseId;
  vessel: VesselConfig;
  imageDataUrl: string;
  usedChocSauce: boolean;
  usedCaramelSauce: boolean;
  usedDusting: DustPowderId | null;
  title: string;
}

interface PourStudioProps {
  onSavePour: (pour: SavedPour) => void;
  onOrderCup: (cup: ActiveCupExport) => void;
  replayRequest: SavedPour | null;
  onReplayConsumed: () => void;
  initialBaseId?: DrinkBaseId;
}

const CANVAS_SIZE = 600;

interface CoachPhase {
  label: string;
  detail: string;
  mode: 'high' | 'low';
  startFrac: number;
  endFrac: number;
}

const COACH_PHASES: Record<Exclude<GuidePatternId, 'none'>, CoachPhase[]> = {
  heart: [
    {
      label: '1. High Circle',
      detail: 'Start high to sink milk beneath the crema and set an even canvas.',
      mode: 'high',
      startFrac: 0,
      endFrac: 0.28,
    },
    {
      label: '2. Drop Low & Bloom',
      detail: 'Bring pitcher spout down near the surface — white foam blossoms outward.',
      mode: 'low',
      startFrac: 0.28,
      endFrac: 0.72,
    },
    {
      label: '3. Lift High & Pull Through',
      detail: 'Raise pitcher high (hold Shift) and pull cleanly through the center to form the heart tip.',
      mode: 'high',
      startFrac: 0.72,
      endFrac: 1,
    },
  ],
  tulip: [
    {
      label: '1. First Base Push',
      detail: 'Pour low near the lower-center and gently push upward to form the wide base petal.',
      mode: 'low',
      startFrac: 0,
      endFrac: 0.3,
    },
    {
      label: '2. Second Stack',
      detail: 'Pause briefly, then pour low slightly higher to wrap a second crisp petal inside the first.',
      mode: 'low',
      startFrac: 0.3,
      endFrac: 0.56,
    },
    {
      label: '3. Top Crown Dot',
      detail: 'Drop a delicate third low pour near the top center.',
      mode: 'low',
      startFrac: 0.56,
      endFrac: 0.76,
    },
    {
      label: '4. High Cut-Through',
      detail: 'Lift spout high and draw straight down across all three stacks.',
      mode: 'high',
      startFrac: 0.76,
      endFrac: 1,
    },
  ],
  rosetta: [
    {
      label: '1. Wiggle Low & Retreat',
      detail: 'Hold spout low and rock side-to-side smoothly while drifting upward to fan out leaves.',
      mode: 'low',
      startFrac: 0,
      endFrac: 0.62,
    },
    {
      label: '2. Crown Heart',
      detail: 'Pause the wiggle at the top to bloom a small white leaf heart.',
      mode: 'low',
      startFrac: 0.62,
      endFrac: 0.78,
    },
    {
      label: '3. High Stem Pull',
      detail: 'Lift high and slice straight down the spine to pull every leaf inward.',
      mode: 'high',
      startFrac: 0.78,
      endFrac: 1,
    },
  ],
  swan: [
    {
      label: '1. Feathered Wing',
      detail: 'Wiggle gently on the left side while gliding upward to create the layered wing.',
      mode: 'low',
      startFrac: 0,
      endFrac: 0.44,
    },
    {
      label: '2. Sweep S-Neck',
      detail: 'Lift slightly and glide smoothly from the wing base up along a graceful right curve.',
      mode: 'low',
      startFrac: 0.44,
      endFrac: 0.76,
    },
    {
      label: '3. Head & Beak Cut',
      detail: 'Drop a tiny low foam heart at the top, then flick high to the right for the beak.',
      mode: 'high',
      startFrac: 0.76,
      endFrac: 1,
    },
  ],
};

function sampleCoachPoint(
  pattern: Exclude<GuidePatternId, 'none'>,
  tNorm: number
): { nx: number; ny: number; mode: 'high' | 'low' } {
  const t = ((tNorm % 1) + 1) % 1;
  if (pattern === 'heart') {
    if (t < 0.28) {
      const p = t / 0.28;
      const a = p * Math.PI * 2;
      return { nx: Math.cos(a) * 0.26, ny: Math.sin(a) * 0.26, mode: 'high' };
    }
    if (t < 0.72) {
      const p = (t - 0.28) / 0.44;
      return {
        nx: Math.sin(p * Math.PI * 4) * 0.05,
        ny: -0.08 + p * 0.08,
        mode: 'low',
      };
    }
    const p = (t - 0.72) / 0.28;
    return { nx: 0, ny: -0.36 + p * 0.96, mode: 'high' };
  }

  if (pattern === 'tulip') {
    if (t < 0.3) {
      const p = t / 0.3;
      return { nx: Math.sin(p * Math.PI * 2) * 0.02, ny: 0.22 - p * 0.16, mode: 'low' };
    }
    if (t < 0.56) {
      const p = (t - 0.3) / 0.26;
      return { nx: Math.sin(p * Math.PI * 2) * 0.02, ny: -0.02 - p * 0.13, mode: 'low' };
    }
    if (t < 0.76) {
      const p = (t - 0.56) / 0.2;
      return { nx: 0, ny: -0.22 - p * 0.12, mode: 'low' };
    }
    const p = (t - 0.76) / 0.24;
    return { nx: 0, ny: -0.46 + p * 1.06, mode: 'high' };
  }

  if (pattern === 'rosetta') {
    if (t < 0.62) {
      const p = t / 0.62;
      return {
        nx: Math.sin(p * Math.PI * 9) * 0.24 * (1 - p * 0.35),
        ny: 0.28 - p * 0.58,
        mode: 'low',
      };
    }
    if (t < 0.78) {
      return { nx: 0, ny: -0.35, mode: 'low' };
    }
    const p = (t - 0.78) / 0.22;
    return { nx: 0, ny: -0.46 + p * 1.1, mode: 'high' };
  }

  // Swan
  if (t < 0.44) {
    const p = t / 0.44;
    return {
      nx: -0.18 + Math.sin(p * Math.PI * 6) * 0.13 * (1 - p * 0.35) + p * 0.12,
      ny: 0.26 - p * 0.34,
      mode: 'low',
    };
  }
  if (t < 0.76) {
    const p = (t - 0.44) / 0.32;
    return {
      nx: -0.04 + Math.sin(p * Math.PI * 1.25) * 0.28,
      ny: 0.22 - p * 0.62,
      mode: 'low',
    };
  }
  const p = (t - 0.76) / 0.24;
  return {
    nx: 0.14 + p * 0.24,
    ny: -0.43 + p * 0.15,
    mode: 'high',
  };
}

export default function PourStudio({
  onSavePour,
  onOrderCup,
  replayRequest,
  onReplayConsumed,
  initialBaseId = 'espresso',
}: PourStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LatteFluidEngine | null>(null);
  const actionsRef = useRef<PourAction[]>([]);
  const undoStackRef = useRef<SnapshotState[]>([]);
  const strokeStartTimeRef = useRef<number>(0);

  // Studio controls
  const [baseId, setBaseId] = useState<DrinkBaseId>(initialBaseId);
  const [tool, setTool] = useState<PourToolId>('pitcher');
  const [pourHeight, setPourHeight] = useState<number>(0.16);
  const [flowRate, setFlowRate] = useState<number>(0.78);
  const [etchWidth, setEtchWidth] = useState<number>(0.42);
  const [spoonSize, setSpoonSize] = useState<number>(0.5);
  const [guide, setGuide] = useState<GuidePatternId>('tulip');
  const [showVesselDrawer, setShowVesselDrawer] = useState<boolean>(false);

  // Stencil state
  const [stencilPattern, setStencilPattern] = useState<StencilPatternId>('snowflake');
  const [dustPowder, setDustPowder] = useState<DustPowderId>('cocoa');
  const [stencilScale, setStencilScale] = useState<number>(0.85);
  const [stencilRotation, setStencilRotation] = useState<number>(0);

  // Vessel state
  const [vessel, setVessel] = useState<VesselConfig>({
    outerGlazeId: 'bone',
    innerGlazeId: 'bone',
    style: 'tulip',
    handleAngle: 0,
  });

  // Runtime state
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [fillPercent, setFillPercent] = useState<number>(36);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [hasPoured, setHasPoured] = useState<boolean>(false);
  const [isReplaying, setIsReplaying] = useState<boolean>(false);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2>(1);
  const [shiftHeld, setShiftHeld] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pourTitle, setPourTitle] = useState<string>('');
  const [activeCoachPhaseIdx, setActiveCoachPhaseIdx] = useState<number>(0);

  // Smooth pitcher + ripples + pointer animation refs
  const isPointerDownRef = useRef(false);
  const pointerPosRef = useRef<{ nx: number; ny: number; active: boolean }>({
    nx: 0.05,
    ny: 0.05,
    active: false,
  });
  const pitcherAnimRef = useRef<{
    nx: number;
    ny: number;
    tilt: number;
    height: number;
    flow: number;
    pouring: boolean;
  }>({ nx: 0.42, ny: -0.35, tilt: 0, height: 0.16, flow: 0.78, pouring: false });
  const ripplesRef = useRef<{ nx: number; ny: number; age: number; maxR: number }[]>([]);
  const lastNormRef = useRef<{ nx: number; ny: number }>({ nx: 0, ny: 0 });
  const replayStateRef = useRef<{
    active: boolean;
    actions: PourAction[];
    index: number;
    elapsedMs: number;
    speed: number;
  }>({ active: false, actions: [], index: 0, elapsedMs: 0, speed: 1 });

  const stateRef = useRef({
    tool,
    pourHeight,
    flowRate,
    etchWidth,
    spoonSize,
    guide,
    vessel,
    stencilPattern,
    dustPowder,
    stencilScale,
    stencilRotation,
    shiftHeld,
  });

  useEffect(() => {
    stateRef.current = {
      tool,
      pourHeight,
      flowRate,
      etchWidth,
      spoonSize,
      guide,
      vessel,
      stencilPattern,
      dustPowder,
      stencilScale,
      stencilRotation,
      shiftHeld,
    };
  }, [
    tool,
    pourHeight,
    flowRate,
    etchWidth,
    spoonSize,
    guide,
    vessel,
    stencilPattern,
    dustPowder,
    stencilScale,
    stencilRotation,
    shiftHeld,
  ]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    setBaseId(initialBaseId);
    if (engineRef.current && actionsRef.current.length === 0) {
      engineRef.current.reset(initialBaseId);
    }
  }, [initialBaseId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Shift') setShiftHeld(true);
      if (e.key === 'w' || e.key === 'W') {
        setPourHeight((h) => Math.min(1, Number((h + 0.1).toFixed(2))));
      } else if (e.key === 's' || e.key === 'S') {
        setPourHeight((h) => Math.max(0, Number((h - 0.1).toFixed(2))));
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main 60fps Fluid + Animated Pitcher + Pouring Coach Loop
  useEffect(() => {
    const engine = new LatteFluidEngine();
    engine.reset(baseId);
    engineRef.current = engine;

    let rafId = 0;
    let lastTime = performance.now();
    let rippleCooldown = 0;

    const frame = (now: number) => {
      const dtMs = Math.min(40, now - lastTime);
      lastTime = now;

      const s = stateRef.current;
      const effectiveHeight = s.shiftHeld ? 0.92 : s.pourHeight;
      const rep = replayStateRef.current;

      let activePouring = false;
      let targetNx = pointerPosRef.current.active ? pointerPosRef.current.nx : 0.45;
      let targetNy = pointerPosRef.current.active ? pointerPosRef.current.ny : -0.35;
      let targetHeight = effectiveHeight;
      let targetFlow = s.flowRate;

      if (rep.active) {
        rep.elapsedMs += dtMs * rep.speed;
        while (rep.index < rep.actions.length && rep.actions[rep.index].t <= rep.elapsedMs) {
          const act = rep.actions[rep.index];
          engine.executeAction(act);
          if (act.type === 'pour') {
            pointerPosRef.current = { nx: act.nx, ny: act.ny, active: true };
            targetNx = act.nx;
            targetNy = act.ny;
            targetHeight = act.height;
            targetFlow = act.flow;
            activePouring = true;
          }
          rep.index++;
        }
        // Keep pouring visual smoothly active between closely spaced replay frames
        const prevAct = rep.actions[Math.max(0, rep.index - 1)];
        if (prevAct && prevAct.type === 'pour' && rep.elapsedMs - prevAct.t < 90) {
          activePouring = true;
          targetNx = prevAct.nx;
          targetNy = prevAct.ny;
          targetHeight = prevAct.height;
          targetFlow = prevAct.flow;
          coffeeSound.updatePour(prevAct.height, prevAct.flow);
        }
        if (rep.index >= rep.actions.length) {
          rep.active = false;
          pointerPosRef.current.active = false;
          coffeeSound.stopPour();
          setIsReplaying(false);
        }
      } else if (isPointerDownRef.current && s.tool === 'pitcher') {
        const { nx, ny } = pointerPosRef.current;
        const dx = nx - lastNormRef.current.nx;
        const dy = ny - lastNormRef.current.ny;
        lastNormRef.current = { nx, ny };

        const action: PourAction = {
          type: 'pour',
          t: Math.round(now - strokeStartTimeRef.current),
          nx,
          ny,
          vx: dx,
          vy: dy,
          height: effectiveHeight,
          flow: s.flowRate,
        };
        engine.executeAction(action);
        actionsRef.current.push(action);
        coffeeSound.updatePour(effectiveHeight, s.flowRate);
        activePouring = true;
        targetNx = nx;
        targetNy = ny;
        targetHeight = effectiveHeight;
        targetFlow = s.flowRate;
      }

      // Smoothly interpolate animated stainless-steel pitcher position, tilt, and height
      const pAnim = pitcherAnimRef.current;
      const lerp = Math.min(1, dtMs * 0.018);
      pAnim.nx += (targetNx - pAnim.nx) * lerp;
      pAnim.ny += (targetNy - pAnim.ny) * lerp;
      pAnim.height += (targetHeight - pAnim.height) * lerp;
      pAnim.flow += (targetFlow - pAnim.flow) * lerp;
      pAnim.tilt += ((activePouring ? 1 : 0) - pAnim.tilt) * Math.min(1, dtMs * 0.015);
      pAnim.pouring = activePouring;

      // Spawn delicate surface ripples where the milk stream meets the crema
      rippleCooldown -= dtMs;
      if (activePouring && rippleCooldown <= 0) {
        ripplesRef.current.push({
          nx: pAnim.nx,
          ny: pAnim.ny,
          age: 0,
          maxR: 0.08 + targetFlow * 0.1 * (1 - targetHeight * 0.45),
        });
        rippleCooldown = 95;
      }
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        ripplesRef.current[i].age += dtMs / 460;
        if (ripplesRef.current[i].age >= 1) {
          ripplesRef.current.splice(i, 1);
        }
      }

      // Update animated pouring coach progress (loops cleanly every 6.8 seconds)
      const coachProgress = (now % 6800) / 6800;
      if (s.guide !== 'none') {
        const phases = COACH_PHASES[s.guide];
        const idx = phases.findIndex((ph) => coachProgress >= ph.startFrac && coachProgress < ph.endFrac);
        const safeIdx = idx === -1 ? phases.length - 1 : idx;
        setActiveCoachPhaseIdx((prev) => (prev !== safeIdx ? safeIdx : prev));
      }

      // Step physics
      engine.step(0.88);

      // Render ceramic cup + animated coach + animated pitcher + milk stream
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          engine.renderToCanvas(ctx, CANVAS_SIZE, CANVAS_SIZE, s.vessel);
          renderStudioAnimations(
            ctx,
            CANVAS_SIZE,
            s,
            pointerPosRef.current,
            pAnim,
            ripplesRef.current,
            coachProgress,
            rep.active
          );
        }
      }

      const nextFill = Math.round(engine.fillLevel * 100);
      setFillPercent((prev) => (prev !== nextFill ? nextFill : prev));

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      coffeeSound.stopPour();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getNormalizedCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { nx: 0, ny: 0, inCup: false };
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * CANVAS_SIZE;
    const py = ((clientY - rect.top) / rect.height) * CANVAS_SIZE;
    const cx = CANVAS_SIZE * 0.5;
    const cy = CANVAS_SIZE * 0.5;
    const styleScale = vessel.style === 'bowl' ? 1.05 : vessel.style === 'cortado' ? 0.88 : 0.98;
    const outerR = CANVAS_SIZE * 0.355 * styleScale;
    const rimT = vessel.style === 'cortado' ? outerR * 0.065 : outerR * 0.095;
    const liquidR = outerR - rimT;

    const nx = (px - cx) / liquidR;
    const ny = (py - cy) / liquidR;
    return { nx, ny, inCup: Math.hypot(nx, ny) <= 0.98 };
  };

  const pushUndoSnapshot = () => {
    const engine = engineRef.current;
    if (!engine) return;
    undoStackRef.current.push(engine.captureSnapshot(actionsRef.current.length));
    if (undoStackRef.current.length > 18) undoStackRef.current.shift();
    setCanUndo(true);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (replayStateRef.current.active) return;
    const { nx, ny, inCup } = getNormalizedCoords(e.clientX, e.clientY);
    if (!inCup) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const engine = engineRef.current;
    if (!engine) return;

    if (tool === 'stencil') {
      handleApplyStencil();
      return;
    }

    pushUndoSnapshot();
    if (actionsRef.current.length === 0) {
      strokeStartTimeRef.current = performance.now();
    } else {
      const lastT = actionsRef.current[actionsRef.current.length - 1].t;
      strokeStartTimeRef.current = performance.now() - lastT - 40;
    }

    isPointerDownRef.current = true;
    pointerPosRef.current = { nx, ny, active: true };
    lastNormRef.current = { nx, ny };
    setHasPoured(true);

    if (tool === 'pitcher') {
      const effectiveHeight = shiftHeld ? 0.92 : pourHeight;
      coffeeSound.startPour(effectiveHeight, flowRate);
    } else if (tool === 'foam_spoon') {
      const action: PourAction = {
        type: 'spoon',
        t: Math.round(performance.now() - strokeStartTimeRef.current),
        nx,
        ny,
        radius: spoonSize,
      };
      engine.executeAction(action);
      actionsRef.current.push(action);
      coffeeSound.playCeramicChime();
    } else if (tool === 'choc_sauce' || tool === 'caramel_sauce') {
      const action: PourAction = {
        type: 'sauce',
        t: Math.round(performance.now() - strokeStartTimeRef.current),
        sauce: tool === 'choc_sauce' ? 'choc' : 'caramel',
        nx,
        ny,
        vx: 0,
        vy: 0,
      };
      engine.executeAction(action);
      actionsRef.current.push(action);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { nx, ny, inCup } = getNormalizedCoords(e.clientX, e.clientY);
    pointerPosRef.current = { nx, ny, active: inCup };

    if (!isPointerDownRef.current || replayStateRef.current.active) return;
    const engine = engineRef.current;
    if (!engine || !inCup) return;

    const dx = nx - lastNormRef.current.nx;
    const dy = ny - lastNormRef.current.ny;

    if (tool === 'etch_pen') {
      lastNormRef.current = { nx, ny };
      const action: PourAction = {
        type: 'etch',
        t: Math.round(performance.now() - strokeStartTimeRef.current),
        nx,
        ny,
        vx: dx,
        vy: dy,
        width: etchWidth,
      };
      engine.executeAction(action);
      actionsRef.current.push(action);
    } else if (tool === 'choc_sauce' || tool === 'caramel_sauce') {
      lastNormRef.current = { nx, ny };
      const action: PourAction = {
        type: 'sauce',
        t: Math.round(performance.now() - strokeStartTimeRef.current),
        sauce: tool === 'choc_sauce' ? 'choc' : 'caramel',
        nx,
        ny,
        vx: dx,
        vy: dy,
      };
      engine.executeAction(action);
      actionsRef.current.push(action);
    }
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
    coffeeSound.stopPour();
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (tool !== 'pitcher') return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setPourHeight((h) => Math.max(0, Math.min(1, Number((h + delta).toFixed(2)))));
  };

  const handleNewCup = useCallback(
    (nextBase: DrinkBaseId = baseId) => {
      replayStateRef.current.active = false;
      setIsReplaying(false);
      coffeeSound.stopPour();
      const engine = engineRef.current;
      if (!engine) return;
      engine.reset(nextBase);
      actionsRef.current = [];
      undoStackRef.current = [];
      setCanUndo(false);
      setHasPoured(false);
      setFillPercent(36);
      coffeeSound.playCeramicChime();
    },
    [baseId]
  );

  const handleBaseChange = (nextBase: DrinkBaseId) => {
    setBaseId(nextBase);
    const engine = engineRef.current;
    if (engine) engine.baseId = nextBase;
  };

  const handleUndo = () => {
    const engine = engineRef.current;
    const prev = undoStackRef.current.pop();
    if (!engine || !prev) return;
    engine.restoreSnapshot(prev);
    actionsRef.current = actionsRef.current.slice(0, prev.actionsCount);
    setCanUndo(undoStackRef.current.length > 0);
    setHasPoured(actionsRef.current.length > 0);
  };

  const handleApplyStencil = () => {
    const engine = engineRef.current;
    if (!engine) return;
    pushUndoSnapshot();
    const lastT = actionsRef.current.length > 0 ? actionsRef.current[actionsRef.current.length - 1].t + 80 : 0;
    const action: PourAction = {
      type: 'stencil',
      t: lastT,
      pattern: stencilPattern,
      powder: dustPowder,
      scale: stencilScale,
      rotation: stencilRotation,
    };
    engine.executeAction(action);
    actionsRef.current.push(action);
    setHasPoured(true);
    coffeeSound.playDustPuff();
    showToast('Stencil dusting applied');
  };

  const startReplaySequence = useCallback(
    (actionsToPlay: PourAction[], replayBase: DrinkBaseId, speed: 1 | 2 = replaySpeed) => {
      const engine = engineRef.current;
      if (!engine || actionsToPlay.length === 0) return;

      setBaseId(replayBase);
      engine.reset(replayBase);
      actionsRef.current = [...actionsToPlay];
      undoStackRef.current = [];
      setCanUndo(false);
      setHasPoured(true);
      setIsReplaying(true);

      replayStateRef.current = {
        active: true,
        actions: actionsToPlay,
        index: 0,
        elapsedMs: 0,
        speed,
      };
      coffeeSound.startPour(0.3, 0.72);
    },
    [replaySpeed]
  );

  useEffect(() => {
    if (!replayRequest) return;
    setVessel(replayRequest.vessel);
    setPourTitle(replayRequest.title);
    setGuide('none');
    startReplaySequence(replayRequest.actions, replayRequest.baseId, 1);
    onReplayConsumed();
  }, [replayRequest, startReplaySequence, onReplayConsumed]);

  const handleDemoPour = (pattern: 'heart' | 'tulip' | 'rosetta' | 'swan') => {
    const demoActions = generateDemoPourActions(pattern);
    const labels = {
      heart: 'Classic Heart',
      tulip: 'Three-Stack Tulip',
      rosetta: 'Velvet Rosetta',
      swan: 'Graceful Swan',
    };
    setPourTitle(labels[pattern]);
    setTool('pitcher');
    setShowVesselDrawer(false);
    setGuide(pattern);
    startReplaySequence(demoActions, baseId, 1);
  };

  const exportCleanCupImage = (): string => {
    const engine = engineRef.current;
    if (!engine) return '';
    const temp = document.createElement('canvas');
    temp.width = 480;
    temp.height = 480;
    const ctx = temp.getContext('2d');
    if (!ctx) return '';
    engine.renderToCanvas(ctx, 480, 480, vessel);
    return temp.toDataURL('image/png');
  };

  const handleSaveToGallery = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const baseInfo = DRINK_BASES.find((b) => b.id === baseId) ?? DRINK_BASES[0];
    const imageDataUrl = exportCleanCupImage();
    const title = pourTitle.trim() || `${baseInfo.shortName} Pour`;

    const saved: SavedPour = {
      id: `pour-${Date.now()}`,
      title,
      createdAt: new Date().toISOString(),
      baseId,
      vessel: { ...vessel },
      imageDataUrl,
      actions: [...actionsRef.current],
      usedChocSauce: engine.usedChocSauce,
      usedCaramelSauce: engine.usedCaramelSauce,
      usedDusting: engine.usedDusting,
    };

    onSavePour(saved);
    showToast(`Saved "${title}" to Gallery`);
  };

  const handleDownloadPng = () => {
    const url = exportCleanCupImage();
    if (!url) return;
    const link = document.createElement('a');
    link.download = `crema-and-pour-${baseId}.png`;
    link.href = url;
    link.click();
    showToast('Downloaded PNG');
  };

  const handleOrderThisCup = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const baseInfo = DRINK_BASES.find((b) => b.id === baseId) ?? DRINK_BASES[0];
    onOrderCup({
      baseId,
      vessel: { ...vessel },
      imageDataUrl: exportCleanCupImage(),
      usedChocSauce: engine.usedChocSauce,
      usedCaramelSauce: engine.usedCaramelSauce,
      usedDusting: engine.usedDusting,
      title: pourTitle.trim() || `Custom ${baseInfo.shortName} Art`,
    });
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    coffeeSound.enabled = next;
    if (!next) coffeeSound.stopPour();
  };

  const activeBase = DRINK_BASES.find((b) => b.id === baseId) ?? DRINK_BASES[0];
  const displayHeight = shiftHeld ? 0.92 : pourHeight;
  const activeCoachPhase =
    guide !== 'none'
      ? COACH_PHASES[guide][activeCoachPhaseIdx] ?? COACH_PHASES[guide][0]
      : null;

  return (
    <section className="relative w-full bg-[radial-gradient(ellipse_at_50%_38%,#241F1B_0%,#141210_58%,#0D0C0B_100%)] border-b border-[#25211E]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-10">
        {/* Top Studio Toolbar: Clean inline actions + Animated How-To-Pour Coach selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#26221E]">
          {/* Left: Cup lifecycle & Replay */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleNewCup(baseId)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F5F2EE] bg-[#1C1917] border border-[#2F2A26] rounded-lg hover:border-[#D99B58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Cup
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo || isReplaying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E5DFD7] bg-[#1C1917] border border-[#2F2A26] rounded-lg hover:border-[#524A43] disabled:opacity-35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={() => {
                if (actionsRef.current.length > 0) {
                  startReplaySequence(actionsRef.current, baseId, replaySpeed);
                }
              }}
              disabled={!hasPoured || isReplaying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E5DFD7] bg-[#1C1917] border border-[#2F2A26] rounded-lg hover:border-[#524A43] disabled:opacity-35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {isReplaying ? 'Replaying…' : 'Replay'}
            </button>
            <button
              type="button"
              onClick={() => setReplaySpeed((s) => (s === 1 ? 2 : 1))}
              className="px-2.5 py-1.5 text-xs font-mono-tabular text-[#A69E95] bg-[#1C1917] border border-[#2F2A26] rounded-lg hover:text-[#F5F2EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Toggle replay speed"
            >
              {replaySpeed}x
            </button>
          </div>

          {/* Center / Right: Animated Milk Movement Guide & Live Demo Pours */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#9C948B] hidden sm:inline">Pour guide:</span>
            <div className="flex items-center gap-1 p-1 bg-[#1A1715] border border-[#2A2521] rounded-lg">
              {(
                [
                  { id: 'none', label: 'Free' },
                  { id: 'heart', label: 'Heart' },
                  { id: 'tulip', label: 'Tulip' },
                  { id: 'rosetta', label: 'Rosetta' },
                  { id: 'swan', label: 'Swan' },
                ] as { id: GuidePatternId; label: string }[]
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGuide(g.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    guide === g.id
                      ? 'bg-[#D99B58] text-[#141210]'
                      : 'text-[#A69E95] hover:text-[#F5F2EE]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleDemoPour(guide === 'none' ? 'tulip' : guide)}
              disabled={isReplaying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F5F2EE] bg-[#29231E] border border-[#3E352D] rounded-lg hover:border-[#D99B58] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-[#D99B58]" />
              Watch Live Pour
            </button>

            <button
              type="button"
              onClick={toggleSound}
              className="p-2 text-[#A69E95] hover:text-[#F5F2EE] bg-[#1C1917] border border-[#2F2A26] rounded-lg transition-colors cursor-pointer"
              aria-label={soundEnabled ? 'Mute pour sound' : 'Enable pour sound'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* CENTERPIECE STAGE: Flanking Vertical Height/Flow Controls + Large Ceramic Cup + Live Motion Guide */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* LEFT FLANK: Vertical Pitcher Height & Milk Flow Controls (Desktop) */}
          <div className="lg:col-span-3 order-2 lg:order-1 flex flex-row lg:flex-col items-center lg:items-stretch justify-center gap-5">
            <div className="bg-[#181614]/90 border border-[#2A2521] rounded-2xl p-4 sm:p-5 w-full">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#F5F2EE]">Pitcher Controls</span>
                <span className="text-[11px] font-mono-tabular text-[#D99B58]">
                  Cup {fillPercent}%
                </span>
              </div>

              {/* Dual Vertical Sliders on Desktop / Clean Sliders */}
              <div className="grid grid-cols-2 gap-3 py-2">
                {/* Height Vertical Control */}
                <div className="flex flex-col items-center">
                  <span className="text-[11px] font-medium text-[#D99B58] mb-1">High · Cut</span>
                  <div className="h-[184px] w-10 flex items-center justify-center">
                    <input
                      aria-label="Pitcher height"
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={displayHeight}
                      onChange={(e) => {
                        setTool('pitcher');
                        setPourHeight(parseFloat(e.target.value));
                      }}
                      className="vertical-slider"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#E5DFD7] mt-1">Low · Art</span>
                  <span className="text-[11px] text-[#8E867E] mt-1.5 font-mono-tabular">
                    Height {Math.round(displayHeight * 100)}%
                  </span>
                </div>

                {/* Flow Speed Vertical Control */}
                <div className="flex flex-col items-center">
                  <span className="text-[11px] font-medium text-[#E5DFD7] mb-1">Fast</span>
                  <div className="h-[184px] w-10 flex items-center justify-center">
                    <input
                      aria-label="Milk flow rate"
                      type="range"
                      min={0.25}
                      max={1}
                      step={0.05}
                      value={flowRate}
                      onChange={(e) => {
                        setTool('pitcher');
                        setFlowRate(parseFloat(e.target.value));
                      }}
                      className="vertical-slider"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#9C948B] mt-1">Slow</span>
                  <span className="text-[11px] text-[#8E867E] mt-1.5 font-mono-tabular">
                    Flow {Math.round(flowRate * 100)}%
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-[#26221E] text-[11px] text-[#9C948B] leading-relaxed">
                Hold <kbd className="font-mono-tabular text-[#F5F2EE] px-1 py-0.5 bg-[#25211D] border border-[#38312B] rounded">Shift</kbd> or scroll wheel while pouring to raise the spout and cut cleanly through foam.
              </div>
            </div>
          </div>

          {/* CENTER STAGE: Large Photorealistic Ceramic Cup + Animated Milk Pitcher */}
          <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col items-center">
            <div className="relative w-full max-w-[540px] aspect-square flex items-center justify-center select-none">
              <canvas
                ref={canvasRef}
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={() => {
                  pointerPosRef.current.active = false;
                  handlePointerUp();
                }}
                onWheel={handleCanvasWheel}
                className="w-full h-full touch-none cursor-crosshair"
                aria-label="Interactive PourLatte fluid physics canvas"
              />

              {toastMessage && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#F5F2EE] text-[#141210] text-xs font-semibold px-4 py-2 rounded-lg shadow-xl pointer-events-none">
                  {toastMessage}
                </div>
              )}
            </div>

            {/* Live Synchronized "How to Move Milk" Coach Caption */}
            {activeCoachPhase ? (
              <div className="w-full max-w-[540px] mt-1 px-4 py-3 rounded-xl bg-[#1A1715]/90 border border-[#2B2622] flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#F5F2EE]">{activeCoachPhase.label}</span>
                    <span aria-hidden="true" className="text-[#524A43]">·</span>
                    <span
                      className={
                        activeCoachPhase.mode === 'high' ? 'text-[#D99B58] font-medium' : 'text-[#EDE7DF] font-medium'
                      }
                    >
                      {activeCoachPhase.mode === 'high' ? 'High Pour (Sink / Cut)' : 'Low Spout (White Foam)'}
                    </span>
                  </div>
                  <p className="text-xs text-[#A69E95] mt-1 leading-relaxed">{activeCoachPhase.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setGuide('none')}
                  className="text-[11px] text-[#8E867E] hover:text-[#F5F2EE] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Hide guide
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#9C948B] mt-2 text-center">
                Drag across the crema to pour silky steamed milk · {activeBase.name} ({activeBase.originNote})
              </p>
            )}
          </div>

          {/* RIGHT FLANK: Quick Fluid Bases, Quick Save & Direct Coffee Ordering */}
          <div className="lg:col-span-3 order-3 flex flex-col gap-4">
            {/* Drink Base Swatches */}
            <div className="bg-[#181614]/90 border border-[#2A2521] rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#F5F2EE]">Fluid Base</span>
                <span className="text-[11px] text-[#A69E95]">{activeBase.shortName}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DRINK_BASES.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleBaseChange(b.id)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      baseId === b.id
                        ? 'border-[#D99B58] bg-[#25201C] text-[#F5F2EE]'
                        : 'border-[#2A2521] bg-[#141210] text-[#A69E95] hover:border-[#443C35] hover:text-[#F5F2EE]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/15"
                      style={{ backgroundColor: b.swatchHex }}
                    />
                    <span className="text-xs font-medium truncate">{b.shortName}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Save & Order Your Poured Cup */}
            <div className="bg-[#181614]/90 border border-[#2A2521] rounded-2xl p-4 sm:p-5 space-y-3">
              <p className="text-xs font-semibold text-[#F5F2EE]">Bring Your Pour to Life</p>
              <input
                type="text"
                value={pourTitle}
                onChange={(e) => setPourTitle(e.target.value)}
                placeholder="Name your pour…"
                className="w-full px-3 py-2 text-xs bg-[#11100F] border border-[#2F2A26] rounded-lg text-[#F5F2EE] placeholder:text-[#6E6760] focus:outline-none focus:border-[#D99B58]"
              />
              <button
                type="button"
                onClick={handleOrderThisCup}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#141210] bg-[#D99B58] rounded-lg hover:bg-[#E5AA6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Order This Cup
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleSaveToGallery}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-[#E5DFD7] bg-[#1F1C19] border border-[#2F2A26] rounded-lg hover:border-[#524A43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-[#E5DFD7] bg-[#1F1C19] border border-[#2F2A26] rounded-lg hover:border-[#524A43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  PNG
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* FLOATING BOTTOM TOOL DOCK (PourLatte-inspired compact studio dock) */}
        <div className="mt-6 flex flex-col items-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-[#1A1715] border border-[#2D2824] rounded-2xl shadow-lg">
            {(
              [
                { id: 'pitcher', label: 'Free Pour' },
                { id: 'etch_pen', label: 'Etch Pen' },
                { id: 'foam_spoon', label: 'Foam Spoon' },
                { id: 'choc_sauce', label: 'Chocolate' },
                { id: 'caramel_sauce', label: 'Caramel' },
                { id: 'stencil', label: 'Stencils' },
              ] as { id: PourToolId; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTool(item.id);
                  setShowVesselDrawer(false);
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tool === item.id && !showVesselDrawer
                    ? 'bg-[#F5F2EE] text-[#141210]'
                    : 'text-[#A69E95] hover:text-[#F5F2EE] hover:bg-[#24201C]'
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="w-px h-5 bg-[#2F2A26] mx-1 hidden sm:block" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setShowVesselDrawer((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showVesselDrawer
                  ? 'bg-[#D99B58] text-[#141210]'
                  : 'text-[#A69E95] hover:text-[#F5F2EE] hover:bg-[#24201C]'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              Cup &amp; Handle
            </button>
          </div>

          {/* Contextual Tray for Etch Pen / Spoon / Stencils / Cup & Handle */}
          {(showVesselDrawer || tool === 'stencil' || tool === 'etch_pen' || tool === 'foam_spoon') && (
            <div className="mt-3 w-full max-w-[820px] bg-[#181614] border border-[#2C2723] rounded-2xl p-5">
              {showVesselDrawer ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <p className="text-xs font-semibold text-[#F5F2EE] mb-2.5">Cup Silhouette</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'tulip', label: 'Tulip' },
                          { id: 'bowl', label: 'Bowl' },
                          { id: 'cortado', label: 'Cortado' },
                        ] as { id: CupStyleId; label: string }[]
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setVessel((v) => ({ ...v, style: st.id }))}
                          className={`py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            vessel.style === st.id
                              ? 'bg-[#F5F2EE] text-[#141210] border-[#F5F2EE]'
                              : 'bg-[#12100E] text-[#A69E95] border-[#2C2723] hover:text-[#F5F2EE]'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    {vessel.style !== 'cortado' && (
                      <div className="mt-4">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-[#A69E95]">Handle Rotation</span>
                          <button
                            type="button"
                            onClick={() =>
                              setVessel((v) => ({ ...v, handleAngle: (v.handleAngle + 45) % 360 }))
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-mono-tabular text-[#D99B58] cursor-pointer"
                          >
                            {vessel.handleAngle}°
                            <RotateCw className="w-3 h-3" />
                          </button>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={355}
                          step={5}
                          value={vessel.handleAngle}
                          onChange={(e) =>
                            setVessel((v) => ({ ...v, handleAngle: parseInt(e.target.value, 10) }))
                          }
                          className="w-full studio-slider"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#F5F2EE] mb-2.5">
                      Outer Ceramic ·{' '}
                      <span className="text-[#9C948B] font-normal">
                        {CERAMIC_GLAZES.find((g) => g.id === vessel.outerGlazeId)?.name}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {CERAMIC_GLAZES.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setVessel((v) => ({ ...v, outerGlazeId: g.id }))}
                          className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                            vessel.outerGlazeId === g.id
                              ? 'border-[#D99B58] scale-110'
                              : 'border-white/15 hover:scale-105'
                          }`}
                          style={{ backgroundColor: g.outerHex }}
                          title={g.name}
                          aria-label={`Outer ceramic ${g.name}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#F5F2EE] mb-2.5">
                      Inner Rim ·{' '}
                      <span className="text-[#9C948B] font-normal">
                        {CERAMIC_GLAZES.find((g) => g.id === vessel.innerGlazeId)?.name}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {CERAMIC_GLAZES.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setVessel((v) => ({ ...v, innerGlazeId: g.id }))}
                          className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                            vessel.innerGlazeId === g.id
                              ? 'border-[#D99B58] scale-110'
                              : 'border-white/15 hover:scale-105'
                          }`}
                          style={{ backgroundColor: g.outerHex }}
                          title={g.name}
                          aria-label={`Inner rim ${g.name}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : tool === 'stencil' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
                  <div>
                    <p className="text-xs font-semibold text-[#F5F2EE] mb-2">Dusting Powder</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {DUST_POWDERS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setDustPowder(p.id)}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left cursor-pointer ${
                            dustPowder === p.id
                              ? 'border-[#D99B58] bg-[#25201C] text-[#F5F2EE]'
                              : 'border-[#2C2723] bg-[#12100E] text-[#A69E95]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: p.swatchHex }}
                          />
                          <span className="text-[11px] font-medium truncate">{p.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#F5F2EE] mb-2">Stencil Shape</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {STENCIL_PATTERNS.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setStencilPattern(st.id)}
                          className={`py-1.5 px-2 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            stencilPattern === st.id
                              ? 'bg-[#F5F2EE] text-[#141210] border-[#F5F2EE]'
                              : 'bg-[#12100E] text-[#A69E95] border-[#2C2723] hover:text-[#F5F2EE]'
                          }`}
                        >
                          {st.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="block text-[11px] text-[#A69E95] mb-1">
                          Scale {Math.round(stencilScale * 100)}%
                        </span>
                        <input
                          type="range"
                          min={0.45}
                          max={1.15}
                          step={0.05}
                          value={stencilScale}
                          onChange={(e) => setStencilScale(parseFloat(e.target.value))}
                          className="w-full studio-slider"
                        />
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#A69E95] mb-1">
                          Angle {stencilRotation}°
                        </span>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={5}
                          value={stencilRotation}
                          onChange={(e) => setStencilRotation(parseInt(e.target.value, 10))}
                          className="w-full studio-slider"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyStencil}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-[#141210] bg-[#D99B58] rounded-lg hover:bg-[#E5AA6B] transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Dust Stencil Over Cup
                    </button>
                  </div>
                </div>
              ) : tool === 'etch_pen' ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#F5F2EE]">Etching Needle Tip Width</p>
                    <p className="text-[11px] text-[#9C948B] mt-0.5">
                      Drag gently across microfoam or chocolate/caramel drizzle to pull sharp tails and feathers.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 min-w-[220px]">
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={etchWidth}
                      onChange={(e) => setEtchWidth(parseFloat(e.target.value))}
                      className="flex-1 studio-slider"
                    />
                    <span className="text-xs font-mono-tabular text-[#D99B58] w-16 text-right">
                      {etchWidth < 0.35 ? 'Fine' : etchWidth < 0.7 ? 'Medium' : 'Wide'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#F5F2EE]">Microfoam Spoon Dot Size</p>
                    <p className="text-[11px] text-[#9C948B] mt-0.5">
                      Click anywhere on the crema surface to drop clean round white foam pearls.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 min-w-[220px]">
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={spoonSize}
                      onChange={(e) => setSpoonSize(parseFloat(e.target.value))}
                      className="flex-1 studio-slider"
                    />
                    <span className="text-xs font-mono-tabular text-[#D99B58] w-12 text-right">
                      {Math.round(spoonSize * 100)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** Renders the animated "How to Move Milk" choreography path, surface ripples, and realistic brushed-steel pouring pitcher */
function renderStudioAnimations(
  ctx: CanvasRenderingContext2D,
  size: number,
  s: {
    tool: PourToolId;
    pourHeight: number;
    flowRate: number;
    guide: GuidePatternId;
    vessel: VesselConfig;
    stencilPattern: StencilPatternId;
    dustPowder: DustPowderId;
    stencilScale: number;
    stencilRotation: number;
    shiftHeld: boolean;
  },
  pointer: { nx: number; ny: number; active: boolean },
  pitcher: { nx: number; ny: number; tilt: number; height: number; flow: number; pouring: boolean },
  ripples: { nx: number; ny: number; age: number; maxR: number }[],
  coachProgress: number,
  isReplaying: boolean
) {
  const cx = size * 0.5;
  const cy = size * 0.5;
  const styleScale = s.vessel.style === 'bowl' ? 1.05 : s.vessel.style === 'cortado' ? 0.88 : 0.98;
  const outerR = size * 0.355 * styleScale;
  const rimT = s.vessel.style === 'cortado' ? outerR * 0.065 : outerR * 0.095;
  const liquidR = outerR - rimT;

  // 1. Expanding milk impact ripples on coffee surface
  if (ripples.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, liquidR, 0, Math.PI * 2);
    ctx.clip();
    for (const rp of ripples) {
      const rx = cx + rp.nx * liquidR;
      const ry = cy + rp.ny * liquidR;
      const rad = (0.025 + rp.age * rp.maxR) * liquidR;
      const alpha = (1 - rp.age) * 0.35;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 250, 244, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.6 * (1 - rp.age * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Animated "How to Move Milk" Choreography Guide
  if (s.guide !== 'none' && !isReplaying) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, liquidR, 0, Math.PI * 2);
    ctx.clip();

    // Draw full choreography trajectory color-coded by High (amber dashed) vs Low (cream solid)
    const steps = 110;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const p0 = sampleCoachPoint(s.guide, t0);
      const p1 = sampleCoachPoint(s.guide, t1);
      // Skip discontinuities between separate tulip stacks
      if (Math.hypot(p1.nx - p0.nx, p1.ny - p0.ny) > 0.28) continue;

      ctx.beginPath();
      ctx.moveTo(cx + p0.nx * liquidR, cy + p0.ny * liquidR);
      ctx.lineTo(cx + p1.nx * liquidR, cy + p1.ny * liquidR);
      if (p0.mode === 'high') {
        ctx.strokeStyle = 'rgba(217, 155, 88, 0.45)';
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.8;
      } else {
        ctx.strokeStyle = 'rgba(255, 250, 242, 0.42)';
        ctx.setLineDash([]);
        ctx.lineWidth = 2.2;
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Draw luminous moving trail behind the animated coaching bead
    for (let k = 12; k >= 1; k--) {
      const sampleT = coachProgress - k * 0.008;
      if (sampleT < 0) continue;
      const pt = sampleCoachPoint(s.guide, sampleT);
      const alpha = (1 - k / 13) * 0.65;
      ctx.beginPath();
      ctx.arc(cx + pt.nx * liquidR, cy + pt.ny * liquidR, (1 - k / 15) * 6, 0, Math.PI * 2);
      ctx.fillStyle =
        pt.mode === 'high'
          ? `rgba(217, 155, 88, ${alpha.toFixed(3)})`
          : `rgba(255, 252, 246, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // Animated leading bead showing exact hand motion & height ring
    const head = sampleCoachPoint(s.guide, coachProgress);
    const hx = cx + head.nx * liquidR;
    const hy = cy + head.ny * liquidR;
    const ringR = head.mode === 'high' ? 14 : 9;

    ctx.beginPath();
    ctx.arc(hx, hy, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = head.mode === 'high' ? 'rgba(217, 155, 88, 0.95)' : 'rgba(255, 252, 246, 0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = head.mode === 'high' ? '#D99B58' : '#FFFFFF';
    ctx.fill();

    ctx.restore();
  }

  // 3. Stencil Placement Preview
  if (s.tool === 'stencil') {
    const powder = DUST_POWDERS.find((p) => p.id === s.dustPowder) ?? DUST_POWDERS[0];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((s.stencilRotation * Math.PI) / 180);
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = powder.swatchHex;
    ctx.strokeStyle = powder.swatchHex;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawStencilShape(ctx, s.stencilPattern, liquidR * 0.68 * s.stencilScale);
    ctx.restore();
  }

  // 4. Photorealistic Animated Brushed-Steel Milk Pitcher + Arcing Milk Stream
  if (s.tool === 'pitcher' && (pointer.active || pitcher.pouring || isReplaying)) {
    const impactX = cx + pitcher.nx * liquidR;
    const impactY = cy + pitcher.ny * liquidR;
    const h = pitcher.height; // 0 = low near crema, 1 = high above cup

    // Spout tip sits subtly offset up-right depending on pitcher height
    const liftOffsetX = 16 + h * 44;
    const liftOffsetY = 18 + h * 54;
    const spoutX = impactX + liftOffsetX;
    const spoutY = impactY - liftOffsetY;

    // Animated silky milk stream arcing from pitcher spout tip down into the cup surface
    if (pitcher.tilt > 0.08) {
      const streamAlpha = Math.min(1, pitcher.tilt * 1.15);
      const streamBaseW = Math.max(2.6, (1 - h * 0.42) * (4.5 + pitcher.flow * 5.8)) * pitcher.tilt;

      // Soft shadow cast by milk stream onto crema
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(spoutX + 4, spoutY + 10);
      ctx.quadraticCurveTo(impactX + liftOffsetX * 0.4 + 6, impactY - liftOffsetY * 0.12 + 8, impactX + 3, impactY + 4);
      ctx.strokeStyle = `rgba(0, 0, 0, ${(0.24 * streamAlpha).toFixed(3)})`;
      ctx.lineWidth = streamBaseW + 2;
      ctx.lineCap = 'round';
      ctx.filter = 'blur(3px)';
      ctx.stroke();
      ctx.restore();

      // Main luminous creamy milk ribbon
      const streamGrad = ctx.createLinearGradient(spoutX, spoutY, impactX, impactY);
      streamGrad.addColorStop(0, `rgba(255, 252, 247, ${(0.98 * streamAlpha).toFixed(3)})`);
      streamGrad.addColorStop(0.7, `rgba(252, 247, 239, ${(0.95 * streamAlpha).toFixed(3)})`);
      streamGrad.addColorStop(1, `rgba(255, 253, 250, ${(0.88 * streamAlpha).toFixed(3)})`);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(spoutX, spoutY);
      ctx.quadraticCurveTo(impactX + liftOffsetX * 0.32, impactY - liftOffsetY * 0.16, impactX, impactY);
      ctx.strokeStyle = streamGrad;
      ctx.lineWidth = streamBaseW;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Specular white highlight filament inside the milk stream
      ctx.beginPath();
      ctx.moveTo(spoutX - 1, spoutY);
      ctx.quadraticCurveTo(impactX + liftOffsetX * 0.3 - 1, impactY - liftOffsetY * 0.18, impactX, impactY);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.65 * streamAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, streamBaseW * 0.32);
      ctx.lineCap = 'round';
      ctx.stroke();

      // Contact foam splash dot where stream enters crema
      ctx.beginPath();
      ctx.arc(impactX, impactY, streamBaseW * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 252, 247, ${(0.85 * streamAlpha).toFixed(3)})`;
      ctx.fill();
      ctx.restore();
    } else {
      // Subtle aim reticle when hovering before pouring
      ctx.save();
      ctx.beginPath();
      ctx.arc(impactX, impactY, 6 + (1 - h) * 5, 0, Math.PI * 2);
      ctx.strokeStyle = h > 0.55 ? 'rgba(217, 155, 88, 0.85)' : 'rgba(255, 252, 246, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Draw top-down angled brushed stainless-steel barista pitcher
    drawAnimatedMilkPitcher(ctx, spoutX, spoutY, h, pitcher.tilt);
  } else if (pointer.active && s.tool !== 'stencil') {
    const px = cx + pointer.nx * liquidR;
    const py = cy + pointer.ny * liquidR;
    ctx.save();
    if (s.tool === 'etch_pen') {
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#F5F2EE';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (s.tool === 'foam_spoon') {
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 252, 246, 0.35)';
      ctx.fill();
      ctx.strokeStyle = '#F5F2EE';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (s.tool === 'choc_sauce' || s.tool === 'caramel_sauce') {
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = s.tool === 'choc_sauce' ? '#3B1E14' : '#C77A28';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Draws a shaded, top-down stainless steel barista milk pitcher anchored at its pouring spout tip */
function drawAnimatedMilkPitcher(
  ctx: CanvasRenderingContext2D,
  spoutX: number,
  spoutY: number,
  height: number,
  tilt: number
) {
  ctx.save();
  ctx.translate(spoutX, spoutY);
  // Pitcher approaches gracefully from upper-right (barista right-hand angle), rotating subtly as it tilts to pour
  const angle = -Math.PI * 0.26 - tilt * 0.14;
  ctx.rotate(angle);
  const scale = 0.88 + height * 0.24; // Looks closer to camera when raised high!
  ctx.scale(scale, scale);

  // Soft cast shadow shifting farther away when pitcher is lifted high
  ctx.save();
  ctx.translate(10 + height * 22, 18 + height * 28);
  ctx.beginPath();
  ctx.ellipse(54, 0, 44, 34, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(0, 0, 0, ${(0.34 - height * 0.12).toFixed(3)})`;
  ctx.filter = `blur(${(8 + height * 10).toFixed(1)}px)`;
  ctx.fill();
  ctx.restore();

  // Pitcher stainless handle at back
  ctx.beginPath();
  ctx.roundRect(88, -8, 28, 16, 8);
  const handleGrad = ctx.createLinearGradient(88, -8, 88, 8);
  handleGrad.addColorStop(0, '#E8E4DF');
  handleGrad.addColorStop(0.5, '#8F8A85');
  handleGrad.addColorStop(1, '#3D3936');
  ctx.fillStyle = handleGrad;
  ctx.fill();

  // Outer brushed steel body + tapered spout nose pointing right to (0, 0)
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(10, -10, 22, -32, 54, -34);
  ctx.bezierCurveTo(82, -35, 98, -20, 98, 0);
  ctx.bezierCurveTo(98, 20, 82, 35, 54, 34);
  ctx.bezierCurveTo(22, 32, 10, 10, 0, 0);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, -36, 98, 36);
  bodyGrad.addColorStop(0, '#F0EDE8');
  bodyGrad.addColorStop(0.32, '#B9B4AE');
  bodyGrad.addColorStop(0.68, '#6B6661');
  bodyGrad.addColorStop(1, '#363330');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Inner recessed pitcher cavity
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.bezierCurveTo(15, -8, 26, -27, 54, -29);
  ctx.bezierCurveTo(78, -29, 91, -16, 91, 0);
  ctx.bezierCurveTo(91, 16, 78, 29, 54, 29);
  ctx.bezierCurveTo(26, 27, 15, 8, 5, 0);
  ctx.closePath();

  const innerGrad = ctx.createLinearGradient(12, -26, 86, 26);
  innerGrad.addColorStop(0, '#3C3936');
  innerGrad.addColorStop(0.55, '#736E69');
  innerGrad.addColorStop(1, '#BDB8B1');
  ctx.fillStyle = innerGrad;
  ctx.fill();

  // Glossy steamed milk pool surging toward the spout when tilting to pour!
  ctx.save();
  ctx.clip();
  const milkShift = -tilt * 16;
  ctx.beginPath();
  ctx.ellipse(42 + milkShift, 0, 38 + tilt * 12, 24, 0, 0, Math.PI * 2);
  const milkGrad = ctx.createRadialGradient(26 + milkShift, -5, 4, 42 + milkShift, 0, 42);
  milkGrad.addColorStop(0, '#FFFFFF');
  milkGrad.addColorStop(0.75, '#F5EFE7');
  milkGrad.addColorStop(1, '#DFD5C8');
  ctx.fillStyle = milkGrad;
  ctx.fill();
  ctx.restore();

  // Crisp steel lip highlight along the spout rim
  ctx.beginPath();
  ctx.moveTo(2, -1);
  ctx.bezierCurveTo(14, -12, 28, -31, 54, -32);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.restore();
}
