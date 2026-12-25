import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import butterflyFallbackImg from '../assets/herlytics-butterfly.png';

interface Butterfly3DSceneProps {
  className?: string;
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

function createWingTexture(isForewing: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // Base iridescent lavender-blush gradient radiating from wing root (left/bottom)
    const grad = ctx.createRadialGradient(
      size * 0.12,
      size * (isForewing ? 0.65 : 0.35),
      size * 0.05,
      size * 0.55,
      size * 0.5,
      size * 0.85,
    );
    grad.addColorStop(0, 'rgba(255, 250, 252, 0.96)');
    grad.addColorStop(0.32, 'rgba(243, 224, 248, 0.92)');
    grad.addColorStop(0.68, 'rgba(216, 187, 255, 0.90)');
    grad.addColorStop(0.88, 'rgba(182, 149, 232, 0.92)');
    grad.addColorStop(1, 'rgba(118, 84, 181, 0.95)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Soft blush & pearlescent sky highlights
    const blush = ctx.createRadialGradient(
      size * 0.62,
      size * (isForewing ? 0.32 : 0.68),
      8,
      size * 0.62,
      size * (isForewing ? 0.32 : 0.68),
      size * 0.32,
    );
    blush.addColorStop(0, 'rgba(200, 231, 255, 0.55)');
    blush.addColorStop(0.5, 'rgba(255, 203, 242, 0.30)');
    blush.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(0, 0, size, size);

    // Delicate organic wing veins
    ctx.strokeStyle = 'rgba(101, 68, 159, 0.34)';
    ctx.lineCap = 'round';
    const rootX = size * 0.04;
    const rootY = size * (isForewing ? 0.72 : 0.25);

    const veinTargets = isForewing
      ? [
          [0.45, 0.16, 0.92, 0.14],
          [0.52, 0.28, 0.95, 0.32],
          [0.55, 0.44, 0.94, 0.52],
          [0.48, 0.58, 0.88, 0.72],
          [0.36, 0.72, 0.72, 0.88],
        ]
      : [
          [0.44, 0.24, 0.88, 0.28],
          [0.48, 0.42, 0.88, 0.54],
          [0.42, 0.58, 0.78, 0.76],
          [0.30, 0.68, 0.58, 0.88],
        ];

    veinTargets.forEach(([cx, cy, ex, ey], idx) => {
      ctx.lineWidth = idx === 0 ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      ctx.quadraticCurveTo(size * cx, size * cy, size * ex, size * ey);
      ctx.stroke();
    });

    // Subtle luminous spots near outer margin
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    const spots = isForewing
      ? [
          [0.80, 0.22, 10],
          [0.84, 0.34, 8],
          [0.82, 0.47, 7],
        ]
      : [
          [0.74, 0.60, 8],
          [0.64, 0.74, 7],
        ];
    spots.forEach(([sx, sy, r]) => {
      ctx.beginPath();
      ctx.arc(size * sx, size * sy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createNormalizedWingGeometry(shape: THREE.Shape): THREE.ShapeGeometry {
  const geom = new THREE.ShapeGeometry(shape, 28);
  geom.computeBoundingBox();
  const box = geom.boundingBox;
  if (box) {
    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    const width = Math.max(0.001, box.max.x - box.min.x);
    const height = Math.max(0.001, box.max.y - box.min.y);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      uv.setXY(i, (x - box.min.x) / width, (y - box.min.y) / height);
    }
    uv.needsUpdate = true;
  }
  return geom;
}

function createForewingGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.08);
  shape.bezierCurveTo(0.35, 0.95, 1.35, 1.48, 2.02, 1.24);
  shape.bezierCurveTo(2.22, 1.15, 2.18, 0.78, 1.98, 0.46);
  shape.bezierCurveTo(1.80, 0.16, 1.56, -0.05, 1.18, -0.16);
  shape.bezierCurveTo(0.75, -0.26, 0.25, -0.14, 0, 0.08);
  return createNormalizedWingGeometry(shape);
}

function createHindwingGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.02);
  shape.bezierCurveTo(0.45, 0.06, 1.12, -0.10, 1.36, -0.45);
  shape.bezierCurveTo(1.52, -0.72, 1.38, -1.12, 1.02, -1.28);
  shape.bezierCurveTo(0.68, -1.42, 0.30, -1.26, 0.14, -0.90);
  shape.bezierCurveTo(0.04, -0.62, 0.0, -0.28, 0, -0.02);
  return createNormalizedWingGeometry(shape);
}

export const Butterfly3DScene: React.FC<Butterfly3DSceneProps> = ({
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallbackActive, setFallbackActive] = useState<boolean>(
    () => !isWebGLAvailable(),
  );

  useEffect(() => {
    if (fallbackActive) return;
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const isSmallViewport = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer | null = null;
    let frameId: number | null = null;
    let isVisible = true;

    try {
      const width = container.clientWidth || 440;
      const height = container.clientHeight || 420;

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, isSmallViewport ? 1.5 : 2),
      );
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
      camera.position.set(0, 0.45, 5.25);
      camera.lookAt(0, 0.02, 0);

      // Soft calming lavender & warm blush lighting
      const ambient = new THREE.AmbientLight('#FFF9FC', 1.45);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight('#FFE8F5', 1.25);
      keyLight.position.set(3, 5, 4);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#C8B8FF', 0.9);
      rimLight.position.set(-4, 2, -2);
      scene.add(rimLight);

      // Restrained orbit rings in 3D space
      const ringGeom1 = new THREE.TorusGeometry(2.15, 0.008, 8, 96);
      const ringMat1 = new THREE.MeshBasicMaterial({
        color: '#C8B8D8',
        transparent: true,
        opacity: 0.45,
      });
      const orbitRing1 = new THREE.Mesh(ringGeom1, ringMat1);
      orbitRing1.rotation.set(1.18, 0.35, 0.15);
      scene.add(orbitRing1);

      const ringGeom2 = new THREE.TorusGeometry(2.55, 0.006, 8, 96);
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: '#D8BBFF',
        transparent: true,
        opacity: 0.32,
      });
      const orbitRing2 = new THREE.Mesh(ringGeom2, ringMat2);
      orbitRing2.rotation.set(1.05, -0.45, -0.2);
      scene.add(orbitRing2);

