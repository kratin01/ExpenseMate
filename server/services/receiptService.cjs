const Tesseract = require('tesseract.js');
const { langPath } = require('@tesseract.js-data/eng');
const pdf = require('pdf-parse');

async function processReceipt(file) {
  if (!Buffer.isBuffer(file?.buffer)) {
    throw new Error('Missing receipt data.');
  }

  let text;
  if (file.mimetype === 'application/pdf') {
    // A small Multer Buffer may be a slice of a larger Node allocation.
    // Pass PDF.js an independent byte array containing only this upload.
    const data = await pdf(new Uint8Array(file.buffer));
    text = data.text;
  } else {
    const { data } = await Tesseract.recognize(file.buffer, 'eng', { langPath, cacheMethod: 'none' });
    text = data.text;
  }

  const { parseReceiptText } = await import('../utils/receiptParser.js');
  return parseReceiptText(text);
}

module.exports = { processReceipt };
