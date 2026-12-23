import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { writeFile } from "node:fs/promises";

export const HEARTBEAT_MS = 30_000;

export function heartbeatFile(env: NodeJS.ProcessEnv = process.env): string {
  return env.WORKER_HEARTBEAT_FILE || "/tmp/worker-heartbeat";
}

@Injectable()
export class WorkerHeartbeat implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WorkerHeartbeat.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly file = heartbeatFile()) {}

  async onModuleInit(): Promise<void> {
    await this.beat();
    this.timer = setInterval(() => void this.beat(), HEARTBEAT_MS);
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  private async beat(): Promise<void> {
    await writeFile(this.file, String(Date.now())).catch((err: unknown) => {
      this.logger.warn(
        `Heartbeat not written: ${err instanceof Error ? err.name : typeof err}`,
      );
    });
  }
}
