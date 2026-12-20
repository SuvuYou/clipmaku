import { Module } from "@nestjs/common";
import { RedisModule } from "../redis/redis.module";
import { SpendLimiter, clockProvider } from "./spend-limiter";
import { UsageController } from "./usage.controller";
import { UsageCounter } from "./usage-counter";
import { UsageService } from "./usage.service";
import { UsageStore } from "./usage-store";

@Module({
  imports: [RedisModule],
  controllers: [UsageController],
  providers: [
    UsageStore,
    clockProvider,
    SpendLimiter,
    UsageCounter,
    UsageService,
  ],
  exports: [UsageService, SpendLimiter, UsageCounter, UsageStore],
})
export class UsageModule {}
