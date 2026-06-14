/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ParticleTemplate } from '../types';

// Helper to generate a random point on a sphere of radius r
function randomOnSphere(r: number): { x: number; y: number; z: number } {
  const u = Math.random();
  const v = Math.random();
  const theta = u * 2.0 * Math.PI;
  const phi = Math.acos(2.0 * v - 1.0);
  return {
    x: r * Math.sin(phi) * Math.cos(theta),
    y: r * Math.sin(phi) * Math.sin(theta),
    z: r * Math.cos(phi),
  };
}

// Helper for box-muller transform (Gaussian distribution)
function randomGaussian(mean: number = 0, stdDev: number = 1): number {
  const u1 = 1.0 - Math.random(); // Prevent 0
  const u2 = 1.0 - Math.random();
  const randStdNormal = Math.sqrt(-2.0 * Math.log(u1)) * Math.sin(2.0 * Math.PI * u2);
  return mean + stdDev * randStdNormal;
}

export function generateHeartShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Generate parametric 3D volumetric heart
    const theta = Math.random() * Math.PI * 2.0;
    // phi from 0 to Pi
    const phi = Math.random() * Math.PI;

    // Classic 3D heart parametric equation
    // Formulated by stacking horizontal heart sections
    const t = Math.random() * Math.PI * 2.0;
    
    // Base parametric formula
    const x = 1.6 * Math.pow(Math.sin(t), 3);
    const y = 1.3 * Math.cos(t) - 0.5 * Math.cos(2 * t) - 0.2 * Math.cos(3 * t) - 0.1 * Math.cos(4 * t);
    
    // Convert to a solid volume with varying depth and scale
    const depthScale = Math.random();
    const finalX = x * depthScale * 2.2;
    const finalY = y * depthScale * 2.2 + 0.8; // Centering push
    const finalZ = (Math.random() - 0.5) * 1.5 * Math.sin(t) * depthScale * 2.0;

    const baseIndex = i * 3;
    positions[baseIndex] = finalX;
    positions[baseIndex + 1] = finalY;
    positions[baseIndex + 2] = finalZ;
  }
  return positions;
}

export function generateFlowerShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Phyllotaxis concentric flower petals
    const phi = i * 137.5 * (Math.PI / 180); // Golden angle
    // Distribute r non-linearly to fill space nicely
    const normalizedIndex = i / count;
    const r = Math.sqrt(normalizedIndex) * 4.5;
    
    // Interactive visual petalling
    const petalCount = 8;
    const petalWaviness = Math.sin(phi * petalCount) * 0.4 * (r / 4.5);
    
    const finalR = r + petalWaviness;
    const x = finalR * Math.cos(phi);
    const y = finalR * Math.sin(phi);
    
    // Add 3D bowl shape dome and ripple layers
    const z = -Math.pow(r / 4.5, 2.0) * 1.5 + Math.cos(r * 4.0) * 0.4 + (Math.random() - 0.5) * 0.2;

    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z + 1.0; // lift it
  }
  return positions;
}

export function generateSaturnShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const planetParticles = Math.floor(count * 0.4); // 40% planet core
  const ringParticles = count - planetParticles; // 60% rings

  // 1. Planet sphere
  for (let i = 0; i < planetParticles; i++) {
    // Semi-solid sphere with a bit of squishing at the poles
    const pt = randomOnSphere(2.0 * Math.pow(Math.random(), 0.5));
    const baseIndex = i * 3;
    positions[baseIndex] = pt.x;
    positions[baseIndex + 1] = pt.y * 0.85; // Oblate spheroid
    positions[baseIndex + 2] = pt.z;
  }

  // 2. Rings
  for (let i = 0; i < ringParticles; i++) {
    const theta = Math.random() * Math.PI * 2.0;
    // R ranging from inner to outer boundary
    const r = 2.8 + Math.random() * 2.4;
    
    // Thickness is thin
    const z = randomGaussian(0, 0.08);
    
    const planetPtX = r * Math.cos(theta);
    const planetPtY = r * Math.sin(theta);
    
    // Tilt the rings in space by roughly 25 degrees (around x axis)
    const tilt = 25 * (Math.PI / 180);
    const finalX = planetPtX;
    const finalY = planetPtY * Math.cos(tilt) - z * Math.sin(tilt);
    const finalZ = planetPtY * Math.sin(tilt) + z * Math.cos(tilt);

    const baseIndex = (planetParticles + i) * 3;
    positions[baseIndex] = finalX;
    positions[baseIndex + 1] = finalY;
    positions[baseIndex + 2] = finalZ;
  }
  return positions;
}

export function generateFireworksShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  // Multi-shell bursting star design
  const shellCount = 6;
  const particlesPerShell = Math.floor(count / shellCount);

  for (let s = 0; s < shellCount; s++) {
    const minLine = s * particlesPerShell;
    const maxLine = s === shellCount - 1 ? count : (s + 1) * particlesPerShell;
    
    // Each shell has a discrete radius, noise profile, and expansion count
    const shellRadius = (s + 1) * 0.8;
    const shellCountLimit = maxLine - minLine;

    // We can arrange them in rays/burst spikes
    const rayCount = 12 + s * 8;
    
    for (let i = minLine; i < maxLine; i++) {
      const rayIndex = i % rayCount;
      const t = (i / shellCountLimit); // progress along ray
      
      // Compute core ray direction
      const angle = (rayIndex / rayCount) * Math.PI * 2.0;
      const elevation = ((i % 17) / 17) * Math.PI - Math.PI / 2;
      
      const dirX = Math.cos(elevation) * Math.cos(angle);
      const dirY = Math.cos(elevation) * Math.sin(angle);
      const dirZ = Math.sin(elevation);

      // Trailing offset along the beam
      const speed = 0.5 + Math.random() * 0.5;
      const rayProgress = speed * shellRadius;
      
      // Sparkle drift noise
      const noise = 0.15;
      const finalX = dirX * rayProgress + (Math.random() - 0.5) * noise;
      const finalY = dirY * rayProgress + (Math.random() - 0.5) * noise;
      const finalZ = dirZ * rayProgress + (Math.random() - 0.5) * noise;

      const baseIndex = i * 3;
      positions[baseIndex] = finalX;
      positions[baseIndex + 1] = finalY;
      positions[baseIndex + 2] = finalZ;
    }
  }
  return positions;
}

