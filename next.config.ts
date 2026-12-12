import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // These pages became chapters of the home page.
  redirects: async () => [
    { source: "/projects", destination: "/#projects", permanent: true },
    { source: "/contact", destination: "/#contact", permanent: true },
  ],
};

export default nextConfig;
