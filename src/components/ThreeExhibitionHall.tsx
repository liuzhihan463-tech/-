import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { PorcelainWare, InteractionMetrics } from '../types';
import { porcelainData } from '../porcelainData';

interface ThreeExhibitionHallProps {
  metrics: InteractionMetrics;
  selectedWare: PorcelainWare;
  onSelectWare: (ware: PorcelainWare) => void;
  scrollProgress: number; // 0 to 1 based on page scroll
  onOpenDetails: (ware: PorcelainWare) => void;
}

// Sampling helper to generate points on the surface of our porcelain shapes
const sampleSurfacePoint = (modelType: string, index: number, total: number): THREE.Vector3 => {
  // Use index to deterministically sample points so they don't jump around
  const t = (index % 100) / 100; // vertical position
  const phi = ((index / 100) * 137.5 * Math.PI) / 180; // golden angle spiral distribution
  
  let y = -1.2 + t * 2.4;
  let r = 0.5;

  if (modelType === 'pear_vase') {
    const normT = t; // 0 to 1
    y = -1.5 + normT * 3.0;
    if (normT < 0.3) {
      r = 0.35 + 0.55 * Math.sin((Math.PI * normT) / 0.3);
    } else if (normT < 0.8) {
      r = 0.9 - 0.7 * ((normT - 0.3) / 0.5);
    } else {
      r = 0.2 + 0.22 * Math.pow((normT - 0.8) / 0.2, 2);
    }
  } else if (modelType === 'censer') {
    y = -0.7 + t * 1.4;
    r = 0.8 * Math.cos(y * 1.0);
    // Add legs sampling occasionally
    if (index % 15 === 0) {
      const legAngle = ((index % 3) * 120 * Math.PI) / 180;
      const legT = Math.random();
      return new THREE.Vector3(
        Math.cos(legAngle) * (0.6 - legT * 0.2),
        -0.7 - legT * 0.3,
        Math.sin(legAngle) * (0.6 - legT * 0.2)
      );
    }
  } else if (modelType === 'lobed_bottle') {
    const normT = t;
    y = -1.5 + normT * 3.0;
    if (normT < 0.1) {
      r = 0.45;
    } else if (normT < 0.7) {
      r = 0.45 + 0.35 * Math.sin((Math.PI * (normT - 0.1)) / 0.6);
    } else if (normT < 0.9) {
      r = 0.3;
    } else {
      r = 0.3 + 0.1 * ((normT - 0.9) / 0.1);
    }
    // Add 6-lobe modulation
    r *= (1.0 + 0.04 * Math.cos(6 * phi));
  } else if (modelType === 'lotus_bowl') {
    const normT = t;
    y = -0.6 + normT * 1.3;
    if (normT < 0.2) {
      r = 0.3;
    } else {
      r = 0.3 + 1.1 * Math.sqrt((normT - 0.2) / 0.8);
    }
  } else {
    // splashed_basin
    y = -0.5 + t * 1.0;
    r = 1.0 + 0.1 * y;
    if (index % 25 === 0) {
      // studs
      const studPhi = (Math.floor(index / 25) * 15 * Math.PI) / 180;
      return new THREE.Vector3(
        Math.cos(studPhi) * (r + 0.05),
        y,
        Math.sin(studPhi) * (r + 0.05)
      );
    }
  }

  return new THREE.Vector3(Math.cos(phi) * r, y, Math.sin(phi) * r);
};

