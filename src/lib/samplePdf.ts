// Generates a valid 2-page PDF in memory for Demo Mode so PDF.js and downloads work out of the box.

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function buildPageStream(lines: { text: string; size: number; x: number; y: number }[]): string {
  const ops: string[] = ['BT'];
  for (const line of lines) {
    ops.push(`/F1 ${line.size} Tf`);
    ops.push(`1 0 0 1 ${line.x} ${line.y} Tm`);
    ops.push(`(${escapePdfText(line.text)}) Tj`);
  }
  ops.push('ET');
  return ops.join('\n');
}

export function createSamplePdfBlob(
  title: string,
  subtitle: string,
  formulas: string[],
  exercises: string[]
): Blob {
  const page1Stream = buildPageStream([
    { text: 'MATH LIBRARY HUB - DEMO DOCUMENT', size: 11, x: 56, y: 780 },
    { text: title, size: 20, x: 56, y: 742 },
    { text: subtitle, size: 13, x: 56, y: 716 },
    { text: '--------------------------------------------------------------------', size: 11, x: 56, y: 695 },
    { text: 'Key Formulas & Concepts:', size: 14, x: 56, y: 665 },
    ...formulas.slice(0, 6).map((f, idx) => ({
      text: `${idx + 1}. ${f}`,
      size: 12,
      x: 72,
      y: 635 - idx * 28,
    })),
    { text: 'Page 1 / 2', size: 10, x: 270, y: 40 },
  ]);

  const page2Stream = buildPageStream([
    { text: `${title} (Exercises)`, size: 16, x: 56, y: 760 },
    { text: '--------------------------------------------------------------------', size: 11, x: 56, y: 738 },
    { text: 'Practice Problems:', size: 14, x: 56, y: 708 },
    ...exercises.slice(0, 6).map((ex, idx) => ({
      text: `Problem ${idx + 1}: ${ex}`,
      size: 12,
      x: 72,
      y: 676 - idx * 36,
    })),
    { text: 'Page 2 / 2', size: 10, x: 270, y: 40 },
  ]);

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n',
    '4 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n',
    `5 0 obj\n<< /Length ${page1Stream.length} >>\nstream\n${page1Stream}\nendstream\nendobj\n`,
    `6 0 obj\n<< /Length ${page2Stream.length} >>\nstream\n${page2Stream}\nendstream\nendobj\n`,
    '7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}
