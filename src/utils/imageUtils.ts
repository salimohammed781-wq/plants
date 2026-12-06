export function compressImageDataUrl(
  dataUrl: string,
  maxDim = 1024
): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve) => {
    const detectedMime = dataUrl.match(/^data:([^;]+);base64,/)?.[1] || 'image/jpeg';
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        resolve({ base64: compressed, mimeType: 'image/jpeg' });
      } else {
        resolve({ base64: dataUrl, mimeType: detectedMime });
      }
    };
    img.onerror = () => resolve({ base64: dataUrl, mimeType: detectedMime });
    img.src = dataUrl;
  });
}

export async function safeParseApiResponse<T = Record<string, unknown>>(
  res: Response,
  fallbackError: string
): Promise<T> {
  const raw = await res.text();
  let parsed: (T & { error?: string }) | null = null;
  if (raw) {
    try {
      parsed = JSON.parse(raw) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }
  if (!res.ok) {
    if (res.status === 413) {
      throw new Error(fallbackError);
    }
    throw new Error(parsed?.error || fallbackError);
  }
  if (!parsed) {
    throw new Error(fallbackError);
  }
  return parsed;
}
