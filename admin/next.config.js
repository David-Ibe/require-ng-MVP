/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }, { protocol: 'http', hostname: '**' }],
  },
  reactStrictMode: true,
  env: {
    ADMIN_API_URL: process.env.ADMIN_API_URL || 'http://localhost:5000/api/admin',
  },
};

module.exports = nextConfig;