export function generateGalaxyShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const coreParticles = Math.floor(count * 0.15); // Core bulge
  const armParticles = count - coreParticles;

  // 1. Core ellipsoidal bulge
  for (let i = 0; i < coreParticles; i++) {
    const pt = randomOnSphere(Math.pow(Math.random(), 1.5) * 1.5);
    const baseIndex = i * 3;
    positions[baseIndex] = pt.x;
    positions[baseIndex + 1] = pt.y * 0.8;
    positions[baseIndex + 2] = pt.z;
  }

  // 2. Double-arm logarithmic spiral
  const armsCount = 2;
  const tightness = 0.25; // Logarithmic tightness factor b
  
  for (let i = 0; i < armParticles; i++) {
    // Distribute along arms
    const arm = i % armsCount;
    const baseAngle = arm * (Math.PI * 2.0 / armsCount);
    
    // Choose coordinate radius (center is 0.8, extending to 5.0)
    const t = Math.random();
    const r = 0.8 + t * 4.2;
    
    // Angle = baseAngle + spiral_twist_angle
    const theta = baseAngle + Math.log(r / 0.8) / tightness;
    
    // Radial dispersion (arms get wider at outer limits)
    const dispersion = 0.08 * r + 0.1;
    const randAngle = Math.random() * Math.PI * 2.0;
    const randR = Math.pow(Math.random(), 1.5) * dispersion;
    
    const armX = r * Math.cos(theta) + randR * Math.cos(randAngle);
    const armY = r * Math.sin(theta) + randR * Math.sin(randAngle);
    
    // Disk thickness decreases at outer bounds
    const thickness = randomGaussian(0, 0.3 * Math.exp(-r / 3));

    const baseIndex = (coreParticles + i) * 3;
    positions[baseIndex] = armX;
    positions[baseIndex + 1] = thickness;
    positions[baseIndex + 2] = armY; // Y is up in ThreeJS, let's rotate slightly
  }
  return positions;
}

export function generateButterflyShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Parametric butterfly wing structures
    const t = Math.random() * Math.PI * 2.0;
    const u = Math.random() * Math.PI - Math.PI / 2.0;

    // Classic algebraic formulation
    const r = Math.exp(Math.sin(t)) - 2.0 * Math.cos(4.0 * t) + Math.pow(Math.sin((2.0 * t - Math.PI) / 24.0), 5.0);
    
    // Scale down to nice size
    const scale = r * 1.1;
    let x = scale * Math.sin(t);
    let y = scale * Math.cos(t);
    
    // Create volumetric 3D wings
    // Flapping curve
    const wingSide = Math.sign(x);
    let z = Math.abs(x) * 0.4 * Math.sin(t * 3.0) + (Math.random() - 0.5) * 0.2;
    
    // Pull the wings forward/back
    z += Math.cos(y) * 0.5 * wingSide;

    // Add randomized spread to fill out a beautiful solid wing texture
    const spread = 0.15;
    x += randomGaussian(0, spread);
    y += randomGaussian(0, spread);
    z += randomGaussian(0, spread);

    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y + 0.5; // push up
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateStarShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  
  // Create 6 major constellation hub positions (glowing stars)
  const stars = [
    { x: -3.0, y: 2.5, z: -1.0 },
    { x: -1.5, y: -2.0, z: 2.0 },
    { x: 2.0, y: 3.0, z: 1.5 },
    { x: 3.5, y: -1.0, z: -2.0 },
    { x: 0.0, y: 1.0, z: 3.0 },
    { x: -2.0, y: -0.5, z: -3.0 },
    { x: 1.0, y: -3.0, z: -1.0 },
    { x: 3.0, y: 1.5, z: -2.5 }
  ];

  // Define lines connecting nodes to build geometric star charts
  const lines = [
    [0, 4], [4, 2], [2, 7], [7, 3], [3, 6], [6, 1], [1, 5], [5, 0], // Outer ring
    [4, 1], [0, 2], [5, 3], [6, 7] // Cross ties
  ];

  const particlesPerLine = Math.floor((count * 0.7) / lines.length);
  const remainingParticles = count - (particlesPerLine * lines.length);

  // 1. Generate line connector particles
  let pIdx = 0;
  for (let l = 0; l < lines.length; l++) {
    const start = stars[lines[l][0]];
    const end = stars[lines[l][1]];

    for (let p = 0; p < particlesPerLine; p++) {
      const t = Math.random();
      // Linear interpolation between the two star endpoints
      const x = start.x * (1 - t) + end.x * t;
      const y = start.y * (1 - t) + end.y * t;
      const z = start.z * (1 - t) + end.z * t;

      // Slight geometric star noise
      const noise = 0.08;
      const baseIndex = pIdx * 3;
      positions[baseIndex] = x + (Math.random() - 0.5) * noise;
      positions[baseIndex + 1] = y + (Math.random() - 0.5) * noise;
      positions[baseIndex + 2] = z + (Math.random() - 0.5) * noise;
      pIdx++;
    }
  }

  // 2. Generate remaining particles hovering around star nodes (ambient clusters)
  for (let i = 0; i < remainingParticles; i++) {
    const hub = stars[i % stars.length];
    
    // Core distribution: dense at center
    const r = Math.pow(Math.random(), 3.0) * 1.5;
    const pt = randomOnSphere(r);
    
    const baseIndex = (pIdx + i) * 3;
    positions[baseIndex] = hub.x + pt.x;
    positions[baseIndex + 1] = hub.y + pt.y;
    positions[baseIndex + 2] = hub.z + pt.z;
  }

  return positions;
}

