import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  // React and the JSX runtime are provided by the consuming app.
  external: ['react', 'react-dom', 'react/jsx-runtime'],
});
