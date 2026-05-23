import { execFile } from "child_process";
import path from "path";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export async function renderComposition(
  compositionHtmlPath: string,
  outputDir: string
): Promise<string> {
  const outputPath = path.join(outputDir, "slides.mp4");

  console.log("Rendering HTML composition with HyperFrames...");

  try {
    const { stdout, stderr } = await execFileAsync(
      "npx",
      [
        "hyperframes",
        "render",
        compositionHtmlPath,
        "--output",
        outputPath,
        "--fps",
        "30",
        "--quality",
        "high",
      ],
      {
        cwd: path.dirname(compositionHtmlPath),
        timeout: 300_000,
        env: { ...process.env, NODE_NO_WARNINGS: "1" },
      }
    );

    if (stdout) console.log(stdout);
    if (stderr) console.error(stderr);
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string; message?: string };
    if (error.stdout) console.log(error.stdout);
    if (error.stderr) console.error(error.stderr);
    throw new Error(`HyperFrames render failed: ${error.message}`);
  }

  console.log(`Slides rendered to ${outputPath}`);
  return outputPath;
}
