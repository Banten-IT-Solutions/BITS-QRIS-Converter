import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'bits-qris',
    compatibilityDate: '2026-08-31',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: 'src/index.ts',
    observability: {
      enabled: true,
    },
    assets: {
      // Vite determines the asset files; cf config only controls their routing.
      notFoundHandling: 'single-page-application',
    },
    domains: ['qris.bits.co.id'],
    env: {
      WORKER_NAME: bindings.text('bits-qris'),
      CUSTOM_DOMAIN: bindings.text('qris.bits.co.id'),
    },
  },
});
