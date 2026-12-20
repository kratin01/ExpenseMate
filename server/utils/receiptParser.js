// Indian receipts commonly print the day first. Avoid platform-dependent
// parsing and timezone shifts for numeric dates, including 29/07/2025.
function receiptDate(value) {
  const parts = value.split(/[/-]/);
  if (parts.length !== 3) return new Date(value + ' UTC');
  let [day, month, year] = parts.map(Number);
  if (parts[0].length === 4) [year, day] = [day, year];
  else if (month > 12 && day <= 12) [month, day] = [day, month];
  if (year < 100) year += 2000;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  )
    return new Date(NaN);
  return parsed;
}

/**
 * Parses extracted text from receipt (OCR or PDF)
 * - Detects store name
 * - Detects date
 * - Detects total amount
 * - Converts USD → INR if necessary
 */
export const parseReceiptText = (text) => {
  // Clean & split receipt text
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let total = null;
  let date = null;
  let storeName = null;
  let wasUSD = false;
  let originalUSD = null;

  // USD to INR conversion rate
  const conversionRateUSDToINR = 83.5;

  // Patterns for amount & date detection
  const amountPattern = /\b\d+(?:,\d{2,3})*\.\d{2}\b/g;
  let labeled = null;
  let priority = 0;
  const amounts = [];
  const datePatterns = [
    /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\b/, // 29/07/2025 or 07-29-25
    /\b(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})\b/, // 2025-07-29
    /\b(\d{1,2}\s+[A-Za-z]{3,}\s+\d{4})\b/, // 29 Jul 2025
    /\b([A-Za-z]{3,}\s+\d{1,2},\s+\d{4})\b/, // Jul 29, 2025
  ];

  // 🔍 Detect store name from first few lines
  for (let i = 0; i < Math.min(lines.length, 6); i++) {
    const line = lines[i];
    if (
      /store|mart|supermarket|shop|retail|bazaar|outlet|market/i.test(line) ||
      /^[A-Z\s]{3,}$/.test(line)
    ) {
      storeName = line.replace(/(receipt|invoice)/gi, '').trim();
      break;
    }
  }

  // 🔍 Check for USD presence
  if (/\$|USD/i.test(text)) {
    wasUSD = true;
  }

  // 🔍 Detect date & amounts
  lines.forEach((line) => {
    // Extract date
    if (!date) {
      for (const pattern of datePatterns) {
        const match = line.match(pattern);
        if (match) {
          const parsedDate = receiptDate(match[0]);
          if (!isNaN(parsedDate)) {
            date = parsedDate;
            break;
          }
        }
      }
    }

    // Extract amounts
    const matches = line.match(amountPattern);
    if (matches) amounts.push(...matches.map((value) => Number(value.replaceAll(',', ''))));
    // Tendered cash or change can exceed the total on a cash receipt.
    const label = line.match(
      /^\s*(grand\s+total|amount\s+(?:due|payable)|total(?:\s+amount)?|net\s+total)\b\s*[:=-]?\s*(?:₹|rs\.?|inr|\$|usd)?\s*([\d,]+(?:\.\d{1,2})?)(?![\d.])/i,
    );
    if (label) {
      const rank = /^total/i.test(label[1]) ? 1 : 2;
      const value = Number(label[2].replaceAll(',', ''));
      if (rank >= priority && Number.isFinite(value)) {
        priority = rank;
        labeled = value;
      }
    }
  });

  // Determine total
  if (labeled !== null || amounts.length > 0) {
    total = labeled ?? amounts.reduce((max, n) => Math.max(max, n), 0);

    // If USD, convert to INR
    if (wasUSD) {
      originalUSD = total;
      total = total * conversionRateUSDToINR;
    }
  }

  return { total, date, storeName, wasUSD, originalUSD, conversionRateUSDToINR };
};
