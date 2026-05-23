import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface Slide {
  title: string;
  body: string;
  imageHint: string;
  durationSeconds: number;
}

export interface VideoScript {
  script: string;
  slides: Slide[];
  totalDurationSeconds: number;
}

const SYSTEM_PROMPT = `You are a professional video scriptwriter. Given a topic, you create engaging video scripts and matching slide content.

Always respond with valid JSON in this exact format:
{
  "script": "Full narration script for the AI avatar to speak",
  "slides": [
    {
      "title": "Slide title",
      "body": "2-3 bullet points or short paragraph",
      "imageHint": "Description of ideal image for this slide",
      "durationSeconds": 10
    }
  ],
  "totalDurationSeconds": 60
}

Rules:
- Script should be 60-90 seconds when spoken at normal pace (~130 words/min)
- Create 4-6 slides that match the script sections
- Each slide duration should match how long the avatar speaks about that topic
- Make content engaging, clear, and professional
- imageHint should describe a real, licensable image (no copyrighted characters)`;

export async function generateScript(
  topic: string,
  images: string[] = []
): Promise<VideoScript> {
  const userMessage =
    images.length > 0
      ? `Create a video script about: "${topic}"\n\nThe user has provided ${images.length} image(s): ${images.join(", ")}. Reference these in appropriate slide imageHints.`
      : `Create a video script about: "${topic}"`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    system: [
      {
        type: "text",
        text: SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: userMessage }],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Claude did not return valid JSON");

  return JSON.parse(jsonMatch[0]) as VideoScript;
}
