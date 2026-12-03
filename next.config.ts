import type { NextConfig } from 'next';

function devRemoteUrl(value: string | undefined, fallback: string): string {
  const url = new URL(value?.trim() || fallback);
  if (url.hostname === 'localhost') url.hostname = '127.0.0.1';
  return url.toString().replace(/\/$/, '');
}

const mfDashboardUrl = devRemoteUrl(process.env.NEXT_PUBLIC_MF_DASHBOARD_URL, 'http://127.0.0.1:4300');
const mfTransacoesUrl = devRemoteUrl(process.env.NEXT_PUBLIC_MF_TRANSACOES_URL, 'http://127.0.0.1:4200');

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { output: 'standalone' as const }),
  async rewrites() {
    if (process.env.NODE_ENV !== 'development') return [];

    return [
      {
        source: '/mf-proxy/dashboard/:path*',
        destination: `${mfDashboardUrl}/:path*`,
      },
      {
        source: '/mf-proxy/transacoes/:path*',
        destination: `${mfTransacoesUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
