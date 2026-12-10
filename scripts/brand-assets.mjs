import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(
  fs.realpathSync(path.join(root, 'web/node_modules/next/package.json')),
);
const sharp = require('sharp');
const asset = (name) => path.join(root, 'web/public', name);
await sharp(asset('og.svg')).png().toFile(asset('og.png'));
for (const size of [16, 32, 180])
  await sharp(asset('icon.svg'))
    .resize(size, size)
    .png()
    .toFile(asset(size === 180 ? 'apple-touch-icon.png' : `favicon-${size}.png`));
console.log('Exported existing editable SVG artwork to social and favicon PNGs');
