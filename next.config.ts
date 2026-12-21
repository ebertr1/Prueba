import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  basePath: (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/$/, ""),
  ...(process.env.STATIC_EXPORT === "1" ? { output: "export" as const, trailingSlash: true, images: { unoptimized: true } } : { experimental: { proxyClientMaxBodySize: "42mb" } }),
};
export default nextConfig;
