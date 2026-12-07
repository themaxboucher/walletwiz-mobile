import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { ReceiptStorage } from '@walletwiz/api';

/** Local development: photos in apps/server/.data, so no Blob store is needed. */
export const diskStorage: ReceiptStorage = {
  async put(key, photo) {
    const file = toPath(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, photo);
  },
  get: (key) => readFile(toPath(key)),
  async delete(keys) {
    await Promise.all(keys.map((key) => rm(toPath(key), { force: true })));
  },
};

function toPath(key: string) {
  return path.join(process.cwd(), '.data', key);
}
