import { useQuery } from '@tanstack/react-query';
import { MAX_RECEIPT_BYTES, MAX_RECEIPT_PAGES } from '@walletwiz/validators';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { authClient } from './auth-client';
import { getBaseUrl } from './base-url';

/** Wide enough to read small print, small enough to upload quickly. */
const MAX_WIDTH = 1500;
const MAX_PHOTO_BYTES = MAX_RECEIPT_BYTES / MAX_RECEIPT_PAGES;

/** Makes a smaller JPEG copy of a photo, so a full set of pages fits in one upload. */
export async function shrinkPhoto(uri: string): Promise<string> {
  const image = await ImageManipulator.manipulate(uri, { maxWidth: MAX_WIDTH }).renderAsync();
  let smallerUri = uri;
  for (const compress of [0.7, 0.5, 0.3]) {
    const saved = await image.saveAsync({ compress, format: SaveFormat.JPEG });
    smallerUri = saved.uri;
    if (new File(smallerUri).size <= MAX_PHOTO_BYTES) {
      break;
    }
  }
  return smallerUri;
}

/** Copies of uploaded photos. The system may clear them; they're downloaded again then. */
export function savedPhotosFolder(receiptId: string) {
  return new Directory(Paths.cache, 'receipt-photos', receiptId);
}

/** File URIs of an uploaded receipt's photos. */
export function useReceiptPhotos(receiptId: string, pageCount: number) {
  return useQuery({
    queryKey: ['receipt-photos', receiptId, pageCount],
    queryFn: () =>
      Promise.all(Array.from({ length: pageCount }, (_, page) => loadPhoto(receiptId, page))),
  });
}

async function loadPhoto(receiptId: string, page: number) {
  const folder = savedPhotosFolder(receiptId);
  const photo = new File(folder, `${page}.jpg`);
  if (!photo.exists) {
    folder.create({ intermediates: true, idempotent: true });
    // Under another name until it's complete, so a cut-off download isn't kept.
    const download = new File(folder, `${page}.download`);
    const cookie = await authClient.getCookie();
    await File.downloadFileAsync(
      `${getBaseUrl()}/api/receipts/${receiptId}/pages/${page}`,
      download,
      { headers: { Cookie: cookie ?? '' }, idempotent: true },
    );
    await download.move(photo, { overwrite: true });
  }
  return photo.uri;
}
