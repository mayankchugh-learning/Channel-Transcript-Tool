import { useState, useMemo, useEffect } from "react";
import { Search, Youtube, Sparkles, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useInView } from "react-intersection-observer";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { VideoCard, VideoCardSkeleton } from "@/components/video-card";
import { TranscriptSheet } from "@/components/transcript-sheet";
import { useInfiniteVideos } from "@/hooks/use-videos";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  
  // Intersection observer for infinite scrolling trigger
  const { ref, inView } = useInView();

  const { 
    data, 
    isLoading, 
    isError, 
    fetchNextPage, 
    hasNextPage, 
    isFetchingNextPage 
  } = useInfiniteVideos();

  // Load more when scrolling to the bottom
  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Flatten pages and filter by search query locally
  const videos = useMemo(() => {
    if (!data) return [];
    const all = data.pages.flatMap(page => page.videos);
    if (!searchQuery.trim()) return all;
    
    const query = searchQuery.toLowerCase();
    return all.filter(video => video.title.toLowerCase().includes(query));
  }, [data, searchQuery]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      
      {/* Navbar & Hero Section */}
      <div className="relative border-b border-border overflow-hidden hero-gradient-overlay bg-background/50 backdrop-blur-xl sticky top-0 z-20">
        
        {/* Background Image (AI Generated) */}
        <div className="absolute inset-0 z-[-1] opacity-20 pointer-events-none mix-blend-screen">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
            alt="Hero Background" 
            className="w-full h-full object-cover"
          />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-2">
                <Youtube className="w-4 h-4" />
                <span>@itaienthusiast</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-display font-extrabold tracking-tight">
                Video Transcripts
              </h1>
              <p className="text-muted-foreground text-lg max-w-xl">
                Search, read, and download full transcripts for every video on the channel.
              </p>
            </div>

            <div className="w-full md:w-96 relative group">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
                <Search className="w-5 h-5" />
              </div>
              <Input
                type="text"
                placeholder="Search videos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-11 py-6 text-base rounded-2xl bg-card border-2 border-border/50 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10 shadow-sm transition-all"
              />
            </div>
            
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => <VideoCardSkeleton key={i} />)}
          </div>
        )}

        {isError && (
          <div className="text-center py-24 px-4 bg-destructive/5 rounded-3xl border border-destructive/20">
            <h3 className="text-2xl font-bold text-destructive mb-2">Failed to load videos</h3>
            <p className="text-muted-foreground">Please check your connection and try again.</p>
          </div>
        )}

        {!isLoading && !isError && videos.length === 0 && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-32 px-4 flex flex-col items-center"
          >
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
              <Search className="w-10 h-10 text-muted-foreground/50" />
            </div>
            <h3 className="text-2xl font-display font-bold mb-2">No videos found</h3>
            <p className="text-muted-foreground max-w-md">
              We couldn't find any videos matching "{searchQuery}". Try a different search term.
            </p>
            <Button 
              variant="outline" 
              className="mt-6 rounded-full px-6"
              onClick={() => setSearchQuery("")}
            >
              Clear search
            </Button>
          </motion.div>
        )}

        <motion.div 
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          initial="hidden"
          animate="visible"
          variants={{
            visible: { transition: { staggerChildren: 0.05 } }
          }}
        >
          {videos.map((video) => (
            <VideoCard 
              key={video.id} 
              video={video} 
              onGetTranscript={setSelectedVideoId} 
            />
          ))}
        </motion.div>

        {/* Infinite Scroll Trigger */}
        <div ref={ref} className="py-10 flex justify-center mt-4">
          {isFetchingNextPage && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-card shadow-sm border border-border text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span className="text-sm font-medium">Loading more videos...</span>
            </div>
          )}
          {!hasNextPage && videos.length > 0 && (
            <div className="flex flex-col items-center gap-2 text-muted-foreground opacity-60">
              <Sparkles className="w-5 h-5" />
              <p className="text-sm font-medium">You've reached the end</p>
            </div>
          )}
        </div>

      </main>

      {/* Global Modals */}
      <TranscriptSheet 
        videoId={selectedVideoId} 
        open={!!selectedVideoId} 
        onOpenChange={(open) => !open && setSelectedVideoId(null)} 
      />
    </div>
  );
}
