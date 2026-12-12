import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// Static vanilla HTML/CSS/JS build helper so `npm run build` outputs a clean
// standalone `dist/` while root files remain 100% GitHub Pages compatible.
function copyVanillaAssetsPlugin() {
  return {
    name: 'copy-vanilla-assets',
    closeBundle() {
      const root = process.cwd();
      const dist = path.resolve(root, 'dist');
      fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });

      const filesToCopy = [
        ['script.js', 'script.js'],
        ['style.css', 'style.css'],
        ['favicon.svg', 'favicon.svg'],
        ['assets/photo.webp', 'assets/photo.webp'],
      ];

      for (const [srcRel, destRel] of filesToCopy) {
        const src = path.join(root, srcRel);
        const dest = path.join(dist, destRel);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, dest);
        }
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [copyVanillaAssetsPlugin()],
});
