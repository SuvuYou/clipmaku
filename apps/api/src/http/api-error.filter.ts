import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import { ApiError } from "@linguastream/contracts";
import { SentryExceptionCaptured } from "@sentry/nestjs";
import type { Request, Response } from "express";
import { requestIdOf } from "./request-id";

const BODY_PARSER_MESSAGES: Record<string, string> = {
  "entity.parse.failed": "Invalid JSON",
  "entity.too.large": "Request body too large",
};

function bodyParserMessage(exception: HttpException): string | undefined {
  const type = (exception.cause as { type?: unknown } | undefined)?.type;

  return typeof type === "string" ? BODY_PARSER_MESSAGES[type] : undefined;
}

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

  @SentryExceptionCaptured()
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;

    if (exception instanceof HttpException) {
      const parserMessage = bodyParserMessage(exception);
      const body = parserMessage
        ? { error: parserMessage }
        : (ownBody(exception) ?? { error: exception.message });

      res.status(exception.getStatus()).json(body satisfies ApiError);

      return;
    }

    const id = requestIdOf(host.switchToHttp().getRequest<Request>());

    this.logger.error(
      `Unhandled ${describe(exception)}${id ? ` (request ${id})` : ""}`,
    );

    res.status(500).json({ error: "Internal server error" } satisfies ApiError);
  }
}
