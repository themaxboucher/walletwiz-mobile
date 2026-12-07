// Scanned receipts wait on the phone until the server has their photos, so you can
// scan without a connection. Each one is a folder of JPEGs in the app's documents.
import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import * as Network from 'expo-network';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { authClient } from './auth-client';
import { getBaseUrl } from './base-url';
import { savedPhotosFolder } from './receipt-photos';
import { queryClient, trpcClient } from './trpc';

export interface QueuedReceipt {
  id: string;
  photoUris: string[];
  /** 'waiting' means a try failed; it's repeated until it works. */
  status: 'uploading' | 'waiting' | 'rejected';
  /** Why the server refused the photos. */
  rejection?: string;
}

const RETRY_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 120_000;

let currentUserId: string | null = null;
let queue: QueuedReceipt[] = [];
let isRunning = false;
const listeners = new Set<() => void>();

/** Receipts scanned on this phone that the server doesn't have yet, newest first. */
export function useReceiptQueue() {
  return useSyncExternalStore(subscribe, () => queue);
}

/** Uploads the user's queued receipts now and whenever there's a new chance to. */
export function startReceiptQueue(userId: string) {
  currentUserId = userId;
  setQueue(readQueue(userId));
  uploadQueue();

  const timer = setInterval(uploadQueue, RETRY_MS);
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      uploadQueue();
    }
  });
  const network = Network.addNetworkStateListener(({ isConnected }) => {
    if (isConnected) {
      uploadQueue();
    }
  });

  return () => {
    clearInterval(timer);
    appState.remove();
    network.remove();
    currentUserId = null;
    setQueue([]);
  };
}

/** Adds a receipt made of these photos, top to bottom. Returns its id. */
export async function queueReceipt(photoUris: string[]) {
  if (!currentUserId) {
    throw new Error('Sign in before scanning receipts.');
  }
  const id = randomUUID();
  const userFolder = queueFolder(currentUserId);

  // Put together elsewhere and moved in one step, so a crash can't queue half a receipt.
  const draft = new Directory(Paths.cache, 'receipt-drafts', id);
  draft.create({ intermediates: true });
  for (const [page, uri] of photoUris.entries()) {
    await new File(uri).copy(new File(draft, `${page}.jpg`));
  }
  userFolder.create({ intermediates: true, idempotent: true });
  const folder = new Directory(userFolder, id);
  draft.moveSync(folder);

  setQueue([toQueuedReceipt(folder), ...queue]);
  uploadQueue();
  return id;
}

export function discardQueuedReceipt(id: string) {
  if (!currentUserId) {
    return;
  }
  const folder = new Directory(queueFolder(currentUserId), id);
  if (folder.exists) {
    folder.delete();
    removeFromQueue(id);
  } else {
    discardUploaded(id); // The upload finished while you were asked to confirm.
  }
}

/** If this fails, the receipt stays on Home, where it can be discarded again. */
async function discardUploaded(id: string) {
  try {
    await trpcClient.receipt.discard.mutate({ id });
  } catch (error) {
    console.log(`Receipt ${id} isn't discarded:`, error);
  }
  await queryClient.invalidateQueries();
}

async function uploadQueue() {
  if (isRunning) {
    return;
  }
  isRunning = true;
  const tried = new Set<string>();
  const next = () => queue.find(({ id, status }) => status !== 'rejected' && !tried.has(id));
  for (let receipt = next(); receipt; receipt = next()) {
    tried.add(receipt.id);
    await uploadReceipt(receipt);
  }
  isRunning = false;
}

async function uploadReceipt({ id, photoUris }: QueuedReceipt) {
  const userId = currentUserId;
  if (!userId) {
    return;
  }
  try {
    const response = await sendPhotos(id, photoUris);
    if (isRefusal(response.status)) {
      const body = await response.json().catch(() => null);
      updateInQueue(id, {
        status: 'rejected',
        rejection: body?.message ?? 'These photos couldn’t be uploaded.',
      });
      return;
    }
    if (!response.ok) {
      throw new Error(`The server answered ${response.status}`);
    }

    // Let lists pick it up from the server before it leaves the queue.
    await queryClient.invalidateQueries();
    const folder = new Directory(queueFolder(userId), id);
    if (!folder.exists) {
      await discardUploaded(id); // Discarded during the upload.
      return;
    }
    keepPhotos(id, folder);
    removeFromQueue(id);
  } catch (error) {
    console.log(`Receipt ${id} isn't uploaded yet:`, error);
    updateInQueue(id, { status: 'waiting' });
  }
}

async function sendPhotos(id: string, photoUris: string[]) {
  const form = new FormData();
  form.append('id', id);
  for (const uri of photoUris) {
    form.append('pages', new File(uri));
  }
  const cookie = await authClient.getCookie();
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), UPLOAD_TIMEOUT_MS);
  try {
    return await fetch(`${getBaseUrl()}/api/receipts`, {
      method: 'POST',
      headers: { Cookie: cookie ?? '' },
      credentials: 'omit',
      body: form,
      signal: timeout.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/** The photos themselves are the problem, so sending them again won't help. */
function isRefusal(status: number) {
  return status === 400 || status === 413;
}

/** The review screen shows them next, so this saves downloading them again. */
function keepPhotos(id: string, folder: Directory) {
  const saved = savedPhotosFolder(id);
  if (saved.exists) {
    folder.delete();
    return;
  }
  saved.parentDirectory.create({ intermediates: true, idempotent: true });
  folder.moveSync(saved);
}

function queueFolder(userId: string) {
  return new Directory(Paths.document, 'receipt-queue', userId);
}

function readQueue(userId: string) {
  const folder = queueFolder(userId);
  if (!folder.exists) {
    return [];
  }
  return folder
    .list()
    .filter((entry) => entry instanceof Directory)
    .sort((a, b) => (b.info().creationTime ?? 0) - (a.info().creationTime ?? 0))
    .map(toQueuedReceipt);
}

function toQueuedReceipt(folder: Directory): QueuedReceipt {
  const photoUris = folder
    .list()
    .map(({ uri }) => uri)
    .sort();
  return { id: folder.name, photoUris, status: 'uploading' };
}

function updateInQueue(id: string, changes: Partial<QueuedReceipt>) {
  setQueue(queue.map((receipt) => (receipt.id === id ? { ...receipt, ...changes } : receipt)));
}

function removeFromQueue(id: string) {
  setQueue(queue.filter((receipt) => receipt.id !== id));
}

function setQueue(next: QueuedReceipt[]) {
  queue = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
