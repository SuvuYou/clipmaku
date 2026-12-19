import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  FIREBASE_AUTH,
  type FirebaseAuth,
} from "../auth/firebase-auth.provider";
import { AccountRepository } from "./account.repository";

export const RETRY_BATCH = 20;
export const MAX_RETRY_DELAY_MS = 60 * 60_000;
export const ALERT_AFTER_ATTEMPTS = 5;

export function retryDelayMs(attempts: number): number {
  return Math.min(60_000 * 2 ** attempts, MAX_RETRY_DELAY_MS);
}

function errorCode(err: unknown): string {
  const code = (err as { code?: unknown }).code;
  if (typeof code === "string") return code;

  return err instanceof Error ? err.name : typeof err;
}

@Injectable()
export class SignInDeletions {
  private readonly logger = new Logger(SignInDeletions.name);

  constructor(
    @Inject(AccountRepository) private readonly repository: AccountRepository,
    @Inject(FIREBASE_AUTH) private readonly auth: FirebaseAuth,
  ) {}

  async attempt(
    firebaseUid: string,
    attemptsSoFar = 0,
    now = new Date(),
  ): Promise<boolean> {
    try {
      await this.auth.deleteUser(firebaseUid);
    } catch (err) {
      const code = errorCode(err);

      if (code !== "auth/user-not-found") {
        const attempts = await this.repository.postponeSignInDeletion(
          firebaseUid,
          new Date(now.getTime() + retryDelayMs(attemptsSoFar)),
          code,
        );
        const log = `Sign-in deletion failed (${code}), attempt ${attempts}`;

        if (attempts >= ALERT_AFTER_ATTEMPTS) this.logger.error(log);
        else this.logger.warn(log);

        return false;
      }
    }

    await this.repository.finishSignInDeletion(firebaseUid);

    return true;
  }

  async retryDue(now = new Date()): Promise<number> {
    const due = await this.repository.dueSignInDeletions(now, RETRY_BATCH);
    let done = 0;

    for (const pending of due) {
      if (await this.attempt(pending.firebaseUid, pending.attempts, now))
        done++;
    }

    return done;
  }
}
