/** @type {import('next').NextConfig} */
module.exports = {
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: __dirname },
  // The database drivers are loaded by Node at run time, not bundled.
  serverExternalPackages: ['pg', '@electric-sql/pglite'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self' https://my-portfolio-hazel-seven-40.vercel.app" },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};
