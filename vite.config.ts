import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

const githubBase=process.env.VITE_BASE_PATH??(process.env.GITHUB_ACTIONS==='true'?'/MathForge/':'/');
export default defineConfig({
  base:githubBase,
  plugins:[react()],
  build:{target:'es2022',rollupOptions:{output:{manualChunks:{katex:['katex']}}}},
});
