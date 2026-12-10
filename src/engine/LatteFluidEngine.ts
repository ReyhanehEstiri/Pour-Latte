import {
  CERAMIC_GLAZES,
  DRINK_BASES,
  DUST_POWDERS,
  DrinkBaseId,
  DustPowderId,
  PourAction,
  StencilPatternId,
  VesselConfig,
} from '../types/coffee';

const N = 168; // 168x168 high-definition fluid grid for silky microfoam petals & crisp crema marbling
const SIZE = N * N;
const CENTER = (N - 1) * 0.5;
const RADIUS = N * 0.468;

export interface SnapshotState {
  foam: Float32Array;
  mix: Float32Array;
  choc: Float32Array;
  caramel: Float32Array;
  dust: Float32Array;
  dustR: Float32Array;
  dustG: Float32Array;
  dustB: Float32Array;
  fillLevel: number;
  actionsCount: number;
}

export class LatteFluidEngine {
  public readonly n = N;
  private vx = new Float32Array(SIZE);
  private vy = new Float32Array(SIZE);
  private vxTmp = new Float32Array(SIZE);
  private vyTmp = new Float32Array(SIZE);
  private p = new Float32Array(SIZE);
  private div = new Float32Array(SIZE);
  private curl = new Float32Array(SIZE);

  private foam = new Float32Array(SIZE);
  private foamTmp = new Float32Array(SIZE);
  private mix = new Float32Array(SIZE);
  private mixTmp = new Float32Array(SIZE);
  private choc = new Float32Array(SIZE);
  private chocTmp = new Float32Array(SIZE);
  private caramel = new Float32Array(SIZE);
  private caramelTmp = new Float32Array(SIZE);
  private dust = new Float32Array(SIZE);
  private dustTmp = new Float32Array(SIZE);
  private dustR = new Float32Array(SIZE);
  private dustG = new Float32Array(SIZE);
  private dustB = new Float32Array(SIZE);
  private dustRTmp = new Float32Array(SIZE);
  private dustGTmp = new Float32Array(SIZE);
  private dustBTmp = new Float32Array(SIZE);

  private mask = new Uint8Array(SIZE);
  private cremaNoise = new Float32Array(SIZE);
  private radialDist = new Float32Array(SIZE);

  public baseId: DrinkBaseId = 'espresso';
  public fillLevel = 0.36;
  public usedChocSauce = false;
  public usedCaramelSauce = false;
  public usedDusting: DustPowderId | null = null;

  private offscreenCanvas: HTMLCanvasElement;
  private offscreenCtx: CanvasRenderingContext2D;
  private imgData: ImageData;

