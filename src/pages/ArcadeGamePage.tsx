import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import {
  ArrowLeft,
  Award,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { afterDraw, detectSoftwareGl } from '../three/glHelpers';
import { arcadeAudio } from '../three/arcadeAudio';
import { useAuth } from '../context/AuthContext';
import {
  FirestoreGameScore,
  listUserGameScores,
  saveGameScoreToFirestore,
} from '../services/firestoreSync';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

interface LaneEntity {
  active: boolean;
  kind: 'beacon' | 'barrier';
  lane: number;
  z: number;
  spin: number;
}

const LANE_X = [-2.4, 0, 2.4] as const;
const MAX_WAVES = 5;
const MAX_BEACONS = 18;
const MAX_BARRIERS = 18;
const TRACK_STRIP_COUNT = 24;

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _zeroScale = new THREE.Vector3(0, 0, 0);

function createPlayerCraft(): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.28,
    metalness: 0.85,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#4263EB',
    roughness: 0.24,
    metalness: 0.72,
    emissive: '#1e3a8a',
    emissiveIntensity: 0.45,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.12,
    metalness: 0.3,
    emissive: '#0284c7',
    emissiveIntensity: 0.65,
  });

  // 1. Center fuselage
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.75, 6), hullMat);
  body.rotation.x = -Math.PI / 2;
  body.position.set(0, 0.42, 0);
  body.castShadow = true;
  group.add(body);

  // 2. Cockpit canopy
  const canopy = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), canopyMat);
  canopy.scale.set(0.85, 0.58, 1.55);
  canopy.position.set(0, 0.62, -0.05);
  group.add(canopy);

  // 3 & 4. Twin swept wings
  const wingGeo = new THREE.BoxGeometry(0.92, 0.08, 0.78);
  const leftWing = new THREE.Mesh(wingGeo, accentMat);
  leftWing.position.set(-0.62, 0.34, 0.28);
  leftWing.rotation.z = 0.16;
  leftWing.castShadow = true;
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, accentMat);
  rightWing.position.set(0.62, 0.34, 0.28);
  rightWing.rotation.z = -0.16;
  rightWing.castShadow = true;
  group.add(rightWing);

  // 5. Rear thruster core ring
  const thruster = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.06, 12, 24),
    canopyMat
  );
  thruster.position.set(0, 0.42, 0.88);
  group.add(thruster);

  return group;
}

