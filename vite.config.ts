import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'CkcXiaolanSdk',
      formats: ['es', 'umd'],
      fileName: (format) =>
        format === 'es' ? 'xiaolan-sdk.esm.js' : 'xiaolan-sdk.umd.js',
    },
    sourcemap: true,
  },
});
