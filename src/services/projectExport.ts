import fs from 'fs';
import path from 'path';

export interface ExportedFileEntry {
  path: string;
  extension: string;
  sizeBytes: number;
  lines: number;
  content: string;
}

export interface ProjectFilesJsonBundle {
  generatedAt: string;
  projectName: string;
  totalFiles: number;
  files: ExportedFileEntry[];
}

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  'dist-server',
  '.git',
  '.gmp_cache',
  'uploads',
]);

const EXCLUDED_FILES = new Set([
  'bun.lock',
  'package-lock.json',
  'project-files.json',
  '.env',
  '.env.local',
]);

const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.html',
  '.css',
  '.md',
  '.rules',
  '.example',
  '.txt',
  '.sql',
]);

function walkDirectory(dir: string, rootDir: string, out: ExportedFileEntry[]): void {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');

    if (entry.isDirectory()) {
      walkDirectory(fullPath, rootDir, out);
      continue;
    }

    if (EXCLUDED_FILES.has(entry.name)) continue;
    const ext = path.extname(entry.name).toLowerCase() || (entry.name.startsWith('.') ? entry.name : '');
    if (!TEXT_EXTENSIONS.has(ext) && entry.name !== '.gitignore') continue;

    // Never export credential config payloads raw if they shouldn't be bundled
    if (entry.name === 'firebase-applet-config.json') continue;

    const raw = fs.readFileSync(fullPath, 'utf8');
    out.push({
      path: relPath,
      extension: ext || 'text',
      sizeBytes: Buffer.byteLength(raw, 'utf8'),
      lines: raw.split('\n').length,
      content: raw,
    });
  }
}

export function buildProjectFilesJson(rootDir: string = process.cwd()): ProjectFilesJsonBundle {
  const files: ExportedFileEntry[] = [];
  walkDirectory(rootDir, rootDir, files);
  return {
    generatedAt: new Date().toISOString(),
    projectName: 'NEEVEX',
    totalFiles: files.length,
    files,
  };
}
