import { button, download } from "../dom.js";
import { trackFor } from "../math/curve.js";
import type { ParsedMantra } from "../phonetics/types.js";
import { drawOrbit } from "./draw.js";

export async function exportGif(parsed:ParsedMantra, angle:number, duration:number) {
  const exportBtn = button("export-btn");

  const originalText = exportBtn.innerHTML || "⤓ Export";
  exportBtn.disabled = true;

  try {
    const safeName = parsed.romanization.replace(/\s+/g, '-');

    const width = 400;
    const height = 400;
    const fps = 20;
    // Use the user's selected duration, capped at 10s to avoid massive files
    const durationSec = Math.min(duration, 10);
    const totalFrames = Math.floor(fps * durationSec);

    const offCanvas = document.createElement("canvas");
    offCanvas.width = width;
    offCanvas.height = height;
    const offCtx = offCanvas.getContext("2d", { willReadFrequently: true });
    if (!offCtx) throw new Error("No 2d context");

    const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
    const gif = GIFEncoder();

    for (let i = 0; i < totalFrames; i++) {
      exportBtn.textContent = `Exporting (${Math.round((i / totalFrames) * 100)}%)...`;

      const t = i / totalFrames;

      offCtx.fillStyle = "#0b0d19";
      offCtx.clearRect(0,0,width,height);
      offCtx.save();
      offCtx.translate(0,5);
      drawOrbit(offCtx,width,height-48,parsed,trackFor(parsed)(t),angle);
      offCtx.restore();
      offCtx.globalCompositeOperation = "destination-over";
      offCtx.fillRect(0,0,width,height);
      offCtx.globalCompositeOperation = "source-over";
      offCtx.textAlign = "center";
      offCtx.fillStyle = "#dad6ff";
      offCtx.font = "15px 'Nirmala UI', serif";
      offCtx.fillText(parsed.label,width/2,height-26,width-30);
      offCtx.font = "italic 14px Georgia, serif";
      offCtx.fillText(parsed.romanization,width/2,height-8,width-30);

      const { data } = offCtx.getImageData(0, 0, width, height);
      const palette = quantize(data, 256, { format: "rgb565" });
      const index = applyPalette(data, palette, "rgb565");

      gif.writeFrame(index, width, height, { palette, delay: 1000 / fps });

      // Yield to main thread to update UI
      await new Promise(r => setTimeout(r, 0));
    }

    exportBtn.textContent = "Encoding GIF...";
    await new Promise(r => setTimeout(r, 10));

    gif.finish();
    const bytes = gif.bytes();

    const blob = new Blob([bytes], { type: "image/gif" });
    download(blob, `${safeName.slice(0,80)}.gif`);

  } catch (err) {
    console.error(err);
    alert("Error exporting GIF");
  } finally {
    exportBtn.innerHTML = originalText;
    exportBtn.disabled = false;
  }
}
