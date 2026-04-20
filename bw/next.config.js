/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow longer execution times
  serverExternalPackages: ['puppeteer', 'puppeteer-core'],
}

module.exports = nextConfig
