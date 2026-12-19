import { Controller, Delete, Inject } from "@nestjs/common";
import type { AccountDeleted } from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { RateLimit } from "../http/rate-limit";
import { AccountService } from "./account.service";

@Controller("user")
export class AccountController {
  constructor(
    @Inject(AccountService) private readonly account: AccountService,
  ) {}

  @Delete()
  @RateLimit(3)
  async delete(@CurrentUser() user: AuthUser): Promise<AccountDeleted> {
    await this.account.deleteAccount(user);

    return { deleted: true };
  }
}
