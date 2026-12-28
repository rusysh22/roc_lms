import { oneTalk } from "@/server/talks";

/** The picture of a video, passed on by our server. The browser never talks to YouTube before pressing play, and a locked video keeps its code. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const id = (await oneTalk((await params).slug))?.youtubeId;
  // Not every video has the large sizes. These three have no black bars.
  for (const size of id ? ["maxresdefault", "hq720", "mqdefault"] : []) {
    const res = await fetch(`https://i.ytimg.com/vi/${id}/${size}.jpg`, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(5000) }).catch(() => null);
    if (res?.ok) return new Response(await res.arrayBuffer(), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } });
  }
  return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}
