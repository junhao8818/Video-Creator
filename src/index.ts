import "dotenv/config";
import path from "path";
import fs from "fs";
import { generateScript } from "./ai/script-generator.js";
import { createAvatarVideo } from "./heygen/avatar-video.js";
import { buildComposition } from "./hyperframes/composition-builder.js";
import { renderComposition } from "./hyperframes/renderer.js";
import { combineVideos, slidesOnlyVideo } from "./video/combiner.js";

function parseArgs(args: string[]): {
  topic: string;
  images: string[];
  output: string;
  slidesOnly: boolean;
} {
  const topic = args[args.indexOf("--topic") + 1] ?? "";
  const imagesRaw = args[args.indexOf("--images") + 1] ?? "";
  const output =
    args[args.indexOf("--output") + 1] ?? "output/video.mp4";
  const slidesOnly = args.includes("--slides-only");

  if (!topic) {
    console.error(
      "Usage: npx tsx src/index.ts --topic \"Your topic\" [--images img1.png,img2.jpg] [--output out.mp4] [--slides-only]"
    );
    process.exit(1);
  }

  const images = imagesRaw ? imagesRaw.split(",").filter(Boolean) : [];
  return { topic, images, output, slidesOnly };
}

async function main() {
  const { topic, images, output, slidesOnly } = parseArgs(process.argv.slice(2));

  const rootDir = path.resolve(".");
  const compositionsDir = path.join(rootDir, "compositions");
  const outputDir = path.dirname(path.resolve(output));
  const tempDir = path.join(rootDir, "output", "_tmp_" + Date.now());

  [compositionsDir, outputDir, tempDir].forEach((d) =>
    fs.mkdirSync(d, { recursive: true })
  );

  console.log(`\n🎬 Video Creator`);
  console.log(`Topic: ${topic}`);
  console.log(`Images: ${images.length > 0 ? images.join(", ") : "none"}\n`);

  // Step 1: Generate script and slide content with Claude
  console.log("Step 1/4: Generating script with Claude AI...");
  const { script, slides, totalDurationSeconds } = await generateScript(topic, images);
  console.log(`Script generated (${totalDurationSeconds}s, ${slides.length} slides)\n`);

  // Step 2: Build HyperFrames HTML composition
  console.log("Step 2/4: Building HTML composition...");
  const compositionPath = buildComposition(slides, images, compositionsDir);
  console.log();

  // Step 3: Render slides to MP4 with HyperFrames
  console.log("Step 3/4: Rendering slides to MP4...");
  const slidesPath = await renderComposition(compositionPath, tempDir);
  console.log();

  // Step 4: Generate avatar video or combine
  if (slidesOnly) {
    console.log("Step 4/4: Slides-only mode — skipping avatar generation...");
    await slidesOnlyVideo(slidesPath, output);
  } else {
    console.log("Step 4/4: Generating HeyGen avatar video...");
    const avatarPath = await createAvatarVideo(script, tempDir);
    console.log("\nCombining avatar + slides...");
    await combineVideos(avatarPath, slidesPath, output);
  }

  console.log(`\n✅ Done! Video saved to: ${path.resolve(output)}`);
  console.log("\nScript preview:");
  console.log(script.slice(0, 300) + (script.length > 300 ? "..." : ""));
}

main().catch((err) => {
  console.error("\nError:", err.message);
  process.exit(1);
});
