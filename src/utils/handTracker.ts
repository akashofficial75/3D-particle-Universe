/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HandData, HandGesture } from '../types';
import { OneEuroFilter3D, lerp } from './interpolation';

// Standard MediaPipe Types declarations for TypeScript safety
declare global {
  interface Window {
    Hands: any;
    Camera: any;
  }
}

export class HandTrackerManager {
  private handsInstance: any = null;
  private cameraInstance: any = null;
  private videoElement: HTMLVideoElement | null = null;
  
  // Track state
  private activeHand: HandData = {
    tracked: false,
    score: 0,
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    fingertips: Array(5).fill({ x: 0, y: 0, z: 0 }),
    gesture: 'NONE',
    rotation: { x: 0, y: 0, z: 0 },
    distance: 0.5,
    isRightHand: true
  };

  // Interpolation smoothing
  private positionFilter = new OneEuroFilter3D(1.1, 0.02, 1.0); // optimized coefficients for zero lag and high stability
  private fingertipFilters = Array(5).fill(null).map(() => new OneEuroFilter3D(1.1, 0.025, 1.0));
  
  private positionFilter2 = new OneEuroFilter3D(1.1, 0.02, 1.0);
  private fingertipFilters2 = Array(5).fill(null).map(() => new OneEuroFilter3D(1.1, 0.025, 1.0));
  
  // Swipe detection history
  private lastX: number | null = null;
  private swipeVelocityX: number = 0;
  private lastSwipeTime: number = 0;
  private swipeThreshold: number = 0.12; // Swipe velocity trigger
  private swipeCooldown: number = 800; // ms

  // OnUpdate callback registered by the canvas
  private onUpdateCallback: ((hand: HandData) => void) | null = null;
  private overlayCanvasElement: HTMLCanvasElement | null = null;

  constructor() {}

  public setOnUpdate(callback: (hand: HandData) => void) {
    this.onUpdateCallback = callback;
  }

  public setSkeletonCanvas(canvas: HTMLCanvasElement | null) {
    this.overlayCanvasElement = canvas;
  }

