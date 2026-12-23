import { ConsoleLogger } from "@nestjs/common";

export function appLogger(env: NodeJS.ProcessEnv = process.env): ConsoleLogger {
  return new ConsoleLogger({ json: env.NODE_ENV === "production" });
}
