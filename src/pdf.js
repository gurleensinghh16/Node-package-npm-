import PDFDocument from 'pdfkit';
import { createWriteStream } from 'node:fs';
import path from 'node:path';

const INK = '#1f1f1d', GREY = '#6b6a66', LINE = '#e3e2de', FILL = '#f5f4f1';

export function writePdf(out, { title, overview, items, skipped }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 54, bufferPages: true });
    const stream = createWriteStream(out);
    stream.on('finish', resolve);
    stream.on('error', reject);
    doc.pipe(stream);
    const width = doc.page.width - 108;

    const heading = (text) => {
      if (doc.y > doc.page.height - 154) doc.addPage();
      doc.moveDown().font('Times-Roman').fontSize(15).fillColor(INK).text(text, 54).moveDown(0.5);
    };
    const table = (head, rows) => {
      doc.font('Helvetica').fontSize(9.5).fillColor(INK);
      doc.table({
        position: { x: 54, y: doc.y },
        columnStyles: [width * 0.32, width * 0.68],
        defaultStyle: { border: 0.6, borderColor: LINE, padding: 6 },
        rowStyles: (i) => (i === 0 ? { backgroundColor: FILL, textColor: GREY } : {}),
        data: [head, ...rows],
      });
    };

    doc.font('Times-Roman').fontSize(23).fillColor(INK).text(`${title} file guide`);
    doc.font('Helvetica').fontSize(10).fillColor(GREY).text(new Date().toDateString());

    heading('How the project fits together');
    doc.font('Helvetica').fontSize(10).fillColor(INK).text(overview, { width, lineGap: 3 });

    const groups = new Map(); // files grouped by folder
    for (const item of items) {
      const dir = path.posix.dirname(item.name);
      if (!groups.has(dir)) groups.set(dir, []);
      groups.get(dir).push(item);
    }

    heading('Project structure');
    const tree = [];
    for (const [dir, files] of groups) {
      if (dir !== '.') tree.push(`${dir}/`);
      for (const f of files) tree.push((dir === '.' ? '' : '    ') + path.posix.basename(f.name));
    }
    doc.font('Courier').fontSize(9).fillColor(INK).text(tree.join('\n'), 62, doc.y, { lineGap: 2 });

    for (const [dir, files] of groups) {
      heading(dir === '.' ? 'Main folder files' : `Files in ${dir}/`);
      table(['File', 'What it does'], files.map((f) => [path.posix.basename(f.name), f.summary]));
    }
    if (skipped.length) {
      heading('Skipped files');
      table(['File', 'Why'], skipped.map((s) => [s.name, s.reason]));
    }

    const { count } = doc.bufferedPageRange(); // page numbers
    for (let i = 0; i < count; i++) {
      doc.switchToPage(i);
      doc.page.margins.bottom = 0;
      doc.font('Helvetica').fontSize(8).fillColor(GREY)
        .text(`${i + 1} / ${count}`, 54, doc.page.height - 34, { width, align: 'right', lineBreak: false });
    }
    doc.end();
  });
}