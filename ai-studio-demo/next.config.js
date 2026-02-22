/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/ai-studio-demo',
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
};

module.exports = nextConfig;
