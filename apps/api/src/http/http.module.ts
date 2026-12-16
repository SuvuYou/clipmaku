import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { ApiErrorFilter } from "./api-error.filter";
import {
  OriginGuard,
  extensionOriginProvider,
  webOriginProvider,
} from "./origin.guard";
import { DEFAULT_RATE_LIMIT, RateLimitGuard } from "./rate-limit";

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ name: "default", ...DEFAULT_RATE_LIMIT }],
    }),
  ],
  providers: [
    webOriginProvider,
    extensionOriginProvider,
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: RateLimitGuard },
    { provide: APP_FILTER, useClass: ApiErrorFilter },
  ],
})
export class HttpModule {}
