/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * LowPassFilter used internally by OneEuroFilter.
 */
class LowPassFilter {
  private y: number = 0;
  private isFirst: boolean = true;

  constructor() {}

  public filter(value: number, alpha: number): number {
    if (this.isFirst) {
      this.isFirst = false;
      this.y = value;
    } else {
      this.y = alpha * value + (1.0 - alpha) * this.y;
    }
    return this.y;
  }

  public lastValue(): number {
    return this.y;
  }
}

/**
 * 1-Euro Filter: High-frequency adaptive filter for noisy inputs in VR/MR.
 * Perfect for hand tracking as it minimizes jitter when static,
 * and eliminates delay / lag during broad active gestures.
 */
export class OneEuroFilter {
  private minCutoff: number;
  private beta: number;
  private dCutoff: number;
  
  private xFilter: LowPassFilter;
  private dxFilter: LowPassFilter;
  private lastTime: number = -1;

  constructor(minCutoff: number = 0.8, beta: number = 0.02, dCutoff: number = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.xFilter = new LowPassFilter();
    this.dxFilter = new LowPassFilter();
  }

  private alpha(cutoff: number, rate: number): number {
    const tau = 1.0 / (2.0 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau * rate);
  }

  public filter(value: number, timestamp: number): number {
    if (this.lastTime === -1) {
      this.lastTime = timestamp;
      return this.xFilter.filter(value, 1.0);
    }

    const dt = (timestamp - this.lastTime) / 1000.0; // In seconds
    if (dt <= 0) {
      return this.xFilter.lastValue();
    }
    
    this.lastTime = timestamp;
    const rate = 1.0 / dt;

    // Filter the derivative (velocity) to estimate speed
    const dx = (value - this.xFilter.lastValue()) * rate;
    const dAlpha = this.alpha(this.dCutoff, rate);
    const filteredDx = this.dxFilter.filter(dx, dAlpha);

    // Filter value with a dynamic cutoff frequency
    const cutoff = this.minCutoff + this.beta * Math.abs(filteredDx);
    const alpha = this.alpha(cutoff, rate);
    
    return this.xFilter.filter(value, alpha);
  }
}

/**
 * 3D vector filter using 1-Euro Filter instances for x, y, and z.
 */
export class OneEuroFilter3D {
  private filterX: OneEuroFilter;
  private filterY: OneEuroFilter;
  private filterZ: OneEuroFilter;

  constructor(minCutoff: number = 0.8, beta: number = 0.03, dCutoff: number = 1.0) {
    this.filterX = new OneEuroFilter(minCutoff, beta, dCutoff);
    this.filterY = new OneEuroFilter(minCutoff, beta, dCutoff);
    this.filterZ = new OneEuroFilter(minCutoff, beta, dCutoff);
  }

  public filter(v: { x: number; y: number; z: number }, timestamp: number): { x: number; y: number; z: number } {
    return {
      x: this.filterX.filter(v.x, timestamp),
      y: this.filterY.filter(v.y, timestamp),
      z: this.filterZ.filter(v.z, timestamp)
    };
  }
}

/**
 * Fast responsive linear interpolation helper.
 */
export function lerp(start: number, end: number, amt: number): number {
  return (1 - amt) * start + amt * end;
}
