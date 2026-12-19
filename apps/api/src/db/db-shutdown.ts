import { Injectable, type OnApplicationShutdown } from "@nestjs/common";
import { db } from "@linguastream/db";

@Injectable()
export class DbShutdown implements OnApplicationShutdown {
  async onApplicationShutdown(): Promise<void> {
    await db.$disconnect();
  }
}
