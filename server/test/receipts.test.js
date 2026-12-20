import { PDFDocument } from 'pdf-lib';
import { processReceipt } from '../services/receiptService.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReceiptText } from '../utils/receiptParser.js';

test('prefer a labeled total over tendered cash and subtotal', () => {
  const bill =
    'SAMPLE STORE\nSubtotal 1,150.50\nGrand Total: INR 1,250.50\nCash 2,000.00\nChange 749.50';
  assert.equal(parseReceiptText(bill).total, 1250.5);
  assert.equal(parseReceiptText('Amount due ₹300\nCash 500.00').total, 300);
});

test('extracts totals from a PDF uploaded as a slice of a Node buffer', async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage();
  page.drawText('Grand Total: INR 1,250.50', { x: 40, y: 730 });
  page.drawText('Cash 2,000.00', { x: 40, y: 700 });
  for (const useObjectStreams of [false, true]) {
    const bytes = await doc.save({ useObjectStreams });
    const backing = Buffer.alloc(bytes.length + 128);
    backing.set(bytes, 64);
    const buffer = backing.subarray(64, 64 + bytes.length);
    const bill = await processReceipt({ buffer, mimetype: 'application/pdf' });
    assert.equal(bill.total, 1250.5);
  }
});

test('Indian receipt dates use day first and reject invalid calendar dates', () => {
  for (const sample of ['14/04/2026', '2026-04-14', '04-14-26', '14 Apr 2026']) {
    assert.equal(parseReceiptText(sample).date.toISOString(), '2026-04-14T00:00:00.000Z');
  }
  assert.equal(parseReceiptText('04/06/26').date.toISOString(), '2026-06-04T00:00:00.000Z');
  assert.equal(parseReceiptText('31/02/2026').date, null);
});
