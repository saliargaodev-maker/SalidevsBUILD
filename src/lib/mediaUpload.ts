import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './firebase';

export type MediaFolder = 'products' | 'activities' | 'events' | 'gallery' | 'home';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_RAW_BYTES = 12 * 1024 * 1024; // 12 MB pre-compression limit
const MAX_DIMENSION = 1600;

function sanitizeSlug(name: string): string {
  const base = name.replace(/\.[^.]+$/, '').toLowerCase();
  const slug = base.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return slug.slice(0, 48) || 'photo';
}

async function compressImage(file: File): Promise<{ blob: Blob; ext: string; contentType: string }> {
  if (file.type === 'image/gif') {
    return { blob: file, ext: 'gif', contentType: 'image/gif' };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { naturalWidth: width, naturalHeight: height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const scale = MAX_DIMENSION / Math.max(width, height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          blob: file,
          ext: file.type === 'image/png' ? 'png' : 'jpg',
          contentType: file.type || 'image/jpeg',
        });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const outputType = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
      const outputExt = outputType === 'image/webp' ? 'webp' : 'jpg';
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size > 0 && blob.size < file.size) {
            resolve({ blob, ext: outputExt, contentType: outputType });
          } else if (blob && (width !== img.naturalWidth || height !== img.naturalHeight)) {
            resolve({ blob, ext: outputExt, contentType: outputType });
          } else {
            resolve({
              blob: file,
              ext: file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg',
              contentType: file.type || 'image/jpeg',
            });
          }
        },
        outputType,
        0.82
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        blob: file,
        ext: file.type === 'image/png' ? 'png' : 'jpg',
        contentType: file.type || 'image/jpeg',
      });
    };

    img.src = objectUrl;
  });
}

function mapStorageError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'storage/unauthorized':
      return 'Upload permission denied. Enable Firebase Storage and apply the storage.rules file in Firebase Console > Storage > Rules.';
    case 'storage/bucket-not-found':
      return 'Firebase Storage is not activated yet. Open Firebase Console > Storage and click Get Started.';
    case 'storage/quota-exceeded':
      return 'Storage quota reached. Please upgrade or free up space in Firebase Console.';
    case 'storage/retry-limit-exceeded':
      return 'Upload timed out. Check your internet connection or make sure Firebase Storage is enabled.';
    case 'storage/canceled':
      return 'Upload cancelled.';
    default:
      return 'Could not upload photo right now. Make sure Firebase Storage is enabled in Firebase Console, or paste a direct image URL below.';
  }
}

export async function uploadImageToStorage(
  file: File,
  folder: MediaFolder,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Please choose a JPG, PNG, WebP, or GIF image file.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Image is too large (max 12 MB). Please choose a smaller file.');
  }

  const { blob, ext, contentType } = await compressImage(file);
  const fileName = `${Date.now()}-${sanitizeSlug(file.name)}.${ext}`;
  const storageRef = ref(storage, `${folder}/${fileName}`);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, blob, { contentType });

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (err) => {
        reject(new Error(mapStorageError(err)));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          if (url.length > 500) {
            reject(new Error('Uploaded image URL is unexpectedly long. Please paste a shorter image URL.'));
            return;
          }
          onProgress?.(100);
          resolve(url);
        } catch (err) {
          reject(new Error(mapStorageError(err)));
        }
      }
    );
  });
}
