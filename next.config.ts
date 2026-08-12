import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* The walkthrough is the demo, so it is served at the root rather than
     behind a landing page. A rewrite (not a redirect) keeps the URL clean —
     visitors just see the app at "/". Remove this once the real Dashboard,
     Team and My Space pages exist and should own the root. */
  async rewrites() {
    return [{ source: "/", destination: "/demo.html" }];
  },
};

export default nextConfig;
