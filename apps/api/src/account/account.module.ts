import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { UsageModule } from "../usage/usage.module";
import { AccountController } from "./account.controller";
import { AccountRepository } from "./account.repository";
import { AccountService } from "./account.service";
import { SignInDeletions } from "./sign-in-deletions";

@Module({
  imports: [AuthModule, UsageModule],
  controllers: [AccountController],
  providers: [AccountRepository, AccountService, SignInDeletions],
})
export class AccountModule {}
