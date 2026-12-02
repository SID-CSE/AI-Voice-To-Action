import * as mammoth from 'mammoth';

const MAX_FILE_SIZE = 512 * 1024;
const MAX_TEXT_SIZE = 512 * 1024;
const CONTENT_TYPES: Record<string, string> = {
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export function getDocumentContentType(filename: string): string | null {
  const extension = filename.toLowerCase().split('.').pop() || '';
  return CONTENT_TYPES[extension] || null;
}

export async function extractDocumentText(file: File): Promise<string> {
  const contentType = getDocumentContentType(file.name);
  if (!contentType) throw new Error('Choose a TXT, Markdown, CSV, PDF, or DOCX file.');
  if (file.size === 0 || file.size > MAX_FILE_SIZE) {
    throw new Error('Choose a non-empty document no larger than 512 KB.');
  }

  let text: string;
  if (contentType === 'application/pdf') {
    const [pdfjs, workerModule] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const pageText = await page.getTextContent();
      pages.push(pageText.items
        .map((item) => 'str' in item ? item.str : '')
        .join(' '));
    }
    text = pages.join('\n');
  } else if (contentType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    text = result.value;
  } else {
    text = await file.text();
  }

  const normalizedText = text.replace(/\u0000/g, '').trim();
  if (!normalizedText) {
    throw new Error('No readable text was found. Scanned PDFs and empty documents are not supported.');
  }
  if (new TextEncoder().encode(normalizedText).byteLength > MAX_TEXT_SIZE) {
    throw new Error('Extracted text must be 512 KB or smaller.');
  }
  return normalizedText;
}