export function generateWaveShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  
  // Arrange in a regular planar grid or randomized disk
  for (let i = 0; i < count; i++) {
    // Generate inside circle of radius 4.8
    const angle = Math.random() * Math.PI * 2.0;
    const r = Math.pow(Math.random(), 0.6) * 4.8;
    
    const x = r * Math.cos(angle);
    const z = r * Math.sin(angle);
    
    // Calculate concentric ripple height
    // z height wave = sin(r * 2.0)
    const y = Math.sin(r * 2.5) * 1.0 + Math.cos(x * 1.5) * 0.4 + (Math.random() - 0.5) * 0.15;

    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateFireShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Rising flame
    // Flame height from -2.0 to +4.0
    const h = -2.0 + Math.random() * 6.0;
    
    // Height ratio (0 at bottom, 1 at top)
    const ratio = (h - (-2.0)) / 6.0;
    
    // Width narrows at the top (combining flame draft profile)
    const maxRadius = 2.0 * Math.sqrt(1.0 - ratio * 0.95);
    const r = Math.pow(Math.random(), 1.2) * maxRadius;
    const angle = Math.random() * Math.PI * 2.0;
    
    // Flame upward spiral curl noise
    const curlX = Math.sin(h * 2.0) * 0.3 * ratio;
    const curlZ = Math.cos(h * 2.0) * 0.3 * ratio;

    const x = r * Math.cos(angle) + curlX;
    const z = r * Math.sin(angle) + curlZ;
    const y = h + (Math.random() - 0.5) * 0.2;

    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateNebulaShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Clustered cosmic nebula made of 3 intersecting noise clouds
    const cloudIndex = i % 3;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    let radius = 2.0;

    if (cloudIndex === 0) {
      cx = -1.5; cy = 1.0; cz = -0.5;
    } else if (cloudIndex === 1) {
      cx = 1.8; cy = -0.8; cz = 0.5; radius = 2.5;
    } else {
      cx = 0.2; cy = 0.2; cz = -1.5; radius = 1.8;
    }

    // Gaussian distribution to create fluffy, gaseous volumetric structures
    const pt = randomOnSphere(Math.abs(randomGaussian(0, radius / 2.0)));
    
    const x = cx + pt.x;
    const y = cy + pt.y;
    const z = cz + pt.z;

    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateSphereShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Generate a hollow sphere shell with slight thickness for physical/textural depth
    const r = 3.1 + Math.random() * 0.4;
    const pt = randomOnSphere(r);
    const baseIndex = i * 3;
    positions[baseIndex] = pt.x;
    positions[baseIndex + 1] = pt.y;
    positions[baseIndex + 2] = pt.z;
  }
  return positions;
}

export function generateRoseShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2.0;
    const layer = Math.random();
    const r = Math.pow(layer, 0.7) * 3.4 + 0.35;
    const petalCount = 6 + Math.floor(layer * 3) * 2;
    const wave = Math.sin(t * petalCount) * 0.45 * layer;
    const finalR = r + wave;
    
    const x = finalR * Math.cos(t);
    const y = finalR * Math.sin(t);
    const z = -Math.pow(r / 3.8, 2.0) * 2.0 + Math.sin(r * 3.0) * 0.45 + (layer * 1.4);
    
    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z - 0.4;
  }
  return positions;
}