export function ArcadeGamePage() {
  const { firebaseUser, dbUser, signInWithGoogle } = useAuth();
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [shield, setShield] = useState(100);
  const [combo, setCombo] = useState(1);
  const [pulseReady, setPulseReady] = useState(true);
  const [accuracy, setAccuracy] = useState(100);
  const [muted, setMuted] = useState(false);

  const [personalScores, setPersonalScores] = useState<FirestoreGameScore[]>([]);
  const [savingScore, setSavingScore] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const laneRef = useRef<number>(1);
  const pulseCooldownRef = useRef<number>(0);
  const pulseFlashRef = useRef<number>(0);

  const gameMetricsRef = useRef({
    score: 0,
    wave: 1,
    shield: 100,
    combo: 1,
    collected: 0,
    missedOrHit: 0,
    waveProgress: 0,
  });

  const entitiesRef = useRef<LaneEntity[]>([]);
  const resetRunRef = useRef<() => void>(() => {});

  const refreshScores = useCallback(async () => {
    if (!firebaseUser) {
      setPersonalScores([]);
      return;
    }
    try {
      const scores = await listUserGameScores();
      setPersonalScores(scores);
    } catch {
      // ignore initial auth transition errors
    }
  }, [firebaseUser]);

  useEffect(() => {
    void refreshScores();
  }, [refreshScores]);

  const startRun = useCallback(() => {
    resetRunRef.current();
    phaseRef.current = 'PLAYING';
    setPhase('PLAYING');
    setSaveMessage('');
  }, []);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'PLAYING') {
      phaseRef.current = 'PAUSED';
      setPhase('PAUSED');
    } else if (phaseRef.current === 'PAUSED') {
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');
    }
  }, []);

  const triggerShieldPulse = useCallback(() => {
    if (phaseRef.current !== 'PLAYING' || pulseCooldownRef.current > 0) return;
    pulseCooldownRef.current = 5.5;
    pulseFlashRef.current = 0.55;
    setPulseReady(false);
    arcadeAudio.playPulse();

    // Clear nearby incoming barriers
    let cleared = 0;
    for (const ent of entitiesRef.current) {
      if (ent.active && ent.kind === 'barrier' && ent.z > -18 && ent.z < 5.5) {
        ent.active = false;
        cleared++;
      }
    }
    if (cleared > 0) {
      gameMetricsRef.current.score += cleared * 35;
      setScore(gameMetricsRef.current.score);
    }
  }, []);

  const moveLane = useCallback((delta: -1 | 1) => {
    if (phaseRef.current !== 'PLAYING') return;
    laneRef.current = Math.max(0, Math.min(2, laneRef.current + delta));
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    arcadeAudio.setMuted(next);
  };

  useEffect(() => {
    document.title = 'NEEVEX Signal Runner — Interactive Arcade | NEEVEX';
    if (!mountRef.current) return;
    const container = mountRef.current;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareGl(renderer);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0x0b1020;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.028);

    const camera = new THREE.PerspectiveCamera(
      54,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      90
    );
    camera.position.set(0, 4.4, 9.2);
    camera.lookAt(0, 0.8, -8);

    // Lighting
    scene.add(new THREE.HemisphereLight('#c7d2fe', '#0f172a', 0.8));
    const sun = new THREE.DirectionalLight('#fff4e6', 2.2);
    sun.position.set(5, 10, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const rim = new THREE.DirectionalLight('#38bdf8', 1.15);
    rim.position.set(-6, 4, -8);
    scene.add(rim);

    // Track floor + lane dividers
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#11182c',
      roughness: 0.82,
      metalness: 0.18,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 95), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -28);
    floor.receiveShadow = true;
    scene.add(floor);

    const stripGeo = new THREE.BoxGeometry(0.1, 0.02, 1.5);
    const stripMat = new THREE.MeshStandardMaterial({
      color: '#4263EB',
      emissive: '#3b82f6',
      emissiveIntensity: 0.6,
      roughness: 0.4,
    });
    const stripInstanced = new THREE.InstancedMesh(
      stripGeo,
      stripMat,
      TRACK_STRIP_COUNT * 2
    );
    scene.add(stripInstanced);

    // Player craft + pulse ring
    const playerCraft = createPlayerCraft();
    playerCraft.position.set(0, 0, 3.2);
    scene.add(playerCraft);

    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.15, 32),
      pulseRingMat
    );
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.set(0, 0.12, 3.2);
    scene.add(pulseRing);

    // Instanced Data Beacons (collectibles) & Firewall Barriers (hazards)
    const beaconGeo = new THREE.OctahedronGeometry(0.45, 0);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.75,
    });
    const beaconInstanced = new THREE.InstancedMesh(
      beaconGeo,
      beaconMat,
      MAX_BEACONS
    );
    beaconInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(beaconInstanced);

    const barrierGeo = new THREE.BoxGeometry(1.55, 1.05, 0.72);
    const barrierMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#b91c1c',
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.45,
    });
    const barrierInstanced = new THREE.InstancedMesh(
      barrierGeo,
      barrierMat,
      MAX_BARRIERS
    );
    barrierInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(barrierInstanced);

    // Entity pool
    const entities: LaneEntity[] = [];
    for (let i = 0; i < MAX_BEACONS; i++) {
      entities.push({ active: false, kind: 'beacon', lane: 1, z: -50, spin: 0 });
    }
    for (let i = 0; i < MAX_BARRIERS; i++) {
      entities.push({ active: false, kind: 'barrier', lane: 1, z: -50, spin: 0 });
    }
    entitiesRef.current = entities;

    let spawnTimer = 0;
    let stripScroll = 0;
    let playerX = 0;

    resetRunRef.current = () => {
      laneRef.current = 1;
      playerX = 0;
      pulseCooldownRef.current = 0;
      pulseFlashRef.current = 0;
      spawnTimer = 0.25;
      gameMetricsRef.current = {
        score: 0,
        wave: 1,
        shield: 100,
        combo: 1,
        collected: 0,
        missedOrHit: 0,
        waveProgress: 0,
      };
      for (const ent of entities) ent.active = false;
      setScore(0);
      setWave(1);
      setShield(100);
      setCombo(1);
      setAccuracy(100);
      setPulseReady(true);
    };

    const spawnPattern = (currentWave: number) => {
      const barrierLane = Math.floor(Math.random() * 3);
      const beaconLane = (barrierLane + 1 + Math.floor(Math.random() * 2)) % 3;

      const freeBarrier = entities.find(
        (e) => !e.active && e.kind === 'barrier'
      );
      if (freeBarrier) {
        freeBarrier.active = true;
        freeBarrier.lane = barrierLane;
        freeBarrier.z = -52;
        freeBarrier.spin = 0;
      }

      if (currentWave >= 3 && Math.random() < 0.42) {
        const secondBarrier = entities.find(
          (e) => !e.active && e.kind === 'barrier'
        );
        const thirdLane = [0, 1, 2].find(
          (l) => l !== barrierLane && l !== beaconLane
        );
        if (secondBarrier && thirdLane !== undefined) {
          secondBarrier.active = true;
          secondBarrier.lane = thirdLane;
          secondBarrier.z = -52;
          secondBarrier.spin = 0;
        }
      }

      const freeBeacon = entities.find(
        (e) => !e.active && e.kind === 'beacon'
      );
      if (freeBeacon) {
        freeBeacon.active = true;
        freeBeacon.lane = beaconLane;
        freeBeacon.z = -52;
        freeBeacon.spin = Math.random() * Math.PI;
      }
    };

    const clock = new THREE.Clock();
    let disposed = false;
    let rafId: number | null = null;

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const scheduleFrame = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const m = gameMetricsRef.current;
      const isPlaying = phaseRef.current === 'PLAYING';
      const speed = 17 + (m.wave - 1) * 3.8;

      if (isPlaying) {
        stripScroll = (stripScroll + speed * dt) % 4;
        if (pulseCooldownRef.current > 0) {
          pulseCooldownRef.current = Math.max(0, pulseCooldownRef.current - dt);
          if (pulseCooldownRef.current === 0) setPulseReady(true);
        }
        if (pulseFlashRef.current > 0) {
          pulseFlashRef.current = Math.max(0, pulseFlashRef.current - dt);
        }

        // Smooth lane glide + subtle bank tilt
        const targetX = LANE_X[laneRef.current];
        const prevX = playerX;
        playerX = THREE.MathUtils.damp(playerX, targetX, 14, dt);
        playerCraft.position.x = playerX;
        playerCraft.rotation.z = THREE.MathUtils.clamp((prevX - playerX) * 6, -0.35, 0.35);

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnPattern(m.wave);
          spawnTimer = Math.max(0.54, 1.08 - m.wave * 0.1);
        }

        // Update entities & check collisions
        for (const ent of entities) {
          if (!ent.active) continue;
          ent.z += speed * dt;
          ent.spin += dt * 2.6;

          const laneDist = Math.abs(LANE_X[ent.lane] - playerX);
          if (ent.z > 2.25 && ent.z < 4.05 && laneDist < 0.92) {
            ent.active = false;
            if (ent.kind === 'beacon') {
              m.collected += 1;
              m.score += 100 * m.combo;
              m.combo = Math.min(8, m.combo + 1);
              m.waveProgress += 1;
              arcadeAudio.playPickup(m.combo);
            } else {
              m.missedOrHit += 1;
              m.shield = Math.max(0, m.shield - 25);
              m.combo = 1;
              arcadeAudio.playHit();
              if (m.shield <= 0) {
                phaseRef.current = 'GAME_OVER';
                setPhase('GAME_OVER');
                arcadeAudio.playGameOver();
              }
            }

            const totalEvents = m.collected + m.missedOrHit;
            setAccuracy(
              totalEvents > 0
                ? Math.round((m.collected / totalEvents) * 100)
                : 100
            );
            setScore(m.score);
            setShield(m.shield);
            setCombo(m.combo);

            if (m.waveProgress >= 8 && phaseRef.current === 'PLAYING') {
              if (m.wave >= MAX_WAVES) {
                m.score += m.shield * 5;
                setScore(m.score);
                phaseRef.current = 'VICTORY';
                setPhase('VICTORY');
                arcadeAudio.playWaveClear();
              } else {
                m.wave += 1;
                m.waveProgress = 0;
                m.shield = Math.min(100, m.shield + 15);
                setWave(m.wave);
                setShield(m.shield);
                arcadeAudio.playWaveClear();
              }
            }
          } else if (ent.z > 9) {
            ent.active = false;
          }
        }
      } else {
        // Gentle idle hover when paused or on title screen
        playerCraft.position.y = Math.sin(clock.elapsedTime * 2) * 0.08;
      }

      // Pulse ring visuals
      pulseRing.position.x = playerCraft.position.x;
      if (pulseFlashRef.current > 0) {
        const progress = 1 - pulseFlashRef.current / 0.55;
        const s = 1 + progress * 4.5;
        pulseRing.scale.set(s, s, 1);
        pulseRingMat.opacity = (1 - progress) * 0.75;
      } else {
        pulseRingMat.opacity = 0;
      }

      // Update lane track strip instances
      let stripIdx = 0;
      for (let i = 0; i < TRACK_STRIP_COUNT; i++) {
        const z = -60 + i * 3 + stripScroll;
        for (const divX of [-1.2, 1.2]) {
          _pos.set(divX, 0.015, z);
          _quat.identity();
          _mat4.compose(_pos, _quat, _scale);
          stripInstanced.setMatrixAt(stripIdx++, _mat4);
        }
      }
      stripInstanced.instanceMatrix.needsUpdate = true;

      // Update InstancedMesh matrices for beacons & barriers
      let bIdx = 0;
      let hIdx = 0;
      for (const ent of entities) {
        if (ent.kind === 'beacon') {
          if (ent.active) {
            _pos.set(LANE_X[ent.lane], 0.65, ent.z);
            _quat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, ent.spin);
            _mat4.compose(_pos, _quat, _scale);
          } else {
            _pos.set(0, -20, 0);
            _quat.identity();
            _mat4.compose(_pos, _quat, _zeroScale);
          }
          beaconInstanced.setMatrixAt(bIdx++, _mat4);
        } else {
          if (ent.active) {
            _pos.set(LANE_X[ent.lane], 0.52, ent.z);
            _quat.identity();
            _mat4.compose(_pos, _quat, _scale);
          } else {
            _pos.set(0, -20, 0);
            _quat.identity();
            _mat4.compose(_pos, _quat, _zeroScale);
          }
          barrierInstanced.setMatrixAt(hIdx++, _mat4);
        }
      }
      beaconInstanced.instanceMatrix.needsUpdate = true;
      barrierInstanced.instanceMatrix.needsUpdate = true;
      beaconInstanced.computeBoundingSphere();
      barrierInstanced.computeBoundingSphere();

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(renderer, scheduleFrame);
      } else {
        scheduleFrame();
      }
    };

    scheduleFrame();

    return () => {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      floor.geometry.dispose();
      floorMat.dispose();
      stripGeo.dispose();
      stripMat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
      barrierGeo.dispose();
      barrierMat.dispose();
      pulseRing.geometry.dispose();
      pulseRingMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        moveLane(-1);
      } else if (
        event.key === 'ArrowRight' ||
        event.key === 'd' ||
        event.key === 'D'
      ) {
        moveLane(1);
      } else if (event.key === ' ') {
        event.preventDefault();
        if (phaseRef.current === 'TITLE_MENU') startRun();
        else triggerShieldPulse();
      } else if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
        togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveLane, startRun, togglePause, triggerShieldPulse]);

  const handleSaveScore = async () => {
    if (!firebaseUser) return;
    setSavingScore(true);
    setSaveMessage('');
    try {
      const displayName =
        dbUser?.name ||
        firebaseUser.displayName ||
        firebaseUser.email?.split('@')[0] ||
        'Player';
      await saveGameScoreToFirestore({
        playerName: displayName,
        score,
        wave,
        accuracy,
      });
      setSaveMessage('Score saved to Firestore.');
      await refreshScores();
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : 'Unable to save score.'
      );
    } finally {
      setSavingScore(false);
    }
  };

  const shieldLabel =
    shield > 50 ? 'STABLE' : shield > 25 ? 'LOW' : 'CRITICAL';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b1020] text-white select-none">
      {/* Full-bleed WebGL playfield */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal non-obstructive HUD */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between gap-4 z-20">
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-[#10172A]/95 border border-slate-700/80 px-3.5 py-2">
          <Link
            to="/labs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Labs
          </Link>
          <span className="h-4 w-px bg-slate-700" aria-hidden="true" />
          <div className="flex items-center gap-4 text-xs font-mono">
            <span>
              SCORE <strong className="text-sky-300">{score}</strong>
            </span>
            <span>
              WAVE{' '}
              <strong className="text-white">
                {wave}/{MAX_WAVES}
              </strong>
            </span>
            <span>
              SHIELD{' '}
              <strong
                className={
                  shield > 50
                    ? 'text-emerald-300'
                    : shield > 25
                      ? 'text-amber-300'
                      : 'text-rose-300'
                }
              >
                {shield} · {shieldLabel}
              </strong>
            </span>
            <span>
              COMBO <strong className="text-violet-300">x{combo}</strong>
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={triggerShieldPulse}
            disabled={phase !== 'PLAYING' || !pulseReady}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold border transition-colors ${
              pulseReady && phase === 'PLAYING'
                ? 'bg-[#4263EB] border-[#4263EB] text-white'
                : 'bg-[#10172A]/95 border-slate-700 text-slate-400'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            {pulseReady ? 'Pulse (Space)' : 'Recharging'}
          </button>

          {phase === 'PLAYING' || phase === 'PAUSED' ? (
            <button
              type="button"
              onClick={togglePause}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#10172A]/95 border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white"
            >
              {phase === 'PAUSED' ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </>
              )}
            </button>
          ) : null}

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="inline-flex items-center justify-center rounded-lg bg-[#10172A]/95 border border-slate-700 p-2 text-slate-200 hover:text-white"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-slate-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-sky-400" />
            )}
          </button>
        </div>
      </div>

      {/* Subtle bottom lane controls for touch / mouse */}
      {phase === 'PLAYING' && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 md:hidden">
          <button
            type="button"
            onClick={() => moveLane(-1)}
            className="px-6 py-3 rounded-lg bg-[#10172A]/95 border border-slate-700 text-sm font-semibold"
          >
            ← Left
          </button>
          <button
            type="button"
            onClick={triggerShieldPulse}
            disabled={!pulseReady}
            className="px-5 py-3 rounded-lg bg-[#4263EB] disabled:opacity-50 text-sm font-semibold"
          >
            Pulse
          </button>
          <button
            type="button"
            onClick={() => moveLane(1)}
            className="px-6 py-3 rounded-lg bg-[#10172A]/95 border border-slate-700 text-sm font-semibold"
          >
            Right →
          </button>
        </div>
      )}

      {/* State overlays */}
      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0b1020]/75">
          <div className="w-full max-w-md rounded-2xl bg-[#10172A] border border-slate-700 p-7 shadow-2xl text-center">
            {phase === 'TITLE_MENU' && (
              <>
                <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
                  NEEVEX Interactive Arcade
                </p>
                <h1 className="mt-2 font-display text-3xl font-bold text-white">
                  Signal Runner
                </h1>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  Steer your craft across 3 signal lanes, capture blue telemetry beacons, dodge orange firewalls, and clear all 5 campaign waves.
                </p>
                <div className="mt-5 rounded-lg bg-slate-900/90 border border-slate-800 p-3.5 text-xs text-slate-300 space-y-1">
                  <p>Move Lanes: Arrow Left / Right or A / D</p>
                  <p>Shield Pulse: Spacebar · Pause: P or Esc</p>
                </div>
                <button
                  type="button"
                  onClick={startRun}
                  className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#4263EB] hover:bg-[#3651C9] text-sm font-semibold text-white transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Launch Mission
                </button>
              </>
            )}

            {phase === 'PAUSED' && (
              <>
                <h2 className="font-display text-2xl font-bold text-white">
                  Mission Paused
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  Wave {wave} of {MAX_WAVES} · Current Score {score}
                </p>
                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={togglePause}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#4263EB] hover:bg-[#3651C9] text-sm font-semibold text-white"
                  >
                    <Play className="w-4 h-4" />
                    Resume Mission
                  </button>
                  <button
                    type="button"
                    onClick={startRun}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Restart Run
                  </button>
                </div>
              </>
            )}

            {(phase === 'VICTORY' || phase === 'GAME_OVER') && (
              <>
                <div className="mx-auto w-12 h-12 rounded-xl bg-[#4263EB]/20 border border-[#4263EB]/40 flex items-center justify-center text-sky-400">
                  <Award className="w-6 h-6" />
                </div>
                <h2 className="mt-3 font-display text-2xl font-bold text-white">
                  {phase === 'VICTORY' ? 'Campaign Cleared' : 'Shield Depleted'}
                </h2>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-900 border border-slate-800 p-3 text-center">
                  <div>
                    <p className="text-[11px] text-slate-400">SCORE</p>
                    <p className="font-mono text-base font-bold text-sky-300">
                      {score}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">WAVE</p>
                    <p className="font-mono text-base font-bold text-white">
                      {wave}/{MAX_WAVES}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">ACCURACY</p>
                    <p className="font-mono text-base font-bold text-emerald-300">
                      {accuracy}%
                    </p>
                  </div>
                </div>

                {firebaseUser ? (
                  <div className="mt-4 space-y-2">
                    <button
                      type="button"
                      onClick={handleSaveScore}
                      disabled={savingScore}
                      className="w-full px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-semibold text-white"
                    >
                      {savingScore ? 'Saving Score...' : 'Save Score to Firestore'}
                    </button>
                    {saveMessage && (
                      <p className="text-xs text-emerald-300">{saveMessage}</p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="mt-4 w-full px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                  >
                    Sign in with Google to Save Score
                  </button>
                )}

                {personalScores.length > 0 && (
                  <div className="mt-4 text-left rounded-lg bg-slate-900/90 border border-slate-800 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Your Top Scores
                    </p>
                    <ul className="space-y-1 text-xs font-mono text-slate-300">
                      {personalScores.slice(0, 4).map((item, idx) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between"
                        >
                          <span>
                            #{idx + 1} · Wave {item.wave} ({item.accuracy}%)
                          </span>
                          <span className="text-sky-300 font-semibold">
                            {item.score}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  onClick={startRun}
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#4263EB] hover:bg-[#3651C9] text-sm font-semibold text-white"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
