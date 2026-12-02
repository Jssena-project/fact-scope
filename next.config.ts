import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { minimumCacheTTL: 31536000 },
  experimental: { optimizePackageImports: ["motion", "framer-motion"] },

}

export default nextConfig
