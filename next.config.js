/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    const legacyRoutes = {
      assets: '/assets',
      licenses: '/software',
      assignments: '/assignments',
      employees: '/employees',
      maintenance: '/maintenance',
      users: '/settings/users',
      database: '/settings/database',
    };

    return Object.entries(legacyRoutes).map(([source, destination]) => ({
      source: '/dashboard/' + source + '/:path*',
      destination: destination + '/:path*',
      permanent: true,
    }));
  },
};
module.exports = nextConfig;