  constructor() {
    this.offscreenCanvas = document.createElement('canvas');
    this.offscreenCanvas.width = N;
    this.offscreenCanvas.height = N;
    const ctx = this.offscreenCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for LatteFluidEngine');
    }
    this.offscreenCtx = ctx;
    this.imgData = ctx.createImageData(N, N);
    this.buildCupMaskAndNoise();
    this.reset('espresso');
  }

  private buildCupMaskAndNoise() {
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        const dx = x - CENTER;
        const dy = y - CENTER;
        const r = Math.hypot(dx, dy) / RADIUS;
        this.radialDist[idx] = r;
        this.mask[idx] = r <= 1.0 ? 1 : 0;

        const angle = Math.atan2(dy, dx);
        const swirl =
          Math.sin(r * 13.0 + angle * 2.0) * 0.42 +
          Math.cos(x * 0.17 - y * 0.15) * 0.33 +
          Math.sin(x * 0.41 + y * 0.35) * 0.25;
        this.cremaNoise[idx] = swirl;
      }
    }
  }

  public reset(baseId: DrinkBaseId = this.baseId) {
    this.baseId = baseId;
    this.vx.fill(0);
    this.vy.fill(0);
    this.foam.fill(0);
    this.mix.fill(0);
    this.choc.fill(0);
    this.caramel.fill(0);
    this.dust.fill(0);
    this.dustR.fill(0);
    this.dustG.fill(0);
    this.dustB.fill(0);
    this.fillLevel = 0.36;
    this.usedChocSauce = false;
    this.usedCaramelSauce = false;
    this.usedDusting = null;
  }

  public captureSnapshot(actionsCount: number): SnapshotState {
    return {
      foam: new Float32Array(this.foam),
      mix: new Float32Array(this.mix),
      choc: new Float32Array(this.choc),
      caramel: new Float32Array(this.caramel),
      dust: new Float32Array(this.dust),
      dustR: new Float32Array(this.dustR),
      dustG: new Float32Array(this.dustG),
      dustB: new Float32Array(this.dustB),
      fillLevel: this.fillLevel,
      actionsCount,
    };
  }

  public restoreSnapshot(snap: SnapshotState) {
    this.vx.fill(0);
    this.vy.fill(0);
    this.foam.set(snap.foam);
    this.mix.set(snap.mix);
    this.choc.set(snap.choc);
    this.caramel.set(snap.caramel);
    this.dust.set(snap.dust);
    this.dustR.set(snap.dustR);
    this.dustG.set(snap.dustG);
    this.dustB.set(snap.dustB);
    this.fillLevel = snap.fillLevel;
  }

  /**
   * Realistic barista free-pour fluid injection:
   * - Low spout (height ~ 0..0.48): lays luminous microfoam with strong outward radial bloom & gentle forward momentum,
   *   wrapping prior rings into crisp tulip petals & rosetta leaves.
   * - High stream (height ~ 0.55..1.0): pierces cleanly beneath crema, blends base color softly, and creates a
   *   narrow directional wake that pulls foam into a sharp heart or tulip stem when cutting through.
   */
  public applyPour(
    nx: number,
    ny: number,
    moveVx: number,
    moveVy: number,
    height: number,
    flow: number
  ) {
    const gx = CENTER + nx * RADIUS;
    const gy = CENTER + ny * RADIUS;
    if (Math.hypot(nx, ny) > 0.96) return;

    const lowFactor = Math.max(0, Math.min(1, 1 - height * 1.45));
    const highFactor = Math.max(0, Math.min(1, (height - 0.35) / 0.65));

    const baseRad = (6.2 + flow * 11.2) * (0.58 + lowFactor * 0.58);
    const pushRad = baseRad * 2.35;
    const rCeil = Math.ceil(pushRad) + 1;

    const minX = Math.max(1, Math.floor(gx - rCeil));
    const maxX = Math.min(N - 2, Math.ceil(gx + rCeil));
    const minY = Math.max(1, Math.floor(gy - rCeil));
    const maxY = Math.min(N - 2, Math.ceil(gy + rCeil));

    const speed = Math.hypot(moveVx, moveVy);
    const dirX = speed > 0.0008 ? moveVx / speed : 0;
    const dirY = speed > 0.0008 ? moveVy / speed : -1;

    // Radial bloom pushes existing foam outward around the incoming milk orb
    const radialForce = (1.65 + flow * 2.85) * (0.4 + lowFactor * 1.05);
    // Directional wake pulls existing foam cleanly behind the spout (creates heart tips & tulip stems!)
    const wakeForce = (1.1 + flow * 1.85) * (0.85 + highFactor * 1.25);

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = y * N + x;
        if (!this.mask[idx]) continue;

        const dx = x - gx;
        const dy = y - gy;
        const dist = Math.hypot(dx, dy);

        if (dist < pushRad) {
          const normDist = dist / pushRad;
          const falloff = (1 - normDist) * (1 - normDist);
          const invDist = dist > 0.35 ? 1 / dist : 0;

          // Subtle forward jet along pitcher spout angle (upward-left to center by default) + hand movement
          const radialSign = highFactor > 0.65 ? 0.28 : 1.0;
          this.vx[idx] +=
            (dx * invDist * radialForce * radialSign + moveVx * wakeForce * 16.5 + dirX * 0.32 * flow) *
            falloff;
          this.vy[idx] +=
            (dy * invDist * radialForce * radialSign + moveVy * wakeForce * 16.5 + dirY * 0.32 * flow) *
            falloff;

          if (dist < baseRad) {
            const inner = 1 - dist / baseRad;
            const smooth = inner * inner * (3 - 2 * inner);

            if (lowFactor > 0.05) {
              // Crisp luminous white microfoam on the surface
              const deposit = smooth * lowFactor * (0.42 + flow * 0.36);
              this.foam[idx] = Math.min(1, this.foam[idx] + deposit * (1 - this.foam[idx] * 0.5));
            }

            if (highFactor > 0.08) {
              // High stream sinks beneath crema, warming canvas and cleanly slicing surface foam
              this.mix[idx] = Math.min(0.86, this.mix[idx] + smooth * highFactor * 0.13 * flow);
              if (highFactor > 0.52) {
                this.foam[idx] = Math.max(0, this.foam[idx] - smooth * (highFactor - 0.48) * 0.32);
              }
            }
          }
        }
      }
    }

    this.fillLevel = Math.min(1, this.fillLevel + 0.002 * (0.4 + flow * 0.8));
  }

  public applyEtch(nx: number, ny: number, moveVx: number, moveVy: number, width: number) {
    const gx = CENTER + nx * RADIUS;
    const gy = CENTER + ny * RADIUS;
    if (Math.hypot(nx, ny) > 0.96) return;

    const rad = 3.0 + width * 5.2;
    const rCeil = Math.ceil(rad) + 1;
    const minX = Math.max(1, Math.floor(gx - rCeil));
    const maxX = Math.min(N - 2, Math.ceil(gx + rCeil));
    const minY = Math.max(1, Math.floor(gy - rCeil));
    const maxY = Math.min(N - 2, Math.ceil(gy + rCeil));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = y * N + x;
        if (!this.mask[idx]) continue;
        const dist = Math.hypot(x - gx, y - gy);
        if (dist < rad) {
          const w = Math.pow(1 - dist / rad, 1.45);
          this.vx[idx] += moveVx * 42 * w;
          this.vy[idx] += moveVy * 42 * w;
        }
      }
    }
  }

  public applyFoamSpoon(nx: number, ny: number, radiusNorm: number) {
    const gx = CENTER + nx * RADIUS;
    const gy = CENTER + ny * RADIUS;
    if (Math.hypot(nx, ny) > 0.94) return;

    const rad = 5.2 + radiusNorm * 11.0;
    const rCeil = Math.ceil(rad) + 2;
    const minX = Math.max(1, Math.floor(gx - rCeil));
    const maxX = Math.min(N - 2, Math.ceil(gx + rCeil));
    const minY = Math.max(1, Math.floor(gy - rCeil));
    const maxY = Math.min(N - 2, Math.ceil(gy + rCeil));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = y * N + x;
        if (!this.mask[idx]) continue;
        const dx = x - gx;
        const dy = y - gy;
        const dist = Math.hypot(dx, dy);
        if (dist < rad * 1.45) {
          const inv = dist > 0.2 ? 1 / dist : 0;
          const push = Math.max(0, 1 - dist / (rad * 1.45));
          this.vx[idx] += dx * inv * push * 0.72;
          this.vy[idx] += dy * inv * push * 0.72;
        }
        if (dist < rad) {
          const edge = Math.min(1, (rad - dist) / 2.4);
          this.foam[idx] = Math.min(1, Math.max(this.foam[idx], edge * 0.99));
        }
      }
    }
  }

  public applySauce(
    sauce: 'choc' | 'caramel',
    nx: number,
    ny: number,
    moveVx: number,
    moveVy: number
  ) {
    const gx = CENTER + nx * RADIUS;
    const gy = CENTER + ny * RADIUS;
    if (Math.hypot(nx, ny) > 0.95) return;

    if (sauce === 'choc') this.usedChocSauce = true;
    else this.usedCaramelSauce = true;

    const target = sauce === 'choc' ? this.choc : this.caramel;
    const rad = 2.8;
    const minX = Math.max(1, Math.floor(gx - 4));
    const maxX = Math.min(N - 2, Math.ceil(gx + 4));
    const minY = Math.max(1, Math.floor(gy - 4));
    const maxY = Math.min(N - 2, Math.ceil(gy + 4));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = y * N + x;
        if (!this.mask[idx]) continue;
        const dist = Math.hypot(x - gx, y - gy);
        if (dist < rad) {
          const w = 1 - dist / rad;
          target[idx] = Math.min(1, target[idx] + w * 0.88);
          this.vx[idx] += moveVx * 4.5 * w;
          this.vy[idx] += moveVy * 4.5 * w;
        }
      }
    }
  }

  public applyStencil(
    pattern: StencilPatternId,
    powderId: DustPowderId,
    scale: number,
    rotationDeg: number
  ) {
    const powder = DUST_POWDERS.find((p) => p.id === powderId) ?? DUST_POWDERS[0];
    this.usedDusting = powderId;

    const temp = document.createElement('canvas');
    temp.width = N;
    temp.height = N;
    const ctx = temp.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, N, N);
    ctx.save();
    ctx.translate(CENTER, CENTER);
    ctx.rotate((rotationDeg * Math.PI) / 180);
    const s = RADIUS * 0.68 * scale;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    drawStencilShape(ctx, pattern, s);
    ctx.restore();

    const maskData = ctx.getImageData(0, 0, N, N).data;
    const [pr, pg, pb] = powder.rgb;

    for (let i = 0; i < SIZE; i++) {
      if (!this.mask[i]) continue;
      const alpha = maskData[i * 4 + 3] / 255;
      if (alpha > 0.08) {
        const grain = 0.62 + 0.38 * Math.sin(i * 12.9898) * Math.cos(i * 78.233);
        const amount = Math.min(0.92, alpha * (0.72 + Math.abs(grain) * 0.25));
        const prev = this.dust[i];
        const next = Math.min(0.94, prev + amount * (1 - prev * 0.6));
        const blend = amount / Math.max(0.001, next);
        this.dustR[i] = this.dustR[i] * (1 - blend) + pr * blend;
        this.dustG[i] = this.dustG[i] * (1 - blend) + pg * blend;
        this.dustB[i] = this.dustB[i] * (1 - blend) + pb * blend;
        this.dust[i] = next;
      }
    }
  }

  public executeAction(action: PourAction) {
    switch (action.type) {
      case 'pour':
        this.applyPour(action.nx, action.ny, action.vx, action.vy, action.height, action.flow);
        break;
      case 'etch':
        this.applyEtch(action.nx, action.ny, action.vx, action.vy, action.width);
        break;
      case 'spoon':
        this.applyFoamSpoon(action.nx, action.ny, action.radius);
        break;
      case 'sauce':
        this.applySauce(action.sauce, action.nx, action.ny, action.vx, action.vy);
        break;
      case 'stencil':
        this.applyStencil(action.pattern, action.powder, action.scale, action.rotation);
        break;
    }
  }

  /** Step 2D incompressible fluid simulation with gentle vorticity confinement for organic milk curls */
  public step(dt = 0.88) {
    let maxVel = 0;
    for (let i = 0; i < SIZE; i++) {
      const m = Math.abs(this.vx[i]) + Math.abs(this.vy[i]);
      if (m > maxVel) maxVel = m;
    }
    if (maxVel < 0.002) return;

    this.applyVorticityConfinement(0.14);
    this.enforceCupBoundary();
    this.projectVelocity(13);

    this.advectField(this.vx, this.vxTmp, dt, 0.925);
    this.advectField(this.vy, this.vyTmp, dt, 0.925);
    this.vx.set(this.vxTmp);
    this.vy.set(this.vyTmp);

    this.enforceCupBoundary();
    this.projectVelocity(11);

    this.advectField(this.foam, this.foamTmp, dt, 0.9996);
    this.foam.set(this.foamTmp);

    this.advectField(this.mix, this.mixTmp, dt, 0.9997);
    this.mix.set(this.mixTmp);

    if (this.usedChocSauce) {
      this.advectField(this.choc, this.chocTmp, dt, 0.9992);
      this.choc.set(this.chocTmp);
    }
    if (this.usedCaramelSauce) {
      this.advectField(this.caramel, this.caramelTmp, dt, 0.9992);
      this.caramel.set(this.caramelTmp);
    }
    if (this.usedDusting) {
      this.advectField(this.dust, this.dustTmp, dt, 0.9988);
      this.advectField(this.dustR, this.dustRTmp, dt, 1.0);
      this.advectField(this.dustG, this.dustGTmp, dt, 1.0);
      this.advectField(this.dustB, this.dustBTmp, dt, 1.0);
      this.dust.set(this.dustTmp);
      this.dustR.set(this.dustRTmp);
      this.dustG.set(this.dustGTmp);
      this.dustB.set(this.dustBTmp);
    }

    // Silky damped glide so milk settles smoothly like real steamed microfoam
    for (let i = 0; i < SIZE; i++) {
      this.vx[i] *= 0.895;
      this.vy[i] *= 0.895;
    }
  }

  /** Preserves delicate swirling vortices around petals & rosetta wings */
  private applyVorticityConfinement(strength: number) {
    for (let y = 1; y < N - 1; y++) {
      const row = y * N;
      for (let x = 1; x < N - 1; x++) {
        const idx = row + x;
        if (!this.mask[idx]) {
          this.curl[idx] = 0;
          continue;
        }
        this.curl[idx] =
          0.5 * (this.vy[idx + 1] - this.vy[idx - 1] - (this.vx[idx + N] - this.vx[idx - N]));
      }
    }

    for (let y = 2; y < N - 2; y++) {
      const row = y * N;
      for (let x = 2; x < N - 2; x++) {
        const idx = row + x;
        if (!this.mask[idx]) continue;
        const dwDx = Math.abs(this.curl[idx + 1]) - Math.abs(this.curl[idx - 1]);
        const dwDy = Math.abs(this.curl[idx + N]) - Math.abs(this.curl[idx - N]);
        const len = Math.hypot(dwDx, dwDy) + 1e-5;
        const nx = dwDx / len;
        const ny = dwDy / len;
        const c = this.curl[idx];
        this.vx[idx] += ny * c * strength;
        this.vy[idx] -= nx * c * strength;
      }
    }
  }

  private enforceCupBoundary() {
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        if (!this.mask[idx]) {
          this.vx[idx] = 0;
          this.vy[idx] = 0;
        } else if (this.radialDist[idx] > 0.945) {
          const dx = (x - CENTER) / RADIUS;
          const dy = (y - CENTER) / RADIUS;
          const dot = this.vx[idx] * dx + this.vy[idx] * dy;
          if (dot > 0) {
            this.vx[idx] -= dot * dx * 1.12;
            this.vy[idx] -= dot * dy * 1.12;
          }
          this.vx[idx] *= 0.85;
          this.vy[idx] *= 0.85;
        }
      }
    }
  }

  private projectVelocity(iterations: number) {
    for (let y = 1; y < N - 1; y++) {
      const row = y * N;
      for (let x = 1; x < N - 1; x++) {
        const idx = row + x;
        if (!this.mask[idx]) {
          this.div[idx] = 0;
          this.p[idx] = 0;
          continue;
        }
        this.div[idx] =
          -0.5 *
          (this.vx[idx + 1] -
            this.vx[idx - 1] +
            this.vy[idx + N] -
            this.vy[idx - N]);
        this.p[idx] = 0;
      }
    }

    for (let k = 0; k < iterations; k++) {
      for (let y = 1; y < N - 1; y++) {
        const row = y * N;
        for (let x = 1; x < N - 1; x++) {
          const idx = row + x;
          if (!this.mask[idx]) continue;
          this.p[idx] =
            (this.div[idx] +
              this.p[idx - 1] +
              this.p[idx + 1] +
              this.p[idx - N] +
              this.p[idx + N]) *
            0.25;
        }
      }
    }

    for (let y = 1; y < N - 1; y++) {
      const row = y * N;
      for (let x = 1; x < N - 1; x++) {
        const idx = row + x;
        if (!this.mask[idx]) continue;
        this.vx[idx] -= 0.5 * (this.p[idx + 1] - this.p[idx - 1]);
        this.vy[idx] -= 0.5 * (this.p[idx + N] - this.p[idx - N]);
      }
    }
  }

  private advectField(src: Float32Array, dst: Float32Array, dt: number, decay: number) {
    for (let y = 1; y < N - 1; y++) {
      const row = y * N;
      for (let x = 1; x < N - 1; x++) {
        const idx = row + x;
        if (!this.mask[idx]) {
          dst[idx] = 0;
          continue;
        }
        let px = x - this.vx[idx] * dt;
        let py = y - this.vy[idx] * dt;

        const dx = px - CENTER;
        const dy = py - CENTER;
        const dist = Math.hypot(dx, dy);
        if (dist > RADIUS - 1) {
          const scale = (RADIUS - 1) / dist;
          px = CENTER + dx * scale;
          py = CENTER + dy * scale;
        }

        const x0 = Math.floor(px);
        const y0 = Math.floor(py);
        const x1 = Math.min(N - 1, x0 + 1);
        const y1 = Math.min(N - 1, y0 + 1);
        const sx = px - x0;
        const sy = py - y0;

        const i00 = y0 * N + x0;
        const i10 = y0 * N + x1;
        const i01 = y1 * N + x0;
        const i11 = y1 * N + x1;

        const top = src[i00] * (1 - sx) + src[i10] * sx;
        const bot = src[i01] * (1 - sx) + src[i11] * sx;
        dst[idx] = (top * (1 - sy) + bot * sy) * decay;
      }
    }
  }

  /** Render studio cup + saucer + handle + luminous fluid surface */
  public renderToCanvas(
    targetCtx: CanvasRenderingContext2D,
    width: number,
    height: number,
    vessel: VesselConfig
  ) {
    const base = DRINK_BASES.find((b) => b.id === this.baseId) ?? DRINK_BASES[0];
    const outerGlaze = CERAMIC_GLAZES.find((g) => g.id === vessel.outerGlazeId) ?? CERAMIC_GLAZES[0];
    const innerGlaze = CERAMIC_GLAZES.find((g) => g.id === vessel.innerGlazeId) ?? CERAMIC_GLAZES[0];

    const data = this.imgData.data;
    const [deepR, deepG, deepB] = base.cremaDeep;
    const [rimR, rimG, rimB] = base.cremaRim;
    const [mixR, mixG, mixB] = base.mixedCrema;
    const [foamR, foamG, foamB] = base.foamTint;

    for (let i = 0; i < SIZE; i++) {
      const p4 = i * 4;
      if (!this.mask[i]) {
        data[p4 + 3] = 0;
        continue;
      }

      const rDist = this.radialDist[i];
      const rimGlow = Math.pow(rDist, 2.0) * 0.72;
      const noise = this.cremaNoise[i] * 7.5;

      let r = deepR + (rimR - deepR) * rimGlow + noise;
      let g = deepG + (rimG - deepG) * rimGlow + noise * 0.8;
      let b = deepB + (rimB - deepB) * rimGlow + noise * 0.6;

      const m = this.mix[i];
      if (m > 0.002) {
        r = r * (1 - m) + mixR * m;
        g = g * (1 - m) + mixG * m;
        b = b * (1 - m) + mixB * m;
      }

      const fRaw = this.foam[i];
      if (fRaw > 0.002) {
        // Silky high-contrast latte microfoam curve with soft golden feather edge
        const f = Math.min(1, Math.pow(fRaw, 0.78) * 1.08);
        r = r * (1 - f) + foamR * f;
        g = g * (1 - f) + foamG * f;
        b = b * (1 - f) + foamB * f;
      }

      const ch = this.choc[i];
      if (ch > 0.01) {
        const a = Math.min(0.95, ch);
        r = r * (1 - a) + 42 * a;
        g = g * (1 - a) + 20 * a;
        b = b * (1 - a) + 12 * a;
      }

      const ca = this.caramel[i];
      if (ca > 0.01) {
        const a = Math.min(0.92, ca);
        r = r * (1 - a) + 194 * a;
        g = g * (1 - a) + 118 * a;
        b = b * (1 - a) + 40 * a;
      }

      const d = this.dust[i];
      if (d > 0.01) {
        const a = Math.min(0.92, d);
        r = r * (1 - a) + this.dustR[i] * a;
        g = g * (1 - a) + this.dustG[i] * a;
        b = b * (1 - a) + this.dustB[i] * a;
      }

      const meniscus = rDist > 0.87 ? ((rDist - 0.87) / 0.13) * 0.28 : 0;
      const shade = 1 - meniscus;

      data[p4] = Math.max(0, Math.min(255, r * shade));
      data[p4 + 1] = Math.max(0, Math.min(255, g * shade));
      data[p4 + 2] = Math.max(0, Math.min(255, b * shade));
      data[p4 + 3] = 255;
    }

    this.offscreenCtx.putImageData(this.imgData, 0, 0);

    targetCtx.clearRect(0, 0, width, height);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const styleScale = vessel.style === 'bowl' ? 1.05 : vessel.style === 'cortado' ? 0.88 : 0.98;
    const outerR = Math.min(width, height) * 0.355 * styleScale;
    const rimThickness = vessel.style === 'cortado' ? outerR * 0.065 : outerR * 0.095;
    const liquidR = outerR - rimThickness;
    const saucerR = outerR * 1.29;

    // Dramatic dark-table ambient occlusion under saucer
    if (vessel.style !== 'cortado') {
      targetCtx.save();
      targetCtx.beginPath();
      targetCtx.arc(cx + 10, cy + 16, saucerR * 1.02, 0, Math.PI * 2);
      targetCtx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      targetCtx.filter = 'blur(20px)';
      targetCtx.fill();
      targetCtx.restore();

      // Sculpted Ceramic Saucer
      const saucerGrad = targetCtx.createRadialGradient(
        cx - saucerR * 0.28,
        cy - saucerR * 0.28,
        outerR * 0.45,
        cx,
        cy,
        saucerR
      );
      saucerGrad.addColorStop(0, outerGlaze.rimHighlight);
      saucerGrad.addColorStop(0.72, outerGlaze.outerHex);
      saucerGrad.addColorStop(1, outerGlaze.shadowHex);

      targetCtx.beginPath();
      targetCtx.arc(cx, cy, saucerR, 0, Math.PI * 2);
      targetCtx.fillStyle = saucerGrad;
      targetCtx.fill();

      // Saucer inner well ring
      targetCtx.beginPath();
      targetCtx.arc(cx, cy, outerR * 1.08, 0, Math.PI * 2);
      targetCtx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
      targetCtx.lineWidth = 1.5;
      targetCtx.stroke();
    }

    // Cup drop shadow onto saucer/dark table
    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.arc(cx + 7, cy + 12, outerR * 1.03, 0, Math.PI * 2);
    targetCtx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    targetCtx.filter = 'blur(12px)';
    targetCtx.fill();
    targetCtx.restore();

    // Rotatable Ceramic Cup Handle
    if (vessel.style !== 'cortado') {
      targetCtx.save();
      targetCtx.translate(cx, cy);
      targetCtx.rotate((vessel.handleAngle * Math.PI) / 180);

      targetCtx.beginPath();
      targetCtx.roundRect(outerR * 0.85, -outerR * 0.11 + 7, outerR * 0.37, outerR * 0.22, outerR * 0.11);
      targetCtx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      targetCtx.filter = 'blur(6px)';
      targetCtx.fill();
      targetCtx.filter = 'none';

      const handleGrad = targetCtx.createLinearGradient(0, -outerR * 0.12, 0, outerR * 0.12);
      handleGrad.addColorStop(0, outerGlaze.rimHighlight);
      handleGrad.addColorStop(0.55, outerGlaze.outerHex);
      handleGrad.addColorStop(1, outerGlaze.shadowHex);

      targetCtx.beginPath();
      targetCtx.roundRect(outerR * 0.82, -outerR * 0.115, outerR * 0.39, outerR * 0.23, outerR * 0.115);
      targetCtx.fillStyle = handleGrad;
      targetCtx.fill();
      targetCtx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
      targetCtx.lineWidth = 1;
      targetCtx.stroke();

      targetCtx.beginPath();
      targetCtx.moveTo(outerR * 0.94, -outerR * 0.03);
      targetCtx.lineTo(outerR * 1.12, -outerR * 0.03);
      targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      targetCtx.lineWidth = 3;
      targetCtx.lineCap = 'round';
      targetCtx.stroke();
      targetCtx.restore();
    }

    // Outer ceramic cup wall
    const outerGrad = targetCtx.createLinearGradient(
      cx - outerR,
      cy - outerR,
      cx + outerR,
      cy + outerR
    );
    outerGrad.addColorStop(0, outerGlaze.rimHighlight);
    outerGrad.addColorStop(0.45, outerGlaze.outerHex);
    outerGrad.addColorStop(1, outerGlaze.shadowHex);

    targetCtx.beginPath();
    targetCtx.arc(cx, cy, outerR, 0, Math.PI * 2);
    targetCtx.fillStyle = outerGrad;
    targetCtx.fill();

    // Inner ceramic lip bevel
    const innerRimGrad = targetCtx.createLinearGradient(
      cx - outerR,
      cy - outerR,
      cx + outerR,
      cy + outerR
    );
    innerRimGrad.addColorStop(0, innerGlaze.shadowHex);
    innerRimGrad.addColorStop(0.5, innerGlaze.outerHex);
    innerRimGrad.addColorStop(1, innerGlaze.rimHighlight);

    targetCtx.beginPath();
    targetCtx.arc(cx, cy, outerR - rimThickness * 0.42, 0, Math.PI * 2);
    targetCtx.fillStyle = innerRimGrad;
    targetCtx.fill();

    // Clipped coffee surface
    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.arc(cx, cy, liquidR, 0, Math.PI * 2);
    targetCtx.clip();

    const drawScale = liquidR / RADIUS;
    const drawW = N * drawScale;
    const drawH = N * drawScale;
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.imageSmoothingQuality = 'high';
    targetCtx.drawImage(this.offscreenCanvas, cx - drawW * 0.5, cy - drawH * 0.5, drawW, drawH);

    // Overhead café spotlight gloss reflection on steamed microfoam
    const gloss = targetCtx.createRadialGradient(
      cx - liquidR * 0.34,
      cy - liquidR * 0.36,
      liquidR * 0.02,
      cx - liquidR * 0.3,
      cy - liquidR * 0.32,
      liquidR * 0.56
    );
    gloss.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
    gloss.addColorStop(0.45, 'rgba(255, 255, 255, 0.05)');
    gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
    targetCtx.fillStyle = gloss;
    targetCtx.fillRect(cx - liquidR, cy - liquidR, liquidR * 2, liquidR * 2);

    targetCtx.restore();

    // Rim specular highlight
    targetCtx.beginPath();
    targetCtx.arc(cx, cy, outerR - rimThickness * 0.25, -Math.PI * 0.85, -Math.PI * 0.15);
    targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
    targetCtx.lineWidth = 2;
    targetCtx.lineCap = 'round';
    targetCtx.stroke();
  }
}

