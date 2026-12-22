export async function compressImageFile(
  file: File,
  options: { maxWidth: number; maxHeight: number; quality?: number },
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('الرجاء اختيار ملف صورة صالح (PNG أو JPG أو WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذر قراءة الصورة.'));
      }
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('تعذر معالجة ملف الصورة.'));
    el.src = dataUrl;
  });

  const ratio = Math.min(options.maxWidth / img.width, options.maxHeight / img.height, 1);
  const width = Math.max(1, Math.round(img.width * ratio));
  const height = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('المتصفح لا يدعم ضغط الصور.');
  }

  ctx.fillStyle = '#120a24';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', options.quality ?? 0.82);
}

export function isValidImageSrc(value: string): boolean {
  if (!value) return true;
  if (/^https?:\/\/\S+$/i.test(value)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(value)) return true;
  return false;
}
