/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ColorTheme, HandData, ParticleTemplate, UniverseSettings } from '../types';
import { generateShape } from '../utils/shapeGenerator';
import { PARTICLE_FRAGMENT_SHADER, PARTICLE_VERTEX_SHADER } from '../shaders/particleShader';
import { lerp } from '../utils/interpolation';
import { audioSynth } from '../utils/audioSynth';

interface ParticleCanvasProps {
  settings: UniverseSettings;
  activeHand: HandData;
  onFPSChange: (fps: number) => void;
  onTemplateChanged: (template: ParticleTemplate) => void;
  onThemeChanged?: (theme: ColorTheme) => void;
  onSettingsChanged?: (settings: UniverseSettings) => void;
}

export const ParticleCanvas: React.FC<ParticleCanvasProps> = ({
  settings,
  activeHand,
  onFPSChange,
  onTemplateChanged,
  onThemeChanged,
  onSettingsChanged,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const lowFPSCounterRef = useRef<number>(0);

  // Synchronized refs to completely bypass stale react state closures in 60-FPS loop
  const activeHandRef = useRef<HandData>(activeHand);
  const settingsRef = useRef<UniverseSettings>(settings);

  useEffect(() => {
    activeHandRef.current = activeHand;
  }, [activeHand]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  
  // Three.js instances
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const particleMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const particleGeometryRef = useRef<THREE.BufferGeometry | null>(null);
  const particlePointsRef = useRef<THREE.Points | null>(null);
  const ambientStarsRef = useRef<THREE.Points | null>(null);

  // Morphing tracking registers
  const currentTemplateRef = useRef<ParticleTemplate>(settings.template);
  const morphProgressRef = useRef<number>(1.0); // 1.0 means fully morphed
  const positionsSourceRef = useRef<Float32Array | null>(null);
  const positionsTargetRef = useRef<Float32Array | null>(null);
  const scatterProgressRef = useRef<number>(0.0); // Interactive scatter transition register

  // Mouse fallback registers (when webcam is disabled or unlinked)
  const isPointerDownRef = useRef<boolean>(false);
  const pointer3DRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const pointerVelRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const pointerLastPosRef = useRef<THREE.Vector3>(new THREE.Vector3());

  // Interactive parallax tracking
  const targetCamRotRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const actualCamRotRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // FPS calculation registers
  const fpsLastTimeRef = useRef<number>(0);
  const fpsFrameCountRef = useRef<number>(0);
  const smoothedTrackingRef = useRef<number>(0.0);

  // Stateful tracking for gesture changes & Web Audio integration
  const lastGestureRef = useRef<string>('NONE');
  const gestureCooldownRef = useRef<number>(0);

  // Track dynamic canvas frame size with a ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const resizeObserver = new ResizeObserver((entries) => {
      if (entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      
      if (rendererRef.current && cameraRef.current) {
        rendererRef.current.setSize(width, height);
        cameraRef.current.aspect = width / height;
        cameraRef.current.updateProjectionMatrix();
      }
    });

    resizeObserver.observe(container);
    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Initialize Scene, Particles, Camera and Lights
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    // Wipe container to ensure zero duplicate orphaned canvasses from prior mount phases (highly important for React 18 StrictMode)
    container.innerHTML = '';

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Create Scene & Fog for cosmic mystery
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020205, 0.018);
    sceneRef.current = scene;

    // 2. Create Camera
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.set(0, 0, 11);
    cameraRef.current = camera;

    // 3. Create WebGL Renderer with custom parameters
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0)); // capped for performance
    renderer.setClearColor(new THREE.Color(0x020204), 1.0);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Generate Core Particle system data (Count is settings.particleCount)
    const count = settings.particleCount;
    const geometry = new THREE.BufferGeometry();
    
    // Get initial positions
    const initialPositions = generateShape(settings.template, count);
    positionsSourceRef.current = new Float32Array(initialPositions);
    positionsTargetRef.current = new Float32Array(initialPositions);

    // Attributes configuration
    const pSourceAttr = new THREE.BufferAttribute(positionsSourceRef.current, 3);
    const pTargetAttr = new THREE.BufferAttribute(positionsTargetRef.current, 3);
    geometry.setAttribute('position', pSourceAttr);
    geometry.setAttribute('aTarget', pTargetAttr);

    // Random noise values per particle: x=brightness offset, y=size scale, z=opacity scale
    const randomFloats = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) {
      randomFloats[i] = Math.random();
    }
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(randomFloats, 3));

    // Custom Shader Material creation
    const material = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0.0 },
        uProgress: { value: 1.0 },
        uScatterProgress: { value: 0.0 },
        uPointSize: { value: settings.pointSize },
        uGlowIntensity: { value: settings.glowIntensity },
        uFluidTurbulence: { value: settings.fluidTurbulence },
        uInteractionStrength: { value: settings.interactionForce },
        uInteractionType: { value: 0 }, // 0=NONE, 1=PINCH, 2=OPEN_PALM, 3=FIST
        uFingers: {
          value: Array(5).fill(null).map(() => new THREE.Vector3())
        },
        uFingerWeights: {
          value: Array(5).fill(0)
        },
        uHandVelocity: { value: new THREE.Vector3() },
        uTheme: { value: 0 }, // Neon Dusk
        uRainbowSpeed: { value: settings.rainbowSpeed },
        uTrackingActive: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    particleMaterialRef.current = material;
    particleGeometryRef.current = geometry;

    const particlePoints = new THREE.Points(geometry, material);
    scene.add(particlePoints);
    particlePointsRef.current = particlePoints;

    // 5. Generate Ambient Star Field / Floating Dust
    const starsCount = 400;
    const starsGeometry = new THREE.BufferGeometry();
    const starsPositions = new Float32Array(starsCount * 3);
    for (let i = 0; i < starsCount; i++) {
       // Distribute randomly inside a larger space sphere of radius 30
       const theta = Math.random() * Math.PI * 2.0;
       const phi = Math.acos(2.0 * Math.random() - 1.0);
       const radius = 8.0 + Math.random() * 22.0;
       
       starsPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
       starsPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
       starsPositions[i * 3 + 2] = radius * Math.cos(phi);
    }
    starsGeometry.setAttribute('position', new THREE.BufferAttribute(starsPositions, 3));
    
    // Smooth particle dots for stars
    const starsMaterial = new THREE.PointsMaterial({
      color: 0x9090aa,
      size: 0.035,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending
    });
    const ambientStars = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(ambientStars);
    ambientStarsRef.current = ambientStars;

    // 6. Start Main Animation Loop
    let animationFrameId = 0;
    let previousTime = performance.now();
    let elapsedTime = 0.0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      
      const timeNow = performance.now();
      const delta = Math.min((timeNow - previousTime) / 1000.0, 0.1); // clamp to 100ms to avoid tab freeze jumps
      previousTime = timeNow;
      elapsedTime += delta;

      // Handle tracking active transition (smooth transition from idle to active sculpture)
      const currentHand = activeHandRef.current;
      const targetTracking = (currentHand.tracked || isPointerDownRef.current) ? 1.0 : 0.0;
      smoothedTrackingRef.current = lerp(smoothedTrackingRef.current, targetTracking, delta * 8.0);
      material.uniforms.uTrackingActive.value = smoothedTrackingRef.current;

      // Register FPS calculation
      fpsFrameCountRef.current++;
      if (timeNow - fpsLastTimeRef.current >= 1000.0) {
        const measuredFps = Math.round((fpsFrameCountRef.current * 1000.0) / (timeNow - fpsLastTimeRef.current));
        onFPSChange(measuredFps);
        fpsFrameCountRef.current = 0;
        fpsLastTimeRef.current = timeNow;

        // Automatic Level of Detail (LOD) performance monitoring
        if (measuredFps < 40) {
          lowFPSCounterRef.current++;
          if (lowFPSCounterRef.current >= 4) { // 4 consecutive seconds check
            lowFPSCounterRef.current = 0;
            if (settingsRef.current.particleCount > 20000 && onSettingsChanged) {
              const lowerCount = Math.max(20000, Math.floor(settingsRef.current.particleCount * 0.6));
              console.warn(`[LOD Performance Scaler] Performance drop detected (${measuredFps} FPS). Auto-adjusting particles from ${settingsRef.current.particleCount} to ${lowerCount} to guarantee stable loop.`);
              onSettingsChanged({
                ...settingsRef.current,
                particleCount: lowerCount
              });
            }
          }
        } else {
          lowFPSCounterRef.current = Math.max(0, lowFPSCounterRef.current - 1);
        }

        // Dynamic periodic logging of core coordinates and performance properties
        console.log(`[Particle Canvas Debug] Rendered OK | Measured FPS: ${measuredFps} | Template: ${settingsRef.current.template} | Morph Progress: ${(morphProgressRef.current * 100).toFixed(1)}% | Active Interaction Tracking: ${(smoothedTrackingRef.current * 100).toFixed(1)}%`);
      }

      // Handle morph progress interpolation (GPU transition)
      if (morphProgressRef.current < 1.0) {
        // Morph speed (takes roughly 1.4 seconds)
        morphProgressRef.current += delta * 0.72;
        if (morphProgressRef.current >= 1.0) {
          morphProgressRef.current = 1.0;
          
          // Once morph is completed, swap target positions and source array
          if (positionsTargetRef.current && positionsSourceRef.current) {
            positionsSourceRef.current.set(positionsTargetRef.current);
            pSourceAttr.needsUpdate = true;
          }
        }
        material.uniforms.uProgress.value = morphProgressRef.current;
      }

      // Handle interactive gesture scattering and reassembling
      let targetScatter = 0.0;
      let scatterSpeed = 2.0;

      if (currentHand.tracked) {
        if (currentHand.gesture === 'OPEN_PALM' || currentHand.gesture === 'FIVE_SPREAD' || currentHand.gesture === 'TWO_HANDS_OPEN') {
          targetScatter = 1.0;
          scatterSpeed = 1.6; // smooth organic expansion puff
        } else if (currentHand.gesture === 'FIST' || currentHand.gesture === 'HAND_CLOSED') {
          targetScatter = 0.0;
          scatterSpeed = 5.0; // snap-back instantly/ultra-quick reassembling
        }
      }

      if (scatterProgressRef.current !== targetScatter) {
        if (targetScatter < scatterProgressRef.current) {
          scatterProgressRef.current = Math.max(targetScatter, scatterProgressRef.current - delta * scatterSpeed);
        } else {
          scatterProgressRef.current = Math.min(targetScatter, scatterProgressRef.current + delta * scatterSpeed);
        }
      }
      material.uniforms.uScatterProgress.value = scatterProgressRef.current;

      // Update basic uniforms
      material.uniforms.uTime.value = elapsedTime;

      // Slowly float background stars
      if (ambientStarsRef.current) {
        ambientStarsRef.current.rotation.y = elapsedTime * 0.012;
      }

      // Handle custom camera orbital motion & responsiveness
      let camXRot = 0.0;
      let camYRot = 0.0;

      // Camera auto orbit if tracking is silent
      const currentSettings = settingsRef.current;

      if (currentSettings.cameraAutoOrbit && !currentHand.tracked) {
        camYRot = elapsedTime * 0.07;
        camXRot = Math.sin(elapsedTime * 0.12) * 0.12;
      }

      // If hand is tracked, allow subtle tilt parallax following the hand
      if (currentHand.tracked) {
        targetCamRotRef.current.x = currentHand.position.y * 0.06;
        targetCamRotRef.current.y = -currentHand.position.x * 0.06;
      } else if (isPointerDownRef.current) {
        // Parallax using simulated pointer rotation
        targetCamRotRef.current.x = pointer3DRef.current.y * 0.05;
        targetCamRotRef.current.y = -pointer3DRef.current.x * 0.05;
      } else {
        targetCamRotRef.current.x = 0;
        targetCamRotRef.current.y = 0;
      }

      // Smooth coordinate tilting
      actualCamRotRef.current.x = lerp(actualCamRotRef.current.x, targetCamRotRef.current.x, 0.05);
      actualCamRotRef.current.y = lerp(actualCamRotRef.current.y, targetCamRotRef.current.y, 0.05);

      if (particlePointsRef.current) {
        particlePointsRef.current.rotation.x = actualCamRotRef.current.x;
        particlePointsRef.current.rotation.y = actualCamRotRef.current.y + camYRot;
        particlePointsRef.current.rotation.z = Math.sin(elapsedTime * 0.05) * 0.04;
      }

      // Update gesture / hand interactions
      if (currentHand.tracked) {
        // Webcam gesture tracking is active
        // 1. Set input uniform finger vertices
        const fingersUniform = material.uniforms.uFingers.value;
        const weightsUniform = material.uniforms.uFingerWeights.value;
        
        for (let i = 0; i < 5; i++) {
          if (currentHand.fingertips[i]) {
            fingersUniform[i].copy(currentHand.fingertips[i]);
            weightsUniform[i] = 1.0;
          } else {
            weightsUniform[i] = 0.0;
          }
        }

        // 2. Set interaction type based on gesture
        let typeCode = 0; // NONE
        if (currentHand.gesture === 'PINCH') {
          typeCode = 1;
        } else if (currentHand.gesture === 'OPEN_PALM') {
          typeCode = 2;
        } else if (currentHand.gesture === 'FIST' || currentHand.gesture === 'HAND_CLOSED') {
          typeCode = 3;
        } else if (currentHand.gesture === 'ONE_FINGER') {
          typeCode = 4;
        } else if (currentHand.gesture === 'FIVE_SPREAD') {
          typeCode = 5;
        } else if (currentHand.gesture === 'TWO_HANDS_OPEN') {
          typeCode = 6;
        } else if (currentHand.gesture === 'HAND_CLAP') {
          typeCode = 7;
        } else if (currentHand.gesture === 'BOTH_RAISED') {
          typeCode = 8;
        } else if (currentHand.gesture === 'ROCK') {
          typeCode = 9;
        } else if (currentHand.gesture === 'PEACE') {
          typeCode = 10;
        } else if (currentHand.gesture === 'THUMBS_UP') {
          typeCode = 11;
        } else if (currentHand.gesture === 'THUMBS_DOWN') {
          typeCode = 12;
        }
        material.uniforms.uInteractionType.value = typeCode;
        
        // 3. Set kinetic forces
        const hVel = currentHand.velocity;
        material.uniforms.uHandVelocity.value.set(hVel.x, hVel.y, hVel.z);

      } else if (isPointerDownRef.current) {
        // Standard cursor control mode
        const fingersUniform = material.uniforms.uFingers.value;
        const weightsUniform = material.uniforms.uFingerWeights.value;

        // Map index finger (index 1) to mock mouse coords
        fingersUniform[1].copy(pointer3DRef.current);
        weightsUniform[1] = 1.0;

        // Zero out others
        weightsUniform[0] = 0.0;
        weightsUniform[2] = 0.0;
        weightsUniform[3] = 0.0;
        weightsUniform[4] = 0.0;

        // Force a robust pinch effect for grabs
        material.uniforms.uInteractionType.value = 1; // PINCH (attraction)
        
        // Update mouse kinetic velocity
        pointerVelRef.current.subVectors(pointer3DRef.current, pointerLastPosRef.current).multiplyScalar(60.0);
        material.uniforms.uHandVelocity.value.copy(pointerVelRef.current);
        pointerLastPosRef.current.copy(pointer3DRef.current);

      } else {
        // Zero tracking
        const weightsUniform = material.uniforms.uFingerWeights.value;
        for (let i = 0; i < 5; i++) weightsUniform[i] = 0.0;
        material.uniforms.uInteractionType.value = 0;
        material.uniforms.uHandVelocity.value.set(0, 0, 0);
      }

      // Render ThreeJs scene
      renderer.render(scene, camera);
    };

    animate();

    // Clean up instances on unmount
    return () => {
      cancelAnimationFrame(animationFrameId);
      geometry.dispose();
      material.dispose();
      starsGeometry.dispose();
      starsMaterial.dispose();
      renderer.dispose();
      
      try {
        if (container && renderer.domElement) {
          container.removeChild(renderer.domElement);
        }
      } catch (err) {
        console.warn('WebGL Context cleanup warning:', err);
      }
    };
  }, [settings.particleCount]); // re-init key elements on particle count ONLY (webcam state toggles bypass tear-down!)

  // React to template adjustments, and trigger dynamic mathematical morphing
  useEffect(() => {
    if (settings.template === currentTemplateRef.current) return;

    const canvasCount = settings.particleCount;
    // Calculate intermediate positions to seamlessly transition from where particles currently are!
    const sourceData = positionsSourceRef.current;
    const targetData = positionsTargetRef.current;

    if (sourceData && targetData && particleGeometryRef.current) {
      const intermediatePos = new Float32Array(canvasCount * 3);
      const currentProgress = morphProgressRef.current;

      // Extract current exact position: Pos = mix(source, target, progress)
      for (let i = 0; i < canvasCount * 3; i++) {
        intermediatePos[i] = lerp(sourceData[i], targetData[i], currentProgress);
      }

      // 1. Establish current mixed layout as the new starting baseline source
      sourceData.set(intermediatePos);
      const pSourceAttr = particleGeometryRef.current.getAttribute('position') as THREE.BufferAttribute;
      pSourceAttr.needsUpdate = true;

      // 2. Compute the new final target positions in target buffer
      const nextShapePositions = generateShape(settings.template, canvasCount);
      if (positionsTargetRef.current) {
        positionsTargetRef.current.set(nextShapePositions);
        const pTargetAttr = particleGeometryRef.current.getAttribute('aTarget') as THREE.BufferAttribute;
        pTargetAttr.needsUpdate = true;
      }

      // 3. Reset GPU morphing animation progress to zero
      morphProgressRef.current = 0.0;
      if (particleMaterialRef.current) {
        particleMaterialRef.current.uniforms.uProgress.value = 0.0;
      }

      currentTemplateRef.current = settings.template;
    }
  }, [settings.template]);

  // Synchronize theme indexes & parameters
  useEffect(() => {
    if (particleMaterialRef.current) {
      let themeIdx = 0;
      if (settings.theme === ColorTheme.COSMIC_OCEAN) themeIdx = 1;
      else if (settings.theme === ColorTheme.SUPERNOVA) themeIdx = 2;
      else if (settings.theme === ColorTheme.RAINBOW) themeIdx = 3;
      else if (settings.theme === ColorTheme.HOLOGRAPHIC) themeIdx = 4;

      particleMaterialRef.current.uniforms.uTheme.value = themeIdx;
      particleMaterialRef.current.uniforms.uPointSize.value = settings.pointSize;
      particleMaterialRef.current.uniforms.uGlowIntensity.value = settings.glowIntensity;
      particleMaterialRef.current.uniforms.uFluidTurbulence.value = settings.fluidTurbulence;
      particleMaterialRef.current.uniforms.uInteractionStrength.value = settings.interactionForce;
      particleMaterialRef.current.uniforms.uRainbowSpeed.value = settings.rainbowSpeed;
    }
  }, [
    settings.theme,
    settings.pointSize,
    settings.glowIntensity,
    settings.fluidTurbulence,
    settings.interactionForce,
    settings.rainbowSpeed
  ]);

  // Synchronize audio availability settings
  useEffect(() => {
    audioSynth.enableSound(settings.soundEnabled);
  }, [settings.soundEnabled]);

  // Transition gesture monitor to cycle menus, play sounds, emit glows
  useEffect(() => {
    const currentGesture = activeHand.gesture;
    if (currentGesture === lastGestureRef.current) return;

    const now = Date.now();
    // 350ms cooling down logic to suppress double triggers on fast webcam transitions
    if (now - gestureCooldownRef.current < 350) {
      return;
    }
    gestureCooldownRef.current = now;
    lastGestureRef.current = currentGesture;

    // Direct automated triggers
    switch (currentGesture) {
      case 'PEACE':
        if (onThemeChanged) {
          const themes = Object.values(ColorTheme);
          const currIdx = themes.indexOf(settings.theme);
          const nextIdx = (currIdx + 1) % themes.length;
          onThemeChanged(themes[nextIdx]);
        }
        audioSynth.playCycle();
        break;
      case 'THREE_FINGERS':
        triggerSequentialTemplate(1);
        audioSynth.playCycle();
        break;
      case 'OPEN_PALM':
        audioSynth.playScatter();
        break;
      case 'PINCH':
        audioSynth.playPinch();
        break;
      case 'FIST':
      case 'HAND_CLOSED':
        audioSynth.playReassemble();
        break;
      case 'FIVE_SPREAD':
        audioSynth.playExplosion();
        break;
      case 'HAND_CLAP':
        audioSynth.playClap();
        break;
      case 'BOTH_RAISED':
        audioSynth.playCosmic();
        break;
      case 'TWO_HANDS_OPEN':
        audioSynth.playCosmic();
        break;
      case 'THUMBS_UP':
        audioSynth.playCycle();
        break;
      case 'THUMBS_DOWN':
        audioSynth.playCycle();
        break;
    }
  }, [activeHand.gesture]);

  // Capture real-time swipe patterns which morph structures
  useEffect(() => {
    const currentHand = activeHandRef.current;
    if (!currentHand.tracked) return;
    
    if (activeHand.gesture === 'SWIPE_LEFT') {
      triggerSequentialTemplate(-1);
    } else if (activeHand.gesture === 'SWIPE_RIGHT') {
      triggerSequentialTemplate(1);
    }
  }, [activeHand.gesture]);

  const triggerSequentialTemplate = (direction: number) => {
    const templates = Object.values(ParticleTemplate);
    const currIdx = templates.indexOf(settingsRef.current.template);
    let nextIdx = currIdx + direction;
    if (nextIdx < 0) nextIdx = templates.length - 1;
    if (nextIdx >= templates.length) nextIdx = 0;
    
    onTemplateChanged(templates[nextIdx]);
  };

  // Click / Drag mouse interaction mapping fallback
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeHand.tracked) return; // Ignore if webcam hand is captured
    isPointerDownRef.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    updatePointerCoords(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current || activeHand.tracked) return;
    updatePointerCoords(e);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDownRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch (_) {}
  };

  const updatePointerCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width); // 0..1
    const y = ((e.clientY - rect.top) / rect.height); // 0..1

    // Map to scale [-6..6] and [-4.5..4.5] matches Three space mapper
    const mappedX = x * 12.0 - 6.0;
    const mappedY = (1.0 - y) * 9.0 - 4.5; // Invert y because 3D is bottom-up
    pointer3DRef.current.set(mappedX, mappedY, 0);
  };

  return (
    <div
      ref={containerRef}
      id="three-canvas-container"
      className="w-full h-full cursor-crosshair absolute top-0 left-0 outline-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    />
  );
};
export default ParticleCanvas;
