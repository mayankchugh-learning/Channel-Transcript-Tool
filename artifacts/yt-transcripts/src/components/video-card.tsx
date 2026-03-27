import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import { PlayCircle, Eye, Calendar, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Video } from "@workspace/api-client-react/src/generated/api.schemas";
import { parseISO8601Duration, formatViewCount } from "@/lib/formatters";

interface VideoCardProps {
  video: Video;
  onGetTranscript: (videoId: string) => void;
}

export function VideoCard({ video, onGetTranscript }: VideoCardProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
      }}
      className="group relative flex flex-col bg-card rounded-2xl overflow-hidden border border-border/50 shadow-sm hover:shadow-xl hover:border-primary/20 transition-all duration-300"
    >
      {/* Thumbnail Section */}
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="object-cover w-full h-full transform group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Duration Badge */}
        <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/80 backdrop-blur-sm text-xs font-semibold text-white tracking-wide">
          {parseISO8601Duration(video.duration)}
        </div>
      </div>

      {/* Content Section */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <h3 className="font-display font-semibold text-lg line-clamp-2 leading-tight text-foreground group-hover:text-primary transition-colors">
          {video.title}
        </h3>
        
        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-auto">
          <span className="flex items-center gap-1.5">
            <Eye className="w-4 h-4" />
            {formatViewCount(video.viewCount)}
          </span>
          <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
          <span className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            {formatDistanceToNow(new Date(video.publishedAt), { addSuffix: true })}
          </span>
        </div>

        <div className="pt-4 mt-2 border-t border-border/50">
          <Button 
            onClick={() => onGetTranscript(video.id)}
            className="w-full font-semibold group/btn"
            variant="secondary"
          >
            <FileText className="w-4 h-4 mr-2 group-hover/btn:text-primary transition-colors" />
            Get Transcript
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

export function VideoCardSkeleton() {
  return (
    <div className="flex flex-col bg-card rounded-2xl overflow-hidden border border-border/50">
      <div className="aspect-video w-full bg-muted animate-pulse" />
      <div className="p-5 flex flex-col gap-4">
        <div className="space-y-2">
          <div className="h-5 bg-muted rounded animate-pulse w-full" />
          <div className="h-5 bg-muted rounded animate-pulse w-4/5" />
        </div>
        <div className="flex gap-4 mt-4">
          <div className="h-4 bg-muted rounded animate-pulse w-20" />
          <div className="h-4 bg-muted rounded animate-pulse w-24" />
        </div>
        <div className="pt-4 mt-2 border-t border-border/50">
          <div className="h-10 bg-muted rounded-md animate-pulse w-full" />
        </div>
      </div>
    </div>
  );
}
