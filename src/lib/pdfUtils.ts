import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export { pdfjsLib };

export interface PdfMetadataResult {
  pageCount: number;
  thumbnailBlob: Blob | null;
  thumbnailDataUrl: string | null;
}

export async function extractPdfMetadataAndThumbnail(
  file: File | Blob
): Promise<PdfMetadataResult> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;

  let thumbnailBlob: Blob | null = null;
  let thumbnailDataUrl: string | null = null;

  try {
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 1 });
    const targetWidth = 480;
    const scale = targetWidth / viewport.width;
    const scaledViewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (context) {
      canvas.width = Math.floor(scaledViewport.width);
      canvas.height = Math.floor(scaledViewport.height);

      await page.render({
        canvasContext: context,
        viewport: scaledViewport,
      }).promise;

      thumbnailDataUrl = canvas.toDataURL('image/webp', 0.85);
      thumbnailBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((blob) => resolve(blob), 'image/webp', 0.85)
      );
    }
  } catch (err) {
    console.warn('Could not auto-generate PDF thumbnail:', err);
  } finally {
    await pdf.destroy();
  }

  return { pageCount, thumbnailBlob, thumbnailDataUrl };
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
