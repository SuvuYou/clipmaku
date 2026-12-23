import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { SignInDeletions } from "./sign-in-deletions";

export const SIGN_IN_SWEEP_MS = 60_000;

@Injectable()
export class SignInDeletionSweep implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SignInDeletionSweep.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    @Inject(SignInDeletions) private readonly signIns: SignInDeletions,
  ) {}

  onModuleInit(): void {
    void this.sweep();
    this.timer = setInterval(() => void this.sweep(), SIGN_IN_SWEEP_MS);
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  async sweep(): Promise<void> {
    if (this.running) return;
    this.running = true;

    try {
      const done = await this.signIns.retryDue();
      if (done > 0) this.logger.log(`Deleted ${done} pending sign-in(s)`);
    } catch (err) {
      this.logger.warn(
        `Sign-in deletion sweep failed: ${err instanceof Error ? err.name : typeof err}`,
      );
    } finally {
      this.running = false;
    }
  }
}