      // Subtle floating motes
      const particleCount = prefersReducedMotion ? 0 : isSmallViewport ? 10 : 20;
      const particleGeom = new THREE.BufferGeometry();
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 4.4;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 3.2;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 2.2;
      }
      particleGeom.setAttribute(
        'position',
        new THREE.BufferAttribute(positions, 3),
      );
      const particleMat = new THREE.PointsMaterial({
        color: '#9B7BD4',
        size: 0.045,
        transparent: true,
        opacity: 0.45,
      });
      const particles = new THREE.Points(particleGeom, particleMat);
      scene.add(particles);

      // Butterfly Root Group
      const butterflyGroup = new THREE.Group();
      butterflyGroup.scale.setScalar(0.8);
      butterflyGroup.rotation.set(0.46, -0.14, 0.04);
      scene.add(butterflyGroup);

      // Body (thorax, abdomen, head, antennae)
      const bodyMat = new THREE.MeshStandardMaterial({
        color: '#5B4870',
        roughness: 0.5,
        metalness: 0.15,
      });

      const thorax = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 16),
        bodyMat,
      );
      thorax.scale.set(0.85, 1.45, 0.85);
      thorax.position.set(0, 0.1, 0);
      butterflyGroup.add(thorax);

      const abdomen = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.032, 0.72, 14),
        bodyMat,
      );
      abdomen.position.set(0, -0.38, -0.02);
      abdomen.rotation.x = 0.08;
      butterflyGroup.add(abdomen);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.082, 14, 14),
        bodyMat,
      );
      head.position.set(0, 0.30, 0.02);
      butterflyGroup.add(head);

      const antennaCurveL = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.025, 0.35, 0.03),
        new THREE.Vector3(-0.12, 0.56, 0.08),
        new THREE.Vector3(-0.24, 0.72, 0.12),
      ]);
      const antennaCurveR = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.025, 0.35, 0.03),
        new THREE.Vector3(0.12, 0.56, 0.08),
        new THREE.Vector3(0.24, 0.72, 0.12),
      ]);
      const antennaGeomL = new THREE.TubeGeometry(antennaCurveL, 12, 0.01, 6, false);
      const antennaGeomR = new THREE.TubeGeometry(antennaCurveR, 12, 0.01, 6, false);
      butterflyGroup.add(new THREE.Mesh(antennaGeomL, bodyMat));
      butterflyGroup.add(new THREE.Mesh(antennaGeomR, bodyMat));

      // Wings
      const foreTex = createWingTexture(true);
      const hindTex = createWingTexture(false);
      const foreGeom = createForewingGeometry();
      const hindGeom = createHindwingGeometry();

      const foreMat = new THREE.MeshStandardMaterial({
        map: foreTex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
        roughness: 0.32,
        metalness: 0.06,
        emissive: '#EDE4FA',
        emissiveIntensity: 0.18,
      });

      const hindMat = new THREE.MeshStandardMaterial({
        map: hindTex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        roughness: 0.35,
        metalness: 0.05,
        emissive: '#F5E6F5',
        emissiveIntensity: 0.16,
      });

      const rightForePivot = new THREE.Group();
      rightForePivot.position.set(0.04, 0.12, 0.01);
      const rightForeMesh = new THREE.Mesh(foreGeom, foreMat);
      rightForePivot.add(rightForeMesh);

      const leftForePivot = new THREE.Group();
      leftForePivot.position.set(-0.04, 0.12, 0.01);
      const leftForeMesh = new THREE.Mesh(foreGeom, foreMat);
      leftForeMesh.scale.x = -1;
      leftForePivot.add(leftForeMesh);

      const rightHindPivot = new THREE.Group();
      rightHindPivot.position.set(0.04, 0.02, -0.02);
      const rightHindMesh = new THREE.Mesh(hindGeom, hindMat);
      rightHindPivot.add(rightHindMesh);

      const leftHindPivot = new THREE.Group();
      leftHindPivot.position.set(-0.04, 0.02, -0.02);
      const leftHindMesh = new THREE.Mesh(hindGeom, hindMat);
      leftHindMesh.scale.x = -1;
      leftHindPivot.add(leftHindMesh);

      butterflyGroup.add(
        rightForePivot,
        leftForePivot,
        rightHindPivot,
        leftHindPivot,
      );

      // Gentle pointer parallax
      let targetPointerX = 0;
      let targetPointerY = 0;
      let currentPointerX = 0;
      let currentPointerY = 0;

      const handlePointerMove = (e: PointerEvent) => {
        if (prefersReducedMotion) return;
        const rect = container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetPointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        targetPointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      };

      const handlePointerLeave = () => {
        targetPointerX = 0;
        targetPointerY = 0;
      };

      container.addEventListener('pointermove', handlePointerMove);
      container.addEventListener('pointerleave', handlePointerLeave);

      // Resize handling
      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !renderer) return;
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      resizeObserver.observe(container);

      let startTime = performance.now();
      let pausedAt: number | null = null;

      const renderPose = (elapsed: number) => {
        // Keep wings gently open so both upper wings stay clearly visible
        const flap = prefersReducedMotion
          ? 0.16
          : Math.sin(elapsed * 2.05) * 0.36 + 0.16;
        const hindFlap = prefersReducedMotion
          ? 0.14
          : Math.sin(elapsed * 2.05 - 0.22) * 0.32 + 0.14;

        rightForePivot.rotation.y = -flap;
        leftForePivot.rotation.y = flap;
        rightHindPivot.rotation.y = -hindFlap;
        leftHindPivot.rotation.y = hindFlap;

        if (!prefersReducedMotion) {
          currentPointerX += (targetPointerX - currentPointerX) * 0.05;
          currentPointerY += (targetPointerY - currentPointerY) * 0.05;

          butterflyGroup.position.y = Math.sin(elapsed * 1.15) * 0.07;
          butterflyGroup.rotation.x = 0.46 + currentPointerY * 0.08;
          butterflyGroup.rotation.y = -0.14 + currentPointerX * 0.12;

          orbitRing1.rotation.z = 0.15 + elapsed * 0.06;
          orbitRing2.rotation.z = -0.2 - elapsed * 0.04;
          particles.rotation.y = elapsed * 0.03;
        }

        renderer?.render(scene, camera);
      };

      const animate = () => {
        if (!isVisible) {
          frameId = null;
          return;
        }
        renderPose((performance.now() - startTime) / 1000);
        frameId = requestAnimationFrame(animate);
      };

      // Pause rendering when offscreen
      const intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isVisible = entry.isIntersecting;
          if (!isVisible && pausedAt === null) {
            pausedAt = performance.now();
          } else if (isVisible && !prefersReducedMotion && frameId === null) {
            if (pausedAt !== null) {
              startTime += performance.now() - pausedAt;
              pausedAt = null;
            }
            frameId = requestAnimationFrame(animate);
          }
        },
        { threshold: 0.05 },
      );
      intersectionObserver.observe(container);

      if (prefersReducedMotion) {
        renderPose(0);
      } else {
        frameId = requestAnimationFrame(animate);
      }

      return () => {
        if (frameId !== null) cancelAnimationFrame(frameId);
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        container.removeEventListener('pointermove', handlePointerMove);
        container.removeEventListener('pointerleave', handlePointerLeave);
        ringGeom1.dispose();
        ringMat1.dispose();
        ringGeom2.dispose();
        ringMat2.dispose();
        particleGeom.dispose();
        particleMat.dispose();
        bodyMat.dispose();
        antennaGeomL.dispose();
        antennaGeomR.dispose();
        foreGeom.dispose();
        hindGeom.dispose();
        foreMat.dispose();
        hindMat.dispose();
        foreTex.dispose();
        hindTex.dispose();
        renderer?.dispose();
      };
    } catch {
      setFallbackActive(true);
      renderer?.dispose();
      return undefined;
    }
  }, [fallbackActive]);

  return (
    <div
      className={`relative isolate overflow-hidden rounded-[24px] border border-[#E4DCEB] bg-gradient-to-br from-[#FBF5FB] via-[#F2E9FB] to-[#E6DAFA] shadow-[0_8px_30px_rgba(118,84,181,0.08)] ${className}`}
      role="img"
      aria-label="Interactive 3D lavender butterfly gently fluttering with soft lighting and orbital rings"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.65),transparent_70%)]"
      />

      {fallbackActive ? (
        <div className="absolute inset-0 flex items-center justify-center p-8">
          <img
            src={butterflyFallbackImg}
            alt="Lavender butterfly with both pairs of wings fully visible"
            className="h-full max-h-[280px] w-full object-contain drop-shadow-sm"
          />
        </div>
      ) : (
        <div ref={containerRef} className="w-full h-full" />
      )}
    </div>
  );
};
