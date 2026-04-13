/**
 * Post-build: replace `<script src="..." defer>` with `<script type="module" src="...">`
 *
 * @supabase/realtime-js uses `import.meta.env` (Vite-style). Metro bundles it
 * as-is, so the output requires a module context. ES modules are implicitly
 * deferred, so the `defer` attribute is also removed.
 */
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'dist', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf-8');

const before = html;
html = html.replace(
  /<script src="(\/_expo\/static\/js\/web\/[^"]+\.js)" defer><\/script>/,
  '<script type="module" src="$1"></script>'
);

if (html === before) {
  console.error('fix-esm: script tag pattern not found in dist/index.html');
  process.exit(1);
}

fs.writeFileSync(htmlPath, html);
console.log('fix-esm: added type="module" to script tag in dist/index.html');
