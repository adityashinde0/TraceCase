import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('Regression R3: apps/web/src/index.css has no external Google Fonts URL and uses local system font stack', () => {
  const cssPath = path.resolve(__dirname, '../src/index.css');
  const cssContent = fs.readFileSync(cssPath, 'utf-8');

  assert.ok(
    !cssContent.includes('fonts.googleapis.com'),
    'index.css must not contain external fonts.googleapis.com URL',
  );
  assert.ok(
    !cssContent.includes('fonts.gstatic.com'),
    'index.css must not contain external fonts.gstatic.com URL',
  );
  assert.ok(
    !/@import\s+url\(\s*['"]?https?:\/\//i.test(cssContent),
    'index.css must not contain external HTTP(S) @import rules',
  );
  assert.ok(
    cssContent.includes(
      'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif;',
    ),
    'index.css must specify the local/native system font stack',
  );
});
