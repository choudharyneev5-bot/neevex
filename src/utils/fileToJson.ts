export interface ConvertedFileItem {
  name: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  detectedFormat: string;
  recordCount: number;
  data: unknown;
}

function parseDelimitedText(text: string, delimiter: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      row.push(current.trim());
      current = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') i++;
      row.push(current.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }
  row.push(current.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);

  if (rows.length === 0) return [];
  const headers = rows[0].map((h, idx) => h || `column_${idx + 1}`);
  return rows.slice(1).map((cells) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = cells[idx] ?? '';
    });
    return obj;
  });
}

function parseKeyValueConfig(text: string): Record<string, string | Record<string, string>> {
  const result: Record<string, string | Record<string, string>> = {};
  let section: string | null = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const secMatch = line.match(/^\[([^\]]+)\]$/);
    if (secMatch) {
      section = secMatch[1].trim();
      if (!result[section] || typeof result[section] === 'string') {
        result[section] = {};
      }
      continue;
    }
    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      const k = line.slice(0, eqIdx).trim();
      const v = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (section && typeof result[section] === 'object') {
        (result[section] as Record<string, string>)[k] = v;
      } else {
        result[k] = v;
      }
    }
  }
  return result;
}

function xmlNodeToJson(node: Element): unknown {
  const obj: Record<string, unknown> = {};
  if (node.attributes.length > 0) {
    const attrs: Record<string, string> = {};
    for (let i = 0; i < node.attributes.length; i++) {
      const attr = node.attributes[i];
      attrs[attr.name] = attr.value;
    }
    obj['@attributes'] = attrs;
  }

  const children = Array.from(node.children);
  if (children.length === 0) {
    const text = node.textContent?.trim() || '';
    if (Object.keys(obj).length === 0) return text;
    if (text) obj['#text'] = text;
    return obj;
  }

  for (const child of children) {
    const val = xmlNodeToJson(child);
    if (child.tagName in obj) {
      const existing = obj[child.tagName];
      if (Array.isArray(existing)) {
        existing.push(val);
      } else {
        obj[child.tagName] = [existing, val];
      }
    } else {
      obj[child.tagName] = val;
    }
  }
  return obj;
}

function parseMarkdownToJson(text: string) {
  const lines = text.split(/\r?\n/);
  const headings: { level: number; text: string }[] = [];
  for (const line of lines) {
    const m = line.match(/^(#{1,6})\s+(.+)$/);
    if (m) headings.push({ level: m[1].length, text: m[2].trim() });
  }
  return {
    lineCount: lines.length,
    headings,
    lines,
    content: text,
  };
}

export function convertTextContentToJson(
  fileName: string,
  text: string,
  mimeType = 'text/plain',
  sizeBytes = new Blob([text]).size
): ConvertedFileItem {
  const ext = fileName.includes('.') ? fileName.split('.').pop()!.toLowerCase() : 'txt';

  if (ext === 'json') {
    try {
      const parsed = JSON.parse(text);
      return {
        name: fileName,
        extension: ext,
        mimeType,
        sizeBytes,
        detectedFormat: 'json',
        recordCount: Array.isArray(parsed) ? parsed.length : 1,
        data: parsed,
      };
    } catch {
      // fall through to line-by-line
    }
  }

  if (ext === 'jsonl' || ext === 'ndjson') {
    const records = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        try {
          return JSON.parse(l);
        } catch {
          return { raw: l };
        }
      });
    return {
      name: fileName,
      extension: ext,
      mimeType,
      sizeBytes,
      detectedFormat: 'jsonl',
      recordCount: records.length,
      data: records,
    };
  }

  if (ext === 'csv') {
    const rows = parseDelimitedText(text, ',');
    return {
      name: fileName,
      extension: ext,
      mimeType,
      sizeBytes,
      detectedFormat: 'csv',
      recordCount: rows.length,
      data: rows,
    };
  }

  if (ext === 'tsv') {
    const rows = parseDelimitedText(text, '\t');
    return {
      name: fileName,
      extension: ext,
      mimeType,
      sizeBytes,
      detectedFormat: 'tsv',
      recordCount: rows.length,
      data: rows,
    };
  }

  if (ext === 'xml' || ext === 'svg') {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(text, 'application/xml');
    const err = xmlDoc.querySelector('parsererror');
    if (!err && xmlDoc.documentElement) {
      return {
        name: fileName,
        extension: ext,
        mimeType,
        sizeBytes,
        detectedFormat: 'xml',
        recordCount: 1,
        data: { [xmlDoc.documentElement.tagName]: xmlNodeToJson(xmlDoc.documentElement) },
      };
    }
  }

  if (ext === 'env' || ext === 'ini' || ext === 'cfg' || fileName.startsWith('.env')) {
    const kv = parseKeyValueConfig(text);
    return {
      name: fileName,
      extension: ext,
      mimeType,
      sizeBytes,
      detectedFormat: 'key-value',
      recordCount: Object.keys(kv).length,
      data: kv,
    };
  }

  if (ext === 'md' || ext === 'markdown') {
    const md = parseMarkdownToJson(text);
    return {
      name: fileName,
      extension: ext,
      mimeType,
      sizeBytes,
      detectedFormat: 'markdown',
      recordCount: md.lineCount,
      data: md,
    };
  }

  const lines = text.split(/\r?\n/);
  return {
    name: fileName,
    extension: ext,
    mimeType,
    sizeBytes,
    detectedFormat: ext || 'text',
    recordCount: lines.length,
    data: {
      lineCount: lines.length,
      lines,
      content: text,
    },
  };
}

export async function convertBrowserFileToJson(file: File): Promise<ConvertedFileItem> {
  const isTextLike =
    file.type.startsWith('text/') ||
    file.type === 'application/json' ||
    file.type === 'application/xml' ||
    /\.(txt|csv|tsv|json|jsonl|ndjson|xml|svg|md|ts|tsx|js|jsx|css|html|env|ini|cfg|rules|sql|yaml|yml)$/i.test(
      file.name
    );

  if (isTextLike || file.size < 1024 * 1024) {
    const text = await file.text();
    // Heuristic check for binary null bytes
    if (!text.includes('\u0000')) {
      return convertTextContentToJson(file.name, text, file.type || 'text/plain', file.size);
    }
  }

  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });

  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'bin';
  return {
    name: file.name,
    extension: ext,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    detectedFormat: 'binary-base64',
    recordCount: 1,
    data: {
      encoding: 'base64-data-url',
      dataUrl: base64,
    },
  };
}
