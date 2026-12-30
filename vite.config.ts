import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-static-assets',
      closeBundle() {
        const src = path.resolve(process.cwd(), 'assets');
        const dest = path.resolve(process.cwd(), 'dist/assets');
        if (fs.existsSync(src)) {
          fs.cpSync(src, dest, { recursive: true });
        }
      },
    },
  ],
});
