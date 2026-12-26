export function firstImage(items: DataTransferItemList | FileList | null | undefined): File | null {
  if (!items) {
    return null;
  }
  const files: (File | null)[] =
    items instanceof FileList
      ? Array.from(items)
      : Array.from(items, (item) => (item.kind === 'file' ? item.getAsFile() : null));
  return files.find((f): f is File => f !== null && f.type.startsWith('image/')) ?? null;
}

export async function decodeImage(blob: Blob): Promise<ImageBitmap> {
  if (blob.type !== '' && !blob.type.startsWith('image/')) {
    throw new Error('This file is not an image.');
  }
  try {
    return await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('The image could not be decoded. Try PNG, JPEG, GIF or WebP.');
  }
}
