import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useGameStore } from '../store/gameStore';

const enemyModelMap: Record<string, THREE.Group> = {};
const enemyClipMap: Record<string, THREE.AnimationClip[]> = {};
const enemyForwardOffset: Record<string, number> = {
  GHOST: 0,
  SKELETON: 0,
  ZOMBIE: 0,
  VAMPIRE: 0,
  PUMPKIN_BOSS: 0,
}; 

export function Game3DScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const playerMeshRef = useRef<THREE.Group | null>(null);
  const groundRef = useRef<THREE.Group | null>(null);
  const enemyMeshesRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const projectileMeshesRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const gemMeshesRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const enemyColorMapRef = useRef<THREE.Texture | null>(null);
  const enemyMixersRef = useRef<Map<string, THREE.AnimationMixer>>(new Map());
  const enemyActionsRef = useRef<Map<string, THREE.AnimationAction>>(new Map());
  const clockRef = useRef<THREE.Clock>(new THREE.Clock());
  
  const gameState = useGameStore((state) => state.gameState);
  const player = useGameStore((state) => state.player);
  const enemies = useGameStore((state) => state.enemies);
  const projectiles = useGameStore((state) => state.projectiles);
  const gems = useGameStore((state) => state.gems);

  const playerRef = useRef(player);
  const gameStateRef = useRef(gameState);
  const enemiesRef = useRef(enemies);
  const projectilesRef = useRef(projectiles);
  const gemsRef = useRef(gems);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    enemiesRef.current = enemies;
  }, [enemies]);

  useEffect(() => {
    projectilesRef.current = projectiles;
  }, [projectiles]);

  useEffect(() => {
    gemsRef.current = gems;
  }, [gems]);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0520); // Dark purple night sky
    scene.fog = new THREE.Fog(0x0a0520, 20, 50);
    sceneRef.current = scene;

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 15, 15);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;
    (window as any).__gameCamera = camera;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: false,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    // Lighting - Halloween theme
    const ambientLight = new THREE.AmbientLight(0xff8800, 0.35); // Orange ambient
    scene.add(ambientLight);

    const moonLight = new THREE.DirectionalLight(0x8888ff, 0.8); // Blue moonlight
    moonLight.position.set(10, 20, 10);
    moonLight.castShadow = true;
    moonLight.shadow.camera.left = -30;
    moonLight.shadow.camera.right = 30;
    moonLight.shadow.camera.top = 30;
    moonLight.shadow.camera.bottom = -30;
    moonLight.shadow.mapSize.width = 2048;
    moonLight.shadow.mapSize.height = 2048;
    scene.add(moonLight);

    // Orange point lights for spooky effect
    const orangeLight1 = new THREE.PointLight(0xff6600, 1, 20);
    orangeLight1.position.set(-10, 2, -10);
    scene.add(orangeLight1);

    const orangeLight2 = new THREE.PointLight(0xff4400, 1, 20);
    orangeLight2.position.set(10, 2, 10);
    scene.add(orangeLight2);

    // Ground - Halloween themed
    const groundGroup = new THREE.Group();
    const groundSize = 40;
    const tileSize = 2;
    
    for (let x = -groundSize / 2; x < groundSize / 2; x += tileSize) {
      for (let z = -groundSize / 2; z < groundSize / 2; z += tileSize) {
        const isCheckerboard = (Math.floor(x / tileSize) + Math.floor(z / tileSize)) % 2 === 0;
        const color = isCheckerboard ? 0x1a0f2e : 0x2d1b4e; // Purple checkerboard
        
        const geometry = new THREE.PlaneGeometry(tileSize, tileSize);
        const material = new THREE.MeshStandardMaterial({
          color,
          roughness: 0.8,
        });
        const tile = new THREE.Mesh(geometry, material);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(x + tileSize / 2, 0, z + tileSize / 2);
        tile.receiveShadow = true;
        groundGroup.add(tile);
      }
    }
    scene.add(groundGroup);
    groundRef.current = groundGroup;

    // Add spooky decorations
    createSpookyDecorations(scene);

    // Player mesh - vampire hunter
    const playerGroup = createPlayerMesh();
    scene.add(playerGroup);
    playerMeshRef.current = playerGroup;

    // Animation loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      
      const currentState = gameStateRef.current;
      const currentPlayer = playerRef.current;

      if (currentState === 'PLAYING' || currentState === 'LEVEL_UP') {
        // Update player position
        if (playerMeshRef.current && currentPlayer) {
          playerMeshRef.current.position.lerp(currentPlayer.position, 0.2);
        }

        // Update camera to follow player with smooth damping
        if (cameraRef.current && currentPlayer) {
          const targetPosition = new THREE.Vector3(
            currentPlayer.position.x,
            15,
            currentPlayer.position.z + 15
          );
          cameraRef.current.position.lerp(targetPosition, 0.1);
          cameraRef.current.lookAt(currentPlayer.position.x, 0, currentPlayer.position.z);
        }

        // Update enemy mesh positions every frame to avoid visual stutter
        const enemyMap = enemyMeshesRef.current;
        const currentEnemies = enemiesRef.current || [];
        for (const enemy of currentEnemies) {
          const mesh = enemyMap.get(enemy.id);
          if (mesh) {
            const prevPos = mesh.position.clone();
            const dir = new THREE.Vector3().subVectors(enemy.position, prevPos);
            if (dir.lengthSq() > 1e-6) {
              const target = new THREE.Vector3(enemy.position.x + dir.x, mesh.position.y, enemy.position.z + dir.z);
              (mesh as any).lookAt(target);
              (mesh as any).rotation.x = 0;
              (mesh as any).rotation.z = 0;
              const off = enemyForwardOffset[enemy.type] ?? Math.PI;
              (mesh as any).rotateY(off);
            }
            mesh.position.copy(enemy.position);

            // Switch animations between walk/idle based on movement
            const mixer = enemyMixersRef.current.get(enemy.id);
            const clips = enemyClipMap[enemy.type];
            if (enemy.type !== 'PUMPKIN_BOSS' && mixer && clips && clips.length > 0) {
              const isMoving = dir.lengthSq() > 1e-4;
              const desiredClip = (isMoving && clips.find((c) => /(walk|run|move)/i.test(c.name)))
                || clips.find((c) => /idle/i.test(c.name))
                || clips[0];
              const currentAction = enemyActionsRef.current.get(enemy.id);
              if (!currentAction || currentAction.getClip() !== desiredClip) {
                currentAction?.fadeOut(0.2);
                const next = mixer.clipAction(desiredClip);
                next.reset().fadeIn(0.2).play();
                enemyActionsRef.current.set(enemy.id, next);
              }
            }
          }
        }

        // Update projectiles
        const projMap = projectileMeshesRef.current;
        const currentProjectiles = projectilesRef.current || [];
        for (const p of currentProjectiles) {
          const mesh = projMap.get(p.id);
          if (mesh) mesh.position.copy(p.position);
        }

        // Update gems
        const gemMap = gemMeshesRef.current;
        const currentGems = gemsRef.current || [];
        for (const g of currentGems) {
          const mesh = gemMap.get(g.id);
          if (mesh) mesh.position.copy(g.position);
        }

        // Animate lights
        const time = Date.now() * 0.001;
        orangeLight1.intensity = 0.5 + Math.sin(time * 2) * 0.3;
        orangeLight2.intensity = 0.5 + Math.cos(time * 2.5) * 0.3;
      }

      const delta = clockRef.current.getDelta();
      enemyMixersRef.current.forEach((mixer) => mixer.update(delta));

      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
      if (!cameraRef.current || !rendererRef.current) return;
      cameraRef.current.aspect = window.innerWidth / window.innerHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
    };
  }, []);

  // Load enemy colormap texture
  useEffect(() => {
    const texLoader = new THREE.TextureLoader();
    texLoader.load('/model/colormap.png', (tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      enemyColorMapRef.current = tex;
      // apply to already-loaded enemy templates
      Object.keys(enemyModelMap).forEach((key) => {
        const tpl = enemyModelMap[key];
        tpl.traverse((o: any) => {
          if (o.isMesh) {
            const mat = o.material;
            if (Array.isArray(mat)) mat.forEach((m: any) => { m.map = tex; m.needsUpdate = true; });
            else { mat.map = tex; mat.needsUpdate = true; }
          }
        });
      });
    });
  }, []);

  // Preload enemy GLTF models once
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.setResourcePath('/model/enermy/');
    const entries: Array<[string, string, number]> = [
      ['GHOST', '/model/enermy/lv1-character-ghost.glb', 0.8],
      ['SKELETON', '/model/enermy/lv2-character-skeleton.glb', 0.9],
      ['ZOMBIE', '/model/enermy/lv3-character-zombie.glb', 1.0],
      ['VAMPIRE', '/model/enermy/lv4-character-vampire.glb', 1.0],
      ['PUMPKIN_BOSS', '/model/enermy/lv5-character-BOSS.gltf', 1.6],
    ];
    entries.forEach(([key, path, scale]) => {
      const isGLTF = path.toLowerCase().endsWith('.gltf');
      if (isGLTF) {
        const dir = path.substring(0, path.lastIndexOf('/') + 1);
        loader.setResourcePath(dir);
      } else {
        loader.setResourcePath('');
      }
      loader.load(path, (gltf) => {
        const scene = gltf.scene as THREE.Group;
        const tex = enemyColorMapRef.current;
        scene.traverse((o: any) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
            if (tex) {
              const mat = o.material;
              if (Array.isArray(mat)) mat.forEach((m: any) => { m.map = tex; m.needsUpdate = true; });
              else { mat.map = tex; mat.needsUpdate = true; }
            }
          }
        });
        scene.scale.setScalar(key === 'PUMPKIN_BOSS' ? scale * 3 : scale * 2);
        enemyClipMap[key] = gltf.animations || [];
        enemyModelMap[key] = scene;
        console.log(`[Model] Loaded ${key} from ${path}, clips:`, gltf.animations?.map(c=>c.name));

        // Upgrade existing enemies of this type from placeholder to GLTF
        const meshMap = enemyMeshesRef.current;
        const currentEnemies = enemiesRef.current || [];
        const sceneObj = sceneRef.current;
        currentEnemies.filter((e) => e.type === key).forEach((e) => {
          const old = meshMap.get(e.id);
          if (!old) return;
          if (!old.userData.fromGLTF) {
            if (sceneObj) sceneObj.remove(old);
            const newMesh = SkeletonUtils.clone(scene);
            newMesh.position.copy(e.position);
            newMesh.userData.isEnemy = true;
            newMesh.userData.enemyId = e.id;
            newMesh.userData.enemyType = e.type;
            newMesh.userData.fromGLTF = true;
            sceneObj?.add(newMesh);
            meshMap.set(e.id, newMesh);
            const clips2 = enemyClipMap[e.type];
            if (clips2 && clips2.length > 0) {
              const mixer = new THREE.AnimationMixer(newMesh);
              enemyMixersRef.current.set(e.id, mixer);
              const jump = clips2.find((c) => /Jump_Land/i.test(c.name));
              const run = clips2.find((c) => /Run_Arms/i.test(c.name))
                || clips2.find((c) => /(run|move|walk)/i.test(c.name))
                || clips2[0];
              if (e.type === 'PUMPKIN_BOSS' && jump) {
                const jumpAction = mixer.clipAction(jump);
                jumpAction.setLoop(THREE.LoopOnce, 0);
                jumpAction.clampWhenFinished = true;
                jumpAction.play();
                enemyActionsRef.current.set(e.id, jumpAction);
                mixer.addEventListener('finished', (ev: any) => {
                  if (ev.action === jumpAction) {
                    const runAction = mixer.clipAction(run);
                    runAction.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
                    enemyActionsRef.current.set(e.id, runAction);
                  }
                });
              } else {
                const runAction = mixer.clipAction(run);
                runAction.setLoop(THREE.LoopRepeat, Infinity);
                runAction.play();
                enemyActionsRef.current.set(e.id, runAction);
              }
            }
          }
        });
      });
    });
  }, []);

  // Update enemy meshes
  useEffect(() => {
    if (!sceneRef.current) return;
    const scene = sceneRef.current;
    if (!scene) return;
    const meshMap = enemyMeshesRef.current;

    // Remove meshes for enemies that no longer exist
    Array.from(meshMap.keys()).forEach((id) => {
      if (!enemies.find((enemy) => enemy.id === id)) {
        const mesh = meshMap.get(id);
        if (mesh) {
          scene.remove(mesh);
          meshMap.delete(id);
          const mixer = enemyMixersRef.current.get(id);
          if (mixer) {
            mixer.uncacheRoot(mesh as THREE.Object3D);
            enemyMixersRef.current.delete(id);
          }
        }
      }
    });

    // Add or update enemy meshes
    enemies.forEach((enemy) => {
      let mesh = meshMap.get(enemy.id);
      if (!mesh) {
        mesh = createEnemyMesh(enemy.type);
        mesh.position.copy(enemy.position);
        mesh.userData.isEnemy = true;
        mesh.userData.enemyId = enemy.id;
        mesh.userData.enemyType = enemy.type;
        mesh.userData.fromGLTF = !!enemyModelMap[enemy.type];
        scene.add(mesh);
        meshMap.set(enemy.id, mesh);
        // Start animation if available
        const clips = enemyClipMap[enemy.type];
        if (clips && clips.length > 0) {
          const mixer = new THREE.AnimationMixer(mesh);
          enemyMixersRef.current.set(enemy.id, mixer);
          const jump = clips.find((c) => /Jump_Land/i.test(c.name));
          const run = clips.find((c) => /Run_Arms/i.test(c.name))
            || clips.find((c) => /(run|move|walk)/i.test(c.name))
            || clips[0];
          if (enemy.type === 'PUMPKIN_BOSS' && jump) {
            const jumpAction = mixer.clipAction(jump);
            jumpAction.setLoop(THREE.LoopOnce, 0);
            jumpAction.clampWhenFinished = true;
            jumpAction.play();
            enemyActionsRef.current.set(enemy.id, jumpAction);
            mixer.addEventListener('finished', (ev: any) => {
              if (ev.action === jumpAction) {
                const runAction = mixer.clipAction(run);
                runAction.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
                enemyActionsRef.current.set(enemy.id, runAction);
              }
            });
          } else {
            const runAction = mixer.clipAction(run);
            runAction.setLoop(THREE.LoopRepeat, Infinity);
            runAction.play();
            enemyActionsRef.current.set(enemy.id, runAction);
          }
        }
      } else {
        // Upgrade to GLTF model if placeholder and template now available
        if (!mesh.userData.fromGLTF && enemyModelMap[enemy.type]) {
          scene.remove(mesh);
          const gltfTpl = enemyModelMap[enemy.type];
          const upgraded = SkeletonUtils.clone(gltfTpl);
          upgraded.position.copy(enemy.position);
          upgraded.userData.isEnemy = true;
          upgraded.userData.enemyId = enemy.id;
          upgraded.userData.enemyType = enemy.type;
          upgraded.userData.fromGLTF = true;
          scene.add(upgraded);
          meshMap.set(enemy.id, upgraded);
          const clips2 = enemyClipMap[enemy.type];
          if (clips2 && clips2.length > 0) {
            const mixer = new THREE.AnimationMixer(upgraded);
            enemyMixersRef.current.set(enemy.id, mixer);
            const preferred = clips2.find((c) => /(walk|run|move)/i.test(c.name))
              || clips2.find((c) => /idle/i.test(c.name))
              || clips2[0];
            const action = mixer.clipAction(preferred);
            action.play();
            enemyActionsRef.current.set(enemy.id, action);
          }
        }
      }
    });
  }, [enemies]);

  // Update projectile meshes
  useEffect(() => {
    if (!sceneRef.current) return;

    const scene = sceneRef.current;
    if (!scene) return;

    const meshMap = projectileMeshesRef.current;

    Array.from(meshMap.keys()).forEach((id) => {
      if (!projectiles.find((projectile) => projectile.id === id)) {
        const mesh = meshMap.get(id);
        if (mesh) {
          scene.remove(mesh);
          meshMap.delete(id);
        }
      }
    });

    projectiles.forEach((projectile) => {
      let mesh = meshMap.get(projectile.id);
      if (!mesh) {
        const geometry = new THREE.SphereGeometry(0.2, 8, 8);
        const material = new THREE.MeshBasicMaterial({ color: 0xffff00 });
        mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(projectile.position);
        mesh.userData.isProjectile = true;
        scene.add(mesh);
        meshMap.set(projectile.id, mesh);
      } else {
        mesh.position.copy(projectile.position);
      }
    });
  }, [projectiles]);

  // Update gem meshes
  useEffect(() => {
    if (!sceneRef.current) return;

    const scene = sceneRef.current;
    if (!scene) return;

    const meshMap = gemMeshesRef.current;

    Array.from(meshMap.keys()).forEach((id) => {
      if (!gems.find((gem) => gem.id === id)) {
        const mesh = meshMap.get(id);
        if (mesh) {
          scene.remove(mesh);
          meshMap.delete(id);
        }
      }
    });

    gems.forEach((gem) => {
      let mesh = meshMap.get(gem.id);
      if (!mesh) {
        const geometry = new THREE.OctahedronGeometry(0.3, 0);
        const material = new THREE.MeshStandardMaterial({
          color: 0x00ffff,
          emissive: 0x00ffff,
          emissiveIntensity: 0.5,
        });
        mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(gem.position);
        mesh.userData.isGem = true;
        mesh.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );
        scene.add(mesh);
        meshMap.set(gem.id, mesh);
      } else {
        mesh.position.copy(gem.position);
        mesh.rotation.y += 0.05;
      }
    });
  }, [gems]);

  return <canvas ref={canvasRef} className="fixed inset-0 w-full h-full" />;
}

