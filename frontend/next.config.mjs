import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  turbopack: {
    root: __dirname,
  },
  webpack: (config, { dev }) => {
    if (dev) {
      // Use in-memory cache to eliminate Windows file-locking ENOENT .pack.gz cache warnings
      config.cache = false;
    }
    return config;
  },
  async rewrites() {
    const externalBackend = process.env.BACKEND_URL;
    if (!externalBackend || !/^https?:\/\//i.test(externalBackend)) {
      return [];
    }
    const backendHost = externalBackend.replace(/\/api\/v1\/?$/, "").replace(/\/$/, "");
    return {
      fallback: [
        {
          source: "/api/:path*",
          destination: `${backendHost}/api/:path*`,
        },
        {
          source: "/receipts-pdf/:path*",
          destination: `${backendHost}/receipts-pdf/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
