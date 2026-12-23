import "./load-env";
import "./instrument";
import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { appLogger } from "./observability/logger";
import { apiDocsEnabled, mountApiDocs } from "./http/api-docs";
import { configureApp } from "./http/configure-app";
import { waitForServices } from "./startup/wait-for-services";

async function bootstrap() {
  await waitForServices();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: appLogger(),
  });

  configureApp(app);

  if (apiDocsEnabled()) mountApiDocs(app);

  await app.listen(process.env.PORT ?? 3001);
}

bootstrap().catch((err: unknown) => {
  new Logger("Bootstrap").error(
    `API failed to start: ${err instanceof Error ? err.message : String(err)}`,
  );

  process.exit(1);
});
