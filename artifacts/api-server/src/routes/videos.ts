import { Router, type IRouter } from "express";
import { google } from "googleapis";
import { YoutubeTranscript } from "youtube-transcript";
import {
  ListVideosQueryParams,
  ListVideosResponse,
  GetVideoTranscriptParams,
  GetVideoTranscriptResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const CHANNEL_ID = "UCkHJKkJUf-UmrPMuiLcD99g";

function getYouTubeClient() {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error("YOUTUBE_API_KEY environment variable is not set");
  }
  return google.youtube({ version: "v3", auth: apiKey });
}

async function getChannelUploadsPlaylistId(youtube: ReturnType<typeof google.youtube>): Promise<string> {
  const channelRes = await youtube.channels.list({
    part: ["contentDetails"],
    id: [CHANNEL_ID],
  });

  const channel = channelRes.data.items?.[0];
  if (!channel) {
    throw new Error("Channel not found");
  }

  const playlistId = channel.contentDetails?.relatedPlaylists?.uploads;
  if (!playlistId) {
    throw new Error("Could not find uploads playlist for channel");
  }

  return playlistId;
}

router.get("/videos", async (req, res): Promise<void> => {
  const parsed = ListVideosQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const youtube = getYouTubeClient();
    const uploadsPlaylistId = await getChannelUploadsPlaylistId(youtube);

    const playlistRes = await youtube.playlistItems.list({
      part: ["snippet", "contentDetails"],
      playlistId: uploadsPlaylistId,
      maxResults: 50,
      pageToken: parsed.data.pageToken ?? undefined,
    });

    const items = playlistRes.data.items ?? [];
    const videoIds = items
      .map((item) => item.contentDetails?.videoId)
      .filter((id): id is string => Boolean(id));

    let videoDetails: Map<string, { duration: string; viewCount: string | null }> = new Map();

    if (videoIds.length > 0) {
      const detailsRes = await youtube.videos.list({
        part: ["contentDetails", "statistics"],
        id: videoIds,
      });

      for (const v of detailsRes.data.items ?? []) {
        if (v.id) {
          videoDetails.set(v.id, {
            duration: v.contentDetails?.duration ?? "PT0S",
            viewCount: v.statistics?.viewCount ?? null,
          });
        }
      }
    }

    const videos = items.map((item) => {
      const videoId = item.contentDetails?.videoId ?? "";
      const details = videoDetails.get(videoId);
      return {
        id: videoId,
        title: item.snippet?.title ?? "",
        description: item.snippet?.description ?? "",
        thumbnailUrl:
          item.snippet?.thumbnails?.high?.url ??
          item.snippet?.thumbnails?.medium?.url ??
          item.snippet?.thumbnails?.default?.url ??
          "",
        publishedAt: item.snippet?.publishedAt ?? "",
        duration: details?.duration ?? "PT0S",
        viewCount: details?.viewCount ?? null,
      };
    });

    const result = ListVideosResponse.parse({
      videos,
      nextPageToken: playlistRes.data.nextPageToken ?? null,
      totalResults: playlistRes.data.pageInfo?.totalResults ?? videos.length,
    });

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to list videos");
    res.status(500).json({ error: "Failed to fetch videos from YouTube" });
  }
});

router.get("/videos/:videoId/transcript", async (req, res): Promise<void> => {
  const params = GetVideoTranscriptParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { videoId } = params.data;

  try {
    let videoTitle = "";
    try {
      const youtube = getYouTubeClient();
      const videoRes = await youtube.videos.list({
        part: ["snippet"],
        id: [videoId],
      });
      videoTitle = videoRes.data.items?.[0]?.snippet?.title ?? videoId;
    } catch {
      videoTitle = videoId;
    }

    let transcriptData: Array<{ text: string; offset: number; duration: number }> = [];

    try {
      const rawTranscript = await YoutubeTranscript.fetchTranscript(videoId);
      transcriptData = rawTranscript.map((seg) => ({
        text: seg.text,
        offset: seg.offset,
        duration: seg.duration,
      }));
    } catch {
      res.status(404).json({ error: "Transcript not available for this video. It may not have captions enabled." });
      return;
    }

    const fullText = transcriptData.map((s) => s.text).join(" ");

    const result = GetVideoTranscriptResponse.parse({
      videoId,
      videoTitle,
      segments: transcriptData,
      fullText,
    });

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get transcript");
    res.status(500).json({ error: "Failed to fetch transcript" });
  }
});

export default router;
