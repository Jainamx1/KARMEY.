'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function HeroThreeScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 340;
    const height = container.clientHeight || 240;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 5.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 1.1);
    const key = new THREE.DirectionalLight(0xfbbf24, 2.2);
    key.position.set(3, 4, 4);
    const rim = new THREE.DirectionalLight(0x14b8a6, 1.4);
    rim.position.set(-4, -2, 3);
    scene.add(ambient, key, rim);

    // Low-poly glowing worker identity prism + spark orbiters
    const group = new THREE.Group();
    const cardGeo = new THREE.OctahedronGeometry(1.15, 0);
    const cardMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.28,
      metalness: 0.55,
      flatShading: true,
    });
    const prism = new THREE.Mesh(cardGeo, cardMat);
    group.add(prism);

    const ringGeo = new THREE.TorusGeometry(1.75, 0.055, 10, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0d9488,
      emissiveIntensity: 0.35,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 3;
    group.add(ring);

    // Spark particles
    const sparks: THREE.Mesh[] = [];
    const sparkGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(sparkGeo, sparkMat);
      const angle = (i / 8) * Math.PI * 2;
      s.position.set(Math.cos(angle) * 2.1, Math.sin(angle) * 1.1, (i % 2 === 0 ? 1 : -1) * 0.6);
      sparks.push(s);
      group.add(s);
    }

    scene.add(group);

    let targetX = 0;
    let targetY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.6;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.5;
    };
    container.addEventListener('pointermove', onPointerMove);

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      prism.rotation.y += 0.009;
      prism.rotation.x += 0.004;
      ring.rotation.z -= 0.007;
      group.rotation.y += (targetX - group.rotation.y) * 0.06;
      group.rotation.x += (targetY - group.rotation.x) * 0.06;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onPointerMove);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-56 w-full rounded-2xl overflow-hidden"
      aria-label="Interactive 3D Karmey Spark Scene"
    />
  );
}
