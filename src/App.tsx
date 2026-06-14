/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Tv, 
  MousePointer, 
  RotateCw, 
  HelpCircle, 
  X,
  AlertTriangle
} from 'lucide-react';
import { ColorTheme, HandData, HandGesture, ParticleTemplate, UniverseSettings } from './types';
import { handTracker } from './utils/handTracker';
import ParticleCanvas from './components/ParticleCanvas';
import ControlPanel from './components/ControlPanel';
import InteractiveGuide from './components/InteractiveGuide';

export default function App() {
  // Onboarding stage state
  const [isOnboarded, setIsOnboarded] = useState<boolean>(false);
  const [isInitializingCam, setIsInitializingCam] = useState<boolean>(false);
  const [statusLog, setStatusLog] = useState<string>('Standby: Ready to launch core');
  
  // Real-time rendering parameters
  const [fps, setFps] = useState<number>(60);
  const [cameraActive, setCameraActive] = useState<boolean>(false);

  // Core settings configuration
  const [settings, setSettings] = useState<UniverseSettings>({
    template: ParticleTemplate.SPHERE,
    theme: ColorTheme.COSMIC_OCEAN,
    particleCount: 40000,
    pointSize: 0.8,
    glowIntensity: 0.75,
    fluidTurbulence: 1.4,
    interactionForce: 1.6,
    rainbowSpeed: 1.0,
    showFPS: true,
    showWebcam: true,
    showLandmarks: true,
    cameraAutoOrbit: true,
    soundEnabled: true
  });

  // Track state for UI HUD (fed from tracker callback)
  const [activeHand, setActiveHand] = useState<HandData>({
    tracked: false,
    score: 0,
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    fingertips: Array(5).fill({ x: 0, y: 0, z: 0 }),
    gesture: 'NONE',
    rotation: { x: 0, y: 0, z: 0 },
    distance: 0.5,
    isRightHand: true
  });

  // Reference elements
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showHelperModal, setShowHelperModal] = useState<boolean>(false);

  // Initialize hand tracker if webcam is activated
  useEffect(() => {
    if (!isOnboarded || !settings.showWebcam) {
      handTracker.shutdown();
      setCameraActive(false);
      return;
    }

    if (videoRef.current) {
      setIsInitializingCam(true);
      setStatusLog('Initializing neural vision hardware...');
      
      // Setup rendering canvas reference
      if (canvasRef.current) {
        handTracker.setSkeletonCanvas(canvasRef.current);
      }

      handTracker.setOnUpdate((handUpdate) => {
        // Update local React state to render values into UI
        setActiveHand({ ...handUpdate });
      });

      handTracker.initialize(videoRef.current, (status) => {
        setStatusLog(status);
      }).then((success) => {
        setIsInitializingCam(false);
        setCameraActive(success);
        if (!success) {
          // Fallback settings if webcam failed or got rejected
          setSettings(prev => ({ ...prev, showWebcam: false }));
        }
      });
    }

    return () => {
      handTracker.shutdown();
    };
  }, [isOnboarded, settings.showWebcam]);

  // Dynamically update coordinate skeleton canvas context dimensions when video boots
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const handleVideoPlay = () => {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    };

    video.addEventListener('loadedmetadata', handleVideoPlay);
    return () => {
      video.removeEventListener('loadedmetadata', handleVideoPlay);
    };
  }, [cameraActive]);

  const handleLaunchMode = async (useWebcam: boolean) => {
    setSettings(prev => ({ ...prev, showWebcam: useWebcam }));
    setIsOnboarded(true);
  };

  const handleToggleWebcam = () => {
    setSettings((prev) => ({
      ...prev,
      showWebcam: !prev.showWebcam
    }));
  };

  const handleSimulateGesture = (gesture: HandGesture) => {
    if (gesture === 'NONE') {
      setActiveHand({
        tracked: false,
        score: 0,
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        fingertips: Array(5).fill({ x: 0, y: 0, z: 0 }),
        gesture: 'NONE',
        rotation: { x: 0, y: 0, z: 0 },
        distance: 0.5,
        isRightHand: true
      });
    } else {
      setActiveHand({
        tracked: true,
        score: 1.0,
        position: { x: 0, y: 0, z: -0.2 },
        velocity: { x: 0, y: 0, z: 0 },
        fingertips: Array(5).fill(null).map((_, i) => ({
          x: Math.sin(i * 1.5) * 0.3,
          y: Math.cos(i * 1.5) * 0.3,
          z: -0.2
        })),
        gesture: gesture,
        rotation: { x: 0, y: 0, z: 0 },
        distance: 0.55,
        isRightHand: true
      });
    }
  };

  return (
    <main className="relative w-screen h-screen bg-[#020205] text-zinc-100 overflow-hidden select-none font-sans">
      
      {/* Dynamic Background Grid Lines for structural perspective */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.03),transparent_70%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.005)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.005)_1px,transparent_1px)] bg-[size:100px_100px] pointer-events-none" />

      {/* Unified 3D WebGL Canvas Layer */}
      <ParticleCanvas
        settings={settings}
        activeHand={activeHand}
        onFPSChange={setFps}
        onTemplateChanged={(nextT) => setSettings(prev => ({ ...prev, template: nextT }))}
        onThemeChanged={(nextTheme) => setSettings(prev => ({ ...prev, theme: nextTheme }))}
        onSettingsChanged={(nextS) => setSettings(nextS)}
      />

      {/* Cinematic Onboarding Welcome Overlay */}
      <AnimatePresence>
        {!isOnboarded && (
          <motion.div
            id="scifi-onboarding-modal"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-md transition-all"
          >
            <div className="max-w-2xl text-center space-y-12">
              
              {/* Spinning Galactic Logo */}
              <motion.div
                initial={{ rotate: 0, scale: 0.8 }}
                animate={{ rotate: 360, scale: 1 }}
                transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
                className="mx-auto w-24 h-24 rounded-full border-2 border-dashed border-cyan-500/20 flex items-center justify-center relative"
              >
                <div className="absolute inset-2 rounded-full border border-pink-500/10 animate-pulse" />
                <Sparkles className="text-cyan-400 rotate-12" size={32} />
              </motion.div>

              {/* Title display */}
              <div className="space-y-4">
                <motion.h1
                  initial={{ letterSpacing: '0.1em', opacity: 0 }}
                  animate={{ letterSpacing: '0.28em', opacity: 1 }}
                  transition={{ duration: 1.2 }}
                  className="text-3xl md:text-5xl font-black tracking-widest uppercase bg-gradient-to-r from-cyan-400 via-zinc-100 to-fuchsia-400 bg-clip-text text-transparent font-sans"
                >
                  Particle Universe
                </motion.h1>
                <p className="text-zinc-500 text-sm max-w-lg mx-auto font-sans leading-relaxed">
                  Welcome to an interactive digital art installation. Manipulate 100,000 GPU-accelerated molecular particles using your hands as a magical controller.
                </p>
              </div>

              {/* Launcher Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg mx-auto">
                
                {/* Visual Vision Mode Card */}
                <button
                  onClick={() => handleLaunchMode(true)}
                  className="group relative cursor-pointer text-left p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 hover:bg-zinc-900/70 hover:border-cyan-500/50 transition-all font-sans flex flex-col gap-4 shadow-xl"
                >
                  <div className="absolute top-4 right-4 text-[9px] font-mono text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-500/30">
                    RECOMMENDED
                  </div>
                  <div className="p-3 bg-cyan-500/10 group-hover:bg-cyan-500/20 text-cyan-400 rounded-xl w-fit transition-colors">
                    <Tv size={24} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-bold text-base text-zinc-100 group-hover:text-cyan-400 transition-colors">Hand-Vision Mode</h3>
                    <p className="text-xs text-zinc-500 leading-snug">
                      Activates your webcam to map knuckles, open palm gestures, fist punches, and swipes in real-time on your GPU.
                    </p>
                  </div>
                </button>

                {/* Classic Mouse Drag Card */}
                <button
                  onClick={() => handleLaunchMode(false)}
                  className="group relative cursor-pointer text-left p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 hover:bg-zinc-900/70 hover:border-fuchsia-500/50 transition-all font-sans flex flex-col gap-4 shadow-xl"
                >
                  <div className="p-3 bg-fuchsia-500/10 group-hover:bg-fuchsia-500/20 text-fuchsia-400 rounded-xl w-fit transition-colors">
                    <MousePointer size={24} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-bold text-base text-zinc-100 group-hover:text-fuchsia-400 transition-colors">Visual Pointer Mode</h3>
                    <p className="text-xs text-zinc-500 leading-snug">
                      Sculpt, expand, and drag fluid streams immediately using standard cursor clicking, dragging, and orbiting.
                    </p>
                  </div>
                </button>

              </div>

              {/* Developer local notice */}
              <div className="text-[10px] font-mono text-zinc-600 tracking-wider">
                STABLE 60+ FPS COAXIAL WEBGL SYSTEM • POWERED BY THREE.JS & MEDIAPIPE
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Main UI Interfaces */}
      {isOnboarded && (
        <>
          {/* Elegant Interactive Live Gesture Guide overlay (Left side) */}
          <InteractiveGuide activeHand={activeHand} onSimulateGesture={handleSimulateGesture} />

          {/* Glass Control Panel Sidebar */}
          <ControlPanel
            settings={settings}
            onChangeSettings={setSettings}
            activeHand={activeHand}
            fps={fps}
            cameraAvailable={cameraActive}
            onToggleCam={handleToggleWebcam}
          />

          {/* Floating High-Tech Mirrored Webcam Monitor (Bottom-Left) */}
          <div
            className={`absolute bottom-4 left-4 z-20 w-48 h-36 rounded-xl border border-zinc-800/80 bg-zinc-950/80 overflow-hidden shadow-2xl transition-all hover:scale-105 hover:border-cyan-500/40 border-glow-neon select-none ${
              settings.showWebcam ? 'opacity-100 flex flex-col' : 'opacity-0 scale-75 pointer-events-none overflow-hidden h-0 w-0'
            }`}
          >
            {/* Webcam video slot */}
            <div className="relative flex-1 bg-black">
              <video
                ref={videoRef}
                className="w-full h-full object-cover scale-x-[-1] brightness-90 contrast-125"
                playsInline
                muted
              />
              
              {/* Overlay skeletal joints rendering canvas */}
              <canvas
                ref={canvasRef}
                className={`absolute inset-0 w-full h-full object-cover pointer-events-none bg-transparent transition-opacity duration-300 ${
                  settings.showLandmarks ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* High-tech scanlines overlay */}
              <div className="scanlines absolute inset-0 mix-blend-overlay pointer-events-none" />

              {/* Interactive micro alignment markings */}
              <div className="absolute inset-2 border border-white/5 pointer-events-none">
                <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-zinc-400/40"></div>
                <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-zinc-400/40"></div>
                <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-zinc-400/40"></div>
                <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-zinc-400/40"></div>
              </div>

              {/* Status Indicator Bar */}
              <div className="absolute bottom-1 right-2 flex items-center gap-1.5">
                {activeHand.tracked ? (
                  <div className="text-[8px] font-mono text-cyan-400 uppercase tracking-widest bg-cyan-950/95 px-1.5 py-0.5 border border-cyan-500/30 rounded">
                    LOCK SECURED
                  </div>
                ) : (
                  <div className="text-[8px] font-mono text-zinc-500 uppercase tracking-widest bg-zinc-900/90 px-1.5 py-0.5 rounded">
                    NO TARGET
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Holographic Diagnostic System Boot Logs */}
          <AnimatePresence>
            {isInitializingCam && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="absolute top-4 left-4 z-20 max-w-sm p-3 font-mono rounded-lg backdrop-blur-md bg-zinc-950/65 border border-zinc-800/80 text-[10.5px] text-zinc-400 flex items-center gap-3 pr-4 pointer-events-none shadow-md"
              >
                <RotateCw size={14} className="text-cyan-400 animate-spin flex-shrink-0" />
                <div className="truncate leading-tight">
                  <span className="text-zinc-500 block uppercase font-bold text-[8.5px]">Core system kernel</span>
                  <span className="text-zinc-200 mt-0.5 block truncate">{statusLog}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mouse Mode Prompt (shown if camera is inactive/unselected) */}
          <AnimatePresence>
            {!settings.showWebcam && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 p-3 flex items-center gap-2.5 font-mono text-[10.5px] rounded-xl backdrop-blur-md bg-zinc-950/75 border border-zinc-900/90 text-zinc-400 pr-4 shadow-xl"
              >
                <div className="p-1 px-1.5 bg-fuchsia-500/10 text-fuchsia-400 rounded-md border border-fuchsia-500/20">
                  MOUSE POINTER ACTIVE
                </div>
                <span>
                  Drag, grab, and flick left/right over the center to sculpt particles.
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Info Guide Toggle (Top-Left area, below logs) */}
          <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
            {!isInitializingCam && (
              <button
                onClick={() => setShowHelperModal(true)}
                className="p-2.5 rounded-full border border-zinc-800/80 bg-zinc-950/50 backdrop-blur-md text-zinc-400 hover:text-white hover:border-zinc-500 transition-all cursor-pointer shadow-lg"
                title="Open Gesture Guide"
              >
                <HelpCircle size={18} />
              </button>
            )}
          </div>

          {/* Gesture Guide Modal Overlay */}
          <AnimatePresence>
            {showHelperModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-40 bg-zinc-950/75 backdrop-blur-md flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ scale: 0.95, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95, y: 15 }}
                  className="max-w-md w-full rounded-2xl bg-zinc-900 border border-zinc-800 p-6 space-y-6 shadow-2xl relative"
                >
                  <button
                    onClick={() => setShowHelperModal(false)}
                    className="absolute top-4 right-4 p-1.5 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg cursor-pointer transition-all"
                  >
                    <X size={16} />
                  </button>

                  <div className="space-y-1.5">
                    <h2 className="text-xl font-bold tracking-wide uppercase text-zinc-100 flex items-center gap-2">
                      <Sparkles className="text-cyan-400" size={18} /> Sculpting Instructions
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Learn the physical gestures to fully manipulate the 3D molecular universe.
                    </p>
                  </div>

                  <div className="space-y-3 font-mono text-xs">
                    <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 flex justify-between items-center">
                      <div>
                        <span className="text-zinc-300 block font-semibold text-xs font-sans">PINCH ATTRACTION</span>
                        <span className="text-[10px] text-zinc-500 block">Close thumb and index fingertips</span>
                      </div>
                      <span className="text-cyan-400 bg-cyan-950/50 px-2 py-1 rounded text-[10px]">Pushes particles to finger</span>
                    </div>

                    <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 flex justify-between items-center">
                      <div>
                        <span className="text-zinc-300 block font-semibold text-xs font-sans">OPEN PALM BLAST</span>
                        <span className="text-[10px] text-zinc-500 block">Extend all fingers wide</span>
                      </div>
                      <span className="text-cyan-400 bg-cyan-950/50 px-2 py-1 rounded text-[10px]">Expels particles outward</span>
                    </div>

                    <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 flex justify-between items-center">
                      <div>
                        <span className="text-zinc-300 block font-semibold text-xs font-sans">FIST DENSITY IMPLOSION</span>
                        <span className="text-[10px] text-zinc-500 block">Clench fingers into a solid fist</span>
                      </div>
                      <span className="text-cyan-400 bg-cyan-950/50 px-2 py-1 rounded text-[10px]">Compresses density to core</span>
                    </div>

                    <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 flex justify-between items-center">
                      <div>
                        <span className="text-zinc-300 block font-semibold text-xs font-sans">KINETIC DRAG & TRAILS</span>
                        <span className="text-[10px] text-zinc-500 block">Move hand quickly in any direction</span>
                      </div>
                      <span className="text-cyan-400 bg-cyan-950/50 px-2 py-1 rounded text-[10px]">Forces wind and waves</span>
                    </div>

                    <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 flex justify-between items-center">
                      <div>
                        <span className="text-zinc-300 block font-semibold text-xs font-sans">GESTURE SWIPING</span>
                        <span className="text-[10px] text-zinc-500 block">Flick hand left or right quickly</span>
                      </div>
                      <span className="text-cyan-400 bg-cyan-950/50 px-2 py-1 rounded text-[10px]">Cycles shape templates</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setShowHelperModal(false)}
                    className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl shadow-lg transition-all text-xs cursor-pointer"
                  >
                    RETURN TO DIGITAL ART
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      {/* Futuristic subtle glassmorphic branding watermark */}
      <div className="fixed bottom-4 right-4 z-50 select-none pointer-events-auto">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 1.0 }}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-zinc-800/80 bg-zinc-950/75 backdrop-blur-md shadow-2xl text-[10px] font-mono tracking-wider text-zinc-400 hover:text-zinc-200 hover:border-cyan-500/30 transition-all duration-400 select-none"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          <span>Created by <span className="text-zinc-100 font-bold bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent hover:brightness-110 transition-all">AkashProg</span></span>
        </motion.div>
      </div>

    </main>
  );
}
