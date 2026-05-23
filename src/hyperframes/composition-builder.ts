import type { Slide } from "../ai/script-generator.js";
import fs from "fs";
import path from "path";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildComposition(
  slides: Slide[],
  images: string[],
  compositionsDir: string
): string {
  const totalDuration = slides.reduce((sum, s) => sum + s.durationSeconds, 0);
  const width = 1920;
  const height = 1080;

  let currentTime = 0;
  const slideElements = slides.map((slide, i) => {
    const start = currentTime;
    const duration = slide.durationSeconds;
    currentTime += duration;

    const imageSrc = images[i] ?? null;
    const imagePart = imageSrc
      ? `<img
          src="${escapeHtml(path.resolve(imageSrc))}"
          style="position:absolute;right:80px;top:50%;transform:translateY(-50%);max-width:600px;max-height:500px;border-radius:16px;object-fit:cover;box-shadow:0 20px 60px rgba(0,0,0,0.5);"
          data-track-index="${i * 3 + 2}"
          data-start="${start}"
          data-duration="${duration}"
        />`
      : "";

    const bullets = slide.body
      .split(/\n|•|-/)
      .map((b) => b.trim())
      .filter(Boolean)
      .slice(0, 4)
      .map((b) => `<li>${escapeHtml(b)}</li>`)
      .join("\n");

    return `
  <!-- Slide ${i + 1}: ${escapeHtml(slide.title)} -->
  <div
    data-track-index="${i * 3}"
    data-start="${start}"
    data-duration="${duration}"
    style="position:absolute;inset:0;background:linear-gradient(135deg,#0f0c29,#302b63,#24243e);display:flex;flex-direction:column;justify-content:center;padding:80px 120px;"
  >
    <div style="font-family:'Segoe UI',sans-serif;color:#fff;">
      <div style="font-size:18px;color:#a78bfa;letter-spacing:3px;text-transform:uppercase;margin-bottom:20px;">
        ${escapeHtml(slide.title.split(" ").slice(0, 2).join(" "))}
      </div>
      <h2 style="font-size:56px;font-weight:700;line-height:1.2;margin:0 0 32px;max-width:${imageSrc ? "900px" : "1400px"};">
        ${escapeHtml(slide.title)}
      </h2>
      <ul style="font-size:28px;line-height:1.8;list-style:none;padding:0;max-width:${imageSrc ? "900px" : "1400px"};">
        ${bullets}
      </ul>
    </div>
  </div>
  ${imagePart}
  <div
    data-track-index="${i * 3 + 1}"
    data-start="${start}"
    data-duration="${duration}"
    style="position:absolute;bottom:0;left:0;right:0;height:4px;background:linear-gradient(90deg,#7c3aed,#a78bfa);"
  ></div>`;
  });

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { width: ${width}px; height: ${height}px; overflow: hidden; background: #0f0c29; }
    ul li::before { content: "▸ "; color: #a78bfa; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
</head>
<body>
  <div
    id="stage"
    data-composition-id="video-creator-slides"
    data-start="0"
    data-width="${width}"
    data-height="${height}"
    data-duration="${totalDuration}"
    style="position:relative;width:${width}px;height:${height}px;overflow:hidden;"
  >
    ${slideElements.join("\n")}
  </div>
</body>
</html>`;

  const outputPath = path.join(compositionsDir, "slides.html");
  fs.writeFileSync(outputPath, html, "utf-8");
  console.log(`Composition written to ${outputPath}`);
  return outputPath;
}
