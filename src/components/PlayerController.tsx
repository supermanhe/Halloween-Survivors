import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../store/gameStore';

interface PlayerControllerProps {
  onMove?: (direction: THREE.Vector3) => void;
}

export function PlayerController({ onMove }: PlayerControllerProps) {
  const keysPressed = useRef<Set<string>>(new Set());
  const gyroEnabled = useRef(false);
  const lastOrientation = useRef<{ beta: number; gamma: number }>({ beta: 0, gamma: 0 });
  const baselineRef = useRef<{ beta: number; gamma: number }>({ beta: 25, gamma: 0 });
  const hasCalibratedRef = useRef<boolean>(false);
  const lastLogTimeRef = useRef<number>(0);
  const smoothRef = useRef<{ beta: number; gamma: number }>({ beta: 0, gamma: 0 });
  const axisFlipRef = useRef<{ x: number; z: number }>({ x: 1, z: 1 }); // 默认flipZ=+1，再反一次；仍可在调试面板翻转

  const isPortrait = () =>
    (window.screen && (window.screen.orientation?.type || '')?.startsWith('portrait')) ||
    window.innerHeight >= window.innerWidth;
  
  const gameState = useGameStore((state) => state.gameState);
  const player = useGameStore((state) => state.player);
  const updatePlayer = useGameStore((state) => state.updatePlayer);
  const playerRef = useRef(player);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    // Keyboard controls for PC
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') {
        console.log('[Input] keydown ignored (not PLAYING)', e.code, { gameState });
        return;
      }
      keysPressed.current.add(e.code);
      (window as any).__debugKeys = Array.from(keysPressed.current);
      console.log('[Input] keydown', e.code, 'keys:', Array.from(keysPressed.current));
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.code);
      (window as any).__debugKeys = Array.from(keysPressed.current);
      console.log('[Input] keyup', e.code, 'keys:', Array.from(keysPressed.current));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Gyroscope controls for mobile
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (gameState !== 'PLAYING' || !gyroEnabled.current) return;
      
      const beta = event.beta ?? 0; // Front-back tilt (-180 to 180)
      const gamma = event.gamma ?? 0; // Left-right tilt (-90 to 90)
      
      lastOrientation.current = { beta, gamma };

      // Auto set baseline on first reading after permission
      if (!hasCalibratedRef.current) {
        // 使用当前读数作为基线（不强行固定角度）
        baselineRef.current = { beta: 25, gamma };
        hasCalibratedRef.current = true;
        smoothRef.current = { beta: 0, gamma: 0 };
        console.log('[Gyro] baseline set from reading', baselineRef.current);
      }

      const now = performance.now();
      if (now - lastLogTimeRef.current > 300) {
        console.log('[Gyro] beta,gamma', beta.toFixed(1), gamma.toFixed(1));
        lastLogTimeRef.current = now;
      }
    };

    // Request permission for iOS 13+
    const requestGyroPermission = async () => {
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        try {
          const permission = await (DeviceOrientationEvent as any).requestPermission();
          if (permission === 'granted') {
            gyroEnabled.current = true;
            window.addEventListener('deviceorientation', handleOrientation);
          }
        } catch (error) {
          console.log('Gyro permission denied');
        }
      } else {
        // Non-iOS devices
        gyroEnabled.current = true;
        window.addEventListener('deviceorientation', handleOrientation);
      }
    };

    // Expose manual recalibration
    (window as any).__calibrateGyro = () => {
      const { beta, gamma } = lastOrientation.current;
      // 以当前读数作为基线（点击开始游戏时调用）
      baselineRef.current = { beta: 25, gamma };
      hasCalibratedRef.current = true;
      smoothRef.current = { beta: 0, gamma: 0 };
      console.log('[Gyro] recalibrated baseline from current reading', baselineRef.current);
    };
    (window as any).__flipGyroAxis = (axis: 'x' | 'z') => {
      axisFlipRef.current[axis] *= -1;
      console.log('[Gyro] flip axis', axis, '→', axisFlipRef.current[axis]);
    };

    // Auto-enable gyro on mobile
    if (window.innerWidth < 768) {
      requestGyroPermission();
    }

    // Game loop for movement
    const updateInterval = setInterval(() => {
      if (gameState !== 'PLAYING') return;

      const moveDirection = new THREE.Vector3();
      
      // Keyboard input
      if (keysPressed.current.has('KeyW') || keysPressed.current.has('ArrowUp')) {
        moveDirection.z -= 1;
      }
      if (keysPressed.current.has('KeyS') || keysPressed.current.has('ArrowDown')) {
        moveDirection.z += 1;
      }
      if (keysPressed.current.has('KeyA') || keysPressed.current.has('ArrowLeft')) {
        moveDirection.x -= 1;
      }
      if (keysPressed.current.has('KeyD') || keysPressed.current.has('ArrowRight')) {
        moveDirection.x += 1;
      }

      // Gyroscope input (mobile) with baseline calibration + 平滑 + 漂移校正
      if (gyroEnabled.current) {
        const { beta, gamma } = lastOrientation.current;
        const baseline = baselineRef.current ?? { beta, gamma };
        const rawDeltaBeta = beta - baseline.beta;
        const rawDeltaGamma = gamma - baseline.gamma;

        // 漂移校正：若很接近零，则缓慢吸附到当前值，更新基线
        const driftSnap = 0.02;
        if (Math.abs(rawDeltaBeta) < 1 && Math.abs(rawDeltaGamma) < 1) {
          baselineRef.current = {
            beta: baseline.beta + rawDeltaBeta * driftSnap,
            gamma: baseline.gamma + rawDeltaGamma * driftSnap,
          };
        }

        // 低通滤波（平滑）
        const alpha = 0.2; // 平滑系数
        smoothRef.current.beta = smoothRef.current.beta * (1 - alpha) + rawDeltaBeta * alpha;
        smoothRef.current.gamma = smoothRef.current.gamma * (1 - alpha) + rawDeltaGamma * alpha;

        const tiltThreshold = 5; // 死区
        const maxTilt = 25;
        const clamp = (v: number) => Math.max(-1, Math.min(1, v));

        const dBeta = smoothRef.current.beta;
        const dGamma = smoothRef.current.gamma;

        if (isPortrait()) {
          if (Math.abs(dGamma) > tiltThreshold) {
            moveDirection.x += clamp(dGamma / maxTilt) * axisFlipRef.current.x;
          }
          if (Math.abs(dBeta) > tiltThreshold) {
            // 默认前倾为前进（负z），因此乘以 axisFlipRef.current.z（默认-1）
            moveDirection.z += clamp(dBeta / maxTilt) * axisFlipRef.current.z;
          }
        } else {
          // Landscape fallback
          if (Math.abs(dBeta) > tiltThreshold) {
            moveDirection.x += clamp(dBeta / maxTilt) * axisFlipRef.current.x;
          }
          if (Math.abs(dGamma) > tiltThreshold) {
            moveDirection.z += clamp(dGamma / maxTilt) * axisFlipRef.current.z;
          }
        }

        // Debug export
        (window as any).__gyroDebug = {
          beta,
          gamma,
          baseBeta: baseline.beta,
          baseGamma: baseline.gamma,
          dBeta: dBeta,
          dGamma: dGamma,
          isPortrait: isPortrait(),
          flipX: axisFlipRef.current.x,
          flipZ: axisFlipRef.current.z,
        };
      }

      const playerState = playerRef.current;

      // Normalize and apply movement
      if (playerState) {
        if (moveDirection.length() > 0) {
          moveDirection.normalize();
          const deltaTime = 1 / 60; // Assuming 60 FPS
          const newPosition = playerState.position.clone();
          
          newPosition.x += moveDirection.x * playerState.stats.moveSpeed * deltaTime;
          newPosition.z += moveDirection.z * playerState.stats.moveSpeed * deltaTime;
          
          // Clamp position to game boundaries
          const maxDistance = 18;
          const distance = Math.sqrt(newPosition.x ** 2 + newPosition.z ** 2);
          if (distance > maxDistance) {
            newPosition.x = (newPosition.x / distance) * maxDistance;
            newPosition.z = (newPosition.z / distance) * maxDistance;
          }
          
          updatePlayer({ position: newPosition });
          const now = performance.now();
          if (now - lastLogTimeRef.current > 150) {
            console.log('[Move]', {
              dir: { x: moveDirection.x.toFixed(2), z: moveDirection.z.toFixed(2) },
              pos: { x: newPosition.x.toFixed(2), z: newPosition.z.toFixed(2) },
              speed: playerState.stats.moveSpeed,
              keys: Array.from(keysPressed.current),
            });
            lastLogTimeRef.current = now;
          }
          onMove?.(moveDirection);
        } else if (keysPressed.current.size > 0) {
          const now = performance.now();
          if (now - lastLogTimeRef.current > 500) {
            console.log('[Move] keys pressed but zero direction', Array.from(keysPressed.current));
            lastLogTimeRef.current = now;
          }
        }
      }
    }, 1000 / 60);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('deviceorientation', handleOrientation);
      clearInterval(updateInterval);
    };
  }, [gameState, updatePlayer, onMove]);

  return null;
}
