import { getUsageRoute } from "@clipmaku/contracts";
import { mockUsage } from "../fixtures/usage";
import { mockRoute } from "../mockRoute";

export const usageHandlers = [mockRoute(getUsageRoute, mockUsage)];
