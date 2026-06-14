/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const PARTICLE_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uProgress;
  uniform float uScatterProgress;
  uniform float uPointSize;
  uniform vec3 uFingers[5];
  uniform float uFingerWeights[5];
  uniform int uInteractionType; // 0=NONE, 1=PINCH, 2=OPEN_PALM, 3=FIST
  uniform float uInteractionStrength;
  uniform vec3 uHandVelocity;
  uniform float uFluidTurbulence;
  uniform int uTheme; // 0=NEON_DUSK, 1=COSMIC_OCEAN, 2=SUPERNOVA, 3=RAINBOW, 4=HOLOGRAPHIC
  uniform float uRainbowSpeed;
  uniform float uTrackingActive;

  attribute vec3 aTarget;
  attribute vec3 aRandom;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vDepth;

  // Simple pseudo-random hash generator for GLSL
  float s_hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
  }

  // 3D procedural noise for particle fluid turbulence
  vec3 s_noise(vec3 p) {
    float h1 = s_hash(p);
    float h2 = s_hash(p + vec3(1.1, 2.3, 3.4));
    float h3 = s_hash(p + vec3(4.5, 5.6, 6.7));
    return vec3(h1 - 0.5, h2 - 0.5, h3 - 0.5);
  }

  // Beautiful trigonometric continuous fluid waves for the idle simulation
  vec3 getFluidWave(vec3 p, float time) {
    float t = time * 0.35;
    float xPos = sin(p.y * 0.4 + t) * 0.4 + cos(p.z * 0.35 - t * 0.8) * 0.3;
    float yPos = sin(p.z * 0.35 + t * 1.1) * 0.3 + cos(p.x * 0.4 + t * 0.5) * 0.4;
    float zPos = sin(p.x * 0.45 - t) * 0.3 + cos(p.y * 0.3 + t * 0.7) * 0.3;
    
    // Finer secondary harmonics for continuous turbulence details
    xPos += sin(p.z * 1.5 - t * 1.6) * 0.10;
    yPos += cos(p.x * 1.3 + t * 1.3) * 0.10;
    zPos += sin(p.y * 1.4 + t * 1.5) * 0.10;
    
    return vec3(xPos, yPos, zPos) * 1.4;
  }

  void main() {
    // 1. Linearly morph between source and target coordinates on GPU
    vec3 morphPos = mix(position, aTarget, uProgress);
    
    // Beautiful interactive gesture scattering/exploding and reassembling
    vec3 scatterOffset = (aRandom - vec3(0.5)) * 14.0 + s_noise(morphPos * 0.25 + vec3(uTime * 0.3)) * 6.0;
    morphPos += scatterOffset * uScatterProgress;
    
    // 2. Dynamic high-tech fluid turbulence
    float noiseTime = uTime * 0.35;
    vec3 noiseFactor = s_noise(morphPos * 0.28 + vec3(0.0, noiseTime, 0.0));
    vec3 idleWave = getFluidWave(morphPos, uTime);
    
    // Speed adjustments on the GPU based on gestures
    float speedMultiplier = 1.0;
    if (uInteractionType == 12) {
      speedMultiplier = 0.15; // THUMBS_DOWN: freeze/slow particles down
    } else if (uInteractionType == 11) {
      speedMultiplier = 2.2;  // THUMBS_UP: increase speed/energy
    } else if (uInteractionType == 8) {
      speedMultiplier = 1.6;  // BOTH_RAISED (Cosmic): highly dynamic
    }
    
    // Blend the noise and continuous swirling wave based on the turbulence settings slider
    morphPos += (noiseFactor * 0.4 + idleWave * 0.8) * uFluidTurbulence * 1.2 * speedMultiplier;

    // 3. Coordinate real-time multi-finger force fields (Thumb, Index, Middle, Ring, Pinky)
    for (int i = 0; i < 5; i++) {
      if (uFingerWeights[i] > 0.0) {
        vec3 fingerPos = uFingers[i];
        vec3 toFinger = fingerPos - morphPos;
        toFinger.z *= 0.15; // Squash the Z distance difference to allow interaction across depth layers!
        float dist = length(toFinger);
        
        // Influence field radius (4.5 units of 3D container size)
        if (dist < 4.5) {
          float forceValue = 1.0 - (dist / 4.5); // Falloff scale
          vec3 dirVec = normalize(toFinger);
          
          float trackingForce = uInteractionStrength * uTrackingActive;
          
          if (uInteractionType == 0) {
            // DEFAULT FLUID INFLUENCE: Gentle swirling magnetic vortex around all active fingertips
            vec3 swirlVec = cross(dirVec, vec3(0.0, 1.0, 0.0));
            morphPos += swirlVec * forceValue * trackingForce * 0.7;
            morphPos += dirVec * sin(uTime * 4.0 - dist * 3.0) * 0.08 * forceValue * trackingForce;
          }
          else if (uInteractionType == 1) {
            // PINCH: High-intensity localized attraction + fast spiral suction
            vec3 swirlVec = cross(dirVec, vec3(0.0, 1.0, 0.0));
            morphPos += dirVec * pow(forceValue, 1.5) * trackingForce * 2.6;
            morphPos += swirlVec * pow(forceValue, 2.0) * trackingForce * 1.0;
          } 
          else if (uInteractionType == 2 || uInteractionType == 5) {
            // OPEN PALM / FIVE_SPREAD: True gaseous repulsion and powerful shockwave vortex
            vec3 swirlVec = cross(dirVec, vec3(0.0, 1.0, 0.0));
            float repelMult = (uInteractionType == 5) ? 5.2 : 3.2; // Extra power for five-finger spread explosion
            vec3 outwardForce = dirVec * pow(forceValue, 1.0) * trackingForce * repelMult;
            morphPos -= outwardForce; // Strong repulsion
            morphPos += swirlVec * forceValue * trackingForce * 2.2; // Swirling force field
          } 
          else if (uInteractionType == 3) {
            // FIST: Powerful implosive blackhole gravity well
            vec3 swirlVec = cross(dirVec, vec3(0.0, 1.0, 0.0));
            morphPos += dirVec * pow(forceValue, 1.4) * trackingForce * 3.8;
            morphPos -= swirlVec * pow(forceValue, 1.4) * trackingForce * 1.2; // Inward swirling
          }
          else if (uInteractionType == 4) {
            // ONE_FINGER: Create particle beam/trail. Solid tight attraction to index finger (index 1)
            vec3 beamTarget = uFingers[1];
            vec3 toBeam = beamTarget - morphPos;
            toBeam.z *= 0.1;
            float beamDist = length(toBeam);
            if (beamDist < 6.0) {
              float beamForce = 1.0 - (beamDist / 6.0);
              morphPos += normalize(toBeam) * pow(beamForce, 2.0) * trackingForce * 4.8;
            }
          }
          else if (uInteractionType == 6) {
            // TWO_HANDS_OPEN: Galaxy vortex
            vec3 swirlVec = cross(dirVec, vec3(0.0, 0.0, 1.0)); // rotate around Z axis primarily
            morphPos += swirlVec * forceValue * trackingForce * 4.2;
            morphPos += dirVec * sin(uTime * 6.0) * 0.3 * forceValue * trackingForce;
          }
          else if (uInteractionType == 7) {
            // HAND_CLAP: Shockwave effect! Expanding radial ring
            float wavePos = fract(uTime * 1.5) * 6.0; // expanding wave radius
            float distFromHand = length(morphPos - uFingers[1]);
            float waveThickness = 0.5;
            if (abs(distFromHand - wavePos) < waveThickness) {
              float strength = (1.0 - (abs(distFromHand - wavePos) / waveThickness));
              morphPos += normalize(morphPos - uFingers[1]) * strength * trackingForce * 4.5;
            }
          }
          else if (uInteractionType == 8) {
            // BOTH_RAISED: Enter Cosmic Mode! Spiral upwards, dance and swirl
            vec3 riseVec = vec3(0.0, sin(uTime * 3.0 + morphPos.x * 0.5) * 0.8, 0.0);
            morphPos += riseVec * trackingForce * 1.5;
            vec3 swirlVec = cross(dirVec, vec3(0.0, 1.0, 0.0));
            morphPos += swirlVec * forceValue * trackingForce * 2.8;
          }
          else if (uInteractionType == 9) {
            // ROCK: Activate neon quantum mode with intense ripples
            morphPos += dirVec * sin(uTime * 14.0 - dist * 8.0) * 0.4 * forceValue * trackingForce;
          }
          
          // Micro interaction ripple waves
          float interactionRipple = sin(dist * 10.0 - uTime * 7.0) * 0.06 * forceValue * trackingForce;
          morphPos += dirVec * interactionRipple;
        }
      }
    }

    // 4. Kinetic velocity drag & trails (combines hand sweeps)
    float velocityLen = length(uHandVelocity);
    if (velocityLen > 0.03) {
      // Use index finger as approximate center of the trail drag
      vec3 mainHandCenter = uFingers[1];
      float centerDist = length(mainHandCenter - morphPos);
      if (centerDist < 5.0) {
        float dynamicDrag = (1.0 - (centerDist / 5.0));
        morphPos += uHandVelocity * pow(dynamicDrag, 1.5) * 0.12 * uInteractionStrength * uTrackingActive;
      }
    }

    // 5. High-fidelity neon color themes
    vec3 c1 = vec3(0.0);
    vec3 c2 = vec3(0.0);
    vec3 c3 = vec3(0.0);
    
    // Wave-based color shift factor mapping
    float colorShiftFactor = fract((morphPos.y + morphPos.x + morphPos.z) * 0.06 + uTime * 0.08);

    if (uTheme == 0) { // NEON_DUSK (Royalty Purples & Electric Magentas)
      c1 = vec3(0.55, 0.0, 1.0);  // High Neon Violet
      c2 = vec3(1.0, 0.02, 0.55); // Rich Cyber Pink
      c3 = vec3(0.08, 0.0, 0.35); // Void Sapphire
    } 
    else if (uTheme == 1) { // COSMIC_OCEAN (Holographic Cyans & Marine Blues)
      c1 = vec3(0.0, 0.85, 1.0);  // Electric Cyan
      c2 = vec3(0.08, 0.3, 1.0);  // Deep Ocean Blue
      c3 = vec3(0.0, 0.35, 0.35); // Glow Teal
    } 
    else if (uTheme == 2) { // SUPERNOVA (Molten Amber & Burning Crimson)
      c1 = vec3(1.0, 0.65, 0.0);  // Blazing Gold
      c2 = vec3(1.0, 0.12, 0.0);  // Solar Red
      c3 = vec3(0.28, 0.0, 0.02); // Core Obsidian Maroon
    } 
    else if (uTheme == 3) { // RAINBOW (Dynamic spectral dispersion)
      float sweep = fract(uTime * uRainbowSpeed + colorShiftFactor);
      c1 = vec3(
        sin(sweep * 6.28318 + 0.0) * 0.5 + 0.5,
        sin(sweep * 6.28318 + 2.0944) * 0.5 + 0.5,
        sin(sweep * 6.28318 + 4.18879) * 0.5 + 0.5
      );
      c2 = c1 * 0.75;
      c3 = vec3(0.01, 0.02, 0.05);
    } 
    else if (uTheme == 4) { // HOLOGRAPHIC (Luxury Champagne & Soft Lilac)
      c1 = vec3(0.68, 0.95, 0.85); // Frosted Mint
      c2 = vec3(0.92, 0.75, 0.95); // Luminous Lavender
      c3 = vec3(0.75, 0.82, 0.98); // Frost Powder Blue
    }

    // Double linear blend for rich gradients
    vColor = mix(mix(c3, c2, colorShiftFactor), c1, sin(colorShiftFactor * 3.14159));

    // Live custom color shifting during advanced gestures
    if (uInteractionType == 8) {
      // Cosmic mode beautiful rapid violet-neon aura shift
      vColor = mix(vColor, vec3(0.2, 0.85, 1.0) * sin(uTime * 3.0) + vec3(0.9, 0.15, 0.9) * cos(uTime * 3.0), 0.5);
    } else if (uInteractionType == 9) {
      // Neon pink/cyan flashing waves
      vColor = mix(vColor, vec3(0.0, 1.0, 0.9) * fract(uTime * 2.5) + vec3(1.0, 0.0, 0.8) * (1.0 - fract(uTime * 2.5)), 0.35);
    }

    // Dynamic scale and brightness seed from random attribute
    float brightnessSeed = mix(0.75, 1.25, aRandom.x);
    vColor *= brightnessSeed;

    // View Transformation
    vec4 viewSpacePosition = modelViewMatrix * vec4(morphPos, 1.0);
    gl_Position = projectionMatrix * viewSpacePosition;
    
    // Size attenuation: closer particles are larger and bloom beautifully (clamped to prevent infinite or negative size)
    float safeDepth = max(0.2, -viewSpacePosition.z);
    
    // Dynamically expand particle bloom boundaries based on interactive mode
    float sizeMultiplier = 1.0;
    if (uInteractionType == 8) {
      sizeMultiplier = 1.5; // COSMIC MODE: bigger stellar bloom!
    } else if (uInteractionType == 9) {
      sizeMultiplier = 1.35;  // NEON MODE: extra bright neon seeds
    } else if (uInteractionType == 4) {
      sizeMultiplier = 1.25; // POINT BEAM: thicker trail seeds
    }
    
    gl_PointSize = uPointSize * sizeMultiplier * (220.0 / safeDepth) * mix(0.3, 1.1, aRandom.y);

    vAlpha = mix(0.12, 0.42, aRandom.z);
    vDepth = safeDepth;
  }
`;

export const PARTICLE_FRAGMENT_SHADER = `
  uniform float uGlowIntensity;
  
  varying vec3 vColor;
  varying float vAlpha;
  varying float vDepth;

  void main() {
    // Math to map GLSL points to perfectly circular billboards
    vec2 circCoord = gl_PointCoord - vec2(0.5);
    float distToCenter = length(circCoord);
    
    // Discard outer boundary of square billboard to render clean circular particles
    if (distToCenter > 0.5) {
      discard;
    }
    
    // Soft glowing fade equations
    float lightGlow = exp(-distToCenter * 7.5) * uGlowIntensity * 0.35;
    
    // Solid soft core representation
    float solidCore = smoothstep(0.5, 0.1, distToCenter);
    float finalOpacity = (lightGlow + solidCore * 0.18) * vAlpha;
    
    // Blend with dynamic bright core (much more subtle white touch to preserve intense underlying colors)
    vec3 bloomColor = mix(vColor, vec3(1.0, 1.0, 1.0), smoothstep(0.08, 0.0, distToCenter) * 0.15);
    
    gl_FragColor = vec4(bloomColor, finalOpacity);
  }
`;
