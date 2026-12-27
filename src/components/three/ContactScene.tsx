import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  detectSoftwareWebGl,
  isLowEndDevice,
  isWebGlAvailable,
  clearAfterDraw,
  scheduleAfterDraw,
  type AfterDrawHandle,
} from '../../lib/threeUtils';

export function ContactScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isWebGlAvailable()) return;

    const isSoftwareGl = detectSoftwareWebGl();
    const isLowEnd = isLowEndDevice();
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const useTransmission = !isSoftwareGl && !isLowEnd && !isMobile;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isLowEnd,
        powerPreference: isLowEnd ? 'low-power' : 'default',
        alpha: true,
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isLowEnd ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x050505, 0);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(0, 0, 8.6);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.05);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x889ab0, 0x101010, 0.72);
    const key = new THREE.DirectionalLight(0xffe6bf, 2.2);
    key.position.set(4, 5, 4);
    const rim = new THREE.DirectionalLight(0xc5a46d, 1.5);
    rim.position.set(-5, -2, -3);
    scene.add(hemi, key, rim);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xc5a46d,
      metalness: 0.95,
      roughness: 0.22,
    });

    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xd0d4da,
      metalness: 0.92,
      roughness: 0.24,
    });

    const glassOrbMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4eee4,
      metalness: useTransmission ? 0.05 : 0.14,
      roughness: 0.07,
      transmission: useTransmission ? 0.88 : 0,
      transparent: true,
      opacity: useTransmission ? 0.95 : 0.24,
      ior: 1.55,
      thickness: 0.9,
      clearcoat: isLowEnd ? 0.6 : 1,
      depthWrite: false,
    });

    const group = new THREE.Group();
    scene.add(group);

    const geometries: THREE.BufferGeometry[] = [];
    const ringGeo1 = new THREE.TorusGeometry(2.9, 0.018, 10, isLowEnd ? 48 : 92);
    const ringGeo1Sub = new THREE.TorusGeometry(2.55, 0.012, 10, isLowEnd ? 44 : 84);
    const ringGeo2 = new THREE.TorusGeometry(2.2, 0.015, 10, isLowEnd ? 44 : 80);
    const orbGeo = new THREE.IcosahedronGeometry(0.46, isLowEnd ? 2 : 4);
    const bandGeo = new THREE.TorusGeometry(0.56, 0.014, 8, isLowEnd ? 32 : 56);
    const prismCoreGeo = new THREE.OctahedronGeometry(0.18, 0);
    geometries.push(ringGeo1, ringGeo1Sub, ringGeo2, orbGeo, bandGeo, prismCoreGeo);

    const ring1 = new THREE.Group();
    ring1.position.set(isMobile ? 0 : -3.4, 0.6, -1.5);
    ring1.rotation.set(0.6, 0.4, 0);
    ring1.add(
      new THREE.Mesh(ringGeo1, goldMat),
      new THREE.Mesh(ringGeo1Sub, silverMat)
    );
    group.add(ring1);

    const ring2 = new THREE.Mesh(ringGeo2, goldMat);
    ring2.position.set(isMobile ? 0.4 : 3.6, -0.7, -2.0);
    ring2.rotation.set(-0.4, 0.7, 0.2);
    group.add(ring2);

    const orb1 = new THREE.Group();
    orb1.position.set(isMobile ? -1.4 : -3.2, 0.9, -0.9);
    const orb1Glass = new THREE.Mesh(orbGeo, glassOrbMat);
    orb1Glass.renderOrder = 2;
    const orb1Band = new THREE.Mesh(bandGeo, goldMat);
    orb1Band.rotation.x = 0.8;
    const orb1Core = new THREE.Mesh(prismCoreGeo, goldMat);
    orb1.add(orb1Glass, orb1Band, orb1Core);

    const orb2 = new THREE.Group();
    orb2.scale.setScalar(0.76);
    orb2.position.set(isMobile ? 1.5 : 3.7, -0.5, -1.1);
    const orb2Glass = new THREE.Mesh(orbGeo, glassOrbMat);
    orb2Glass.renderOrder = 2;
    const orb2Band = new THREE.Mesh(bandGeo, silverMat);
    orb2Band.rotation.y = 0.65;
    const orb2Core = new THREE.Mesh(prismCoreGeo, silverMat);
    orb2.add(orb2Glass, orb2Band, orb2Core);

    const orb3 = new THREE.Mesh(prismCoreGeo, goldMat);
    orb3.scale.setScalar(1.35);
    orb3.position.set(isMobile ? 0.8 : -2.2, -1.5, -1.8);
    group.add(orb1, orb2, orb3);

    let isVisible = false;
    let isDisposed = false;
    let frameId = 0;
    const afterDrawHandle: AfterDrawHandle = { timerId: null };
    let lastTime = performance.now();
    let elapsed = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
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
      { threshold: 0.05 }
    );
    observer.observe(container);

    const renderFrame = (dt: number) => {
      elapsed += dt;
      ring1.rotation.y = 0.4 + elapsed * 0.14;
      ring1.rotation.x = 0.6 + Math.sin(elapsed * 0.3) * 0.1;
      ring2.rotation.y = 0.7 - elapsed * 0.12;
      orb1.position.y = 0.9 + Math.sin(elapsed * 0.6) * 0.24;
      orb1Band.rotation.z = elapsed * 0.32;
      orb1Core.rotation.y = -elapsed * 0.55;
      orb2.position.y = -0.5 + Math.cos(elapsed * 0.52) * 0.2;
      orb2Band.rotation.x = elapsed * 0.28;
      orb2Core.rotation.y = elapsed * 0.48;
      orb3.position.y = -1.5 + Math.sin(elapsed * 0.7 + 1.2) * 0.18;
      orb3.rotation.set(elapsed * 0.35, elapsed * 0.45, 0);
      renderer.render(scene, camera);
    };

    const tick = () => {
      if (isDisposed || !isVisible || document.hidden) {
        frameId = 0;
        return;
      }
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderFrame(dt);
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, afterDrawHandle);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    renderFrame(0.016);

    const handleResize = () => {
      if (!container || isDisposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const mobileNow = window.matchMedia('(max-width: 767px)').matches;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      ring1.position.x = mobileNow ? 0 : -3.4;
      ring2.position.x = mobileNow ? 0.4 : 3.6;
      orb1.position.x = mobileNow ? -1.4 : -3.2;
      orb2.position.x = mobileNow ? 1.5 : 3.7;
      orb3.position.x = mobileNow ? 0.8 : -2.2;
      renderer.setSize(w, h);
      renderFrame(0);
    };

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

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      clearAfterDraw(afterDrawHandle);
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    return () => {
      isDisposed = true;
      if (frameId) cancelAnimationFrame(frameId);
      clearAfterDraw(afterDrawHandle);
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      geometries.forEach((g) => g.dispose());
      goldMat.dispose();
      silverMat.dispose();
      glassOrbMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-80"
      aria-hidden="true"
    />
  );
}
