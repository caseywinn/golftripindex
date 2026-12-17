import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/trips/pinehurst", destination: "/trips/pinehurst-resort", permanent: true },
      { source: "/articles/best-quick-hitters", destination: "/articles/best-weekend-golf-trips", permanent: true },
      { source: "/articles/best-golf-trips", destination: "/trips", permanent: true },
      { source: "/articles/mike-keiser-resorts-ranked", destination: "/articles/keisers-three-resorts", permanent: true },
      { source: "/articles/best-golf-trips-in-michigan", destination: "/articles/best-golf-trips-michigan", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        // OG image endpoints are not indexable content; keep them out of the index cleanly.
        source: "/:path*/opengraph-image",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.airtableusercontent.com",
      },
      {
        protocol: "https",
        hostname: "dl.airtable.com",
      },
    ],
  },
};

export default nextConfig;
