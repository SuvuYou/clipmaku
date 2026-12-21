const KEPT_HEADERS = new Set(["user-agent", "content-type", "x-request-id"]);

interface ScrubbableRequest {
  url?: string;
  data?: unknown;
  cookies?: unknown;
  query_string?: unknown;
  headers?: Record<string, string>;
}

export interface ScrubbableEvent {
  request?: ScrubbableRequest;
  user?: { id?: string | number; email?: string };
  breadcrumbs?: ScrubbableBreadcrumb[];
}

export interface ScrubbableBreadcrumb {
  category?: string;
  message?: string;
  data?: { [key: string]: unknown };
}

export function withoutQuery(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

export function scrubBreadcrumb<T extends ScrubbableBreadcrumb>(
  breadcrumb: T,
): T | null {
  if (breadcrumb.category === "console") return null;
  if (!breadcrumb.data) return breadcrumb;

  const data: ScrubbableBreadcrumb["data"] = {};
  for (const key of ["method", "status_code", "url"] as const) {
    const value = breadcrumb.data[key];

    if (value !== undefined)
      data[key] =
        key === "url" && typeof value === "string"
          ? withoutQuery(value)
          : value;
  }

  return { ...breadcrumb, data };
}

export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  const scrubbed: T = { ...event };

  if (event.request) {
    const {
      data: _data,
      cookies: _cookies,
      query_string: _query,
      headers,
      url,
      ...rest
    } = event.request;

    scrubbed.request = {
      ...rest,
      ...(url !== undefined && { url: withoutQuery(url) }),
      headers: Object.fromEntries(
        Object.entries(headers ?? {}).filter(([name]) =>
          KEPT_HEADERS.has(name.toLowerCase()),
        ),
      ),
    };
  }

  if (event.user)
    scrubbed.user = event.user.id === undefined ? {} : { id: event.user.id };

  if (event.breadcrumbs)
    scrubbed.breadcrumbs = event.breadcrumbs
      .map((breadcrumb) => scrubBreadcrumb(breadcrumb))
      .filter((breadcrumb) => breadcrumb !== null);

  return scrubbed;
}
