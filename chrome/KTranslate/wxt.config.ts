import { readFileSync } from 'node:fs';
import { defineConfig } from 'wxt';
import preact from '@preact/preset-vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

// WXT configuration for KTranslate.
// Target: Chromium (Chrome/Edge) only, Manifest V3, side panel based.
export default defineConfig({
  srcDir: 'src',
  // Build output example: dist/ktranslate-1.1.0/.
  outDir: `dist/ktranslate-${pkg.version}`,
  outDirTemplate: '',
  vite: () => ({
    plugins: [preact()],
  }),
  manifest: {
    name: 'KTranslate',
    description: 'AI-powered translation in the side panel. Bring your own OpenAI-compatible model.',
    permissions: ['sidePanel', 'storage', 'activeTab', 'scripting'],
    host_permissions: ['<all_urls>'],
    action: {
      default_title: 'KTranslate',
    },
    commands: {
      'toggle-panel': {
        suggested_key: {
          // On macOS, Alt(Option)+letter types a special character and is not
          // reliably delivered as a command, so use Command+Shift instead.
          default: 'Alt+T',
          mac: 'Command+Shift+Y',
        },
        description: 'Toggle the KTranslate side panel',
      },
    },
  },
});
