import { Inject, Injectable, Logger } from "@nestjs/common";
import type { AuthUser } from "../auth/auth-user";
import { RevocationCache } from "../auth/revocation-cache";
import { UsageStore } from "../usage/usage-store";
import { AccountRepository } from "./account.repository";
import { SignInDeletions } from "./sign-in-deletions";

@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(
    @Inject(AccountRepository) private readonly repository: AccountRepository,
    @Inject(SignInDeletions) private readonly signIns: SignInDeletions,
    @Inject(RevocationCache) private readonly revocation: RevocationCache,
    @Inject(UsageStore) private readonly usage: UsageStore,
  ) {}

  async deleteAccount(user: AuthUser): Promise<void> {
    await this.repository.deleteUser(user.id, user.firebaseUid);

    this.revocation.forget(user.firebaseUid);

    await this.signIns.attempt(user.firebaseUid).catch((err: unknown) => {
      this.logger.warn(
        `Sign-in deletion left to the worker: ${err instanceof Error ? err.name : typeof err}`,
      );
    });

    await this.usage.deleteUserKeys(user.id).catch((err: unknown) => {
      this.logger.warn(
        `Usage counters not removed: ${err instanceof Error ? err.name : typeof err}`,
      );
    });

    this.logger.log("Account deleted");
  }
}