// Helper function to create player mesh
function createPlayerMesh(): THREE.Group {
  const group = new THREE.Group();

  // Body
  const bodyGeometry = new THREE.BoxGeometry(0.6, 1, 0.4);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2a2a });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.position.y = 0.5;
  body.castShadow = true;
  group.add(body);

  // Head
  const headGeometry = new THREE.SphereGeometry(0.3, 8, 8);
  const headMaterial = new THREE.MeshStandardMaterial({ color: 0xffdbac });
  const head = new THREE.Mesh(headGeometry, headMaterial);
  head.position.y = 1.3;
  head.castShadow = true;
  group.add(head);

  // Hat
  const hatBrimGeometry = new THREE.CylinderGeometry(0.45, 0.45, 0.1, 8);
  const hatMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
  const hatBrim = new THREE.Mesh(hatBrimGeometry, hatMaterial);
  hatBrim.position.y = 1.6;
  group.add(hatBrim);

  const hatTopGeometry = new THREE.CylinderGeometry(0.25, 0.3, 0.5, 8);
  const hatTop = new THREE.Mesh(hatTopGeometry, hatMaterial);
  hatTop.position.y = 1.95;
  hatTop.castShadow = true;
  group.add(hatTop);

  // Cross emblem
  const crossMaterial = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xffaa00,
    emissiveIntensity: 0.3,
  });
  const crossVertical = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.3, 0.05),
    crossMaterial
  );
  crossVertical.position.set(0, 0.7, 0.21);
  group.add(crossVertical);

  const crossHorizontal = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.05, 0.05),
    crossMaterial
  );
  crossHorizontal.position.set(0, 0.75, 0.21);
  group.add(crossHorizontal);

  return group;
}

