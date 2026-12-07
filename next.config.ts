import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  allowedDevOrigins: ["http://192.168.0.190"],
}

export default nextConfig
