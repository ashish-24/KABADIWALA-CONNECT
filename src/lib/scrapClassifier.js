/**
 * Extracts color, saturation, brightness, and edge-texture features from an image File
 * using an offscreen 96x96 canvas so scrap photos can be classified locally for free.
 */
export function extractImageVisualFeatures(file) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const size = 96;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let pcbGreen = 0;
        let copperWarm = 0;
        let silverMetallic = 0;
        let kraftPaper = 0;
        let coolPlastic = 0;
        let darkBox = 0;
        let edgeSum = 0;
        const total = size * size;

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];

            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const sat = max === 0 ? 0 : (max - min) / max;
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

            if (g > r * 1.12 && g > b * 1.08 && lum > 0.12 && lum < 0.72) {
              pcbGreen++;
            } else if (r > g * 1.18 && r > b * 1.35 && sat > 0.28 && lum > 0.18) {
              copperWarm++;
            } else if (sat < 0.16 && lum >= 0.42 && lum <= 0.88) {
              silverMetallic++;
            } else if (r > b * 1.12 && g >= b && sat >= 0.14 && sat <= 0.42 && lum > 0.35) {
              kraftPaper++;
            } else if (b >= r * 1.05 && lum > 0.52 && sat < 0.35) {
              coolPlastic++;
            } else if (lum < 0.22) {
              darkBox++;
            }

            if (x > 0) {
              const prevIdx = (y * size + (x - 1)) * 4;
              const diff =
                Math.abs(r - data[prevIdx]) +
                Math.abs(g - data[prevIdx + 1]) +
                Math.abs(b - data[prevIdx + 2]);
              edgeSum += diff / 765;
            }
          }
        }

        resolve({
          pcbRatio: pcbGreen / total,
          copperRatio: copperWarm / total,
          silverRatio: silverMetallic / total,
          kraftRatio: kraftPaper / total,
          plasticRatio: coolPlastic / total,
          darkRatio: darkBox / total,
          edgeDensity: edgeSum / total,
          filename: file.name || '',
        });
      } catch {
        resolve({ filename: file.name || '' });
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ filename: file.name || '' });
    };

    img.src = url;
  });
}
