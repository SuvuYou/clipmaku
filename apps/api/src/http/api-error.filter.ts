import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import { ApiError } from "@linguastream/contracts";
import type { Response } from "express";

function ownBody(exception: HttpException): ApiError | null {
  const body = exception.getResponse();

  if (typeof body !== "object" || body === null || "statusCode" in body)
    return null;

  const parsed = ApiError.safeParse(body);

  return parsed.success ? parsed.data : null;
}

function describe(exception: unknown): string {
  const name = exception instanceof Error ? exception.name : typeof exception;
  const code = (exception as { code?: unknown } | null)?.code;

  return typeof code === "string" ? `${name} (${code})` : name;
}

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;

    if (exception instanceof HttpException) {
      res
        .status(exception.getStatus())
        .json(
          ownBody(exception) ??
            ({ error: exception.message } satisfies ApiError),
        );

      return;
    }

    this.logger.error(`Unhandled ${describe(exception)}`);
    res.status(500).json({ error: "Internal server error" } satisfies ApiError);
  }
}
