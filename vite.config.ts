import { defineConfig } from 'vitest/config';
import { playtest } from './tools/playtest';

export default defineConfig({
  // Relative URLs, so the build also works from a subfolder (itch.io serves it from one).
  base: './',
  plugins: [playtest()],
  build: {
    // Phaser alone is over 1 MB. That is normal for a game, so silence the web-app warning.
    chunkSizeWarningLimit: 2500,
  },
  server: { port: 5173 },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
