import "./load-env";
import "./instrument";
import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { appLogger } from "./observability/logger";
import { WorkerModule } from "./processing/worker.module";
import { waitForServices } from "./startup/wait-for-services";

async function bootstrap() {
  await waitForServices();

  const app = await NestFactory.createApplicationContext(WorkerModule, {
    logger: appLogger(),
  });

  app.enableShutdownHooks();
}

bootstrap().catch((err: unknown) => {
  new Logger("Bootstrap").error(
    `Worker failed to start: ${err instanceof Error ? err.message : String(err)}`,
  );

  process.exit(1);
});
