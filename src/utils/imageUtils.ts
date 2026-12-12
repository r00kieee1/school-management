// Shrinks an image to fit within maxWidth by maxHeight and returns it as a
// data URL. JPEG suits photos; PNG keeps a transparent background.
export function compressImage(
  file: File | Blob,
  maxWidth = 300,
  maxHeight = 300,
  quality = 0.8,
  type: 'image/jpeg' | 'image/png' = 'image/jpeg'
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !(file instanceof Blob)) {
      return reject(new Error('Invalid file provided for compression.'));
    }

    const reader = new FileReader();
    reader.onerror = err => reject(err);
    reader.onload = e => {
      const result = e.target?.result;
      if (typeof result !== 'string') {
        return reject(new Error('Failed to read file as data URL.'));
      }

      const img = new Image();
      img.onerror = err => reject(err);
      img.onload = () => {
        let { width, height } = img;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return resolve(result);
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL(type, quality);
        resolve(dataUrl);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
