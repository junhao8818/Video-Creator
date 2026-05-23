import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";

export async function combineVideos(
  avatarPath: string,
  slidesPath: string,
  outputPath: string
): Promise<string> {
  console.log("Combining avatar and slides into final video...");

  await new Promise<void>((resolve, reject) => {
    ffmpeg()
      .input(slidesPath)
      .input(avatarPath)
      .complexFilter([
        // Scale avatar to 400x225 (picture-in-picture)
        "[1:v]scale=400:225[avatar]",
        // Overlay avatar in bottom-right corner with 20px padding
        "[0:v][avatar]overlay=W-w-20:H-h-20[outv]",
      ])
      .outputOptions([
        "-map [outv]",
        "-map 1:a?",
        "-c:v libx264",
        "-preset fast",
        "-crf 23",
        "-c:a aac",
        "-shortest",
      ])
      .output(outputPath)
      .on("start", (cmd: string) => console.log(`FFmpeg: ${cmd}`))
      .on("progress", (p: { percent?: number }) => {
        if (p.percent) process.stdout.write(`\rProgress: ${Math.round(p.percent)}%`);
      })
      .on("end", () => {
        process.stdout.write("\n");
        resolve();
      })
      .on("error", (err: Error) => reject(err))
      .run();
  });

  console.log(`Final video saved to ${outputPath}`);
  return outputPath;
}

export async function slidesOnlyVideo(
  slidesPath: string,
  outputPath: string
): Promise<string> {
  fs.copyFileSync(slidesPath, outputPath);
  return outputPath;
}
