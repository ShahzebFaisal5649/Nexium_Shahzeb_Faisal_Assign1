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
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};
