import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // The dev badge would cover the account button.
  devIndicators: { position: "bottom-right" },
  serverExternalPackages: ["exceljs"],
  turbopack: { root: import.meta.dirname },
  // Lets tests build and run next to a running dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async redirects() {
    return [
      { source: "/", destination: "/id", permanent: false }, { source: "/certificate/:path*", destination: "/id/certificate/:path*", permanent: false },
      // The menu had another name for a short while.
      { source: "/:l(id|en)/webinars/:path*", destination: "/:l/content/:path*", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
export default config;
