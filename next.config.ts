import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: '/images/uploads/:filename', destination: '/api/product-images/:filename' }]
  },
};

export default nextConfig;
