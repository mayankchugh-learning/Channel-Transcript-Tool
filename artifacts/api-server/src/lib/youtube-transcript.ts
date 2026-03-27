interface TranscriptSegment {
  text: string;
  offset: number;
  duration: number;
}

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

const INNERTUBE_API_URL =
  "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";

const INNERTUBE_CLIENT = {
  context: {
    client: {
      clientName: "WEB",
      clientVersion: "2.20240101.00.00",
    },
  },
};

export async function fetchTranscript(videoId: string): Promise<TranscriptSegment[]> {
  const response = await fetch(INNERTUBE_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": USER_AGENT,
    },
    body: JSON.stringify({
      ...INNERTUBE_CLIENT,
      videoId,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch player data: ${response.status}`);
  }

  const data = await response.json() as Record<string, unknown>;

  const captionTracks = (
    data?.captions as Record<string, unknown> | undefined
  )?.playerCaptionsTracklistRenderer as Record<string, unknown> | undefined;

  const tracks = captionTracks?.captionTracks as Array<Record<string, unknown>> | undefined;

  if (!tracks || tracks.length === 0) {
    throw new Error("No caption tracks available for this video");
  }

  const track = tracks[0];
  const baseUrl = track.baseUrl as string | undefined;

  if (!baseUrl) {
    throw new Error("No caption URL found");
  }

  const captionRes = await fetch(`${baseUrl}&fmt=json3`, {
    headers: { "User-Agent": USER_AGENT },
  });

  if (!captionRes.ok) {
    throw new Error(`Failed to fetch captions: ${captionRes.status}`);
  }

  const captionData = await captionRes.json() as Record<string, unknown>;
  const events = captionData.events as Array<Record<string, unknown>> | undefined;

  if (!events) {
    throw new Error("No events in caption data");
  }

  const segments: TranscriptSegment[] = [];

  for (const event of events) {
    const segs = event.segs as Array<Record<string, unknown>> | undefined;
    if (!segs) continue;

    const offset = (event.tStartMs as number) ?? 0;
    const duration = (event.dDurationMs as number) ?? 0;

    const text = segs
      .map((s) => (s.utf8 as string) ?? "")
      .join("")
      .replace(/\n/g, " ")
      .trim();

    if (text) {
      segments.push({ text, offset, duration });
    }
  }

  return segments;
}
