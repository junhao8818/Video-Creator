const BASE_URL = "https://api.heygen.com";

function getHeaders(): Record<string, string> {
  const key = process.env.HEYGEN_API_KEY;
  if (!key) throw new Error("HEYGEN_API_KEY is not set in environment");
  return {
    "X-Api-Key": key,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

export async function heygenGet<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, { headers: getHeaders() });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`HeyGen GET ${path} failed ${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export async function heygenPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HeyGen POST ${path} failed ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export interface HeyGenAvatar {
  avatar_id: string;
  avatar_name: string;
  gender: string;
}

export interface HeyGenVoice {
  voice_id: string;
  name: string;
  language: string;
  gender: string;
}

export async function listAvatars(): Promise<HeyGenAvatar[]> {
  const data = await heygenGet<{ data: { avatars: HeyGenAvatar[] } }>(
    "/v2/avatars"
  );
  return data.data.avatars;
}

export async function listVoices(): Promise<HeyGenVoice[]> {
  const data = await heygenGet<{ data: { voices: HeyGenVoice[] } }>(
    "/v2/voices"
  );
  return data.data.voices;
}
