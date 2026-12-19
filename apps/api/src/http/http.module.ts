import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthGuard } from "../auth/auth.guard";
import { AuthModule } from "../auth/auth.module";
import { UsersModule } from "../users/users.module";
import { ApiErrorFilter } from "./api-error.filter";
import {
  OriginGuard,
  extensionOriginProvider,
  webOriginProvider,
} from "./origin.guard";
import { IpRateLimitGuard, RATE_LIMITS, RateLimitGuard } from "./rate-limit";

@Module({
  imports: [
    ThrottlerModule.forRoot({ throttlers: RATE_LIMITS }),
    AuthModule,
    UsersModule,
  ],
  providers: [
    webOriginProvider,
    extensionOriginProvider,
    { provide: APP_GUARD, useClass: IpRateLimitGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: RateLimitGuard },
    { provide: APP_FILTER, useClass: ApiErrorFilter },
  ],
})
export class HttpModule {}