export default function ThreeExhibitionHall({
  metrics,
  selectedWare,
  onSelectWare,
  scrollProgress,
  onOpenDetails,
}: ThreeExhibitionHallProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [activePedestal, setActivePedestal] = useState<string>('ru-vase');

  // Keep refs for real-time update in animation loop
  const metricsRef = useRef(metrics);
  const selectedWareRef = useRef(selectedWare);
  const scrollRef = useRef(scrollProgress);

  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  useEffect(() => {
    selectedWareRef.current = selectedWare;
  }, [selectedWare]);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    if (!mountRef.current) return;

    // 1. Scene setup with soft celadon-gray fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dbe3e0');
    scene.fog = new THREE.FogExp2('#dbe3e0', 0.05);

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(
      45,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 1.2, 8);

    // 3. Renderer setup with high performance & smooth anti-aliasing
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mountRef.current.appendChild(renderer.domElement);

    // 4. Lighting design - museum quality spotlighting
    const ambientLight = new THREE.AmbientLight('#ffffff', 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight('#e6f0ec', 1.0);
    dirLight.position.set(5, 8, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    // Soft colored spotlight for central floating hologram
    const holoSpotLight = new THREE.PointLight('#a3c5b8', 2.5, 8);
    holoSpotLight.position.set(0, 2.5, 0);
    scene.add(holoSpotLight);

    // 5. Build Exhibition Hall Gallery Corridor
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: '#e4eae7',
      roughness: 0.9,
      metalness: 0.05,
    });
    
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: '#ced6d3',
      roughness: 0.7,
      metalness: 0.1,
    });

    const pedestalMaterial = new THREE.MeshStandardMaterial({
      color: '#6e7a75',
      roughness: 0.4,
      metalness: 0.2,
    });

    // Floor
    const floorGeo = new THREE.PlaneGeometry(12, 40);
    const floor = new THREE.Mesh(floorGeo, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.8;
    floor.receiveShadow = true;
    scene.add(floor);

    // Soft Matte Corridor Walls
    const leftWallGeo = new THREE.PlaneGeometry(40, 6);
    const leftWall = new THREE.Mesh(leftWallGeo, wallMaterial);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-6, 1.2, 0);
    scene.add(leftWall);

    const rightWallGeo = new THREE.PlaneGeometry(40, 6);
    const rightWall = new THREE.Mesh(rightWallGeo, wallMaterial);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(6, 1.2, 0);
    scene.add(rightWall);

    // Ceiling
    const ceilingGeo = new THREE.PlaneGeometry(12, 40);
    const ceiling = new THREE.Mesh(ceilingGeo, wallMaterial);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4.2;
    scene.add(ceiling);

    // Elegant exhibition pedestals along the corridor
    const pedestals: { wareId: string; group: THREE.Group; mesh: THREE.Mesh }[] = [];
    const solidMaterials: { [key: string]: THREE.MeshStandardMaterial } = {};

    porcelainData.forEach((ware, index) => {
      const wareGroup = new THREE.Group();
      
      // Determine position staggered left/right along the Z corridor
      const isLeft = index % 2 === 0;
      const xPos = isLeft ? -2.2 : 2.2;
      // Staggered along Z axis (from Z = 4 down to Z = -8)
      const zPos = 4 - index * 3.2;

      wareGroup.position.set(xPos, -0.6, zPos);

      // Pedestal column
      const pedGeo = new THREE.CylinderGeometry(0.4, 0.45, 1.2, 32);
      const pedMesh = new THREE.Mesh(pedGeo, pedestalMaterial);
      pedMesh.castShadow = true;
      pedMesh.receiveShadow = true;
      wareGroup.add(pedMesh);

      // Create Solid Porcelain Masterpiece
      const profile = getProfilePoints(ware.modelType);
      const latheGeo = new THREE.LatheGeometry(profile, 64);
      
      // Standard material for gorgeous celadon glazes
      const porcelainMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(ware.color),
        roughness: ware.roughness,
        metalness: ware.metalness,
        emissive: new THREE.Color(ware.emissiveColor || '#000000'),
        emissiveIntensity: 0.1,
      });

      solidMaterials[ware.id] = porcelainMat;

      const solidMesh = new THREE.Mesh(latheGeo, porcelainMat);
      solidMesh.name = `artwork-${ware.id}`;
      solidMesh.position.y = 1.0; // position above pedestal
      solidMesh.scale.set(0.35, 0.35, 0.35);
      solidMesh.castShadow = true;
      solidMesh.receiveShadow = true;
      wareGroup.add(solidMesh);

      // Procedural 3D Crackle outline effect: Slightly larger wireframe overlay
      const crackleGeo = new THREE.LatheGeometry(profile, 32);
      const crackleMat = new THREE.MeshBasicMaterial({
        color: '#2d3330',
        wireframe: true,
        transparent: true,
        opacity: ware.crackleIntensity * 0.18,
      });
      const crackleMesh = new THREE.Mesh(crackleGeo, crackleMat);
      crackleMesh.position.y = 1.0;
      crackleMesh.scale.set(0.352, 0.352, 0.352);
      wareGroup.add(crackleMesh);

      // Subtle light stand glow
      const standLight = new THREE.PointLight(ware.color, 0.8, 3);
      standLight.position.set(0, 0.7, 0);
      wareGroup.add(standLight);

      scene.add(wareGroup);
      pedestals.push({ wareId: ware.id, group: wareGroup, mesh: solidMesh });
    });

    // 6. Hologram Showcase Stage - Floating in center of the room at Z = -1
    const holoStageGroup = new THREE.Group();
    holoStageGroup.position.set(0, -0.6, -1);
    
    // Low-poly glass ring platform
    const platformGeo = new THREE.CylinderGeometry(1.2, 1.3, 0.15, 6, 1);
    const platformMat = new THREE.MeshStandardMaterial({
      color: '#a3c5b8',
      transparent: true,
      opacity: 0.4,
      roughness: 0.1,
      metalness: 0.8,
    });
    const platform = new THREE.Mesh(platformGeo, platformMat);
    holoStageGroup.add(platform);
    scene.add(holoStageGroup);

    // 7. High-Performance Particle Hologram System
    const PARTICLE_COUNT = 3000;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = new Float32Array(PARTICLE_COUNT * 3);
    const randomOffsets = new Float32Array(PARTICLE_COUNT);

    const baseColor = new THREE.Color(selectedWareRef.current.color);

    // Initialize particles sampled on the selected model surface
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const surfacePos = sampleSurfacePoint(selectedWareRef.current.modelType, i, PARTICLE_COUNT);
      positions[i * 3] = surfacePos.x;
      positions[i * 3 + 1] = surfacePos.y + 0.8; // float above stage
      positions[i * 3 + 2] = surfacePos.z;

      colors[i * 3] = baseColor.r;
      colors[i * 3 + 1] = baseColor.g;
      colors[i * 3 + 2] = baseColor.b;

      // Random drifting velocities for disintegrate state
      velocities[i * 3] = (Math.random() - 0.5) * 0.05;
      velocities[i * 3 + 1] = 0.02 + Math.random() * 0.04; // drift upward
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.05;

      randomOffsets[i] = Math.random() * Math.PI * 2;
    }

    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Custom glowing soft particle texture using canvas
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 16;
    pCanvas.height = 16;
    const ctx = pCanvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.3, 'rgba(230,245,240,0.8)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 16, 16);
    }
    const pTexture = new THREE.CanvasTexture(pCanvas);

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.08,
      map: pTexture,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const hologramPoints = new THREE.Points(particleGeometry, particleMaterial);
    hologramPoints.position.set(0, 0.4, -1); // above glass platform
    scene.add(hologramPoints);

    // Track active target positions when changing selected model
    let targetPositions = new Float32Array(PARTICLE_COUNT * 3);
    const updateTargetPositions = (modelType: string) => {
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const surfacePos = sampleSurfacePoint(modelType, i, PARTICLE_COUNT);
        targetPositions[i * 3] = surfacePos.x;
        targetPositions[i * 3 + 1] = surfacePos.y + 0.8;
        targetPositions[i * 3 + 2] = surfacePos.z;
      }
    };
    updateTargetPositions(selectedWareRef.current.modelType);

    // Raycaster for click selection
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleCanvasClick = (event: MouseEvent) => {
      if (!mountRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(scene.children, true);

      for (const hit of intersects) {
        if (hit.object.name.startsWith('artwork-')) {
          const id = hit.object.name.replace('artwork-', '');
          const ware = porcelainData.find(w => w.id === id);
          if (ware) {
            onSelectWare(ware);
            onOpenDetails(ware);
            break;
          }
        }
      }
    };

    renderer.domElement.addEventListener('click', handleCanvasClick);

    // 8. Animation Loop (60fps guaranteed, highly optimized)
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();
      const delta = clock.getDelta();

      const currentMetrics = metricsRef.current;
      const currentSelected = selectedWareRef.current;
      const currentScroll = scrollRef.current;

      // 8a. Camera Perspective progression on Scroll
      // Scroll moves camera from Z = 8 to Z = -9
      const targetCamZ = 7.5 - currentScroll * 16.5;
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.08);
      
      // Auto roaming: gentle camera floating oscillation
      camera.position.y = 1.0 + Math.sin(time * 0.6) * 0.15;
      camera.position.x = Math.sin(time * 0.4) * 0.3;

      // Make camera look slightly ahead along the corridor
      camera.lookAt(0, 0.4, camera.position.z - 3);

      // Determine active pedestal based on Z position proximity
      let minDistance = Infinity;
      let closestWareId = 'ru-vase';
      pedestals.forEach(ped => {
        const distance = Math.abs(camera.position.z - (ped.group.position.z + 1.5));
        if (distance < minDistance) {
          minDistance = distance;
          closestWareId = ped.wareId;
        }
      });
      if (closestWareId !== activePedestal) {
        setActivePedestal(closestWareId);
        const nextWare = porcelainData.find(w => w.id === closestWareId);
        if (nextWare && nextWare.id !== currentSelected.id) {
          onSelectWare(nextWare);
          updateTargetPositions(nextWare.modelType);
        }
      }

      // Rotate solid porcelain artworks slowly
      pedestals.forEach(ped => {
        ped.mesh.rotation.y += 0.01;
        // Subtle levitation
        ped.mesh.position.y = 1.0 + Math.sin(time * 1.5 + ped.group.position.z) * 0.04;
      });

      // 8b. Real-time Gesture modulation of glaze material
      // metrics.glazeDepth (raised hand) deepens color, shininess, clearcoat
      porcelainData.forEach(ware => {
        const mat = solidMaterials[ware.id];
        if (mat) {
          // Deepen glaze color and saturation by blending with dark jade green or core color
          const blendFactor = currentMetrics.glazeDepth; // 0 to 1
          const originalColor = new THREE.Color(ware.color);
          const deepColor = originalColor.clone().multiplyScalar(0.7);
          mat.color.lerpColors(originalColor, deepColor, blendFactor);
          mat.roughness = THREE.MathUtils.lerp(ware.roughness, 0.02, blendFactor);
          mat.metalness = THREE.MathUtils.lerp(ware.metalness, 0.2, blendFactor);
        }
      });

      // 8c. Particle Hologram Update: Floating and Disintegration
      const positionAttr = particleGeometry.getAttribute('position') as THREE.BufferAttribute;
      const colorAttr = particleGeometry.getAttribute('color') as THREE.BufferAttribute;
      const targetColor = new THREE.Color(currentSelected.color);

      // Raise hand gesture also makes hologram glow/change colors subtly
      const handEffect = currentMetrics.handHeight; // 0 to 1
      const pulseColor = new THREE.Color('#fff2cf'); // glowing golden-ivory for raised hand
      targetColor.lerp(pulseColor, handEffect * 0.7);

      holoSpotLight.color.lerp(targetColor, 0.1);
      holoSpotLight.intensity = 2.0 + Math.sin(time * 3.0) * 0.5 + handEffect * 1.5;

      const pArr = positionAttr.array as Float32Array;
      const cArr = colorAttr.array as Float32Array;

      // Gesture left/right swipe particle scattering cohesion
      const cohesion = currentMetrics.particleCohesion; // 0 to 1, normally 1, drops to 0 during swipe scatter

      if (currentMetrics.bodyPresence) {
        // Human is present: particles reassemble & slow breath floating effect
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const idx = i * 3;
          const tx = targetPositions[idx];
          const ty = targetPositions[idx + 1];
          const tz = targetPositions[idx + 2];

          // Target height has slow breathing float offset
          const breathingScale = 1.0 + Math.sin(time * 1.5 + randomOffsets[i]) * 0.05 * currentMetrics.hologramHealth;
          const bX = tx * breathingScale;
          const bY = ty * breathingScale + Math.sin(time * 1.0) * 0.08;
          const bZ = tz * breathingScale;

          // Standard spring easing force to pull particles back to solid form
          const pullStrength = 0.05 + 0.05 * currentMetrics.hologramHealth;
          
          if (cohesion < 0.95) {
            // Under swipe scatter, fly away from center
            pArr[idx] += velocities[idx] * (1.0 - cohesion) * 0.8;
            pArr[idx + 1] += velocities[idx + 1] * (1.0 - cohesion) * 0.8;
            pArr[idx + 2] += velocities[idx + 2] * (1.0 - cohesion) * 0.8;
            
            // Drag force pulling back slowly
            pArr[idx] = THREE.MathUtils.lerp(pArr[idx], bX, 0.02 * cohesion);
            pArr[idx + 1] = THREE.MathUtils.lerp(pArr[idx + 1], bY, 0.02 * cohesion);
            pArr[idx + 2] = THREE.MathUtils.lerp(pArr[idx + 2], bZ, 0.02 * cohesion);
          } else {
            pArr[idx] += (bX - pArr[idx]) * pullStrength;
            pArr[idx + 1] += (bY - pArr[idx + 1]) * pullStrength;
            pArr[idx + 2] += (bZ - pArr[idx + 2]) * pullStrength;
          }

          // Transition color of particles smoothly
          cArr[idx] = THREE.MathUtils.lerp(cArr[idx], targetColor.r, 0.05);
          cArr[idx + 1] = THREE.MathUtils.lerp(cArr[idx + 1], targetColor.g, 0.05);
          cArr[idx + 2] = THREE.MathUtils.lerp(cArr[idx + 2], targetColor.b, 0.05);
        }
        // Restore hologram opacity/material
        particleMaterial.opacity = THREE.MathUtils.lerp(particleMaterial.opacity, 0.85, 0.06);
        particleMaterial.size = THREE.MathUtils.lerp(particleMaterial.size, 0.09 + handEffect * 0.05, 0.1);
      } else {
        // Human left: disintegrate particle by particle (float away randomly)
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const idx = i * 3;
          // Apply individual drift velocity
          pArr[idx] += velocities[idx] * 0.2;
          pArr[idx + 1] += velocities[idx + 1] * 0.25; // drift upwards mainly
          pArr[idx + 2] += velocities[idx + 2] * 0.2;

          // Gentle brownian swirling noise
          pArr[idx] += Math.sin(time * 2.0 + randomOffsets[i]) * 0.005;
          pArr[idx + 2] += Math.cos(time * 2.0 + randomOffsets[i]) * 0.005;

          // Dissolving particles turn slightly gold/red before vanishing
          const disColor = new THREE.Color('#d4af37'); // golden embers
          cArr[idx] = THREE.MathUtils.lerp(cArr[idx], disColor.r, 0.01);
          cArr[idx + 1] = THREE.MathUtils.lerp(cArr[idx + 1], disColor.g, 0.01);
          cArr[idx + 2] = THREE.MathUtils.lerp(cArr[idx + 2], disColor.b, 0.01);
        }
        // Fade out particle opacity
        particleMaterial.opacity = THREE.MathUtils.lerp(particleMaterial.opacity, 0.0, 0.02);
        particleMaterial.size = THREE.MathUtils.lerp(particleMaterial.size, 0.05, 0.02);
      }

      positionAttr.needsUpdate = true;
      colorAttr.needsUpdate = true;

      // Slow floating rotation of the overall hologram points
      hologramPoints.rotation.y = time * 0.15;

      renderer.render(scene, camera);
    };

    animate();

    // 9. Resize handler
    const handleResize = () => {
      if (!mountRef.current) return;
      const width = mountRef.current.clientWidth;
      const height = mountRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(mountRef.current);

    // Clean up
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (renderer && renderer.domElement) {
        renderer.domElement.removeEventListener('click', handleCanvasClick);
      }
      renderer.dispose();
      if (mountRef.current && renderer.domElement.parentNode === mountRef.current) {
        mountRef.current.removeChild(renderer.domElement);
      }
    };
  }, [onSelectWare, onOpenDetails]);

  // Profiles generator helper inside useEffect
  const getProfilePoints = (modelType: string): THREE.Vector2[] => {
    const points: THREE.Vector2[] = [];
    if (modelType === 'pear_vase') {
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        const y = -1.5 + t * 3.0;
        let r = 0;
        if (t < 0.3) {
          r = 0.35 + 0.55 * Math.sin((Math.PI * t) / 0.3);
        } else if (t < 0.8) {
          r = 0.9 - 0.7 * ((t - 0.3) / 0.5);
        } else {
          r = 0.2 + 0.22 * Math.pow((t - 0.8) / 0.2, 2);
        }
        points.push(new THREE.Vector2(r, y));
      }
    } else if (modelType === 'censer') {
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const y = -0.8 + t * 1.6;
        const r = 0.8 * Math.cos(y * 1.0);
        points.push(new THREE.Vector2(r, y));
      }
    } else if (modelType === 'lobed_bottle') {
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        const y = -1.5 + t * 3.0;
        let r = 0;
        if (t < 0.1) {
          r = 0.45;
        } else if (t < 0.7) {
          r = 0.45 + 0.35 * Math.sin((Math.PI * (t - 0.1)) / 0.6);
        } else if (t < 0.9) {
          r = 0.3;
        } else {
          r = 0.3 + 0.1 * ((t - 0.9) / 0.1);
        }
        points.push(new THREE.Vector2(r, y));
      }
    } else if (modelType === 'lotus_bowl') {
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const y = -0.6 + t * 1.4;
        let r = 0;
        if (t < 0.2) {
          r = 0.3;
        } else {
          r = 0.3 + 1.1 * Math.sqrt((t - 0.2) / 0.8);
        }
        points.push(new THREE.Vector2(r, y));
      }
    } else {
      // splashed_basin
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const y = -0.5 + t * 1.0;
        const r = 1.0 + 0.1 * y;
        points.push(new THREE.Vector2(r, y));
      }
    }
    return points;
  };

  return (
    <div ref={containerRef} className="absolute inset-0 w-full h-full bg-slate-900 pointer-events-auto">
      {/* 3D Render Canvas Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" id="three-webgl-mount" />

      {/* Floating indicators showing scroll progress path */}
      <div className="absolute right-8 top-1/2 -translate-y-1/2 flex flex-col gap-5 z-20 pointer-events-none">
        {porcelainData.map((ware, idx) => {
          const isActive = ware.id === activePedestal;
          return (
            <div key={ware.id} className="flex items-center gap-3 justify-end group">
              <span className={`text-xs font-sans tracking-widest text-[#2f3e39]/65 transition-all duration-300 transform ${isActive ? 'opacity-100 translate-x-0 font-medium' : 'opacity-0 translate-x-2'}`}>
                {ware.chineseName.split(' ')[0]}
              </span>
              <div
                className={`w-2.5 h-2.5 rounded-full border-2 transition-all duration-500 ${
                  isActive
                    ? 'bg-[#5f8776] border-[#5f8776] scale-125 shadow-[0_0_10px_rgba(95,135,118,0.5)]'
                    : 'bg-transparent border-[#8faeab]/40 scale-100'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
