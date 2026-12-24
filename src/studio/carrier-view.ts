import { heightPercent } from "../dom";
import { carrierFourier, type CarrierSpectrum } from "../math/fourier";
import { centersOf, nameAt, type CenterMap } from "./centers";
import { lightAt } from "./light";
import { surface, type Surface } from "./figure";
import type { Performance, Pose } from "./score";

const cache = new WeakMap<Performance, CarrierSpectrum>();

export function carrierOf(score: Performance): CarrierSpectrum {
  let spec = cache.get(score);
  if (!spec) {
    spec = carrierFourier(t => {
      const p = score.pose(t);
      return { focus: p.focus, area: p.ellipse ? p.ellipse.area : p.E * p.E };
    });
    cache.set(score, spec);
  }
  return spec;
}

/** Primary-screen stationary-phase carrier-wave Fourier view.
 * Aligns vertically with the seated body (Root 0% at bottom → Crown 100% at top)
 * on wide layouts, and adapts horizontally on narrow mobile screens. */
export class CarrierView {
  private field: Surface;
  private score?: Performance;
  private map: CenterMap = "chakras";
  private fixedInk = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly caption: HTMLElement,
  ) {
    this.field = surface(canvas);
    new ResizeObserver(() => {
      this.field = surface(canvas);
    }).observe(canvas);
  }

  update(score: Performance, map: CenterMap, fixedInk: boolean) {
    this.score = score;
    this.map = map;
    this.fixedInk = fixedInk;
    if (!score.parsed.axis) return;
    const spec = carrierOf(score);
    const top = spec.peaks.slice(0, 2).map(p =>
      map === "continuous" ? heightPercent(p.h) : nameAt(map, p.h),
    );
    const label = top.length ? "Fourier · " + top.join(" · ") : "Fourier spectrum";
    this.caption.textContent = label;
    this.caption.title =
      "Stationary-phase carrier-wave Fourier spectrum: heights where the wave dwells and turns around. Click for full Fourier inspector.";
  }

  draw(f: Pose, resting: boolean) {
    const { ctx, w, h } = this.field;
    if (w < 4 || h < 4 || !this.score?.parsed.axis) return;
    const spec = carrierOf(this.score);
    ctx.save();
    ctx.clearRect(0, 0, w, h);

    const horizontal = w > h * 1.45;
    if (horizontal) this.drawHorizontal(ctx, w, h, spec, f, resting);
    else this.drawVertical(ctx, w, h, spec, f, resting);

    ctx.restore();
  }

  private drawVertical(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    spec: CarrierSpectrum,
    f: Pose,
    resting: boolean,
  ) {
    // Match seated-body vertical proportion (Root at bottom, Crown at top)
    const padTop = Math.max(16, h * 0.075);
    const padBot = Math.max(18, h * 0.145);
    const span = Math.max(24, h - padTop - padBot);
    const yOf = (u: number) => padTop + (1 - u) * span;

    const baseX = Math.max(10, w * 0.08);
    const plotW = Math.max(24, w - baseX - Math.max(12, w * 0.08));

    const style = getComputedStyle(this.canvas);
    const inkColor = style.getPropertyValue("--ink").trim() || "#3f362d";
    const lineColor = style.getPropertyValue("--line").trim() || "rgba(101, 82, 64, 0.28)";

    // Subtle baseline axis
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(baseX, padTop);
    ctx.lineTo(baseX, padTop + span);
    ctx.stroke();

    // Subtle guide ticks for the selected body map (visual overlay only)
    if (this.map !== "continuous") {
      ctx.save();
      ctx.strokeStyle = lineColor;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([2, 4]);
      for (const c of centersOf(this.map)) {
        const y = yOf(c.y);
        ctx.beginPath();
        ctx.moveTo(baseX, y);
        ctx.lineTo(baseX + plotW, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Spectral fill gradient matching visible-light height convention
    const fillGrad = ctx.createLinearGradient(0, padTop + span, 0, padTop);
    const strokeGrad = ctx.createLinearGradient(0, padTop + span, 0, padTop);
    if (this.fixedInk) {
      fillGrad.addColorStop(0, "rgba(175, 64, 41, 0.24)");
      fillGrad.addColorStop(1, "rgba(175, 64, 41, 0.24)");
      strokeGrad.addColorStop(0, "#af4029");
      strokeGrad.addColorStop(1, "#af4029");
    } else {
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const c = lightAt(u).color;
        fillGrad.addColorStop(u, c);
        strokeGrad.addColorStop(u, c);
      }
    }

    // Build smooth spectrum curve
    ctx.beginPath();
    ctx.moveTo(baseX, yOf(0));
    for (let i = 0; i < spec.power.length; i++) {
      const x = baseX + spec.power[i] * plotW * 0.88;
      const y = yOf(spec.heights[i]);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(baseX, yOf(1));
    ctx.closePath();
    ctx.save();
    ctx.globalAlpha = this.fixedInk ? 1 : 0.28;
    ctx.fillStyle = fillGrad;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    for (let i = 0; i < spec.power.length; i++) {
      const x = baseX + spec.power[i] * plotW * 0.88;
      const y = yOf(spec.heights[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Mark top 3 stationary-phase peaks with non-overlapping labels
    const labeledY: number[] = [];
    const peaks = spec.peaks.slice(0, 3);
    ctx.font = "500 11px ui-sans-serif, system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "middle";
    for (const peak of peaks) {
      const y = yOf(peak.h);
      const px = baseX + peak.strength * plotW * 0.88;
      const col = this.fixedInk ? "#af4029" : lightAt(peak.h).color;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, y, 3, 0, Math.PI * 2);
      ctx.fill();

      if (w >= 115 && labeledY.every(prev => Math.abs(prev - y) >= 16)) {
        labeledY.push(y);
        const tag =
          this.map === "continuous"
            ? heightPercent(peak.h)
            : `${nameAt(this.map, peak.h)} ${heightPercent(peak.h)}`;
        ctx.fillStyle = inkColor;
        const textW = ctx.measureText(tag).width;
        const fitsRight = px + 6 + textW <= w - 4;
        ctx.textAlign = fitsRight ? "left" : "right";
        ctx.fillText(tag, fitsRight ? px + 6 : Math.min(w - 4, px - 6), y);
      }
    }

    // Live synchronized height marker (hidden at silence, matching oval & body)
    const silent = resting || (f.ellipse && !f.ellipse.area);
    if (!silent) {
      const y = yOf(f.focus);
      const col = this.fixedInk ? "#af4029" : lightAt(f.focus).color;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.25;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(baseX - 3, y);
      ctx.lineTo(baseX + plotW, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(baseX, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawHorizontal(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    spec: CarrierSpectrum,
    f: Pose,
    resting: boolean,
  ) {
    const padX = 14;
    const padTop = 10;
    const padBot = 16;
    const spanX = Math.max(24, w - 2 * padX);
    const baseY = h - padBot;
    const plotH = Math.max(16, baseY - padTop);
    const xOf = (u: number) => padX + u * spanX;

    ctx.strokeStyle = "rgba(101, 82, 64, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, baseY);
    ctx.lineTo(padX + spanX, baseY);
    ctx.stroke();

    const fillGrad = ctx.createLinearGradient(padX, 0, padX + spanX, 0);
    const strokeGrad = ctx.createLinearGradient(padX, 0, padX + spanX, 0);
    if (this.fixedInk) {
      fillGrad.addColorStop(0, "rgba(175, 64, 41, 0.24)");
      fillGrad.addColorStop(1, "rgba(175, 64, 41, 0.24)");
      strokeGrad.addColorStop(0, "#af4029");
      strokeGrad.addColorStop(1, "#af4029");
    } else {
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const c = lightAt(u).color;
        fillGrad.addColorStop(u, c);
        strokeGrad.addColorStop(u, c);
      }
    }

    ctx.beginPath();
    ctx.moveTo(xOf(0), baseY);
    for (let i = 0; i < spec.power.length; i++) {
      ctx.lineTo(xOf(spec.heights[i]), baseY - spec.power[i] * plotH * 0.88);
    }
    ctx.lineTo(xOf(1), baseY);
    ctx.closePath();
    ctx.save();
    ctx.globalAlpha = this.fixedInk ? 1 : 0.28;
    ctx.fillStyle = fillGrad;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    for (let i = 0; i < spec.power.length; i++) {
      const x = xOf(spec.heights[i]);
      const y = baseY - spec.power[i] * plotH * 0.88;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    for (const peak of spec.peaks.slice(0, 3)) {
      const x = xOf(peak.h);
      const y = baseY - peak.strength * plotH * 0.88;
      ctx.fillStyle = this.fixedInk ? "#af4029" : lightAt(peak.h).color;
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const silent = resting || (f.ellipse && !f.ellipse.area);
    if (!silent) {
      const x = xOf(f.focus);
      const col = this.fixedInk ? "#af4029" : lightAt(f.focus).color;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, baseY + 3);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, baseY, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
