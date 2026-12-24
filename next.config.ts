import type { NextConfig } from "next";
const config: NextConfig = {
  reactStrictMode: true,
  // The sample papers' line positions are read from disk when pages are built.
  outputFileTracingIncludes: { "/": ["./lib/data/**"] },
  headers: async () => [
    { source: "/papers/:f*", headers: [{ key: "cache-control", value: "public, max-age=31536000, immutable" }] },
    { source: "/:p*", headers: [{ key: "x-content-type-options", value: "nosniff" }, { key: "referrer-policy", value: "strict-origin-when-cross-origin" }, { key: "x-frame-options", value: "SAMEORIGIN" }] },
  ],
};
export default config;
