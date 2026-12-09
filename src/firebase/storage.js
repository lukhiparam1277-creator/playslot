import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, storage, isFirebaseConfigured } from './config';

const MAX_STORAGE_BYTES = 5 * 1024 * 1024;

/**
 * Compress an image file via canvas and return both a Blob (for Storage) and Data URL (for fallback/preview).
 */
export const compressImageFile = (file, maxDim = 1200, quality = 0.85) => {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image file provided.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrlFallback = e.target?.result || '';
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ blob: file, dataUrl: dataUrlFallback });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outputType, quality);
        canvas.toBlob(
          (blob) => {
            resolve({
              blob: blob || file,
              dataUrl: dataUrl || dataUrlFallback
            });
          },
          outputType,
          quality
        );
      };
      img.onerror = () => resolve({ blob: file, dataUrl: dataUrlFallback });
      img.src = dataUrlFallback;
    };
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.readAsDataURL(file);
  });
};

const resolveStoragePath = (rawPath, uid) => {
  const cleaned = String(rawPath || 'uploads').replace(/^\/+|\/+$/g, '') || 'uploads';
  if (cleaned === 'uploads' && uid) {
    return `uploads/${uid}`;
  }
  if (cleaned === 'venues') {
    return 'venues/general';
  }
  return cleaned;
};

/**
 * Upload an image/file to Firebase Storage and retrieve the public download URL.
 * Falls back to a compressed Data URL when Firebase Auth/Storage is unavailable (e.g. demo mode).
 */
export const uploadFileToStorage = async (file, path = 'uploads', options = {}) => {
  const { fallbackToDataUrl = true } = options;

  if (!file) return '';
  if (typeof file === 'string') return file;

  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, WEBP, etc.).');
  }

  const compressed = await compressImageFile(file);
  const uploadBlob = compressed.blob || file;
  const contentType = uploadBlob.type || file.type || 'image/jpeg';

  if (uploadBlob.size >= MAX_STORAGE_BYTES) {
    throw new Error('Image size must be under 5MB even after compression.');
  }

  const currentUser = auth?.currentUser;
  if (!isFirebaseConfigured() || !currentUser) {
    if (fallbackToDataUrl && compressed.dataUrl) {
      return compressed.dataUrl;
    }
    return URL.createObjectURL(uploadBlob);
  }

  try {
    const rawName = file.name || 'image.jpg';
    // Sanitize filename: remove directory traversal sequences and special characters
    const sanitizedBase = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '.');
    const filename = `${Date.now()}_${sanitizedBase}`;
    const scopedPath = resolveStoragePath(path, currentUser.uid);
    const storageRef = ref(storage, `${scopedPath}/${filename}`);
    const snapshot = await uploadBytes(storageRef, uploadBlob, { contentType });
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return downloadUrl;
  } catch (error) {
    console.warn('[Firebase Storage] Upload error:', error);
    if (fallbackToDataUrl && compressed.dataUrl) {
      return compressed.dataUrl;
    }
    throw error;
  }
};
