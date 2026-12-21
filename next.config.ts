import type { NextConfig } from "next";
const config: NextConfig = {
 poweredByHeader: false,
 experimental: {
  serverActions: {
   bodySizeLimit: "25mb",
  },
 },
};
export default config;
