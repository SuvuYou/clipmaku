"use client";

import { getUsageRoute } from "@clipmaku/contracts";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";

export function useUsage() {
  return useQuery({
    queryKey: ["usage"],
    queryFn: () => apiRequest(getUsageRoute),
  });
}
