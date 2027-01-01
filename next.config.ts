import type { NextConfig } from "next";

const config: NextConfig = {
  // The pass image reads these files at runtime.
  outputFileTracingIncludes: {
    "/ticket/[token]/pass.png": ["./assets/fonts/*", "./public/logo.png"],
  },
  async headers() {
    return [
      {
        // The ticket URL is a secret: keep it out of search engines and referrers.
        source: "/ticket/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default config;
