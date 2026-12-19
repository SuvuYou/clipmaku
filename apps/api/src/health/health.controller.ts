import { Controller, Get } from "@nestjs/common";
import type { HealthResponse } from "@linguastream/contracts";
import { PublicRoute } from "../auth/public.decorator";

@PublicRoute(true)
@Controller("health")
export class HealthController {
  @Get()
  check(): HealthResponse {
    return { status: "ok" };
  }
}
