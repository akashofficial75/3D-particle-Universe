/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum ParticleTemplate {
  SPHERE = 'SPHERE',
  HEART = 'HEART',
  FLOWER = 'FLOWER',
  ROSE = 'ROSE',
  SUNFLOWER = 'SUNFLOWER',
  TULIP = 'TULIP',
  LION = 'LION',
  TIGER = 'TIGER',
  ELEPHANT = 'ELEPHANT',
  HORSE = 'HORSE',
  BUTTERFLY = 'BUTTERFLY',
  DOLPHIN = 'DOLPHIN',
  CAT = 'CAT',
  EAGLE = 'EAGLE',
  OWL = 'OWL',
  PARROT = 'PARROT',
  SWAN = 'SWAN',
  HUMMINGBIRD = 'HUMMINGBIRD',
  TREE = 'TREE',
  STAR = 'STAR',
  SATURN = 'SATURN',
  FIREWORKS = 'FIREWORKS',
  GALAXY = 'GALAXY',
  WAVE = 'WAVE',
  FIRE = 'FIRE',
  NEBULA = 'NEBULA',
  TORUS_KNOT = 'TORUS_KNOT',
  YIN_YANG = 'YIN_YANG'
}

export enum ColorTheme {
  NEON_DUSK = 'NEON_DUSK',       // Purple, Pink, Violet
  COSMIC_OCEAN = 'COSMIC_OCEAN', // Cyan, Electric Blue, Teal
  SUPERNOVA = 'SUPERNOVA',       // Amber, Fire Gold, Crimson
  RAINBOW = 'RAINBOW',           // Dynamic spectral sweep
  HOLOGRAPHIC = 'HOLOGRAPHIC'     // Pale Mint, Silver Ice, Pale Rose
}

export type HandGesture =
  | 'NONE'
  | 'PINCH'
  | 'OPEN_PALM'
  | 'FIST'
  | 'HAND_CLOSED'
  | 'SWIPE_LEFT'
  | 'SWIPE_RIGHT'
  | 'PEACE'
  | 'THUMBS_UP'
  | 'THUMBS_DOWN'
  | 'ROCK'
  | 'ONE_FINGER'
  | 'FIVE_SPREAD'
  | 'THREE_FINGERS'
  | 'TWO_HANDS_OPEN'
  | 'HAND_CLAP'
  | 'BOTH_RAISED';

export interface HandData {
  tracked: boolean;
  score: number;
  // 3D position in normalized space, smoothed
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  // Tip positions for index, thumb, middle, ring, pinky
  fingertips: { x: number; y: number; z: number }[];
  gesture: HandGesture;
  rotation: { x: number; y: number; z: number }; // Pitch, Yaw, Roll
  distance: number; // Distance from camera estimate (1.0 close, 0.0 far)
  isRightHand: boolean;
  // Second hand optional support for dual hands
  hasSecondHand?: boolean;
  secondPosition?: { x: number; y: number; z: number };
  secondGesture?: HandGesture;
  secondFingertips?: { x: number; y: number; z: number }[];
}

export interface UniverseSettings {
  template: ParticleTemplate;
  theme: ColorTheme;
  particleCount: number;
  pointSize: number;
  glowIntensity: number;
  fluidTurbulence: number;
  interactionForce: number;
  rainbowSpeed: number;
  showFPS: boolean;
  showWebcam: boolean;
  showLandmarks: boolean;
  cameraAutoOrbit: boolean;
  soundEnabled: boolean;
}
