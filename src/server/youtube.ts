import "server-only";

/** The title a video has on YouTube, or nothing when it cannot be read. Works without a key, also for unlisted videos. */
export async function youtubeTitle(id: string) {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    const { title } = (await res.json()) as { title?: unknown };
    return typeof title === "string" ? title.trim().slice(0, 90) : "";
  } catch { return ""; }
}
