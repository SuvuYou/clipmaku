import { Controller, Get, Inject, Res } from "@nestjs/common";
import type { HealthResponse } from "@linguastream/contracts";
import type { Response } from "express";
import { PublicRoute } from "../auth/public.decorator";
import { HealthService } from "./health.service";

@PublicRoute(true)
@Controller("health")
export class HealthController {
  constructor(@Inject(HealthService) private readonly health: HealthService) {}

  @Get()
  async check(
    @Res({ passthrough: true }) res: Response,
  ): Promise<HealthResponse> {
    const result = await this.health.check();

    if (result.status !== "ok") res.status(503);

    return result;
  }
}
