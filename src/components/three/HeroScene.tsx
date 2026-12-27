import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createBrushedMetalMaps,
  createColorWheelDialTexture,
  createRadialContactShadowTexture,
  detectSoftwareWebGl,
  isLowEndDevice,
  isWebGlAvailable,
  scheduleSceneInit,
  clearAfterDraw,
  scheduleAfterDraw,
  type AfterDrawHandle,
} from '../../lib/threeUtils';

const _dummy = new THREE.Object3D();
const _tint = new THREE.Color();

interface HeroSceneProps {
  className?: string;
}

export function HeroScene({ className = '' }: HeroSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposeScene: (() => void) | null = null;
    const cancelInit = scheduleSceneInit(() => {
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
          alpha: false,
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
      renderer.setClearColor(0x050505, 1);

      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x050505);
      scene.fog = new THREE.FogExp2(0x050505, 0.044);

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
      camera.position.set(0, 0.2, isMobile ? 8.9 : 7.65);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envTarget = pmremGenerator.fromScene(roomEnv, isLowEnd ? 0.08 : 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // Studio three-point lighting + warm internal core highlight
      const hemiLight = new THREE.HemisphereLight(0x7c8ea8, 0x101012, isLowEnd ? 1.1 : 0.9);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffe7c4, isLowEnd ? 3.2 : 2.9);
      keyLight.position.set(5, 6, 5.5);
      keyLight.castShadow = useHeavyFx;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -4.2;
      keyLight.shadow.camera.right = 4.2;
      keyLight.shadow.camera.top = 4.2;
      keyLight.shadow.camera.bottom = -4.2;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xc5a46d, 2.1);
      rimLight.position.set(-5.5, 2.4, -4.5);
      scene.add(rimLight);

      const coolAccent = new THREE.DirectionalLight(0x9ab4d4, 0.9);
      coolAccent.position.set(-4, -3, 3.5);
      scene.add(coolAccent);

      const coreGlowLight = new THREE.PointLight(0xd7be91, 3.2, 6.0, 2);
      coreGlowLight.position.set(isMobile ? 0 : 1.6, isMobile ? 0.35 : 0.05, 0.85);
      scene.add(coreGlowLight);

      const softboxes: THREE.RectAreaLight[] = [];
      let isDisposed = false;
      if (useHeavyFx) {
        import('three/addons/lights/RectAreaLightUniformsLib.js')
          .then(({ RectAreaLightUniformsLib }) => {
            if (isDisposed) return;
            RectAreaLightUniformsLib.init();
            const topSoft = new THREE.RectAreaLight(0xfff1dc, 4.4, 6, 1.6);
            topSoft.position.set(0, 4.6, 2.2);
            topSoft.lookAt(0, 0, 0);
            scene.add(topSoft);
            softboxes.push(topSoft);

            const sideSoft = new THREE.RectAreaLight(0xc5a46d, 3.2, 1.4, 5.2);
            sideSoft.position.set(4.6, 0.4, 1.8);
            sideSoft.lookAt(0, 0, 0);
            scene.add(sideSoft);
            softboxes.push(sideSoft);
          })
          .catch(() => {
            // Optional area light enhancement failed to load; standard lighting remains active.
          });
      }

      const maxAniso = isLowEnd ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
      const metalMaps = createBrushedMetalMaps(maxAniso);
      const dialTex = createColorWheelDialTexture(maxAniso);
      const shadowTex = createRadialContactShadowTexture();

      const goldMat = useHeavyFx
        ? new THREE.MeshPhysicalMaterial({
            color: 0xc5a46d,
            metalness: 0.96,
            roughness: 0.2,
            anisotropy: 0.85,
            bumpMap: metalMaps.bumpMap,
            bumpScale: 0.008,
            roughnessMap: metalMaps.roughnessMap,
          })
        : new THREE.MeshStandardMaterial({
            color: 0xc5a46d,
            metalness: 0.92,
            roughness: 0.24,
            roughnessMap: metalMaps.roughnessMap,
          });

      const titaniumMat = new THREE.MeshStandardMaterial({
        color: 0x222328,
        metalness: 0.9,
        roughness: 0.38,
        bumpMap: isLowEnd ? null : metalMaps.bumpMap,
        bumpScale: 0.006,
      });

      const matteCharcoalMat = new THREE.MeshStandardMaterial({
        color: 0x131316,
        metalness: 0.34,
        roughness: 0.72,
      });

      const dialMat = new THREE.MeshStandardMaterial({
        map: dialTex,
        metalness: 0.72,
        roughness: 0.34,
      });

      const silverEdgeMat = new THREE.MeshStandardMaterial({
        color: 0xd5d8de,
        metalness: 0.95,
        roughness: 0.2,
      });

      const glassPlateMat = new THREE.MeshPhysicalMaterial({
        color: 0xf4eee4,
        metalness: useTransmission ? 0.04 : 0.14,
        roughness: 0.07,
        transmission: useTransmission ? 0.86 : 0,
        transparent: true,
        opacity: useTransmission ? 0.95 : 0.22,
        ior: 1.58,
        thickness: 0.45,
        attenuationColor: new THREE.Color(0xc5a46d),
        attenuationDistance: 4.0,
        clearcoat: isLowEnd ? 0.6 : 1.0,
        clearcoatRoughness: 0.05,
        depthWrite: false,
      });

    const geometries: THREE.BufferGeometry[] = [];
    const registerGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };

    const createRoundedRectShape = (w: number, h: number, r: number) => {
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

    const sculptureRoot = new THREE.Group();
    sculptureRoot.position.set(isMobile ? 0 : 1.6, isMobile ? 0.35 : 0.05, 0);
    sculptureRoot.scale.setScalar(isMobile ? 0.78 : 1.0);
    scene.add(sculptureRoot);

    // 1. Stepped Outer Color-Grading Halo Ring + 24 Instanced Calibration Tick Markers
    const outerHaloGroup = new THREE.Group();
    outerHaloGroup.rotation.x = 0.2;
    outerHaloGroup.rotation.y = -0.16;
    sculptureRoot.add(outerHaloGroup);

    const outerHaloGeo = registerGeo(
      new THREE.TorusGeometry(2.14, 0.048, isLowEnd ? 12 : 24, isLowEnd ? 56 : 108)
    );
    const outerHalo = new THREE.Mesh(outerHaloGeo, goldMat);
    outerHalo.castShadow = useHeavyFx;
    outerHaloGroup.add(outerHalo);

    const innerHaloWireGeo = registerGeo(
      new THREE.TorusGeometry(2.26, 0.014, isLowEnd ? 8 : 12, isLowEnd ? 48 : 108)
    );
    const innerHaloWire = new THREE.Mesh(innerHaloWireGeo, silverEdgeMat);
    outerHaloGroup.add(innerHaloWire);

    const tickGeo = registerGeo(new THREE.BoxGeometry(0.024, 0.14, 0.06));
    const tickCount = 24;
    const ticks = new THREE.InstancedMesh(tickGeo, goldMat, tickCount);
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const major = i % 6 === 0;
      _dummy.position.set(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0);
      _dummy.rotation.set(0, 0, a - Math.PI / 2);
      _dummy.scale.set(major ? 1.5 : 0.85, major ? 1.45 : 0.78, major ? 1.25 : 0.9);
      _dummy.updateMatrix();
      ticks.setMatrixAt(i, _dummy.matrix);
    }
    ticks.instanceMatrix.needsUpdate = true;
    ticks.computeBoundingSphere();
    outerHaloGroup.add(ticks);

    // 4 machined clamp brackets holding the halo ring
    const clampGeo = registerGeo(new THREE.BoxGeometry(0.14, 0.22, 0.14));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const clamp = new THREE.Mesh(clampGeo, titaniumMat);
      clamp.position.set(Math.cos(a) * 2.14, Math.sin(a) * 2.14, 0);
      clamp.rotation.z = a;
      outerHaloGroup.add(clamp);
    }

    // 2. Calibrated Tonal Grading Ring (Shadow / Mid / High / Lift / Gamma / Gain)
    const dialGeo = registerGeo(
      new THREE.CylinderGeometry(1.82, 1.82, 0.24, isLowEnd ? 40 : 80, 1, true)
    );
    dialGeo.rotateX(Math.PI / 2);
    const dialRing = new THREE.Mesh(dialGeo, dialMat);
    dialRing.rotation.x = 0.12;
    sculptureRoot.add(dialRing);

    const bezelRingGeo = registerGeo(
      new THREE.TorusGeometry(1.82, 0.026, isLowEnd ? 8 : 16, isLowEnd ? 40 : 80)
    );
    const bezelFront = new THREE.Mesh(bezelRingGeo, titaniumMat);
    bezelFront.position.z = 0.12;
    const bezelBack = new THREE.Mesh(bezelRingGeo, silverEdgeMat);
    bezelBack.position.z = -0.12;
    dialRing.add(bezelFront, bezelBack);

    // 3. Detailed Layered Compositing Glass Plates with Corner Crop Marks, Grid & Standoffs
    const frameGroup = new THREE.Group();
    sculptureRoot.add(frameGroup);

    const layerConfigs = [
      { w: 1.5, h: 0.94, z: -0.62, mat: glassPlateMat, borderMat: silverEdgeMat },
      { w: 1.34, h: 0.84, z: -0.16, mat: matteCharcoalMat, borderMat: goldMat },
      { w: 1.18, h: 0.74, z: 0.36, mat: glassPlateMat, borderMat: goldMat },
    ];

    const layerMeshes: THREE.Group[] = [];
    const cornerArmGeo = registerGeo(new THREE.BoxGeometry(0.24, 0.024, 0.032));
    const cornerVertGeo = registerGeo(new THREE.BoxGeometry(0.024, 0.24, 0.032));

    layerConfigs.forEach((cfg, idx) => {
      const layer = new THREE.Group();
      layer.position.z = cfg.z;

      const plateShape = createRoundedRectShape(cfg.w, cfg.h, 0.08);
      const plateGeo = registerGeo(
        new THREE.ExtrudeGeometry(plateShape, {
          depth: 0.026,
          bevelEnabled: true,
          bevelThickness: 0.008,
          bevelSize: 0.008,
          bevelSegments: 2,
        })
      );
      const plateMesh = new THREE.Mesh(plateGeo, cfg.mat);
      if (idx !== 1) plateMesh.renderOrder = 3 + idx;
      layer.add(plateMesh);

      const frameOuter = createRoundedRectShape(cfg.w + 0.04, cfg.h + 0.04, 0.09);
      const frameHole = new THREE.Path();
      const iw = cfg.w - 0.015;
      const ih = cfg.h - 0.015;
      frameHole.moveTo(-iw, -ih);
      frameHole.lineTo(iw, -ih);
      frameHole.lineTo(iw, ih);
      frameHole.lineTo(-iw, ih);
      frameHole.closePath();
      frameOuter.holes.push(frameHole);

      const borderGeo = registerGeo(
        new THREE.ExtrudeGeometry(frameOuter, {
          depth: 0.038,
          bevelEnabled: true,
          bevelThickness: 0.006,
          bevelSize: 0.006,
          bevelSegments: 2,
        })
      );
      const borderMesh = new THREE.Mesh(borderGeo, cfg.borderMat);
      borderMesh.position.z = -0.006;
      layer.add(borderMesh);

      // Middle plate gets subtle etched rule-of-thirds editorial guide bars
      if (idx === 1) {
        const hBarGeo = registerGeo(new THREE.BoxGeometry(cfg.w * 1.92, 0.012, 0.014));
        const vBarGeo = registerGeo(new THREE.BoxGeometry(0.012, cfg.h * 1.92, 0.014));
        [-1, 1].forEach((s) => {
          const hb = new THREE.Mesh(hBarGeo, titaniumMat);
          hb.position.set(0, s * cfg.h * 0.33, 0.034);
          const vb = new THREE.Mesh(vBarGeo, titaniumMat);
          vb.position.set(s * cfg.w * 0.33, 0, 0.034);
          layer.add(hb, vb);
        });
      }

      // Front glass layer gets 4 machined L-shaped editorial crop brackets
      if (idx === 2) {
        [
          [-1, 1],
          [1, 1],
          [-1, -1],
          [1, -1],
        ].forEach(([sx, sy]) => {
          const cx = sx * (cfg.w - 0.12);
          const cy = sy * (cfg.h - 0.12);
          const hArm = new THREE.Mesh(cornerArmGeo, goldMat);
          hArm.position.set(cx - sx * 0.06, cy, 0.042);
          const vArm = new THREE.Mesh(cornerVertGeo, goldMat);
          vArm.position.set(cx, cy - sy * 0.06, 0.042);
          layer.add(hArm, vArm);
        });
      }

      frameGroup.add(layer);
      layerMeshes.push(layer);
    });

    // 4 machined corner spacer standoffs connecting the compositing stack
    const standoffGeo = registerGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 16));
    standoffGeo.rotateX(Math.PI / 2);
    [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ].forEach(([sx, sy]) => {
      const rod = new THREE.Mesh(standoffGeo, silverEdgeMat);
      rod.position.set(sx * 1.12, sy * 0.68, -0.14);
      frameGroup.add(rod);
    });

    // 4. Multi-Track Sculpted Timeline Bars with Razor Cut Dividers & Waveform Pillars
    const timelineGroup = new THREE.Group();
    timelineGroup.position.set(0, -1.26, 0.28);
    sculptureRoot.add(timelineGroup);

    // Sleek recessed timeline bed rail
    const bedGeo = registerGeo(new THREE.BoxGeometry(3.45, 0.56, 0.04));
    const bedMesh = new THREE.Mesh(bedGeo, matteCharcoalMat);
    bedMesh.position.z = -0.04;
    timelineGroup.add(bedMesh);

    const clipDefs = [
      { x: -1.14, y: 0.16, w: 0.94, mat: goldMat },
      { x: 0.04, y: 0.16, w: 1.24, mat: titaniumMat },
      { x: 1.16, y: 0.16, w: 0.84, mat: goldMat },
      { x: -0.78, y: 0.0, w: 1.54, mat: silverEdgeMat },
      { x: 0.78, y: 0.0, w: 1.42, mat: titaniumMat },
    ];

    clipDefs.forEach((c) => {
      const geo = registerGeo(new THREE.BoxGeometry(c.w, 0.088, 0.068));
      const mesh = new THREE.Mesh(geo, c.mat);
      mesh.position.set(c.x, c.y, 0.01);
      mesh.castShadow = useHeavyFx;
      timelineGroup.add(mesh);
    });

    // Instanced sculpted audio waveform pillars along bottom timeline track
    const waveCount = 38;
    const waveGeo = registerGeo(new THREE.BoxGeometry(0.042, 0.12, 0.048));
    const waves = new THREE.InstancedMesh(waveGeo, goldMat, waveCount);
    let wSeed = 773;
    const wRand = () => {
      wSeed = (wSeed * 16807) % 2147483647;
      return (wSeed - 1) / 2147483646;
    };
    for (let i = 0; i < waveCount; i++) {
      const x = -1.52 + (i / (waveCount - 1)) * 3.04;
      const amp = 0.25 + wRand() * 0.95;
      _dummy.position.set(x, -0.17, 0.01);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, amp, 1);
      _dummy.updateMatrix();
      waves.setMatrixAt(i, _dummy.matrix);
    }
    waves.instanceMatrix.needsUpdate = true;
    waves.computeBoundingSphere();
    timelineGroup.add(waves);

    // 5. Sculpted Champagne-Gold Playhead Blade with Diamond Crown
    const playheadGroup = new THREE.Group();
    const bladeGeo = registerGeo(new THREE.BoxGeometry(0.024, 0.72, 0.12));
    const bladeMesh = new THREE.Mesh(bladeGeo, goldMat);
    bladeMesh.position.y = 0.05;
    const spineGeo = registerGeo(new THREE.BoxGeometry(0.048, 0.62, 0.036));
    const spineMesh = new THREE.Mesh(spineGeo, silverEdgeMat);
    spineMesh.position.set(0, 0.05, 0.04);
    const headGeo = registerGeo(new THREE.OctahedronGeometry(0.088, 0));
    const headMesh = new THREE.Mesh(headGeo, goldMat);
    headMesh.position.y = 0.45;
    headMesh.scale.set(0.9, 1.25, 0.75);
    playheadGroup.add(bladeMesh, spineMesh, headMesh);
    timelineGroup.add(playheadGroup);

    // 6. Central Suspended Faceted Color Prism + Dual Intersecting Gyro Rings & Beads
    const prismGroup = new THREE.Group();
    prismGroup.position.z = 0.72;
    sculptureRoot.add(prismGroup);

    const prismGeo = registerGeo(new THREE.OctahedronGeometry(0.38, 0));
    const prismMesh = new THREE.Mesh(prismGeo, goldMat);
    prismMesh.scale.set(0.9, 1.25, 0.9);
    prismGroup.add(prismMesh);

    const prismEdgeGeo = registerGeo(new THREE.OctahedronGeometry(0.46, 0));
    const prismCageMat = new THREE.MeshStandardMaterial({
      color: 0xd5d8de,
      metalness: 0.92,
      roughness: 0.25,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const prismCage = new THREE.Mesh(prismEdgeGeo, prismCageMat);
    prismCage.scale.set(0.9, 1.25, 0.9);
    prismGroup.add(prismCage);

    const gyroGeo1 = registerGeo(new THREE.TorusGeometry(0.66, 0.018, 14, 72));
    const gyro1 = new THREE.Mesh(gyroGeo1, silverEdgeMat);
    gyro1.rotation.x = Math.PI * 0.36;
    gyro1.rotation.y = Math.PI * 0.14;
    prismGroup.add(gyro1);

    const gyroGeo2 = registerGeo(new THREE.TorusGeometry(0.76, 0.014, 14, 72));
    const gyro2 = new THREE.Mesh(gyroGeo2, goldMat);
    gyro2.rotation.x = -Math.PI * 0.28;
    gyro2.rotation.z = Math.PI * 0.22;
    prismGroup.add(gyro2);

    const beadGeo = registerGeo(new THREE.SphereGeometry(0.045, 16, 12));
    const bead1 = new THREE.Mesh(beadGeo, goldMat);
    bead1.position.set(0.66, 0, 0);
    gyro1.add(bead1);
    const bead2 = new THREE.Mesh(beadGeo, silverEdgeMat);
    bead2.position.set(-0.76, 0, 0);
    gyro2.add(bead2);

    // 7. Twin Curved Editorial Guide Rails (TubeGeometry) connecting halo to timeline
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 2.02, 0.56, -0.15),
        new THREE.Vector3(side * 1.9, -0.45, 0.18),
        new THREE.Vector3(side * 1.66, -1.26, 0.28),
      ]);
      const railGeo = registerGeo(new THREE.TubeGeometry(curve, 28, 0.022, 12, false));
      const rail = new THREE.Mesh(railGeo, goldMat);
      sculptureRoot.add(rail);
    }

    // Soft grounded studio contact shadow beneath sculpture
    const shadowGeo = registerGeo(new THREE.PlaneGeometry(6.0, 2.9));
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(isMobile ? 0 : 1.6, -2.55, 0);
    scene.add(shadowPlane);

    // Instanced subtle atmospheric dust motes
    const particleCount = isLowEnd ? 28 : isMobile ? 42 : 110;
    const moteGeo = registerGeo(new THREE.IcosahedronGeometry(0.02, 0));
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0xf5f5f5,
      metalness: 0.9,
      roughness: 0.2,
      transparent: true,
      opacity: 0.62,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, particleCount);

    const moteData: Array<{
      x: number;
      y: number;
      z: number;
      s: number;
      speed: number;
      phase: number;
    }> = [];

    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < particleCount; i++) {
      const data = {
        x: (rand() - 0.5) * 14,
        y: (rand() - 0.5) * 8,
        z: (rand() - 0.5) * 8 - 1.5,
        s: 0.5 + rand() * 1.15,
        speed: 0.15 + rand() * 0.32,
        phase: rand() * Math.PI * 2,
      };
      moteData.push(data);
      _dummy.position.set(data.x, data.y, data.z);
      _dummy.scale.setScalar(data.s);
      _dummy.updateMatrix();
      motes.setMatrixAt(i, _dummy.matrix);
      _tint.setHex(i % 3 === 0 ? 0xc5a46d : 0xd8d8dd);
      motes.setColorAt(i, _tint);
    }
    motes.instanceMatrix.needsUpdate = true;
    if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
    motes.frustumCulled = false;
    motes.computeBoundingSphere();
    scene.add(motes);

    if (useHeavyFx) {
      renderer.compile(scene, camera);
    }

    let pointerX = 0;
    let pointerY = 0;
    let scrollProgress = 0;
    let targetRotX = 0.08;
    let targetRotY = -0.28;
    let currentRotX = targetRotX;
    let currentRotY = targetRotY;
    let isMobileNow = isMobile;
    let isVisible = true;
    let frameId = 0;
    const afterDrawHandle: AfterDrawHandle = { timerId: null };
    let lastTime = performance.now();
    let elapsed = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (isMobileNow) return;
      pointerX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };

    const handleScroll = () => {
      const heroH = Math.max(container.clientHeight, 1);
      scrollProgress = THREE.MathUtils.clamp(window.scrollY / heroH, 0, 1.2);
    };

    const handleResize = () => {
      if (!container || isDisposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      isMobileNow = window.matchMedia('(max-width: 767px)').matches;
      camera.aspect = w / h;
      camera.position.z = isMobileNow ? 8.9 : 7.65;
      camera.updateProjectionMatrix();
      sculptureRoot.position.x = isMobileNow ? 0 : 1.6;
      sculptureRoot.position.y = isMobileNow ? 0.35 : 0.05;
      sculptureRoot.scale.setScalar(isMobileNow ? 0.78 : 1.0);
      shadowPlane.position.x = isMobileNow ? 0 : 1.6;
      coreGlowLight.position.set(isMobileNow ? 0 : 1.6, isMobileNow ? 0.35 : 0.05, 0.85);
      renderer.setSize(w, h);
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackActive(true);
    };

    const handleContextRestored = () => setFallbackActive(false);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (
          isVisible &&
          !reducedMotion &&
          !isDisposed &&
          !frameId &&
          afterDrawHandle.timerId === null
        ) {
          lastTime = performance.now();
          tick();
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(container);

    const renderFrame = (dt: number) => {
      elapsed += dt;

      targetRotY = -0.28 + pointerX * 0.34 + scrollProgress * 0.42;
      targetRotX = 0.08 + pointerY * 0.2 - scrollProgress * 0.18;

      currentRotX = THREE.MathUtils.damp(currentRotX, targetRotX, 4.2, dt);
      currentRotY = THREE.MathUtils.damp(currentRotY, targetRotY, 4.2, dt);

      sculptureRoot.rotation.x = currentRotX;
      sculptureRoot.rotation.y = currentRotY;
      sculptureRoot.position.y =
        (isMobileNow ? 0.35 : 0.05) +
        Math.sin(elapsed * 0.8) * 0.09 -
        scrollProgress * 0.42;

      outerHaloGroup.rotation.z = elapsed * 0.11;
      dialRing.rotation.z = -elapsed * 0.07;

      layerMeshes[0].position.z = -0.62 - Math.sin(elapsed * 0.65) * 0.08;
      layerMeshes[1].position.z = -0.16 + Math.sin(elapsed * 0.72 + 0.8) * 0.06;
      layerMeshes[2].position.z = 0.36 + Math.cos(elapsed * 0.6) * 0.08;

      playheadGroup.position.x = Math.sin(elapsed * 0.55) * 1.18;

      prismGroup.rotation.y = elapsed * 0.35;
      prismMesh.rotation.z = -elapsed * 0.22;
      prismCage.rotation.z = elapsed * 0.18;
      gyro1.rotation.z = elapsed * 0.45;
      gyro2.rotation.y = -elapsed * 0.38;

      for (let i = 0; i < particleCount; i++) {
        const m = moteData[i];
        _dummy.position.set(
          m.x + Math.sin(elapsed * m.speed + m.phase) * 0.18,
          m.y + Math.cos(elapsed * m.speed * 0.8 + m.phase) * 0.22,
          m.z
        );
        _dummy.scale.setScalar(m.s);
        _dummy.rotation.set(elapsed * 0.18, elapsed * 0.14, 0);
        _dummy.updateMatrix();
        motes.setMatrixAt(i, _dummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    };

    let lastLowEndRender = 0;
    const tick = () => {
      if (isDisposed) return;
      frameId = 0;
      if (!isVisible || document.hidden) return;
      const now = performance.now();
      if (isLowEnd && !isSoftwareGl && now - lastLowEndRender < 32) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastLowEndRender = now;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderFrame(dt);
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, afterDrawHandle);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (reducedMotion) {
      renderFrame(0.016);
    } else {
      tick();
    }

    const handleVisibility = () => {
      if (
        !document.hidden &&
        isVisible &&
        !reducedMotion &&
        !isDisposed &&
        !frameId &&
        afterDrawHandle.timerId === null
      ) {
        lastTime = performance.now();
        tick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    disposeScene = () => {
      isDisposed = true;
      if (frameId) cancelAnimationFrame(frameId);
      clearAfterDraw(afterDrawHandle);
      observer.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      geometries.forEach((g) => g.dispose());
      [
        goldMat,
        titaniumMat,
        matteCharcoalMat,
        dialMat,
        silverEdgeMat,
        glassPlateMat,
        prismCageMat,
        shadowMat,
        moteMat,
      ].forEach((m) => m.dispose());
      metalMaps.bumpMap.dispose();
      metalMaps.roughnessMap.dispose();
      dialTex.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      softboxes.forEach((l) => {
        scene.remove(l);
        l.dispose();
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    });

    return () => {
      cancelInit();
      disposeScene?.();
    };
  }, []);

  if (fallbackActive) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#050505] ${className}`}
        aria-hidden="true"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 68% 48%, rgba(197,164,109,0.22) 0%, rgba(27,27,27,0.35) 32%, rgba(5,5,5,1) 68%)',
          }}
        />
        <div className="absolute right-[10%] top-1/2 -translate-y-1/2 w-[360px] h-[220px] rounded-lg border border-[#C5A46D]/35 flex items-center justify-center">
          <div className="w-[290px] h-[165px] rounded border border-[#F5F5F5]/15 flex flex-col justify-end p-4 gap-2">
            <div className="h-2 w-3/4 bg-[#C5A46D]/45 rounded-full" />
            <div className="h-2 w-1/2 bg-[#F5F5F5]/25 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className={`w-full h-full ${className}`} aria-hidden="true" />;
}
