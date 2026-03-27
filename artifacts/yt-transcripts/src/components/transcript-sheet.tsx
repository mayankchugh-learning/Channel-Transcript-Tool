import { useState, useEffect } from "react";
import { Download, Copy, CheckCircle2, Clock, AlignLeft, AlertCircle } from "lucide-react";
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetDescription 
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetVideoTranscript } from "@workspace/api-client-react";
import { formatSeconds } from "@/lib/formatters";
import { useToast } from "@/hooks/use-toast";

interface TranscriptSheetProps {
  videoId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TranscriptSheet({ videoId, open, onOpenChange }: TranscriptSheetProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  // Fetch transcript when the sheet is open and we have an ID
  const { data: transcript, isLoading, error } = useGetVideoTranscript(videoId || "", {
    query: { 
      enabled: !!videoId && open,
      retry: false
    }
  });

  // Reset copied state when closing
  useEffect(() => {
    if (!open) {
      setTimeout(() => setCopied(false), 300);
    }
  }, [open]);

  const handleCopy = async () => {
    if (!transcript) return;
    try {
      await navigator.clipboard.writeText(transcript.fullText);
      setCopied(true);
      toast({
        title: "Copied to clipboard",
        description: "The full transcript has been copied.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: "Failed to copy",
        description: "Please try again or download the file.",
        variant: "destructive",
      });
    }
  };

  const handleDownload = () => {
    if (!transcript) return;
    const blob = new Blob([transcript.fullText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript-${transcript.videoId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Download started",
      description: "Your transcript is saving as a .txt file.",
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl flex flex-col p-0 border-l border-border/50 sm:rounded-l-2xl shadow-2xl">
        
        {/* Header Section */}
        <SheetHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
          <SheetTitle className="text-2xl font-display leading-tight pr-8">
            {isLoading ? (
              <Skeleton className="h-8 w-3/4 mb-2" />
            ) : error ? (
              "Transcript Unavailable"
            ) : (
              transcript?.videoTitle || "Video Transcript"
            )}
          </SheetTitle>
          <SheetDescription>
            {isLoading ? (
              <Skeleton className="h-4 w-1/2" />
            ) : error ? (
              "We couldn't load the transcript for this video."
            ) : (
              "View, copy, or download the transcript."
            )}
          </SheetDescription>
        </SheetHeader>

        {/* Content Section */}
        <div className="flex-1 overflow-hidden flex flex-col bg-background">
          {isLoading && (
            <div className="p-6 space-y-6">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-4">
                  <Skeleton className="h-6 w-16 shrink-0 rounded-md" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                <AlertCircle className="w-8 h-8 text-destructive" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Transcript not found</h3>
              <p className="text-muted-foreground max-w-md">
                This video might not have closed captions enabled, or they are auto-generated and restricted by YouTube.
              </p>
            </div>
          )}

          {transcript && (
            <Tabs defaultValue="segments" className="flex-1 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-muted/10">
                <TabsList className="bg-muted">
                  <TabsTrigger value="segments" className="gap-2">
                    <Clock className="w-4 h-4" /> Segments
                  </TabsTrigger>
                  <TabsTrigger value="text" className="gap-2">
                    <AlignLeft className="w-4 h-4" /> Plain Text
                  </TabsTrigger>
                </TabsList>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopy} className="hidden sm:flex transition-all">
                    {copied ? <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" /> : <Copy className="w-4 h-4 mr-2" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                  <Button size="sm" onClick={handleDownload} className="bg-primary text-primary-foreground hover:bg-primary/90">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>

              {/* Segments Tab */}
              <TabsContent value="segments" className="flex-1 overflow-hidden m-0 data-[state=active]:flex flex-col">
                <ScrollArea className="flex-1 p-6">
                  <div className="space-y-6">
                    {transcript.segments.map((segment, idx) => (
                      <div key={idx} className="flex gap-4 group">
                        <div className="shrink-0 pt-0.5">
                          <span className="inline-flex items-center justify-center px-2 py-1 rounded-md bg-primary/10 text-primary text-xs font-mono font-medium group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                            {formatSeconds(segment.offset)}
                          </span>
                        </div>
                        <p className="text-foreground/90 leading-relaxed">
                          {segment.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* Plain Text Tab */}
              <TabsContent value="text" className="flex-1 overflow-hidden m-0 data-[state=active]:flex flex-col">
                <ScrollArea className="flex-1 p-6">
                  <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none">
                    <p className="whitespace-pre-wrap text-foreground/80 leading-relaxed font-sans">
                      {transcript.fullText}
                    </p>
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