export function drawStencilShape(
  ctx: CanvasRenderingContext2D,
  pattern: StencilPatternId,
  s: number
) {
  switch (pattern) {
    case 'snowflake': {
      ctx.lineWidth = Math.max(2, s * 0.085);
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -s);
        ctx.moveTo(0, -s * 0.55);
        ctx.lineTo(-s * 0.24, -s * 0.78);
        ctx.moveTo(0, -s * 0.55);
        ctx.lineTo(s * 0.24, -s * 0.78);
        ctx.moveTo(0, -s * 0.3);
        ctx.lineTo(-s * 0.16, -s * 0.46);
        ctx.moveTo(0, -s * 0.3);
        ctx.lineTo(s * 0.16, -s * 0.46);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pine_tree': {
      const tiers = [
        { yTop: -s * 0.95, yBot: -s * 0.28, halfW: s * 0.42 },
        { yTop: -s * 0.52, yBot: s * 0.18, halfW: s * 0.62 },
        { yTop: -s * 0.08, yBot: s * 0.62, halfW: s * 0.8 },
      ];
      for (const tier of tiers) {
        ctx.beginPath();
        ctx.moveTo(0, tier.yTop);
        ctx.lineTo(tier.halfW, tier.yBot);
        ctx.lineTo(-tier.halfW, tier.yBot);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(-s * 0.14, s * 0.58, s * 0.28, s * 0.35);
      break;
    }
    case 'crescent': {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.82, 0.28 * Math.PI, 1.72 * Math.PI);
      ctx.arc(s * 0.34, 0, s * 0.66, 1.56 * Math.PI, 0.44 * Math.PI, true);
      ctx.closePath();
      ctx.fill();
      const stars = [
        [s * 0.45, -s * 0.34, s * 0.16],
        [s * 0.62, s * 0.12, s * 0.11],
      ];
      for (const [sx, sy, sr] of stars) {
        drawStarPath(ctx, sx, sy, 4, sr, sr * 0.35);
        ctx.fill();
      }
      break;
    }
    case 'heart_wreath': {
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);
        ctx.translate(0, -s * 0.68);
        drawSmallHeart(ctx, s * 0.22);
        ctx.restore();
      }
      break;
    }
    case 'starburst': {
      drawStarPath(ctx, 0, 0, 8, s * 0.92, s * 0.34);
      ctx.fill();
      break;
    }
    case 'leaf_crown': {
      ctx.lineWidth = Math.max(1.8, s * 0.06);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.72, side === 1 ? -0.35 * Math.PI : 0.65 * Math.PI, side === 1 ? 0.35 * Math.PI : 1.35 * Math.PI);
        ctx.stroke();
        for (let i = -2; i <= 2; i++) {
          const ang = (side === 1 ? 0 : Math.PI) + i * 0.24;
          const lx = Math.cos(ang) * s * 0.72;
          const ly = Math.sin(ang) * s * 0.72;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(ang + (side === 1 ? -0.55 : 0.55));
          ctx.beginPath();
          ctx.ellipse(0, -s * 0.14, s * 0.09, s * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      break;
    }
  }
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawSmallHeart(ctx: CanvasRenderingContext2D, size: number) {
  ctx.beginPath();
  ctx.moveTo(0, size * 0.4);
  ctx.bezierCurveTo(-size, -size * 0.2, -size * 0.55, -size * 0.95, 0, -size * 0.35);
  ctx.bezierCurveTo(size * 0.55, -size * 0.95, size, -size * 0.2, 0, size * 0.4);
  ctx.closePath();
  ctx.fill();
}

