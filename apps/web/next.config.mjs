export default {
  devIndicators: false,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          (process.env.API_URL || "http://localhost:4000") + "/api/:path*",
      },
    ];
  },
};
