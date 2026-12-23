import path from "node:path";
import * as dotenv from "dotenv";
import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env"), quiet: true });

const API_URL = process.env.API_URL ?? "http://localhost:3001";

const nextConfig: NextConfig = {
  typescript: { tsconfigPath: "tsconfig.ci.json" },

  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),

  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  silent: !process.env.CI,
  telemetry: false,
  tunnelRoute: "/monitoring",
});