/** Realistic demo PourAction sequences (Heart, 3-Stack Tulip, Rosetta, Swan) */
export function generateDemoPourActions(pattern: 'heart' | 'tulip' | 'rosetta' | 'swan'): PourAction[] {
  const actions: PourAction[] = [];
  let t = 0;

  if (pattern === 'heart') {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      actions.push({
        type: 'pour',
        t: (t += 22),
        nx: Math.cos(a) * 0.26,
        ny: Math.sin(a) * 0.26,
        vx: -Math.sin(a) * 0.03,
        vy: Math.cos(a) * 0.03,
        height: 0.8,
        flow: 0.55,
      });
    }
    for (let i = 0; i < 38; i++) {
      const wobble = Math.sin(i * 0.48) * 0.04;
      actions.push({
        type: 'pour',
        t: (t += 24),
        nx: wobble,
        ny: -0.06 + i * 0.002,
        vx: Math.cos(i * 0.48) * 0.014,
        vy: 0.008,
        height: 0.12,
        flow: 0.86,
      });
    }
    for (let i = 0; i < 24; i++) {
      const prog = i / 23;
      actions.push({
        type: 'pour',
        t: (t += 18),
        nx: 0,
        ny: -0.36 + prog * 1.0,
        vx: 0,
        vy: 0.08,
        height: 0.94,
        flow: 0.42,
      });
    }
  } else if (pattern === 'tulip') {
    const stacks = [
      { yStart: 0.2, yEnd: 0.04, frames: 26, flow: 0.92 },
      { yStart: -0.02, yEnd: -0.15, frames: 22, flow: 0.78 },
      { yStart: -0.22, yEnd: -0.34, frames: 18, flow: 0.64 },
    ];
    for (const st of stacks) {
      for (let i = 0; i < st.frames; i++) {
        const p = i / (st.frames - 1);
        actions.push({
          type: 'pour',
          t: (t += 22),
          nx: Math.sin(i * 0.55) * 0.02,
          ny: st.yStart + (st.yEnd - st.yStart) * p,
          vx: 0,
          vy: -0.028,
          height: 0.11,
          flow: st.flow,
        });
      }
      t += 150;
    }
    for (let i = 0; i < 26; i++) {
      const p = i / 25;
      actions.push({
        type: 'pour',
        t: (t += 18),
        nx: 0,
        ny: -0.48 + p * 1.12,
        vx: 0,
        vy: 0.085,
        height: 0.95,
        flow: 0.4,
      });
    }
  } else if (pattern === 'rosetta') {
    for (let i = 0; i < 62; i++) {
      const p = i / 61;
      const osc = Math.sin(i * 0.92) * (0.24 * (1 - p * 0.34));
      const nextOsc = Math.sin((i + 1) * 0.92) * (0.24 * (1 - p * 0.34));
      actions.push({
        type: 'pour',
        t: (t += 22),
        nx: osc,
        ny: 0.26 - p * 0.58,
        vx: (nextOsc - osc) * 0.78,
        vy: -0.018,
        height: 0.13,
        flow: 0.8 - p * 0.16,
      });
    }
    for (let i = 0; i < 14; i++) {
      actions.push({
        type: 'pour',
        t: (t += 20),
        nx: 0,
        ny: -0.36,
        vx: 0,
        vy: -0.005,
        height: 0.11,
        flow: 0.62,
      });
    }
    for (let i = 0; i < 28; i++) {
      const p = i / 27;
      actions.push({
        type: 'pour',
        t: (t += 16),
        nx: 0,
        ny: -0.48 + p * 1.16,
        vx: 0,
        vy: 0.084,
        height: 0.95,
        flow: 0.38,
      });
    }
  } else {
    // Swan: Rosetta wing on left-bottom, curved graceful neck up the right, tiny heart head
    for (let i = 0; i < 36; i++) {
      const p = i / 35;
      const osc = Math.sin(i * 0.88) * 0.14 * (1 - p * 0.35);
      actions.push({
        type: 'pour',
        t: (t += 22),
        nx: -0.18 + osc + p * 0.12,
        ny: 0.26 - p * 0.34,
        vx: Math.cos(i * 0.88) * 0.05,
        vy: -0.018,
        height: 0.13,
        flow: 0.76 - p * 0.14,
      });
    }
    t += 120;
    // Sweep graceful S-neck from wing base upward
    for (let i = 0; i < 28; i++) {
      const p = i / 27;
      const x = -0.04 + Math.sin(p * Math.PI * 1.25) * 0.28;
      const y = 0.22 - p * 0.62;
      actions.push({
        type: 'pour',
        t: (t += 20),
        nx: x,
        ny: y,
        vx: Math.cos(p * Math.PI * 1.25) * 0.04,
        vy: -0.045,
        height: 0.22,
        flow: 0.42,
      });
    }
    // Delicate swan head heart
    for (let i = 0; i < 14; i++) {
      actions.push({
        type: 'pour',
        t: (t += 20),
        nx: 0.18,
        ny: -0.42,
        vx: 0.015,
        vy: 0.01,
        height: 0.14,
        flow: 0.52,
      });
    }
    // High cut through head to form beak
    for (let i = 0; i < 12; i++) {
      const p = i / 11;
      actions.push({
        type: 'pour',
        t: (t += 16),
        nx: 0.14 + p * 0.24,
        ny: -0.44 + p * 0.14,
        vx: 0.05,
        vy: 0.02,
        height: 0.92,
        flow: 0.32,
      });
    }
  }

  return actions;
}

export function renderActionsToDataUrl(
  baseId: DrinkBaseId,
  vessel: VesselConfig,
  actions: PourAction[],
  size = 420
): string {
  const engine = new LatteFluidEngine();
  engine.reset(baseId);
  for (const act of actions) {
    engine.executeAction(act);
    engine.step(0.88);
  }
  for (let i = 0; i < 20; i++) {
    engine.step(0.88);
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  engine.renderToCanvas(ctx, size, size, vessel);
  return canvas.toDataURL('image/png');
}