export function generateSunflowerShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const diskCount = Math.floor(count * 0.55);
  const petalCount = count - diskCount;
  
  for (let i = 0; i < diskCount; i++) {
    const phi = i * 137.5 * (Math.PI / 180);
    const r = Math.sqrt(i / diskCount) * 2.2;
    const x = r * Math.cos(phi);
    const y = r * Math.sin(phi);
    const z = Math.sin(r * 5.0) * 0.15 + (Math.random() - 0.5) * 0.08;
    
    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  
  const totalPetals = 34;
  for (let i = 0; i < petalCount; i++) {
    const petalId = i % totalPetals;
    const baseAngle = (petalId / totalPetals) * Math.PI * 2.0;
    const t = (Math.floor(i / totalPetals) / (petalCount / totalPetals));
    const r = 2.2 + t * 2.3;
    const petalWidth = Math.sin(t * Math.PI) * 0.22;
    const angle = baseAngle + (Math.random() - 0.5) * petalWidth;
    
    const x = r * Math.cos(angle);
    const y = r * Math.sin(angle);
    const z = -Math.pow(t, 1.5) * 0.8 + Math.sin(r * 2.0) * 0.1;
    
    const baseIndex = (diskCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateTulipShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2.0;
    const h = -1.6 + Math.random() * 3.8;
    const normalizedH = (h + 1.6) / 3.8;
    const profile = Math.sin(normalizedH * Math.PI) * 1.55 + 0.25;
    const petalWaviness = Math.abs(Math.sin(t * 1.5)) * 0.32 + 0.68;
    const r = profile * petalWaviness;
    
    const x = r * Math.cos(t);
    const y = h;
    const z = r * Math.sin(t);
    
    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y - 0.4;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateLionShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const faceCount = Math.floor(count * 0.35);
  const maneCount = count - faceCount;
  
  for (let i = 0; i < faceCount; i++) {
    const section = i % 4;
    let x = 0, y = 0, z = 0;
    
    if (section === 0) {
      const phi = Math.random() * Math.PI * 2.0;
      const radius = Math.pow(Math.random(), 0.5) * 0.85;
      x = radius * Math.cos(phi);
      y = radius * Math.sin(phi) - 0.2;
      z = 1.0 + Math.random() * 0.55;
    } else if (section === 1) {
      const side = Math.random() > 0.5 ? 1 : -1;
      x = side * (0.55 + Math.random() * 0.65);
      y = 0.25 + (Math.random() - 0.5) * 0.35;
      z = 0.75 + (Math.random() - 0.5) * 0.25;
    } else if (section === 2) {
      const pt = randomOnSphere(1.15 * Math.pow(Math.random(), 0.5));
      x = pt.x;
      y = pt.y + 0.75;
      z = pt.z;
    } else {
      const side = Math.random() > 0.5 ? 1 : -1;
      const t = Math.random();
      x = side * (0.75 + t * 0.55);
      y = 1.35 + t * 0.65;
      z = -0.25 + (Math.random() - 0.5) * 0.18;
    }
    
    const baseIndex = i * 3;
    positions[baseIndex] = x * 1.5;
    positions[baseIndex + 1] = y * 1.5 - 0.5;
    positions[baseIndex + 2] = z * 1.5;
  }
  
  for (let i = 0; i < maneCount; i++) {
    const angle = Math.random() * Math.PI * 2.0;
    const minR = 1.15;
    const maxR = 4.15;
    const r = minR + Math.pow(Math.random(), 1.5) * (maxR - minR);
    const flowAngle = angle + Math.sin(r * 2.0) * 0.28;
    
    let x = r * Math.cos(flowAngle);
    let y = r * Math.sin(flowAngle) + 0.2;
    let z = -Math.pow(r / 4.15, 1.25) * 2.7 + (Math.random() - 0.5) * 0.9;
    
    x += randomGaussian(0, 0.16);
    y += randomGaussian(0, 0.16);
    
    const baseIndex = (faceCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y - 0.5;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateTigerShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2.0;
    const h = -1.4 + Math.random() * 3.4;
    const radialRatio = (h - (-1.4)) / 3.4;
    let currentWidth = Math.sin(radialRatio * Math.PI) * 2.1 + 0.3;
    
    if (radialRatio < 0.4) {
      currentWidth += (0.4 - radialRatio) * 1.7;
    }
    
    const isStripe = Math.sin(t * 8.0) * Math.sin(h * 6.0) > 0.1;
    const r = currentWidth * (isStripe ? 1.05 : 0.92);
    
    let x = r * Math.cos(t);
    let y = h;
    let z = r * Math.sin(t);
    
    if (z < 0) {
      z *= 0.55;
    } else {
      z *= 1.22;
    }
    
    if (radialRatio > 0.82 && Math.abs(Math.sin(t)) > 0.68) {
      y += 0.45;
      x *= 1.08;
    }
    
    if (Math.random() > 0.96) {
      const side = Math.random() > 0.5 ? 1 : -1;
      const length = Math.random() * 1.3;
      x = side * (1.4 + length);
      y = -0.45 + (Math.random() - 0.5) * 0.18;
      z = 0.9 + (Math.random() - 0.5) * 0.18;
    }
    
    const baseIndex = i * 3;
    positions[baseIndex] = x * 1.35;
    positions[baseIndex + 1] = y * 1.35 - 0.4;
    positions[baseIndex + 2] = z * 1.35;
  }
  return positions;
}

export function generateElephantShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const bodyCount = Math.floor(count * 0.45);
  const earCount = Math.floor(count * 0.30);
  const trunkCount = Math.floor(count * 0.18);
  const tuskCount = count - bodyCount - earCount - trunkCount;
  
  for (let i = 0; i < bodyCount; i++) {
    const pt = randomOnSphere(1.95 * Math.pow(Math.random(), 0.5));
    const baseIndex = i * 3;
    positions[baseIndex] = pt.x * 1.35;
    positions[baseIndex + 1] = pt.y + 0.15;
    positions[baseIndex + 2] = pt.z;
  }
  
  for (let i = 0; i < earCount; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const u = Math.random();
    const v = Math.random();
    const x = side * (2.1 + u * 2.1);
    const y = 0.75 - v * 2.1 + Math.sin(u * 2.0) * 0.28;
    const z = -0.35 + (Math.random() - 0.5) * 0.12;
    
    const baseIndex = (bodyCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  
  for (let i = 0; i < trunkCount; i++) {
    const t = i / trunkCount;
    const spiralAngle = t * Math.PI * 2.25;
    const rCurrent = 0.48 * Math.pow(t, 1.25);
    const x = (Math.random() - 0.5) * 0.28 * (1.0 - t * 0.7);
    const y = 0.15 - t * 2.4 + Math.sin(spiralAngle) * rCurrent * 2.4;
    const z = 1.25 + Math.cos(spiralAngle) * rCurrent * 2.4 + t * 0.75;
    
    const baseIndex = (bodyCount + earCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  
  for (let i = 0; i < tuskCount; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const t = i / tuskCount;
    const x = side * (0.75 + t * 0.48);
    const y = -0.45 - t * 0.38 + Math.pow(t, 2.0) * 0.55;
    const z = 1.2 + t * 1.45;
    
    const baseIndex = (bodyCount + earCount + trunkCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateHorseShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const headCount = Math.floor(count * 0.45);
  const snoutCount = Math.floor(count * 0.20);
  const maneCount = count - headCount - snoutCount;
  
  for (let i = 0; i < headCount; i++) {
    const t = i / headCount;
    const neckX = (Math.random() - 0.5) * 0.65;
    const neckY = -2.1 + t * 3.4;
    const neckZ = -Math.cos(t * Math.PI / 2.0) * 1.45 - 0.75;
    
    const baseIndex = i * 3;
    positions[baseIndex] = neckX * 1.25;
    positions[baseIndex + 1] = neckY * 1.25;
    positions[baseIndex + 2] = neckZ * 1.25;
  }
  
  for (let i = 0; i < snoutCount; i++) {
    const t = i / snoutCount;
    const x = (Math.random() - 0.5) * 0.55 * (1.0 - t * 0.32);
    const y = 1.25 - t * 1.45;
    const z = -0.75 + t * 2.1;
    
    const baseIndex = (headCount + i) * 3;
    positions[baseIndex] = x * 1.25;
    positions[baseIndex + 1] = y * 1.25;
    positions[baseIndex + 2] = z * 1.25;
  }
  
  for (let i = 0; i < maneCount; i++) {
    const t = i / maneCount;
    const hairLength = 0.45 + Math.random() * 1.4;
    const x = randomGaussian(0, 0.075);
    const y = -2.1 + t * 3.5;
    const zStart = -Math.cos(t * Math.PI / 2.0) * 1.45 - 1.2;
    const z = zStart - hairLength + Math.sin(y * 4.0) * 0.18;
    
    const baseIndex = (headCount + snoutCount + i) * 3;
    positions[baseIndex] = x * 1.25;
    positions[baseIndex + 1] = y * 1.25;
    positions[baseIndex + 2] = z * 1.25;
  }
  return positions;
}

export function generateDolphinShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const bodyCount = Math.floor(count * 0.70);
  const finCount = count - bodyCount;
  
  for (let i = 0; i < bodyCount; i++) {
    const t = i / bodyCount;
    const angle = t * Math.PI * 0.9;
    const spineX = Math.cos(angle) * 4.4;
    const spineY = Math.sin(angle) * 2.15 - 0.45;
    const spineZ = 0;
    const thickness = Math.sin(t * Math.PI) * 0.76 * (1.18 - t * 0.48) + 0.1;
    const rAngle = Math.random() * Math.PI * 2.0;
    const r = Math.pow(Math.random(), 0.5) * thickness;
    
    const x = spineX + r * Math.sin(rAngle) * Math.sin(angle);
    const y = spineY + r * Math.sin(rAngle) * Math.cos(angle);
    const z = spineZ + r * Math.cos(rAngle);
    
    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  
  for (let i = 0; i < finCount; i++) {
    const type = i % 4;
    let x = 0, y = 0, z = 0;
    const t = Math.random();
    
    if (type === 0) {
      const baseAngle = 0.45 * Math.PI * 0.9;
      const baseSpotX = Math.cos(baseAngle) * 4.4;
      const baseSpotY = Math.sin(baseAngle) * 2.15 - 0.45;
      x = baseSpotX - t * 0.75;
      y = baseSpotY + t * 1.45;
      z = (Math.random() - 0.5) * 0.075;
    } else if (type === 1 || type === 2) {
      const side = type === 1 ? 1 : -1;
      const baseAngle = 0.25 * Math.PI * 0.9;
      const baseSpotX = Math.cos(baseAngle) * 4.4;
      const baseSpotY = Math.sin(baseAngle) * 2.15 - 0.45;
      x = baseSpotX + t * 0.48;
      y = baseSpotY - t * 0.95;
      z = side * (0.55 + t * 1.35);
    } else {
      const baseSpotX = Math.cos(Math.PI * 0.9) * 4.4;
      const baseSpotY = Math.sin(Math.PI * 0.9) * 2.15 - 0.45;
      const wingOut = (Math.random() - 0.5) * 1.95;
      x = baseSpotX + Math.abs(wingOut) * 0.28 - t * 0.38;
      y = baseSpotY + wingOut * 0.18;
      z = wingOut * 1.35;
    }
    
    const baseIndex = (bodyCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateCatShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const part = i % 5;
    let x = 0, y = 0, z = 0;
    
    if (part === 0) {
      const pt = randomOnSphere(Math.pow(Math.random(), 0.5) * 1.75);
      x = pt.x * 1.15;
      y = -1.9 + pt.y * 0.48;
      z = pt.z * 1.15;
    } else if (part === 1) {
      const t = Math.random();
      const r = 0.78 * (1.0 - t * 0.28);
      const phi = Math.random() * Math.PI * 2.0;
      x = r * Math.cos(phi);
      y = -1.55 + t * 1.95;
      z = r * Math.sin(phi) + Math.sin(t * Math.PI) * 0.18 - 0.1;
    } else if (part === 2) {
      const pt = randomOnSphere(0.85);
      x = pt.x;
      y = 0.75 + pt.y;
      z = pt.z + 0.1;
    } else if (part === 3) {
      const t = Math.random();
      const spiralAngle = t * Math.PI * 1.75;
      x = -0.75 - t * 0.58 + Math.cos(spiralAngle) * 0.55;
      y = -1.9 + t * 2.9 + Math.sin(spiralAngle) * 0.55;
      z = -0.95 - t * 0.28;
    } else {
      const side = Math.random() > 0.5 ? 1 : -1;
      if (Math.random() > 0.4) {
        const t = Math.random();
        x = side * (0.28 + t * 0.52);
        y = 1.4 + t * 0.72;
        z = (Math.random() - 0.5) * 0.12;
      } else {
        const length = Math.random() * 1.35;
        x = side * (0.75 + length);
        y = 0.65 + (Math.random() - 0.5) * 0.08;
        z = 0.32 + (Math.random() - 0.5) * 0.08;
      }
    }
    
    const baseIndex = i * 3;
    positions[baseIndex] = x * 1.25;
    positions[baseIndex + 1] = y * 1.25;
    positions[baseIndex + 2] = z * 1.25;
  }
  return positions;
}

export function generateEagleShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const wingCount = Math.floor(count * 0.65);
  const bodyCount = count - wingCount;
  
  for (let i = 0; i < wingCount; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const u = Math.random();
    const row = Math.floor(Math.random() * 4) / 4;
    const wingX = side * (0.45 + u * 4.9);
    const wingY = 0.45 + Math.sin(u * 1.8) * 1.15 + Math.pow(u, 3.0) * 0.55 + (row - 0.5) * 0.28;
    const wingZ = -u * 1.45 + (Math.random() - 0.5) * 0.16;
    const featherWave = Math.sin(wingX * 12.0) * 0.14 * (1.0 - u * 0.4);
    
    const baseIndex = i * 3;
    positions[baseIndex] = wingX;
    positions[baseIndex + 1] = wingY + featherWave;
    positions[baseIndex + 2] = wingZ;
  }
  
  for (let i = 0; i < bodyCount; i++) {
    const t = i / bodyCount;
    let x = 0, y = 0, z = 0;
    
    if (t < 0.6) {
      const bodyT = t / 0.6;
      const r = Math.sin(bodyT * Math.PI) * 0.65;
      const angle = Math.random() * Math.PI * 2.0;
      x = r * Math.cos(angle);
      y = 0.45 - bodyT * 2.15;
      z = r * Math.sin(angle);
    } else if (t < 0.95) {
      const tailT = (t - 0.6) / 0.35;
      const fanWidth = tailT * 1.15;
      x = (Math.random() - 0.5) * fanWidth;
      y = -1.65 - tailT * 1.35;
      z = (Math.random() - 0.5) * 0.14 - tailT * 0.28;
    } else {
      const beakT = (t - 0.95) / 0.05;
      x = (Math.random() - 0.5) * 0.14;
      y = 0.55 - beakT * 0.48;
      z = 0.8 + beakT * 0.68 - Math.pow(beakT, 2.0) * 0.42;
    }
    
    const baseIndex = (wingCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y + 0.25;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateOwlShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const faceCount = Math.floor(count * 0.40);
  const bodyCount = count - faceCount;
  
  for (let i = 0; i < faceCount; i++) {
    const isLeftEye = i % 2 === 0;
    const centerShift = isLeftEye ? -0.8 : 0.8;
    const orbitRingIdx = i % 12;
    const densityRatio = orbitRingIdx / 12.0;
    const angle = Math.random() * Math.PI * 2.0;
    const r = densityRatio * 0.72 + 0.05;
    
    const x = centerShift + r * Math.cos(angle);
    const y = 1.05 + r * Math.sin(angle);
    const z = 0.95 + (Math.random() - 0.5) * 0.1;
    
    const baseIndex = i * 3;
    positions[baseIndex] = x * 1.35;
    positions[baseIndex + 1] = y * 1.35 - 0.4;
    positions[baseIndex + 2] = z * 1.35;
  }
  
  for (let i = 0; i < bodyCount; i++) {
    const section = i % 3;
    let x = 0, y = 0, z = 0;
    
    if (section === 0) {
      const pt = randomOnSphere(Math.pow(Math.random(), 0.5) * 1.75);
      x = pt.x * 1.05;
      y = -1.15 + pt.y * 1.45;
      z = pt.z;
    } else if (section === 1) {
      const side = Math.random() > 0.5 ? 1 : -1;
      const t = Math.random();
      x = side * (1.05 + t * 0.7);
      y = 0.35 - t * 2.7;
      z = -0.18 - t * 0.48 + (Math.random() - 0.5) * 0.1;
    } else {
      const side = Math.random() > 0.5 ? 1 : -1;
      const t = Math.random();
      x = side * (0.55 + t * 0.75);
      y = 1.65 + t * 0.75;
      z = (Math.random() - 0.5) * 0.12;
    }
    
    const baseIndex = (faceCount + i) * 3;
    positions[baseIndex] = x * 1.35;
    positions[baseIndex + 1] = y * 1.35 - 0.4;
    positions[baseIndex + 2] = z * 1.35;
  }
  return positions;
}

export function generateParrotShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const headBeakCount = Math.floor(count * 0.25);
  const bodyCount = Math.floor(count * 0.40);
  const tailCount = count - headBeakCount - bodyCount;
  
  for (let i = 0; i < headBeakCount; i++) {
    const isBeak = i % 3 === 0;
    let x = 0, y = 0, z = 0;
    const t = Math.random();
    
    if (isBeak) {
      const beakAngle = t * Math.PI * 0.6;
      x = (Math.random() - 0.5) * 0.22;
      y = 1.25 - Math.sin(beakAngle) * 0.85;
      z = 0.45 + Math.cos(beakAngle) * 0.85;
    } else {
      const crestAngle = t * Math.PI * 0.5;
      x = (Math.random() - 0.5) * 0.55;
      y = 1.35 + Math.sin(crestAngle) * 0.75 + Math.cos(crestAngle) * 0.35;
      z = -Math.sin(crestAngle) * 0.85;
    }
    
    const baseIndex = i * 3;
    positions[baseIndex] = x * 1.45;
    positions[baseIndex + 1] = y * 1.45 - 0.45;
    positions[baseIndex + 2] = z * 1.45;
  }
  
  for (let i = 0; i < bodyCount; i++) {
    const pt = randomOnSphere(Math.pow(Math.random(), 0.5) * 1.45);
    const baseIndex = (headBeakCount + i) * 3;
    positions[baseIndex] = pt.x * 1.05;
    positions[baseIndex + 1] = pt.y * 1.55 - 0.75;
    positions[baseIndex + 2] = pt.z * 1.15;
  }
  
  for (let i = 0; i < tailCount; i++) {
    const t = i / tailCount;
    const fanWidth = t * 0.7 + 0.14;
    const x = (Math.random() - 0.5) * fanWidth;
    const y = -1.9 - t * 3.1;
    const z = -Math.pow(t, 1.2) * 0.55 + (Math.random() - 0.5) * 0.18;
    
    const baseIndex = (headBeakCount + bodyCount + i) * 3;
    positions[baseIndex] = x * 1.35;
    positions[baseIndex + 1] = y * 1.35;
    positions[baseIndex + 2] = z * 1.35;
  }
  return positions;
}

export function generateSwanShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const bodyCount = Math.floor(count * 0.40);
  const neckCount = Math.floor(count * 0.40);
  const rippleCount = count - bodyCount - neckCount;
  
  for (let i = 0; i < bodyCount; i++) {
    const u = Math.random();
    const pt = randomOnSphere(1.0);
    const x = (u - 0.5) * 3.8 + pt.x * 0.48;
    const y = -0.9 + pt.y * 0.65;
    const z = pt.z * 1.35;
    
    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  
  for (let i = 0; i < neckCount; i++) {
    const t = i / neckCount;
    const curvePivot = t * Math.PI * 1.4;
    const neckX = (Math.random() - 0.5) * 0.2;
    const neckY = -0.45 + t * 3.1;
    const neckZ = 1.25 - Math.sin(curvePivot) * 1.05 + t * 0.38;
    
    const baseIndex = (bodyCount + i) * 3;
    positions[baseIndex] = neckX;
    positions[baseIndex + 1] = neckY;
    positions[baseIndex + 2] = neckZ;
  }
  
  for (let i = 0; i < rippleCount; i++) {
    const rAngle = Math.random() * Math.PI * 2.0;
    const ring = i % 3;
    const radius = 2.6 + ring * 1.0 + Math.random() * 0.48;
    const x = radius * Math.cos(rAngle) * 1.45;
    const y = -1.3 + (Math.random() - 0.5) * 0.075;
    const z = radius * Math.sin(rAngle);
    
    const baseIndex = (bodyCount + neckCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateHummingbirdShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const wingCount = Math.floor(count * 0.60);
  const bodyCount = Math.floor(count * 0.30);
  const beakCount = count - wingCount - bodyCount;
  
  for (let i = 0; i < wingCount; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const u = Math.random();
    const flutterAngle = (Math.random() - 0.5) * 0.42;
    const x = side * u * 4.25;
    const y = 0.45 - Math.sin(u * 1.5) * 0.55 + flutterAngle * u * 1.45;
    const z = u * 1.75 + flutterAngle * u * 0.95;
    
    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  
  for (let i = 0; i < bodyCount; i++) {
    const t = i / bodyCount;
    let x = 0, y = 0, z = 0;
    
    if (t < 0.70) {
      const pt = randomOnSphere(1.05 * Math.pow(Math.random(), 0.5));
      x = pt.x * 0.8;
      y = pt.y;
      z = pt.z;
    } else {
      const tailT = (t - 0.70) / 0.30;
      x = (Math.random() - 0.5) * tailT * 0.75;
      y = -0.45 - tailT * 1.75;
      z = -0.28 - tailT * 1.15;
    }
    
    const baseIndex = (wingCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  
  for (let i = 0; i < beakCount; i++) {
    const t = i / beakCount;
    const x = (Math.random() - 0.5) * 0.04;
    const y = 0.32 + t * 0.38;
    const z = 0.8 + t * 2.75;
    
    const baseIndex = (wingCount + bodyCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateTreeShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const trunkCount = Math.floor(count * 0.25);
  const branchCount = Math.floor(count * 0.25);
  const canopyCount = count - trunkCount - branchCount;
  
  for (let i = 0; i < trunkCount; i++) {
    const t = i / trunkCount;
    const radius = 0.5 * (1.2 - t * 0.35);
    const angle = Math.random() * Math.PI * 2.0;
    const x = radius * Math.cos(angle);
    const y = -2.6 + t * 2.1;
    const z = radius * Math.sin(angle);
    
    const baseIndex = i * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  
  for (let i = 0; i < branchCount; i++) {
    const brId = i % 5;
    const branchAngle = (brId / 5) * Math.PI * 2.0;
    const t = Math.random();
    const limbReach = t * 2.1;
    const x = Math.cos(branchAngle) * limbReach * 0.95 + (Math.random() - 0.5) * 0.12;
    const y = -0.5 + t * 1.7 + Math.sin(t * Math.PI) * 0.28;
    const z = Math.sin(branchAngle) * limbReach * 0.95 + (Math.random() - 0.5) * 0.12;
    
    const baseIndex = (trunkCount + i) * 3;
    positions[baseIndex] = x;
    positions[baseIndex + 1] = y;
    positions[baseIndex + 2] = z;
  }
  
  for (let i = 0; i < canopyCount; i++) {
    const r = 1.95 + Math.pow(Math.random(), 0.75) * 2.3;
    const theta = Math.random() * Math.PI * 2.0;
    const phi = Math.acos(Math.random());
    const clumpId = i % 3;
    let cx = 0, cy = 1.5, cz = 0;
    if (clumpId === 1) { cx = -1.25; cy = 0.75; cz = -0.75; }
    if (clumpId === 2) { cx = 1.25; cy = 0.75; cz = 0.75; }
    
    const leafX = cx + r * Math.sin(phi) * Math.cos(theta) * 0.58;
    const leafY = cy + r * Math.cos(phi) * 0.78;
    const leafZ = cz + r * Math.sin(phi) * Math.sin(theta) * 0.58;
    
    const baseIndex = (trunkCount + branchCount + i) * 3;
    positions[baseIndex] = leafX;
    positions[baseIndex + 1] = leafY;
    positions[baseIndex + 2] = leafZ;
  }
  return positions;
}

export function generateTorusKnotShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const p = 3;
  const q = 7;
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2.0 + (Math.random() - 0.5) * 0.05;
    const r = 2.7 + 1.05 * Math.cos(q * theta);
    const x = r * Math.cos(p * theta);
    const y = r * Math.sin(p * theta);
    const z = 1.05 * Math.sin(q * theta);
    
    const phi = Math.random() * Math.PI * 2.0;
    const tubeRadius = Math.random() * 0.42;
    const finalX = x + tubeRadius * Math.cos(phi) * Math.cos(p * theta);
    const finalY = y + tubeRadius * Math.cos(phi) * Math.sin(p * theta);
    const finalZ = z + tubeRadius * Math.sin(phi);
    
    const baseIndex = i * 3;
    positions[baseIndex] = finalX;
    positions[baseIndex + 1] = finalY;
    positions[baseIndex + 2] = finalZ;
  }
  return positions;
}

export function generateYinYangShape(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2.0;
    const r = Math.sqrt(Math.random()) * 4.2;
    const xCoord = r * Math.cos(angle);
    const yCoord = r * Math.sin(angle);
    const z = (Math.random() - 0.5) * 0.4;
    
    const baseIndex = i * 3;
    positions[baseIndex] = xCoord;
    positions[baseIndex + 1] = yCoord;
    positions[baseIndex + 2] = z;
  }
  return positions;
}

export function generateShape(template: ParticleTemplate, count: number): Float32Array {
  switch (template) {
    case ParticleTemplate.SPHERE:
      return generateSphereShape(count);
    case ParticleTemplate.HEART:
      return generateHeartShape(count);
    case ParticleTemplate.FLOWER:
      return generateFlowerShape(count);
    case ParticleTemplate.ROSE:
      return generateRoseShape(count);
    case ParticleTemplate.SUNFLOWER:
      return generateSunflowerShape(count);
    case ParticleTemplate.TULIP:
      return generateTulipShape(count);
    case ParticleTemplate.LION:
      return generateLionShape(count);
    case ParticleTemplate.TIGER:
      return generateTigerShape(count);
    case ParticleTemplate.ELEPHANT:
      return generateElephantShape(count);
    case ParticleTemplate.HORSE:
      return generateHorseShape(count);
    case ParticleTemplate.BUTTERFLY:
      return generateButterflyShape(count);
    case ParticleTemplate.DOLPHIN:
      return generateDolphinShape(count);
    case ParticleTemplate.CAT:
      return generateCatShape(count);
    case ParticleTemplate.EAGLE:
      return generateEagleShape(count);
    case ParticleTemplate.OWL:
      return generateOwlShape(count);
    case ParticleTemplate.PARROT:
      return generateParrotShape(count);
    case ParticleTemplate.SWAN:
      return generateSwanShape(count);
    case ParticleTemplate.HUMMINGBIRD:
      return generateHummingbirdShape(count);
    case ParticleTemplate.TREE:
      return generateTreeShape(count);
    case ParticleTemplate.STAR:
      return generateStarShape(count);
    case ParticleTemplate.SATURN:
      return generateSaturnShape(count);
    case ParticleTemplate.FIREWORKS:
      return generateFireworksShape(count);
    case ParticleTemplate.GALAXY:
      return generateGalaxyShape(count);
    case ParticleTemplate.WAVE:
      return generateWaveShape(count);
    case ParticleTemplate.FIRE:
      return generateFireShape(count);
    case ParticleTemplate.NEBULA:
      return generateNebulaShape(count);
    case ParticleTemplate.TORUS_KNOT:
      return generateTorusKnotShape(count);
    case ParticleTemplate.YIN_YANG:
      return generateYinYangShape(count);
    default:
      return generateGalaxyShape(count);
  }
}
