import { deleteAccountRoute } from "@linguastream/contracts";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";

export function useDeleteAccount() {
  return useMutation({
    mutationFn: () => apiRequest(deleteAccountRoute),
  });
}
