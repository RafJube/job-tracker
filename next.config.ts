import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Translations: see i18n/request.ts and the messages/ folder.
const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  // cacheComponents (on by default in the starter) is turned off: the language is read
  // from a cookie in the root layout, which every page depends on, and this app has no
  // public pages that would benefit from that caching.
};

export default withNextIntl(nextConfig);
