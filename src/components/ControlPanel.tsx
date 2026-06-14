/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Heart, 
  Flame, 
  Sparkles, 
  Orbit, 
  Waves, 
  Compass, 
  Cpu, 
  Sliders, 
  Maximize2, 
  Minimize2, 
  Camera, 
  CameraOff, 
  Settings2, 
  Activity, 
  Info,
  ChevronRight,
  ChevronLeft,
  Globe,
  Flower,
  Sun,
  Cat,
  Bird,
  Trees,
  Infinity,
  Feather,
  Wind,
  Navigation,
  Eye,
  Anchor
} from 'lucide-react';
import { ColorTheme, HandData, ParticleTemplate, UniverseSettings } from '../types';

interface ControlPanelProps {
  settings: UniverseSettings;
  onChangeSettings: (settings: UniverseSettings) => void;
  activeHand: HandData;
  fps: number;
  cameraAvailable: boolean;
  onToggleCam: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  settings,
  onChangeSettings,
  activeHand,
  fps,
  cameraAvailable,
  onToggleCam,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'shaping' | 'tuning'>('shaping');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'flowers' | 'animals' | 'birds' | 'cosmic'>('all');

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.warn('Error enabling fullscreen:', err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const updateSetting = <K extends keyof UniverseSettings>(key: K, value: UniverseSettings[K]) => {
    onChangeSettings({
      ...settings,
      [key]: value
    });
  };

  // Maps templates to nice icons, labels, and category groups
  const templateConfig = [
    // Celestial / Cosmic & Geometric Core
    { type: ParticleTemplate.SPHERE, label: 'Sphere Globe', icon: Globe, desc: 'Pristine, clean 3D uniform sphere shell', category: 'cosmic' },
    { type: ParticleTemplate.GALAXY, label: 'Galaxy Spiral', icon: Orbit, desc: 'Double logarithmic stellar disc', category: 'cosmic' },
    { type: ParticleTemplate.SATURN, label: 'Saturn Rings', icon: Orbit, desc: 'Spheroid core with animated dust sheets', category: 'cosmic' },
    { type: ParticleTemplate.HEART, label: 'Heart Spark', icon: Heart, desc: 'Volumetric parametric 3D envelope', category: 'cosmic' },
    { type: ParticleTemplate.FIREWORKS, label: 'Fireworks Blast', icon: Sparkles, desc: 'Multi-shell radiating shockwaves', category: 'cosmic' },
    { type: ParticleTemplate.WAVE, label: 'Energy Wave', icon: Waves, desc: 'Coaxial undulating ripple grids', category: 'cosmic' },
    { type: ParticleTemplate.FIRE, label: 'Inferno Fire', icon: Flame, desc: 'Rising thermodynamic heat plumes', category: 'cosmic' },
    { type: ParticleTemplate.NEBULA, label: 'Cosmic Nebula', icon: Sparkles, desc: 'Deep-space volumetric gas filaments', category: 'cosmic' },
    { type: ParticleTemplate.STAR, label: 'Constellation', icon: Compass, desc: 'Geometric linked grid charts', category: 'cosmic' },
    { type: ParticleTemplate.TORUS_KNOT, label: 'Torus Knot', icon: Infinity, desc: 'Intricate mathematical looping curves', category: 'cosmic' },
    { type: ParticleTemplate.YIN_YANG, label: 'Yin Yang', icon: Globe, desc: 'Thick rotating dual balance tablet', category: 'cosmic' },

    // Botanical / Flowers
    { type: ParticleTemplate.FLOWER, label: 'Lotus Bloom', icon: Sparkles, desc: 'Phyllotaxis spiral flower petals', category: 'flowers' },
    { type: ParticleTemplate.ROSE, label: 'Blooming Rose', icon: Flower, desc: 'Layered tight central bud blossom', category: 'flowers' },
    { type: ParticleTemplate.SUNFLOWER, label: 'Sunflower', icon: Sun, desc: 'Fermat spiral disk with flared petals', category: 'flowers' },
    { type: ParticleTemplate.TULIP, label: 'Teardrop Tulip', icon: Flower, desc: 'Sleek vertical goblet flower crown', category: 'flowers' },

    // Fauna / Land & Sea Creatures
    { type: ParticleTemplate.BUTTERFLY, label: 'Butterfly', icon: Sparkles, desc: 'Wavelength flapping algebraic wings', category: 'animals' },
    { type: ParticleTemplate.LION, label: 'Majestic Lion', icon: Cat, desc: 'Detailed head face with large fluffy mane', category: 'animals' },
    { type: ParticleTemplate.TIGER, label: 'Wild Tiger', icon: Flame, desc: 'Feline face with high-frequency stripes', category: 'animals' },
    { type: ParticleTemplate.ELEPHANT, label: 'Elephant Seal', icon: Orbit, desc: 'Big lateral ears and a Curling trunk', category: 'animals' },
    { type: ParticleTemplate.HORSE, label: 'Wild Horse', icon: Compass, desc: 'Arched neck profile with wind-blown mane', category: 'animals' },
    { type: ParticleTemplate.DOLPHIN, label: 'Dolphin Leap', icon: Waves, desc: 'Streamlined arching body with side fins', category: 'animals' },
    { type: ParticleTemplate.CAT, label: 'Sitting Kitten', icon: Cat, desc: 'Sitting cat silhouette with curled tail', category: 'animals' },

    // Avian / Birds
    { type: ParticleTemplate.EAGLE, label: 'Soaring Eagle', icon: Navigation, desc: 'Predator wingspan with down-hooked beak', category: 'birds' },
    { type: ParticleTemplate.OWL, label: 'Wise Owl', icon: Eye, desc: 'Fat stout body with concentric facial discs', category: 'birds' },
    { type: ParticleTemplate.PARROT, label: 'Crested Parrot', icon: Feather, desc: 'Thick curved beak with long trailing tail', category: 'birds' },
    { type: ParticleTemplate.SWAN, label: 'Mute Swan', icon: Anchor, desc: 'Floating body with a graceful S-curved neck', category: 'birds' },
    { type: ParticleTemplate.HUMMINGBIRD, label: 'Hummingbird', icon: Wind, desc: 'Thin high-speed wings and needle beak', category: 'birds' },

    // Trees & Nature
    { type: ParticleTemplate.TREE, label: 'Tree of Life', icon: Trees, desc: 'Thick trunk with massive floating foliage', category: 'cosmic' },
  ];

  const themeConfig = [
    { type: ColorTheme.NEON_DUSK, label: 'Neon Dusk', colors: 'from-violet-500 to-fuchsia-500' },
    { type: ColorTheme.COSMIC_OCEAN, label: 'Cosmic Ocean', colors: 'from-cyan-400 to-blue-500' },
    { type: ColorTheme.SUPERNOVA, label: 'Supernova', colors: 'from-amber-400 to-rose-600' },
    { type: ColorTheme.HOLOGRAPHIC, label: 'Holographic', colors: 'from-teal-300 via-pink-300 to-indigo-300' },
    { type: ColorTheme.RAINBOW, label: 'Spectral', colors: 'bg-gradient-to-r from-red-500 via-green-500 to-blue-500' },
  ];

  return (
    <div id="futuristic-control-panel-root" className="absolute top-0 right-0 z-20 h-full p-4 flex items-center transition-transform duration-300 pointer-events-none">
      
      {/* Mini toggle handle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="pointer-events-auto flex items-center justify-center w-8 h-12 bg-black/60 backdrop-blur-md border border-zinc-800/80 hover:border-zinc-500/80 text-zinc-400 hover:text-white rounded-l-xl transition-all"
        title={isOpen ? 'Collapse Panel' : 'Expand Panel'}
      >
        {isOpen ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>

      {/* Main glass card container */}
      <div
        className={`pointer-events-auto h-full max-h-[92vh] w-96 font-sans backdrop-blur-md bg-zinc-950/65 border border-zinc-800/80 rounded-r-2xl overflow-y-auto custom-scrollbar shadow-2xl transition-all duration-300 flex flex-col ${
          isOpen ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 w-0 p-0 overflow-hidden'
        }`}
      >
        
        {/* Navigation & Utilities */}
        <div className="p-4 border-b border-zinc-800/80 flex items-center justify-between bg-zinc-900/30">
          <div className="flex items-center gap-2">
            <Cpu className="text-cyan-400 animate-pulse" size={20} />
            <h1 className="text-sm font-semibold tracking-wider uppercase text-zinc-100">
              Particle Universe
            </h1>
          </div>
          
          <div className="flex items-center gap-1.5">
            {/* Camera Switcher */}
            <button
              onClick={onToggleCam}
              className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                settings.showWebcam 
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20' 
                  : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
              }`}
              title={settings.showWebcam ? 'Deactivate Web Tracking' : 'Activate Web Tracking'}
            >
              {settings.showWebcam ? <Camera size={15} /> : <CameraOff size={15} />}
            </button>

            {/* Fullscreen Button */}
            <button
              onClick={handleFullscreen}
              className="p-1.5 rounded-lg border border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-all cursor-pointer"
              title="Toggle Fullscreen"
            >
              <Maximize2 size={15} />
            </button>
          </div>
        </div>

        {/* Real-time Diagnostic HUD */}
        <div className="px-4 py-3 bg-zinc-950/80 border-b border-zinc-800/80 space-y-2">
          <div className="flex justify-between items-center text-[10px] font-mono tracking-wider uppercase text-zinc-400">
            <span className="flex items-center gap-1">
              <Activity size={10} className="text-zinc-400 animate-pulse" /> Live Telemetry
            </span>
            <span className="text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded-md">
              {fps} FPS
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Real-time Tracking Status indicators */}
            <div className="bg-zinc-900/40 p-2.5 rounded-lg border border-zinc-900 space-y-1 col-span-2 flex items-center justify-between">
              <div>
                <span className="text-[9px] font-mono text-zinc-500 uppercase block leading-none">Tracking Status</span>
                <span className="text-[13px] font-bold font-mono tracking-wide mt-1 block">
                  {activeHand.tracked ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <span>🟢</span> Hand Detected
                    </span>
                  ) : (
                    <span className="text-rose-500 flex items-center gap-1">
                      <span>🔴</span> No Hand Detected
                    </span>
                  )}
                </span>
              </div>
              
              <div className="text-right">
                <span className="text-[9px] font-mono text-zinc-500 uppercase block leading-none font-sans">Current Gesture</span>
                <span className="text-[11px] font-bold font-mono tracking-wide mt-1 block px-2 py-0.5 rounded bg-zinc-950/85 border border-zinc-905 text-amber-400 uppercase">
                  {activeHand.tracked ? activeHand.gesture : 'NONE'}
                </span>
              </div>
            </div>
          </div>

          {activeHand.tracked && (
            <div className="grid grid-cols-3 gap-2 py-1 text-[9px] font-mono text-zinc-400 border-t border-zinc-900/50 mt-1">
              <div>
                <span className="text-zinc-600 truncate">DIST:</span>{' '}
                <span className="text-zinc-300">{(activeHand.distance * 100).toFixed(0)}%</span>
              </div>
              <div className="truncate">
                <span className="text-zinc-600 truncate">ROLL:</span>{' '}
                <span className="text-zinc-300">{((activeHand.rotation.z * 180) / Math.PI).toFixed(0)}°</span>
              </div>
              <div className="truncate">
                <span className="text-zinc-600 truncate">PITCH:</span>{' '}
                <span className="text-zinc-300">{((activeHand.rotation.x * 180) / Math.PI).toFixed(0)}°</span>
              </div>
            </div>
          )}
        </div>

        {/* Tab Selection */}
        <div className="grid grid-cols-2 border-b border-zinc-800">
          <button
            onClick={() => setActiveTab('shaping')}
            className={`py-2 px-4 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'shaping'
                ? 'border-cyan-400 text-cyan-400 bg-cyan-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Settings2 size={13} />
            3D Shapes
          </button>
          
          <button
            onClick={() => setActiveTab('tuning')}
            className={`py-2 px-4 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'tuning'
                ? 'border-cyan-400 text-cyan-400 bg-cyan-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Sliders size={13} />
            Quantum Tuning
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          
          {activeTab === 'shaping' && (
            <div className="space-y-5">
              {/* Theme selection */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Select Nebula Theme
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {themeConfig.map((th) => (
                    <button
                      key={th.type}
                      onClick={() => updateSetting('theme', th.type)}
                      className={`relative overflow-hidden py-1.5 px-2 rounded-lg border text-left flex flex-col gap-1 transition-all hover:scale-[1.02] cursor-pointer ${
                        settings.theme === th.type
                          ? 'border-cyan-400 bg-cyan-500/10 shadow-lg shadow-cyan-950/20'
                          : 'border-zinc-800/80 bg-zinc-900/30 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100'
                      }`}
                    >
                      <span className="text-[10px] font-medium tracking-wide leading-none">{th.label}</span>
                      <div className={`w-full h-1 rounded-sm bg-gradient-to-r ${th.colors}`}></div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Template grid */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                    Interactable shapes
                  </label>
                  <span className="text-[9px] font-mono text-zinc-500">(swipe to morph)</span>
                </div>

                {/* Category select tabs */}
                <div className="flex flex-wrap gap-1 pb-1">
                  {(['all', 'flowers', 'animals', 'birds', 'cosmic'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-2 py-0.5 text-[9px] font-bold tracking-wider rounded-md uppercase transition-all cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 shadow-sm'
                          : 'bg-zinc-900/40 text-zinc-500 border border-transparent hover:text-zinc-300 hover:bg-zinc-900/80'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                
                <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1 scroll-container">
                  {templateConfig
                    .filter((item) => selectedCategory === 'all' || item.category === selectedCategory)
                    .map((item) => {
                      const IconComp = item.icon;
                      const isActive = settings.template === item.type;
                      return (
                        <button
                          key={item.type}
                          onClick={() => updateSetting('template', item.type)}
                          className={`py-2 px-3 rounded-xl border text-left flex items-start gap-2.5 transition-all text-xs cursor-pointer ${
                            isActive
                              ? 'border-cyan-400 bg-cyan-500/10 text-white shadow-md'
                              : 'border-transparent bg-zinc-900/35 hover:bg-zinc-900/60 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <div className={`p-1.5 rounded-lg ${isActive ? 'bg-cyan-500/20 text-cyan-300' : 'bg-zinc-950 text-zinc-400'}`}>
                            <IconComp size={14} />
                          </div>
                          <div className="truncate">
                            <div className="font-semibold tracking-wide truncate">{item.label}</div>
                            <div className="text-[9px] text-zinc-500 truncate mt-0.5">{item.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tuning' && (
            <div className="space-y-4">
              
              {/* Density control */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Particle Density</span>
                  <span className="text-zinc-100 font-mono">{(settings.particleCount).toLocaleString()} Points</span>
                </div>
                <input
                  type="range"
                  min="10000"
                  max="100000"
                  step="5000"
                  value={settings.particleCount}
                  onChange={(e) => updateSetting('particleCount', parseInt(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-zinc-800 rounded-lg cursor-pointer transition-all"
                />
              </div>

              {/* Point scale Size */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Point Bloom Scale</span>
                  <span className="text-zinc-100 font-mono">{(settings.pointSize).toFixed(1)} px</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="2.5"
                  step="0.1"
                  value={settings.pointSize}
                  onChange={(e) => updateSetting('pointSize', parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-zinc-800 rounded-lg cursor-pointer transition-all"
                />
              </div>

              {/* Glow brightness */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Quantum Glow Intense</span>
                  <span className="text-zinc-100 font-mono">{(settings.glowIntensity).toFixed(2)} lx</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="3.0"
                  step="0.05"
                  value={settings.glowIntensity}
                  onChange={(e) => updateSetting('glowIntensity', parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-zinc-800 rounded-lg cursor-pointer transition-all"
                />
              </div>

              {/* Attraction index */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Brush Attraction Force</span>
                  <span className="text-zinc-100 font-mono">{(settings.interactionForce).toFixed(2)} G</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="3.0"
                  step="0.1"
                  value={settings.interactionForce}
                  onChange={(e) => updateSetting('interactionForce', parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-zinc-800 rounded-lg cursor-pointer transition-all"
                />
              </div>

              {/* Cosmic Wind */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Winding Fluid Turbulence</span>
                  <span className="text-zinc-100 font-mono">{(settings.fluidTurbulence).toFixed(2)} m/s</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="4.0"
                  step="0.1"
                  value={settings.fluidTurbulence}
                  onChange={(e) => updateSetting('fluidTurbulence', parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-zinc-800 rounded-lg cursor-pointer transition-all"
                />
              </div>

              {/* Spectrum speed if rainbow */}
              {settings.theme === ColorTheme.RAINBOW && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">Spectrum Cycle Speed</span>
                    <span className="text-zinc-100 font-mono">{(settings.rainbowSpeed).toFixed(1)} Hz</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="3.0"
                    step="0.1"
                    value={settings.rainbowSpeed}
                    onChange={(e) => updateSetting('rainbowSpeed', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 h-1 bg-zinc-800 rounded-lg cursor-pointer transition-all"
                  />
                </div>
              )}

              {/* Toggle Orbit */}
              <div className="pt-2 border-t border-zinc-900 flex justify-between items-center">
                <div>
                  <span className="text-xs font-semibold text-zinc-300 block">Atmospheric Auto-Orbit</span>
                  <span className="text-[10px] text-zinc-500 block">Slowly rotates camera in static mode</span>
                </div>
                <button
                  onClick={() => updateSetting('cameraAutoOrbit', !settings.cameraAutoOrbit)}
                  className={`w-11 h-6 rounded-full p-1 transition-all cursor-pointer ${
                    settings.cameraAutoOrbit ? 'bg-cyan-500/80' : 'bg-zinc-800'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-all transform ${
                    settings.cameraAutoOrbit ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              {/* Toggle Hand Landmark Visualizer */}
              <div className="pt-2 border-t border-zinc-900 flex justify-between items-center">
                <div>
                  <span className="text-xs font-semibold text-zinc-300 block">Show Skeleton Joints</span>
                  <span className="text-[10px] text-zinc-500 block">Overlay tracked key points on webcam</span>
                </div>
                <button
                  onClick={() => updateSetting('showLandmarks', !settings.showLandmarks)}
                  className={`w-11 h-6 rounded-full p-1 transition-all cursor-pointer ${
                    settings.showLandmarks ? 'bg-cyan-500/80' : 'bg-zinc-800'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-all transform ${
                    settings.showLandmarks ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>

            </div>
          )}

        </div>

        {/* Instructions Guide */}
        <div id="gesture-tips" className="p-4 bg-zinc-950 border-t border-zinc-800/80 text-[10px] space-y-1.5 text-zinc-500 leading-snug">
          <div className="flex items-center gap-1.5 font-semibold text-zinc-400 uppercase tracking-wide">
            <Info size={11} /> Guide instructions
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10.5px]">
            <div><strong className="text-zinc-400">PINCH:</strong> Attract clusters</div>
            <div><strong className="text-zinc-400">OPEN PALM:</strong> Blast expansions</div>
            <div><strong className="text-zinc-400">HAND CLOSED:</strong> Reassemble shape</div>
            <div><strong className="text-zinc-400">SWIPE LEFT:</strong> Next structure</div>
            <div><strong className="text-zinc-400">MOUSE DRAG:</strong> Attract & drag</div>
            <div><strong className="text-zinc-400">SWIPE RIGHT:</strong> Prev structure</div>
          </div>
        </div>

      </div>
    </div>
  );
};
export default ControlPanel;
