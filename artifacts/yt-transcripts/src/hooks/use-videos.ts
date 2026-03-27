import { useInfiniteQuery } from "@tanstack/react-query";
import { listVideos } from "@workspace/api-client-react";

export function useInfiniteVideos() {
  return useInfiniteQuery({
    queryKey: ['videos-infinite'],
    queryFn: async ({ pageParam }) => {
      return listVideos({ pageToken: pageParam as string | undefined });
    },
    getNextPageParam: (lastPage) => lastPage.nextPageToken || undefined,
    initialPageParam: undefined as string | undefined,
  });
}
