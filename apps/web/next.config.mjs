/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // @taxi/shared ships compiled CommonJS in dist/ (built by `npm run build:shared`).
  transpilePackages: ['@taxi/shared'],
};

export default nextConfig;
