import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { localDbPlugin } from './server/localDbPlugin';

export default defineConfig({
  plugins: [react(), localDbPlugin()],
});
