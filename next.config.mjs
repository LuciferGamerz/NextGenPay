<<<<<<< HEAD
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true
};

export default nextConfig;
=======
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'bin.bnbstatic.com',
        pathname: '/static/assets/logos/**'
      }
    ]
  },
  experimental: {
    agentUpgrade: 'security'
  }
};

export default nextConfig;
>>>>>>> b921e59 (Sync NextGenPay updates for Vercel deployment)
