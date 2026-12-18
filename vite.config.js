import https from 'node:https';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function normalizeProxyTarget(rawTarget) {
  const trimmed = (rawTarget || '').trim();
  if (!trimmed) return 'https://fc.valvindo.com';
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return new URL(withScheme).origin;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = normalizeProxyTarget(env.VITE_API_PROXY_TARGET || env.VITE_API_BASE_URL);
  const proxyHost = (env.VITE_API_PROXY_HOST || '').trim() || new URL(apiTarget).hostname;

  const proxyAgent = apiTarget.startsWith('https://')
    ? new https.Agent({
        rejectUnauthorized: false,
        keepAlive: true,
        servername: proxyHost,
      })
    : undefined;

  const proxyOptions = {
    target: apiTarget,
    changeOrigin: true,
    secure: false,
    agent: proxyAgent,
    headers: {
      Host: proxyHost,
    },
  };

  return {
    plugins: [react()],
    server: {
      port: 5173,
      host: true,
      proxy: {
        '/api/minicup': proxyOptions,
        '/web': proxyOptions,
      },
    },
  };
});
