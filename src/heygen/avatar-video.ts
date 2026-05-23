import { heygenPost, heygenGet, listAvatars, listVoices } from "./client.js";
import fs from "fs";
import path from "path";

interface GenerateVideoResponse {
  data: { video_id: string };
  error: string | null;
}

interface VideoStatusResponse {
  data: {
    video_id: string;
    status: "pending" | "processing" | "completed" | "failed";
    video_url?: string;
    error?: string;
  };
}

export async function createAvatarVideo(
  script: string,
  outputDir: string
): Promise<string> {
  const avatars = await listAvatars();
  const voices = await listVoices();

  if (avatars.length === 0) throw new Error("No avatars available on account");
  if (voices.length === 0) throw new Error("No voices available on account");

  const avatar = avatars[0];
  const voice = voices.find((v) => v.language === "en-US") ?? voices[0];

  console.log(`Using avatar: ${avatar.avatar_name} | voice: ${voice.name}`);

  const payload = {
    video_inputs: [
      {
        character: {
          type: "avatar",
          avatar_id: avatar.avatar_id,
          avatar_style: "normal",
        },
        voice: {
          type: "text",
          input_text: script,
          voice_id: voice.voice_id,
        },
        background: {
          type: "color",
          value: "#1a1a2e",
        },
      },
    ],
    dimension: { width: 1920, height: 1080 },
    aspect_ratio: "16:9",
  };

  const result = await heygenPost<GenerateVideoResponse>(
    "/v2/video/generate",
    payload
  );

  if (result.error) throw new Error(`HeyGen generate error: ${result.error}`);

  const videoId = result.data.video_id;
  console.log(`HeyGen video job started: ${videoId}`);

  const videoUrl = await pollVideoStatus(videoId);
  const localPath = path.join(outputDir, "avatar.mp4");
  await downloadVideo(videoUrl, localPath);

  return localPath;
}

async function pollVideoStatus(videoId: string): Promise<string> {
  const delays = [5000, 10000, 15000, 20000, 30000];
  let attempt = 0;

  while (true) {
    const delay = delays[Math.min(attempt, delays.length - 1)];
    await sleep(delay);

    const status = await heygenGet<VideoStatusResponse>(
      `/v1/video_status.get?video_id=${videoId}`
    );

    const { status: state, video_url, error } = status.data;
    console.log(`HeyGen status: ${state}`);

    if (state === "completed" && video_url) return video_url;
    if (state === "failed") throw new Error(`HeyGen render failed: ${error}`);

    attempt++;
    if (attempt > 20) throw new Error("HeyGen video timed out after 10 min");
  }
}

async function downloadVideo(url: string, destPath: string): Promise<void> {
  console.log("Downloading avatar video...");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buffer);
  console.log(`Avatar video saved to ${destPath}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
