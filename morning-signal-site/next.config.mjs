/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The first briefing is built during deploy; give feeds and Claude time to answer.
  staticPageGenerationTimeout: 180,
};

export default nextConfig;
