import PDFDocument from 'pdfkit';
import { createWriteStream } from 'node:fs';

export function writePdf(out, { title, overview, items, skipped }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 56 });
    const stream = createWriteStream(out);
    stream.on('finish', resolve);
    stream.on('error', reject);
    doc.pipe(stream);

    const heading = (text, size = 15) =>
      doc.moveDown().font('Helvetica-Bold').fontSize(size).text(text).moveDown(0.3);
    const body = (text) => doc.font('Helvetica').fontSize(11).text(text);

    heading(title, 22);
    heading('Overview');
    body(overview);
    heading('Project files');
    body(items.map((i) => i.name).join('\n'));
    heading('What each file does');
    for (const item of items) {
      heading(item.name, 12);
      body(item.summary);
    }
    if (skipped.length) {
      heading('Skipped files');
      body(skipped.map((s) => `${s.name} (${s.reason})`).join('\n'));
    }
    doc.end();
  });
}
