import { defineConfig } from 'vite';
import pkg from './package.json';

export default defineConfig({
  define: {
    // 构建时把 package.json 的 version 注入到产物中
    __XIAOLAN_SDK_VERSION__: JSON.stringify(pkg.version),
  },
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
