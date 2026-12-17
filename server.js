import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

const builtServerPath = path.join(__dirname, 'dist-server', 'server.mjs');

if (!fs.existsSync(builtServerPath)) {
  console.error(
    'Missing compiled server bundle at dist-server/server.mjs. Run "npm run build" before starting the server.'
  );
  process.exit(1);
}

await import(pathToFileURL(builtServerPath).href);