// Helper function to create enemy meshes
function createEnemyMesh(type: string): THREE.Group | THREE.Mesh {
  // Prefer GLTF models if available
  const base = enemyModelMap[type];
  if (base) {
    return SkeletonUtils.clone(base);
  }

  const group = new THREE.Group();

  if (type === 'GHOST') {
    // Ghost - floating sheet
    const geometry = new THREE.ConeGeometry(0.5, 1.2, 6);
    const material = new THREE.MeshStandardMaterial({
      color: 0xccccff,
      transparent: true,
      opacity: 0.7,
      emissive: 0x6666ff,
      emissiveIntensity: 0.3,
    });
    const cone = new THREE.Mesh(geometry, material);
    cone.position.y = 0.6;
    cone.castShadow = true;
    group.add(cone);

    // Eyes
    const eyeGeometry = new THREE.SphereGeometry(0.1, 6, 6);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-0.15, 0.8, 0.3);
    group.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(0.15, 0.8, 0.3);
    group.add(rightEye);
  } else if (type === 'VAMPIRE') {
    // Vampire - humanoid with cape
    const bodyGeometry = new THREE.BoxGeometry(0.5, 0.8, 0.3);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x8b0000 });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.4;
    body.castShadow = true;
    group.add(body);

    // Head
    const headGeometry = new THREE.SphereGeometry(0.25, 8, 8);
    const headMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1;
    head.castShadow = true;
    group.add(head);

    // Cape
    const capeGeometry = new THREE.ConeGeometry(0.6, 1, 6);
    const capeMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
    const cape = new THREE.Mesh(capeGeometry, capeMaterial);
    cape.position.set(0, 0.4, -0.2);
    cape.rotation.x = Math.PI / 6;
    group.add(cape);
  } else {
    // Default enemy
    const geometry = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const material = new THREE.MeshStandardMaterial({ color: 0xff6600 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = 0.3;
    mesh.castShadow = true;
    group.add(mesh);
  }

  group.scale.setScalar(2);
  return group;
}

// Helper function to create spooky decorations
function createSpookyDecorations(scene: THREE.Scene) {
  // Pumpkins
  for (let i = 0; i < 10; i++) {
    const pumpkinGeometry = new THREE.SphereGeometry(0.4, 8, 6);
    pumpkinGeometry.scale(1, 0.8, 1);
    const pumpkinMaterial = new THREE.MeshStandardMaterial({
      color: 0xff8800,
      emissive: 0xff4400,
      emissiveIntensity: 0.2,
    });
    const pumpkin = new THREE.Mesh(pumpkinGeometry, pumpkinMaterial);
    
    const angle = (i / 10) * Math.PI * 2;
    const radius = 15 + Math.random() * 5;
    pumpkin.position.set(
      Math.cos(angle) * radius,
      0.3,
      Math.sin(angle) * radius
    );
    pumpkin.castShadow = true;
    scene.add(pumpkin);
  }

  // Gravestones
  for (let i = 0; i < 8; i++) {
    const stoneGeometry = new THREE.BoxGeometry(0.6, 1.2, 0.2);
    const stoneMaterial = new THREE.MeshStandardMaterial({ color: 0x444444 });
    const stone = new THREE.Mesh(stoneGeometry, stoneMaterial);
    
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const radius = 12 + Math.random() * 3;
    stone.position.set(
      Math.cos(angle) * radius,
      0.6,
      Math.sin(angle) * radius
    );
    stone.rotation.y = -angle;
    stone.castShadow = true;
    scene.add(stone);
  }
}
