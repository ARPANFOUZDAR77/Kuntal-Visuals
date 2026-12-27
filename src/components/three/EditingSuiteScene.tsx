import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import {
  createBrushedMetalMaps,
  createEditingMonitorTexture,
  createKnurledRingMap,
  createRadialContactShadowTexture,
  detectSoftwareWebGl,
  isLowEndDevice,
  isWebGlAvailable,
  clearAfterDraw,
  scheduleAfterDraw,
  type AfterDrawHandle,
} from '../../lib/threeUtils';

type SuitePresetKey = 'threeQuarter' | 'monitor' | 'deck';

const SUITE_PRESETS: Record<
  SuitePresetKey,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  threeQuarter: {
    label: 'Suite 3/4',
    pos: [5.4, 2.85, 6.2],
    target: [0, 1.25, 0],
  },
  monitor: {
    label: 'Reference Screen',
    pos: [0.15, 2.0, 5.6],
    target: [0, 1.82, -0.35],
  },
  deck: {
    label: 'Grading Deck',
    pos: [2.95, 2.15, 3.85],
    target: [0, 0.34, 0.85],
  },
};

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export function EditingSuiteScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [explode, setExplode] = useState(0);
  const [preset, setPreset] = useState<SuitePresetKey>('threeQuarter');
  const [dockOpen, setDockOpen] = useState(true);
  const [fallbackActive, setFallbackActive] = useState(false);

  const explodeRef = useRef(0);
  const presetTriggerRef = useRef<{ key: SuitePresetKey; nonce: number }>({
    key: 'threeQuarter',
    nonce: 0,
  });
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    explodeRef.current = explode;
    requestRenderRef.current?.();
  }, [explode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectPreset = (key: SuitePresetKey) => {
    setPreset(key);
    presetTriggerRef.current = { key, nonce: presetTriggerRef.current.nonce + 1 };
    requestRenderRef.current?.();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!isWebGlAvailable()) {
      setFallbackActive(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGl();
    const isLowEnd = isLowEndDevice();
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const useHeavyFx = !isSoftwareGl && !isLowEnd;
    const useTransmission = useHeavyFx && !isMobile;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: useHeavyFx,
        powerPreference: isLowEnd ? 'low-power' : 'default',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(
      isLowEnd ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75)
    );
    renderer.shadowMap.enabled = useHeavyFx;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x0a0a0c, 1);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0c);
    scene.fog = new THREE.FogExp2(0x0a0a0c, 0.036);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(...SUITE_PRESETS.threeQuarter.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...SUITE_PRESETS.threeQuarter.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 12.2;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, isLowEnd ? 0.08 : 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x8fa3bd, 0x101012, isLowEnd ? 1.15 : 0.95);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffe9c7, isLowEnd ? 3.2 : 2.9);
    key.position.set(5.5, 7.5, 5.5);
    key.castShadow = useHeavyFx;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -5.5;
    key.shadow.camera.right = 5.5;
    key.shadow.camera.top = 5.5;
    key.shadow.camera.bottom = -5.5;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 22;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xc5a46d, 2.1);
    rim.position.set(-5.5, 3.6, -4.5);
    scene.add(rim);

    let isDisposed = false;
    let topPanel: THREE.RectAreaLight | null = null;
    if (useHeavyFx) {
      import('three/addons/lights/RectAreaLightUniformsLib.js')
        .then(({ RectAreaLightUniformsLib }) => {
          if (isDisposed) return;
          RectAreaLightUniformsLib.init();
          topPanel = new THREE.RectAreaLight(0xfff4e2, 3.8, 7.2, 1.8);
          topPanel.position.set(0, 5.4, 1.6);
          topPanel.lookAt(0, 1.2, 0);
          scene.add(topPanel);
          requestRenderRef.current?.();
        })
        .catch(() => {
          // Optional area light enhancement failed to load; standard lighting remains active.
        });
    }

    const maxAniso = isLowEnd ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const metalMaps = createBrushedMetalMaps(maxAniso);
    const knurlTex = createKnurledRingMap(maxAniso);
    const monitorTex = createEditingMonitorTexture(maxAniso);
    const shadowTex = createRadialContactShadowTexture();

    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x18181c,
      metalness: 0.56,
      roughness: 0.52,
      bumpMap: metalMaps.bumpMap,
      bumpScale: 0.004,
    });

    const wristRestMat = new THREE.MeshStandardMaterial({
      color: 0x0e0e10,
      metalness: 0.06,
      roughness: 0.92,
    });

    const matteDeckMat = new THREE.MeshStandardMaterial({
      color: 0x0f0f11,
      metalness: 0.2,
      roughness: 0.84,
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x2c2d33,
      metalness: 0.9,
      roughness: 0.3,
      bumpMap: metalMaps.bumpMap,
      bumpScale: 0.006,
    });

    const goldMat = useHeavyFx
      ? new THREE.MeshPhysicalMaterial({
          color: 0xc5a46d,
          metalness: 0.96,
          roughness: 0.2,
          anisotropy: 0.85,
          bumpMap: metalMaps.bumpMap,
          bumpScale: 0.006,
          roughnessMap: metalMaps.roughnessMap,
        })
      : new THREE.MeshStandardMaterial({
          color: 0xc5a46d,
          metalness: 0.92,
          roughness: 0.24,
          roughnessMap: metalMaps.roughnessMap,
        });

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xd0d4da,
      metalness: 0.95,
      roughness: 0.18,
    });

    const knurlMat = new THREE.MeshStandardMaterial({
      color: 0x24252a,
      metalness: 0.74,
      roughness: 0.46,
      bumpMap: knurlTex,
      bumpScale: 0.036,
    });

    const trackballShadowMat = new THREE.MeshPhysicalMaterial({
      color: 0x5c7290,
      metalness: 0.28,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    const trackballMidMat = new THREE.MeshPhysicalMaterial({
      color: 0xc5a46d,
      metalness: 0.82,
      roughness: 0.16,
      clearcoat: 0.95,
      clearcoatRoughness: 0.05,
    });

    const trackballHighMat = new THREE.MeshPhysicalMaterial({
      color: 0xeae4d9,
      metalness: 0.48,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    const screenMat = new THREE.MeshStandardMaterial({
      map: monitorTex,
      emissive: 0xffffff,
      emissiveMap: monitorTex,
      emissiveIntensity: 0.75,
      roughness: 0.14,
      metalness: 0.08,
    });

    const glassSliceMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4eee4,
      metalness: useTransmission ? 0.04 : 0.14,
      roughness: 0.07,
      transmission: useTransmission ? 0.86 : 0,
      transparent: true,
      opacity: useTransmission ? 0.92 : 0.22,
      ior: 1.54,
      thickness: 0.35,
      clearcoat: isLowEnd ? 0.6 : 1.0,
      depthWrite: false,
    });

    const geometries: THREE.BufferGeometry[] = [];
    const registerGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };

    const createRoundedRect = (w: number, h: number, r: number) => {
      const s = new THREE.Shape();
      s.moveTo(-w + r, -h);
      s.lineTo(w - r, -h);
      s.quadraticCurveTo(w, -h, w, -h + r);
      s.lineTo(w, h - r);
      s.quadraticCurveTo(w, h, w - r, h);
      s.lineTo(-w + r, h);
      s.quadraticCurveTo(-w, h, -w, h - r);
      s.lineTo(-w, -h + r);
      s.quadraticCurveTo(-w, -h, -w + r, -h);
      return s;
    };

    // Studio surface floor disc + soft contact shadow + subtle gold reference ring
    const floorGeo = registerGeo(new THREE.CircleGeometry(12, 64));
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0d0d10,
      metalness: 0.12,
      roughness: 0.88,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    const shadowGeo = registerGeo(new THREE.PlaneGeometry(8.8, 5.8));
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.64,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.005;
    scene.add(contactShadow);

    const stageRingGeo = registerGeo(new THREE.RingGeometry(4.05, 4.08, 96));
    const stageRingMat = new THREE.MeshBasicMaterial({
      color: 0xc5a46d,
      transparent: true,
      opacity: 0.22,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const stageRing = new THREE.Mesh(stageRingGeo, stageRingMat);
    stageRing.rotation.x = -Math.PI / 2;
    stageRing.position.y = 0.01;
    scene.add(stageRing);

    const suiteRoot = new THREE.Group();
    scene.add(suiteRoot);

    // 1. Machined Color-Grading Control Deck Base + Soft Leather Wrist Rest + Hex Corner Bolts
    const deckShape = createRoundedRect(2.26, 0.88, 0.12);
    const deckGeo = registerGeo(
      new THREE.ExtrudeGeometry(deckShape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.032,
        bevelSegments: 3,
      })
    );
    deckGeo.rotateX(-Math.PI / 2);
    const deckMesh = new THREE.Mesh(deckGeo, chassisMat);
    deckMesh.position.set(0, 0.032, 0.85);
    deckMesh.castShadow = !isSoftwareGl;
    deckMesh.receiveShadow = !isSoftwareGl;
    suiteRoot.add(deckMesh);

    // Chamfered wrist-rest bolster along front edge
    const restShape = createRoundedRect(2.2, 0.18, 0.06);
    const restGeo = registerGeo(
      new THREE.ExtrudeGeometry(restShape, {
        depth: 0.06,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
    );
    restGeo.rotateX(-Math.PI / 2);
    const wristRest = new THREE.Mesh(restGeo, wristRestMat);
    wristRest.position.set(0, 0.21, 1.54);
    suiteRoot.add(wristRest);

    // Front brushed gold chamfer trim strip
    const deckTrimGeo = registerGeo(new THREE.BoxGeometry(4.24, 0.024, 0.028));
    const deckTrim = new THREE.Mesh(deckTrimGeo, goldMat);
    deckTrim.position.set(0, 0.13, 1.76);
    suiteRoot.add(deckTrim);

    // 8 machined hex corner bolts (InstancedMesh) on deck + monitor stand base
    const boltGeo = registerGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.026, 6));
    const bolts = new THREE.InstancedMesh(boltGeo, steelMat, 8);
    const boltCoords: Array<[number, number, number]> = [
      [-2.14, 0.245, 0.08],
      [2.14, 0.245, 0.08],
      [-2.14, 0.245, 1.38],
      [2.14, 0.245, 1.38],
      [-0.76, 0.12, -0.96],
      [0.76, 0.12, -0.96],
      [-0.76, 0.12, -0.18],
      [0.76, 0.12, -0.18],
    ];
    boltCoords.forEach(([x, y, z], i) => {
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(0, Math.PI / 6, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      bolts.setMatrixAt(i, _dummy.matrix);
    });
    bolts.instanceMatrix.needsUpdate = true;
    bolts.computeBoundingSphere();
    suiteRoot.add(bolts);

    // 2. Three Precision Color-Grading Trackballs + Knurled Outer Luminance Rings + 9 Micro Knobs
    const trackballsGroup = new THREE.Group();
    const ballMats = [trackballShadowMat, trackballMidMat, trackballHighMat];
    const ballXs = [-1.52, -0.58, 0.36];

    const wellGeo = registerGeo(new THREE.CylinderGeometry(0.34, 0.38, 0.055, 44));
    const knurlCollarGeo = registerGeo(new THREE.CylinderGeometry(0.32, 0.33, 0.06, 48, 1, true));
    const goldRimGeo = registerGeo(new THREE.TorusGeometry(0.315, 0.022, 16, 48));
    goldRimGeo.rotateX(Math.PI / 2);
    const ballGeo = registerGeo(new THREE.SphereGeometry(0.195, 36, 28));
    const microKnobGeo = registerGeo(new THREE.CylinderGeometry(0.048, 0.054, 0.085, 20));
    const knobTickGeo = registerGeo(new THREE.BoxGeometry(0.012, 0.016, 0.032));

    ballXs.forEach((bx, idx) => {
      const well = new THREE.Mesh(wellGeo, matteDeckMat);
      well.position.set(bx, 0.245, 0.94);

      const knurlRing = new THREE.Mesh(knurlCollarGeo, knurlMat);
      knurlRing.position.set(bx, 0.268, 0.94);

      const collar = new THREE.Mesh(goldRimGeo, idx === 1 ? goldMat : titaniumMat);
      collar.position.set(bx, 0.295, 0.94);

      const ball = new THREE.Mesh(ballGeo, ballMats[idx]);
      ball.position.set(bx, 0.335, 0.94);
      ball.castShadow = !isSoftwareGl;

      // 3 precision rotary encoders above each wheel with notch indicators
      [-0.22, 0, 0.22].forEach((ox, k) => {
        const knob = new THREE.Mesh(microKnobGeo, k === 1 ? goldMat : steelMat);
        knob.position.set(bx + ox, 0.272, 0.42);
        const tick = new THREE.Mesh(knobTickGeo, matteDeckMat);
        tick.position.set(bx + ox, 0.318, 0.435);
        trackballsGroup.add(knob, tick);
      });

      trackballsGroup.add(well, knurlRing, collar, ball);
    });
    suiteRoot.add(trackballsGroup);

    // 3. Dual-Stage Knurled Shuttle/Jog Wheel + Tactile Keycaps + Audio/Exposure Fader Bank
    const jogGroup = new THREE.Group();
    const jogProfile = [
      new THREE.Vector2(0.28, 0),
      new THREE.Vector2(0.39, 0),
      new THREE.Vector2(0.39, 0.11),
      new THREE.Vector2(0.35, 0.15),
      new THREE.Vector2(0.22, 0.15),
      new THREE.Vector2(0.18, 0.1),
      new THREE.Vector2(0.05, 0.1),
      new THREE.Vector2(0.05, 0.04),
      new THREE.Vector2(0.28, 0.04),
    ];
    const jogGeo = registerGeo(new THREE.LatheGeometry(jogProfile, 56));
    const jogWheel = new THREE.Mesh(jogGeo, knurlMat);
    jogWheel.position.set(1.48, 0.23, 0.98);
    jogWheel.castShadow = !isSoftwareGl;
    jogGroup.add(jogWheel);

    const jogAccentGeo = registerGeo(new THREE.TorusGeometry(0.355, 0.014, 12, 56));
    jogAccentGeo.rotateX(Math.PI / 2);
    const jogAccent = new THREE.Mesh(jogAccentGeo, goldMat);
    jogAccent.position.set(1.48, 0.38, 0.98);
    jogGroup.add(jogAccent);

    // Finger dimple button inside jog platter
    const dimpleGeo = registerGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 24));
    const dimple = new THREE.Mesh(dimpleGeo, goldMat);
    dimple.position.set(1.62, 0.33, 1.02);
    jogGroup.add(dimple);

    // 12 sculpted dual-tone NLE editing keycaps (InstancedMesh)
    const keyGeo = registerGeo(new THREE.BoxGeometry(0.145, 0.052, 0.115));
    const keyCount = 12;
    const keys = new THREE.InstancedMesh(keyGeo, titaniumMat, keyCount);
    const goldKeys = [3, 7, 11];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const idx = row * 4 + col;
        _dummy.position.set(1.06 + col * 0.195, 0.258, 0.18 + row * 0.16);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        keys.setMatrixAt(idx, _dummy.matrix);
      }
    }
    keys.instanceMatrix.needsUpdate = true;
    keys.computeBoundingSphere();
    jogGroup.add(keys);

    // Gold accent caps over blade/cut/play shortcuts
    const accentKeyGeo = registerGeo(new THREE.BoxGeometry(0.145, 0.02, 0.115));
    goldKeys.forEach((idx) => {
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      const cap = new THREE.Mesh(accentKeyGeo, goldMat);
      cap.position.set(1.06 + col * 0.195, 0.285, 0.18 + row * 0.16);
      jogGroup.add(cap);
    });

    // 3 Audio / Exposure Precision Slider Faders between tracks & jog wheel
    const slotGeo = registerGeo(new THREE.BoxGeometry(0.026, 0.02, 0.52));
    const faderCapGeo = registerGeo(new THREE.BoxGeometry(0.09, 0.055, 0.05));
    [-0.14, 0, 0.14].forEach((ox, i) => {
      const slot = new THREE.Mesh(slotGeo, matteDeckMat);
      slot.position.set(0.95 + ox, 0.24, 0.98);
      const cap = new THREE.Mesh(faderCapGeo, i === 1 ? goldMat : steelMat);
      cap.position.set(0.95 + ox, 0.268, 0.86 + i * 0.13);
      jogGroup.add(slot, cap);
    });
    suiteRoot.add(jogGroup);

    // 4. Sculpted Titanium Monitor Stand Pedestal + Tension Collars + Rear Braided Cable
    const standGroup = new THREE.Group();
    const standBaseShape = createRoundedRect(0.88, 0.56, 0.08);
    const standBaseGeo = registerGeo(
      new THREE.ExtrudeGeometry(standBaseShape, {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.022,
        bevelSegments: 2,
      })
    );
    standBaseGeo.rotateX(-Math.PI / 2);
    const standBase = new THREE.Mesh(standBaseGeo, titaniumMat);
    standBase.position.set(0, 0.022, -0.58);
    standBase.castShadow = !isSoftwareGl;
    standBase.receiveShadow = !isSoftwareGl;
    standGroup.add(standBase);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.09, -0.8),
      new THREE.Vector3(0, 0.88, -0.96),
      new THREE.Vector3(0, 1.72, -0.72),
      new THREE.Vector3(0, 1.84, -0.46),
    ]);
    const armGeo = registerGeo(new THREE.TubeGeometry(armCurve, 32, 0.09, 18, false));
    const armMesh = new THREE.Mesh(armGeo, steelMat);
    armMesh.castShadow = !isSoftwareGl;
    standGroup.add(armMesh);

    // Machined tension collar rings along the monitor arm
    const collarGeo = registerGeo(new THREE.TorusGeometry(0.11, 0.024, 14, 28));
    const collar1 = new THREE.Mesh(collarGeo, goldMat);
    collar1.position.set(0, 0.9, -0.96);
    collar1.rotation.x = Math.PI / 2;
    const collar2 = new THREE.Mesh(collarGeo, titaniumMat);
    collar2.position.set(0, 1.78, -0.58);
    collar2.rotation.x = 0.6;
    standGroup.add(collar1, collar2);

    // Coiled signal cable sweeping from back of monitor down into control deck
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, 1.38, -0.52),
      new THREE.Vector3(0.56, 0.82, -0.82),
      new THREE.Vector3(0.48, 0.34, -0.42),
      new THREE.Vector3(0.32, 0.22, -0.02),
    ]);
    const cableGeo = registerGeo(new THREE.TubeGeometry(cableCurve, 28, 0.022, 10, false));
    const cableMesh = new THREE.Mesh(cableGeo, wristRestMat);
    standGroup.add(cableMesh);
    suiteRoot.add(standGroup);

    // 5. Reference Grading Monitor with Cooling Vent Fins & Detachable Colorist Hood
    const monitorGroup = new THREE.Group();
    const monShape = createRoundedRect(2.18, 1.25, 0.08);
    const monGeo = registerGeo(
      new THREE.ExtrudeGeometry(monShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.028,
        bevelSize: 0.028,
        bevelSegments: 3,
      })
    );
    const monBody = new THREE.Mesh(monGeo, chassisMat);
    monBody.position.set(0, 1.84, -0.46);
    monBody.castShadow = !isSoftwareGl;
    monitorGroup.add(monBody);

    // 7 rear cooling louver fins for realistic reference-monitor hardware depth
    const finGeo = registerGeo(new THREE.BoxGeometry(2.4, 0.032, 0.055));
    for (let i = 0; i < 7; i++) {
      const fin = new THREE.Mesh(finGeo, titaniumMat);
      fin.position.set(0, 1.48 + i * 0.115, -0.505);
      monitorGroup.add(fin);
    }

    // Subtle detachable anti-glare top & side grading hood (classic colorist suite detail)
    const topHoodGeo = registerGeo(new THREE.BoxGeometry(4.44, 0.032, 0.38));
    const topHood = new THREE.Mesh(topHoodGeo, matteDeckMat);
    topHood.position.set(0, 3.12, -0.14);
    const sideHoodGeo = registerGeo(new THREE.BoxGeometry(0.032, 2.52, 0.34));
    const leftHood = new THREE.Mesh(sideHoodGeo, matteDeckMat);
    leftHood.position.set(-2.21, 1.86, -0.16);
    const rightHood = new THREE.Mesh(sideHoodGeo, matteDeckMat);
    rightHood.position.set(2.21, 1.86, -0.16);
    monitorGroup.add(topHood, leftHood, rightHood);

    // Front brushed champagne-gold accent bar
    const monGoldGeo = registerGeo(new THREE.BoxGeometry(4.24, 0.024, 0.032));
    const monGold = new THREE.Mesh(monGoldGeo, goldMat);
    monGold.position.set(0, 0.59, -0.295);
    monitorGroup.add(monGold);

    const screenGeo = registerGeo(new THREE.PlaneGeometry(4.1, 2.3));
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 1.84, -0.29);
    monitorGroup.add(screenMesh);
    suiteRoot.add(monitorGroup);

    // 6. Pair of Compact Nearfield Reference Studio Speakers flanking the console
    const speakersGroup = new THREE.Group();
    const spkShape = createRoundedRect(0.42, 0.62, 0.06);
    const spkGeo = registerGeo(
      new THREE.ExtrudeGeometry(spkShape, {
        depth: 0.58,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.024,
        bevelSegments: 2,
      })
    );
    const wooferRingGeo = registerGeo(new THREE.TorusGeometry(0.24, 0.02, 14, 36));
    const wooferConeGeo = registerGeo(new THREE.CylinderGeometry(0.09, 0.23, 0.08, 32));
    wooferConeGeo.rotateX(Math.PI / 2);
    const tweeterRingGeo = registerGeo(new THREE.TorusGeometry(0.09, 0.012, 12, 28));
    const tweeterDomeGeo = registerGeo(new THREE.SphereGeometry(0.072, 20, 14));
    const footGeo = registerGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 16));

    [-1, 1].forEach((side) => {
      const spk = new THREE.Group();
      spk.position.set(side * 2.98, 0.05, -0.05);
      spk.rotation.y = -side * 0.28;

      const cabinet = new THREE.Mesh(spkGeo, chassisMat);
      cabinet.position.set(0, 0.64, -0.29);
      cabinet.castShadow = !isSoftwareGl;
      cabinet.receiveShadow = !isSoftwareGl;

      const wooferRing = new THREE.Mesh(wooferRingGeo, goldMat);
      wooferRing.position.set(0, 0.44, 0.315);
      const wooferCone = new THREE.Mesh(wooferConeGeo, matteDeckMat);
      wooferCone.position.set(0, 0.44, 0.27);

      const tweeterRing = new THREE.Mesh(tweeterRingGeo, steelMat);
      tweeterRing.position.set(0, 0.92, 0.315);
      const tweeterDome = new THREE.Mesh(tweeterDomeGeo, goldMat);
      tweeterDome.scale.set(1, 1, 0.55);
      tweeterDome.position.set(0, 0.92, 0.31);

      const f1 = new THREE.Mesh(footGeo, wristRestMat);
      f1.position.set(-0.26, -0.025, 0.14);
      const f2 = new THREE.Mesh(footGeo, wristRestMat);
      f2.position.set(0.26, -0.025, 0.14);
      const f3 = new THREE.Mesh(footGeo, wristRestMat);
      f3.position.set(-0.26, -0.025, -0.18);
      const f4 = new THREE.Mesh(footGeo, wristRestMat);
      f4.position.set(0.26, -0.025, -0.18);

      spk.add(cabinet, wooferRing, wooferCone, tweeterRing, tweeterDome, f1, f2, f3, f4);
      speakersGroup.add(spk);
    });
    suiteRoot.add(speakersGroup);

    // 7. Floating Glass Color/Timeline Layer Slice behind monitor
    const layersGroup = new THREE.Group();
    const sliceGeo = registerGeo(new THREE.BoxGeometry(3.8, 2.0, 0.03));
    const slice1 = new THREE.Mesh(sliceGeo, glassSliceMat);
    slice1.position.set(0, 1.84, -0.78);
    slice1.renderOrder = 3;

    const sliceTrimGeo = registerGeo(new THREE.BoxGeometry(3.84, 0.032, 0.042));
    const sliceGoldBar = new THREE.Mesh(sliceTrimGeo, goldMat);
    sliceGoldBar.position.set(0, 2.84, -0.78);
    const sliceBottomBar = new THREE.Mesh(sliceTrimGeo, steelMat);
    sliceBottomBar.position.set(0, 0.84, -0.78);
    layersGroup.add(slice1, sliceGoldBar, sliceBottomBar);
    suiteRoot.add(layersGroup);

    if (useHeavyFx) {
      renderer.compile(scene, camera);
    }

    let currentExplode = 0;
    let lastPresetNonce = 0;
    let transitionActive = false;
    let renderBusy = false;
    let renderDirty = false;
    let frameId = 0;
    const afterDrawHandle: AfterDrawHandle = { timerId: null };
    let lastTime = performance.now();

    const requestRender = () => {
      if (isDisposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        frameId = 0;
        if (isDisposed) return;
        renderDirty = false;

        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        let needsMore = false;

        if (Math.abs(currentExplode - explodeRef.current) > 0.002) {
          currentExplode = reducedMotion
            ? explodeRef.current
            : THREE.MathUtils.damp(currentExplode, explodeRef.current, 7.5, dt);
          needsMore = Math.abs(currentExplode - explodeRef.current) > 0.002;
        } else {
          currentExplode = explodeRef.current;
        }

        // Smooth architectural layer separation
        trackballsGroup.position.y = currentExplode * 0.5;
        jogGroup.position.y = currentExplode * 0.5;
        jogGroup.position.x = currentExplode * 0.36;
        speakersGroup.position.y = currentExplode * 0.25;
        monitorGroup.position.z = currentExplode * 0.48;
        monitorGroup.position.y = currentExplode * 0.42;
        layersGroup.position.z = -currentExplode * 0.85;
        layersGroup.position.y = currentExplode * 0.42;

        if (presetTriggerRef.current.nonce !== lastPresetNonce) {
          lastPresetNonce = presetTriggerRef.current.nonce;
          transitionActive = true;
        }

        if (transitionActive) {
          const p = SUITE_PRESETS[presetTriggerRef.current.key];
          _targetPos.set(...p.pos);
          _targetLook.set(...p.target);
          if (reducedMotion || isSoftwareGl) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            transitionActive = false;
          } else {
            const k = 1 - Math.exp(-6.2 * dt);
            camera.position.lerp(_targetPos, k);
            controls.target.lerp(_targetLook, k);
            if (
              camera.position.distanceToSquared(_targetPos) < 0.0008 &&
              controls.target.distanceToSquared(_targetLook) < 0.0008
            ) {
              camera.position.copy(_targetPos);
              controls.target.copy(_targetLook);
              transitionActive = false;
            } else {
              needsMore = true;
            }
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) requestRender();
        };

        if (isSoftwareGl) {
          scheduleAfterDraw(renderer, done, afterDrawHandle);
        } else {
          done();
        }
      });
    };

    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      transitionActive = false;
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    const handleResize = () => {
      if (!container || isDisposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackActive(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    requestRender();

    return () => {
      isDisposed = true;
      requestRenderRef.current = null;
      if (frameId) cancelAnimationFrame(frameId);
      clearAfterDraw(afterDrawHandle);
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      geometries.forEach((g) => g.dispose());
      [
        chassisMat,
        wristRestMat,
        matteDeckMat,
        titaniumMat,
        goldMat,
        steelMat,
        knurlMat,
        trackballShadowMat,
        trackballMidMat,
        trackballHighMat,
        screenMat,
        glassSliceMat,
        floorMat,
        shadowMat,
        stageRingMat,
      ].forEach((m) => m.dispose());
      metalMaps.bumpMap.dispose();
      metalMaps.roughnessMap.dispose();
      knurlTex.dispose();
      monitorTex.dispose();
      shadowTex.dispose();
      if (topPanel) {
        scene.remove(topPanel);
        topPanel.dispose();
      }
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallbackActive) {
    return (
      <div className="relative w-full h-[460px] md:h-[540px] rounded-2xl border border-white/10 bg-[#0A0A0C] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-32 h-20 rounded-md border border-[#C5A46D]/40 flex flex-col justify-end p-3 gap-1.5 mb-5">
          <div className="h-1.5 w-3/4 bg-[#C5A46D]/50 rounded-full" />
          <div className="h-1.5 w-1/2 bg-[#F5F5F5]/25 rounded-full" />
        </div>
        <h3 className="font-display-serif text-2xl text-[#F5F5F5]">
          Interactive Color &amp; Edit Suite
        </h3>
        <p className="text-sm text-[#A3A3A8] mt-2 max-w-sm">
          3D inspection requires WebGL. Enable hardware graphics acceleration to explore the editing console.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[460px] sm:h-[520px] md:h-[580px] rounded-2xl overflow-hidden border border-white/10 bg-[#0A0A0C]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      <div className="pointer-events-none absolute top-5 left-5 sm:top-6 sm:left-6 flex items-center gap-3">
        <p className="text-xs tracking-[0.18em] uppercase text-[#C5A46D]">
          Drag to Orbit
        </p>
        <span className="hidden sm:inline text-white/25" aria-hidden="true">·</span>
        <p className="hidden sm:inline text-[11px] tracking-[0.14em] uppercase text-[#A3A3A8]">
          Press H for HUD
        </p>
      </div>

      {/* Collapsible bottom control dock (solid rgba, NO backdrop-filter over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(660px,92%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium tracking-wider uppercase text-[#F5F5F5]/90 bg-[#141416]/95 border border-white/15 hover:border-[#C5A46D]/60 transition-colors cursor-pointer whitespace-nowrap"
          aria-expanded={dockOpen}
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-[#C5A46D]" />
              Hide Controls
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-[#C5A46D]" />
              Show Controls
            </>
          )}
        </button>

        <div
          className={`w-full rounded-xl bg-[#101012]/95 border border-white/12 px-4 py-3 transition-all duration-200 ${
            dockOpen
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 translate-y-3 pointer-events-none h-0 py-0 overflow-hidden border-0'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(Object.keys(SUITE_PRESETS) as SuitePresetKey[]).map((key) => {
                const active = preset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPreset(key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#C5A46D] text-[#050505]'
                        : 'bg-white/5 text-[#F5F5F5]/80 hover:bg-white/10 hover:text-[#F5F5F5]'
                    }`}
                  >
                    {SUITE_PRESETS[key].label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 min-w-[200px]">
              <label
                htmlFor="suite-explode-range"
                className="text-xs text-[#A3A3A8] whitespace-nowrap"
              >
                Layers
              </label>
              <input
                id="suite-explode-range"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => setExplode(Number(e.target.value))}
                className="kv-slider flex-1"
                aria-label="Separate editing suite layers"
              />
              <button
                type="button"
                onClick={() => {
                  setExplode(0);
                  handleSelectPreset('threeQuarter');
                }}
                title="Reset view"
                className="p-1.5 rounded-md text-[#A3A3A8] hover:text-[#F5F5F5] hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Reset suite view and layers"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
