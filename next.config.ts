import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: '/root/agentscope/nexus',
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8000/:path*',
      },
    ]
  },
}

export default nextConfig;