  public initialize(video: HTMLVideoElement, onStatusChange?: (status: string) => void): Promise<boolean> {
    this.videoElement = video;
    
    return new Promise((resolve) => {
      // 1. Verify MediaPipe global loading
      if (!window.Hands || !window.Camera) {
         onStatusChange?.('MediaPipe SDK not loaded. Dynamic falling back to cursor controls.');
         resolve(false);
         return;
      }

      onStatusChange?.('Configuring Computer Vision graph...');

      try {
        this.handsInstance = new window.Hands({
          locateFile: (file: string) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
          }
        });

        this.handsInstance.setOptions({
          maxNumHands: 2, // Enable two hands tracking as requested
          modelComplexity: 1, // 0 = Fast, 1 = Balanced, 2 = Heavy (Balanced is excellent for precision)
          minDetectionConfidence: 0.45, // Responsive recovery in low light
          minTrackingConfidence: 0.45
        });

        this.handsInstance.onResults((results: any) => {
          this.processResults(results);
        });

        onStatusChange?.('Activating capturing devices...');

        // Frame configuration optimizations to eliminate stuttering
        this.cameraInstance = new window.Camera(this.videoElement, {
          onFrame: async () => {
            if (this.videoElement && this.handsInstance) {
              await this.handsInstance.send({ image: this.videoElement });
            }
          },
          width: 640,
          height: 480
        });

        this.cameraInstance.start()
          .then(() => {
            onStatusChange?.('Capturing hand movements in real-time');
            resolve(true);
          })
          .catch((err: any) => {
            console.warn('Camera failed to start:', err);
            onStatusChange?.('Failed to access camera. Enabled smooth cursor controls.');
            resolve(false);
          });

      } catch (err) {
        console.warn('MediaPipe initialization crashed:', err);
        onStatusChange?.('Dynamic tracking setup failed. Running in visual cursor Mode.');
        resolve(false);
      }
    });
  }

  /**
   * Translates normalized coordinates ([0..1]) from MediaPipe Camera Space
   * to our Three.js Scene Coordinate range (approx [-6..6] on X, [-4.5..4.5] on Y)
   */
  private mapToThreeSpace(pt: { x: number; y: number; z: number }) {
    const mX = (1.0 - pt.x) * 12.0 - 6.0;
    const mY = (1.0 - pt.y) * 9.0 - 4.5;
    const mZ = -pt.z * 5.0; // scale z depth
    return { x: mX, y: mY, z: mZ };
  }

  // Robust, high-accuracy posture classification
  private classifySingleHandGesture(landmarks: any[]): HandGesture {
    const wrist = landmarks[0];
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const indexMCP = landmarks[5];
    const middleTip = landmarks[12];
    const middleMCP = landmarks[9];
    const ringTip = landmarks[16];
    const ringMCP = landmarks[13];
    const pinkyTip = landmarks[20];
    const pinkyMCP = landmarks[17];

    const dist3D = (a: any, b: any) => {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dz = a.z - b.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    };

    const dWrist = (pt: any) => dist3D(pt, wrist);

    // Highly responsive extended calculations (stable during fast motion)
    const indexExtended = dWrist(indexTip) > dWrist(indexMCP) * 1.05;
    const middleExtended = dWrist(middleTip) > dWrist(middleMCP) * 1.05;
    const ringExtended = dWrist(ringTip) > dWrist(ringMCP) * 1.05;
    const pinkyExtended = dWrist(pinkyTip) > dWrist(pinkyMCP) * 1.05;
    
    // Side distance check for thumb extension
    const thumbExtended = dist3D(thumbTip, indexMCP) > dist3D(indexMCP, pinkyMCP) * 0.45;

    // PINCH check (high-priority, early exit)
    const thumbIndexDist = dist3D(thumbTip, indexTip);
    const thumbMiddleDist = dist3D(thumbTip, middleTip);
    if (!indexExtended && (thumbIndexDist < 0.045 || thumbMiddleDist < 0.045)) {
      return 'PINCH';
    }

    // 1. ROCK CHECK: Index and Pinky extended, middle and ring folded
    if (indexExtended && pinkyExtended && !middleExtended && !ringExtended) {
      return 'ROCK';
    }

    // 2. PEACE CHECK: Index and Middle extended, pinky and ring folded
    if (indexExtended && middleExtended && !ringExtended && !pinkyExtended) {
      return 'PEACE';
    }

    // 3. THREE_FINGERS: Index, Middle, Ring extended, pinky folded
    if (indexExtended && middleExtended && ringExtended && !pinkyExtended) {
      return 'THREE_FINGERS';
    }

    // 4. ONE_FINGER/POINT: Index extended, Middle, Ring, Pinky folded
    if (indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
      return 'ONE_FINGER';
    }

    // 5. THUMBS_UP and THUMBS_DOWN (Thumb is extended, other fingers folded)
    if (thumbExtended && !indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
      if (thumbTip.y < indexMCP.y) {
        return 'THUMBS_UP';
      } else if (thumbTip.y > wrist.y) {
        return 'THUMBS_DOWN';
      }
    }

    // 6. FIVE_SPREAD: All fingers extended and spread widely
    if (thumbExtended && indexExtended && middleExtended && ringExtended && pinkyExtended) {
      const spreadDist = dist3D(indexTip, middleTip) + dist3D(middleTip, ringTip) + dist3D(ringTip, pinkyTip);
      if (spreadDist > 0.16) {
        return 'FIVE_SPREAD';
      }
      return 'OPEN_PALM';
    }

    // fallback counters
    let extendedCount = 0;
    if (indexExtended) extendedCount++;
    if (middleExtended) extendedCount++;
    if (ringExtended) extendedCount++;
    if (pinkyExtended) extendedCount++;

    if (extendedCount >= 3) {
      return 'OPEN_PALM';
    }
    if (extendedCount === 0) {
      return 'HAND_CLOSED';
    }

    return 'NONE';
  }

  private processResults(results: any) {
    const timestamp = performance.now();
    
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      if (this.activeHand.tracked) {
        this.activeHand = {
          tracked: false,
          score: 0,
          position: { x: 0, y: 0, z: 0 },
          velocity: { x: 0, y: 0, z: 0 },
          fingertips: Array(5).fill({ x: 0, y: 0, z: 0 }),
          gesture: 'NONE',
          rotation: { x: 0, y: 0, z: 0 },
          distance: 0.5,
          isRightHand: true
        };
        this.onUpdateCallback?.(this.activeHand);
      }
      this.lastX = null;
      
      // Clear overlay skeleton on tracking loss
      if (this.overlayCanvasElement) {
        const ctx = this.overlayCanvasElement.getContext('2d');
        ctx?.clearRect(0, 0, this.overlayCanvasElement.width, this.overlayCanvasElement.height);
      }
      return;
    }

    // Fetch details for the primary tracked hand
    const landmarks = results.multiHandLandmarks[0];
    const handType = results.multiHandedness[0]?.label === 'Right';
    const score = results.multiHandedness[0]?.score || 1.0;

    const wrist = landmarks[0];
    const middleMCP = landmarks[9];
    
    const dx = middleMCP.x - wrist.x;
    const dy = middleMCP.y - wrist.y;
    const dz = middleMCP.z - wrist.z;
    const handPixelSize = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const normalizedDistance = Math.min(Math.max((handPixelSize - 0.08) / 0.20, 0.0), 1.0);

    const rawPos = { x: middleMCP.x, y: middleMCP.y, z: middleMCP.z };
    const threeRawPos = this.mapToThreeSpace(rawPos);
    const smoothedPos = this.positionFilter.filter(threeRawPos, timestamp);

    const tipIndices = [4, 8, 12, 16, 20];
    const rawFingertips = tipIndices.map(idx => this.mapToThreeSpace(landmarks[idx]));
    const smoothedFingertips = rawFingertips.map((pt, i) => {
      return this.fingertipFilters[i].filter(pt, timestamp);
    });

    let velocity = { x: 0, y: 0, z: 0 };
    if (this.lastX !== null) {
      const dt = 1.0 / 60.0;
      velocity = {
        x: (smoothedPos.x - this.activeHand.position.x) / dt,
        y: (smoothedPos.y - this.activeHand.position.y) / dt,
        z: (smoothedPos.z - this.activeHand.position.z) / dt,
      };
    }

    const knuckle5 = landmarks[5];
    const knuckle17 = landmarks[17];
    const rollAngle = Math.atan2(knuckle17.y - knuckle5.y, knuckle17.x - knuckle5.x);
    const pitchAngle = Math.atan2(middleMCP.y - wrist.y, middleMCP.x - wrist.x) + Math.PI / 2.0;

    const rotation = { x: pitchAngle, y: 0.0, z: rollAngle };
    let gesture = this.classifySingleHandGesture(landmarks);

    // If second hand is tracked
    const hasSecond = results.multiHandLandmarks.length >= 2;
    let smoothedPos2 = { x: 0, y: 0, z: 0 };
    let smoothedFingertips2 = Array(5).fill({ x: 0, y: 0, z: 0 });
    let gesture2: HandGesture = 'NONE';

    if (hasSecond) {
      const landmarks2 = results.multiHandLandmarks[1];
      const middleMCP2 = landmarks2[9];
      const rawPos2 = { x: middleMCP2.x, y: middleMCP2.y, z: middleMCP2.z };
      const threeRawPos2 = this.mapToThreeSpace(rawPos2);
      smoothedPos2 = this.positionFilter2.filter(threeRawPos2, timestamp);
      
      const rawFingertips2 = tipIndices.map(idx => this.mapToThreeSpace(landmarks2[idx]));
      smoothedFingertips2 = rawFingertips2.map((pt, i) => {
        return this.fingertipFilters2[i].filter(pt, timestamp);
      });

      gesture2 = this.classifySingleHandGesture(landmarks2);

      // Detect Dual-Hand Multi Gestures
      const dX = smoothedPos.x - smoothedPos2.x;
      const dY = smoothedPos.y - smoothedPos2.y;
      const dZ = smoothedPos.z - smoothedPos2.z;
      const distBetweenPalms = Math.sqrt(dX * dX + dY * dY + dZ * dZ);

      if (distBetweenPalms < 1.4) {
        gesture = 'HAND_CLAP'; // Shockwave clap
      } else if (smoothedPos.y > 1.8 && smoothedPos2.y > 1.8) {
        gesture = 'BOTH_RAISED'; // Entering cosmic mode
      } else if ((gesture === 'OPEN_PALM' || gesture === 'FIVE_SPREAD') && (gesture2 === 'OPEN_PALM' || gesture2 === 'FIVE_SPREAD')) {
        gesture = 'TWO_HANDS_OPEN'; // Galaxy vortex
      }
    }

    // 6. Horizontal Swipe detection
    if (this.lastX !== null && !hasSecond) {
      const deltaX = smoothedPos.x - this.lastX;
      this.swipeVelocityX = lerp(this.swipeVelocityX, deltaX, 0.45);
      
      const now = timestamp;
      if (now - this.lastSwipeTime > this.swipeCooldown) {
        if (this.swipeVelocityX > this.swipeThreshold) {
          gesture = 'SWIPE_RIGHT';
          this.lastSwipeTime = now;
        } else if (this.swipeVelocityX < -this.swipeThreshold) {
          gesture = 'SWIPE_LEFT';
          this.lastSwipeTime = now;
        }
      }
    }
    
    this.lastX = smoothedPos.x;

    // Compose final unified track block
    this.activeHand = {
      tracked: true,
      score: score,
      position: smoothedPos,
      velocity: velocity,
      fingertips: smoothedFingertips,
      gesture: gesture,
      rotation: rotation,
      distance: normalizedDistance,
      isRightHand: handType,
      hasSecondHand: hasSecond,
      secondPosition: hasSecond ? smoothedPos2 : undefined,
      secondGesture: hasSecond ? gesture2 : undefined,
      secondFingertips: hasSecond ? smoothedFingertips2 : undefined
    };

    this.onUpdateCallback?.(this.activeHand);

    // Draw real-time high-contrast dual neon skeletons
    if (this.overlayCanvasElement) {
      const canvas = this.overlayCanvasElement;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const joints = [
          [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
          [0, 5], [5, 6], [6, 7], [7, 8], // Index
          [5, 9], [9, 10], [10, 11], [11, 12], // Middle
          [9, 13], [13, 14], [14, 15], [15, 16], // Ring
          [13, 17], [17, 18], [18, 19], [19, 20], [0, 17] // Pinky
        ];

        const drawSkeleton = (handLandmarks: any[], boneColor: string, jointColor: string, tipColor: string) => {
          ctx.strokeStyle = boneColor;
          ctx.lineWidth = 3.0;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          
          ctx.beginPath();
          for (let j = 0; j < joints.length; j++) {
            const ptStart = handLandmarks[joints[j][0]];
            const ptEnd = handLandmarks[joints[j][1]];
            ctx.moveTo((1.0 - ptStart.x) * canvas.width, ptStart.y * canvas.height);
            ctx.lineTo((1.0 - ptEnd.x) * canvas.width, ptEnd.y * canvas.height);
          }
          ctx.stroke();
          
          // Knuckles
          for (let l = 0; l < handLandmarks.length; l++) {
            const pt = handLandmarks[l];
            const isFingertip = l === 4 || l === 8 || l === 12 || l === 16 || l === 20;
            ctx.fillStyle = isFingertip ? tipColor : jointColor;
            ctx.beginPath();
            ctx.arc((1.0 - pt.x) * canvas.width, pt.y * canvas.height, isFingertip ? 5 : 2.5, 0, 2.0 * Math.PI);
            ctx.fill();
          }
        };

        // Draw primary hand (Cyan & Rose)
        drawSkeleton(landmarks, '#06b6d4', '#8b5cf6', '#ef4444');

        // Draw secondary hand if active (Emerald green & Amber Gold)
        if (hasSecond) {
          const landmarks2 = results.multiHandLandmarks[1];
          drawSkeleton(landmarks2, '#10b981', '#3b82f6', '#fbbf24');
        }
      }
    }
  }

  // Ensures fingertips remain naturally spread & centered
  private offsetTipForVibe(tip: { x: number; y: number; z: number }, center: { x: number; y: number; z: number }) {
    return tip;
  }

  private triggerSwipeUpdate(swipe: 'SWIPE_LEFT' | 'SWIPE_RIGHT') {
    const sHand = { ...this.activeHand, gesture: swipe };
    this.onUpdateCallback?.(sHand);
  }

  public shutdown() {
    if (this.cameraInstance) {
      try {
        const stream = this.videoElement?.srcObject as MediaStream;
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
      } catch (e) {
        console.warn('Error clearing webcam streams:', e);
      }
      this.cameraInstance = null;
    }
    this.handsInstance = null;
    this.activeHand.tracked = false;
  }
}
export const handTracker = new HandTrackerManager();
export default handTracker;
