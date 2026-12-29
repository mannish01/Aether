import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Full-viewport fixed WebGL 3D scene built with Three.js.
 * Sculptural orbital documentary globe, glowing route arcs, floating glass frame plates,
 * and particle starfield — all smoothly driven by mouse parallax & page scroll progress.
 */
export default function AetherScene3D({ scrollProgress = 0 }) {
  const mountRef = useRef(null);
  const scrollRef = useRef(scrollProgress);
  scrollRef.current = scrollProgress;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // Master rig that orbits & shifts smoothly with scroll
    const rig = new THREE.Group();
    scene.add(rig);

    // 1. Wireframe Documentary Globe Core
    const globeGeo = new THREE.SphereGeometry(1.65, 32, 24);
    const globeMat = new THREE.MeshBasicMaterial({
      color: 0x2363f5,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    const globe = new THREE.Mesh(globeGeo, globeMat);
    rig.add(globe);

    // Inner glowing dark glass core
    const innerGeo = new THREE.SphereGeometry(1.58, 32, 32);
    const innerMat = new THREE.MeshPhongMaterial({
      color: 0x0a1020,
      emissive: 0x0b1f52,
      emissiveIntensity: 0.55,
      shininess: 90,
      transparent: true,
      opacity: 0.82,
    });
    const innerCore = new THREE.Mesh(innerGeo, innerMat);
    rig.add(innerCore);

    // 2. Orbital Latitude Rings (like film reels / meridians)
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x5f90ff,
      transparent: true,
      opacity: 0.4,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.009, 8, 128), ringMat);
    ring1.rotation.x = Math.PI * 0.42;
    rig.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.007, 8, 128), ringMat.clone());
    ring2.material.opacity = 0.2;
    ring2.rotation.x = Math.PI * 0.62;
    ring2.rotation.y = Math.PI * 0.18;
    rig.add(ring2);

    // 3. Glowing Great-Circle Route Arcs on Globe
    const latLonToVec3 = (lat, lon, r) => {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      return new THREE.Vector3(
        -r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
    };

    const routes = [
      [[48.86, 2.35], [43.77, 11.25]],   // Paris -> Florence
      [[51.51, -0.12], [52.52, 13.4]],   // London -> Berlin
      [[40.71, -74.0], [51.51, -0.12]],  // NYC -> London
      [[28.61, 77.21], [35.69, 139.69]], // Delhi -> Tokyo
      [[30.04, 31.24], [41.9, 12.5]],    // Cairo -> Rome
    ];

    const arcGroup = new THREE.Group();
    const dotGeo = new THREE.SphereGeometry(0.042, 12, 12);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    routes.forEach(([a, b]) => {
      const p1 = latLonToVec3(a[0], a[1], 1.66);
      const p2 = latLonToVec3(b[0], b[1], 1.66);
      const mid = p1.clone().add(p2).multiplyScalar(0.5).normalize().multiplyScalar(2.15);
      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const pts = curve.getPoints(44);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x7da5ff, transparent: true, opacity: 0.78 });
      arcGroup.add(new THREE.Line(lineGeo, lineMat));

      const d1 = new THREE.Mesh(dotGeo, dotMat);
      d1.position.copy(p1);
      const d2 = new THREE.Mesh(dotGeo, dotMat);
      d2.position.copy(p2);
      arcGroup.add(d1, d2);
    });
    rig.add(arcGroup);

    // 4. Floating Glass Documentary Frame Plates orbiting the globe
    const frameGroup = new THREE.Group();
    const frameGeo = new THREE.PlaneGeometry(0.72, 0.42);
    const frameEdgeGeo = new THREE.EdgesGeometry(frameGeo);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const plate = new THREE.Group();
      const fill = new THREE.Mesh(
        frameGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x2363f5 : 0x5f90ff,
          transparent: true,
          opacity: 0.1,
          side: THREE.DoubleSide,
        })
      );
      const edges = new THREE.LineSegments(
        frameEdgeGeo,
        new THREE.LineBasicMaterial({ color: 0x8db0ff, transparent: true, opacity: 0.55 })
      );
      plate.add(fill, edges);
      plate.position.set(
        Math.cos(angle) * 2.7,
        Math.sin(angle * 2) * 0.65,
        Math.sin(angle) * 2.7
      );
      plate.lookAt(0, 0, 0);
      frameGroup.add(plate);
    }
    rig.add(frameGroup);

    // 5. Ambient Particle Field
    const starCount = 480;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 22;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 16 - 2;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x8db0ff,
      size: 0.032,
      transparent: true,
      opacity: 0.55,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Lighting
    const ambient = new THREE.AmbientLight(0x88aaff, 0.7);
    const point1 = new THREE.PointLight(0x3b78ff, 3.2, 20);
    point1.position.set(4, 3, 4);
    const point2 = new THREE.PointLight(0xffffff, 1.4, 20);
    point2.position.set(-4, -2, 3);
    scene.add(ambient, point1, point2);

    // Smooth mouse parallax
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop synchronized with scroll progress
    let rafId;
    let smoothScroll = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      smoothScroll += (scrollRef.current - smoothScroll) * 0.06;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;

      // Seamless scroll-linked orbital choreography
      rig.position.x = Math.sin(smoothScroll * Math.PI * 2) * 1.45;
      rig.position.y = Math.cos(smoothScroll * Math.PI * 1.4) * 0.35 - 0.05;
      const scaleTarget = 1.0 - Math.sin(smoothScroll * Math.PI) * 0.16;
      rig.scale.setScalar(scaleTarget);

      rig.rotation.y = t * 0.13 + smoothScroll * Math.PI * 1.8 + mouse.x * 0.35;
      rig.rotation.x = 0.22 + smoothScroll * 0.55 + mouse.y * 0.22;

      ring1.rotation.z = t * 0.18;
      ring2.rotation.z = -t * 0.12;
      frameGroup.rotation.y = -t * 0.1 + smoothScroll * 1.2;
      stars.rotation.y = t * 0.015 + mouse.x * 0.06;
      stars.rotation.x = mouse.y * 0.04;

      camera.position.z = 6.1 + Math.sin(smoothScroll * Math.PI) * 0.9;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none opacity-90"
    />
  );
}
