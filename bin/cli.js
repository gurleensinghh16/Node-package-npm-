#!/usr/bin/env node
import { Command } from 'commander';
import path from 'node:path';
import { scan } from '../src/scan.js';
import { basicSummary, createAI } from '../src/summarize.js';
import { writePdf } from '../src/pdf.js';

const program = new Command()
  .name('repo-explain-pdf')
  .description('Generate PDF documentation for a project folder')
  .argument('[folder]', 'folder to scan', '.')
  .option('-o, --output <file>', 'output PDF', 'documentation.pdf')
  .option('-m, --model <name>', 'Gemini model', 'gemini-3.5-flash-lite')
  .option('--no-ai', 'offline mode, no code is sent anywhere')
  .parse();

const opts = program.opts();
const root = path.resolve(program.args[0] ?? '.');

try {
  const apiKey = process.env.GEMINI_API_KEY;

  const { files, skipped } = await scan(root);
  if (!files.length) throw new Error(`No readable files found in ${root}`);

  const ai = opts.ai ? createAI({ apiKey, model: opts.model }) : null;
  if (ai) console.log(`Sending ${files.length} files to ${apiKey ? 'Google Gemini' : "the author's server, then Google Gemini"}. Google may use them to improve its products. Press Ctrl+C to cancel.`);

  const items = [];
  for (const [i, file] of files.entries()) {
    console.log(`[${i + 1}/${files.length}] ${file.name}`);
    items.push({ name: file.name, summary: ai ? await ai.file(file) : basicSummary(file) });
  }
  const overview = ai ? await ai.overview(items) : `This project contains ${items.length} documented files.`;

  await writePdf(opts.output, { title: path.basename(root), overview, items, skipped });
  console.log(`Saved ${opts.output}`);
} catch (err) {
  console.error(`Error: ${err.message}`, err.cause?.code ?? '');
  process.exit(1);
}
