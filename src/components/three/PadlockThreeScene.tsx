'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function PadlockThreeScene({ unlocked }: { unlocked: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const unlockedRef = useRef(unlocked);

  useEffect(() => {
    unlockedRef.current = unlocked;
  }, [unlocked]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 200;
    const height = 140;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 0.2, 4.4);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 1.2);
    const key = new THREE.DirectionalLight(0xfbbf24, 2);
    key.position.set(2, 3, 4);
    scene.add(ambient, key);

    const lockGroup = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(1.3, 1.05, 0.45);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: unlocked ? 0x0d9488 : 0xf59e0b,
      roughness: 0.3,
      metalness: 0.5,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = -0.25;
    lockGroup.add(body);

    const shackleGeo = new THREE.TorusGeometry(0.45, 0.09, 10, 28, Math.PI);
    const shackleMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.7,
      roughness: 0.25,
    });
    const shackle = new THREE.Mesh(shackleGeo, shackleMat);
    shackle.position.y = 0.28;
    lockGroup.add(shackle);

    scene.add(lockGroup);

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const targetLift = unlockedRef.current ? 0.65 : 0.28;
      const targetTilt = unlockedRef.current ? -0.45 : 0;
      shackle.position.y += (targetLift - shackle.position.y) * 0.14;
      shackle.rotation.z += (targetTilt - shackle.rotation.z) * 0.14;
      bodyMat.color.setHex(unlockedRef.current ? 0x0d9488 : 0xf59e0b);
      lockGroup.rotation.y += 0.015;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      renderer.dispose();
    };
  }, [unlocked]);

  return <div ref={containerRef} className="w-full h-[140px]" aria-hidden="true" />;
}
