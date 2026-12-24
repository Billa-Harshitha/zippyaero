import type { NextConfig } from "next";
import { isPublicSupabaseKey } from "./src/lib/supabase/env";

// Reject elevated/malformed NEXT_PUBLIC_ Supabase keys before Next can inline
// their literals into the client bundle. Never print the value.
for (const variable of ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"] as const) {
  const value = process.env[variable]?.trim();
  if (value && !isPublicSupabaseKey(value)) throw new Error(`${variable} must contain a public Supabase key, not a server credential.`);
}

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
    ...["/admin/:path*", "/super-admin/:path*", "/staff/:path*", "/portal/:path*",
      "/api/:path*", "/auth/:path*", "/login", "/register", "/forgot-password",
      "/reset-password"].map((source) => ({
      source,
      headers: [
        { key: "Cache-Control", value: "private, no-store, max-age=0" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    })),
  ],
};

export default nextConfig;
