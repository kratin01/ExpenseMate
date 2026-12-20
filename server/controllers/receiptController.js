import { processReceipt } from '../services/receiptService.cjs';

/**
 * Controller: Extracts receipt details from uploaded file
 * - Validates file type
 * - Processes receipt to extract amount, store name, date
 * - Converts USD to INR if needed
 * - Rounds total to 2 decimal places
 */
export const extractReceipt = async (req, res) => {
  try {
    // Ensure file exists
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    // Allowed file formats
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

    // Validate file type
    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        error: 'Invalid file type. Please upload an image (JPEG, PNG, WEBP) or PDF.',
      });
    }

    // Process receipt and extract details
    const { total, date, storeName, wasUSD, originalUSD, conversionRateUSDToINR } = await processReceipt(
      req.file,
    );

    // If no amount detected
    if (!total) {
      return res.status(400).json({
        error: 'Could not extract total amount from the receipt.',
      });
    }

    // Round amount to 2 decimal places
    const roundedTotal = Number(total.toFixed(2));

    // Create description
    let description = storeName ? `Purchase at ${storeName}` : 'POS/PDF Receipt Purchase';

    // Add USD → INR conversion note if applicable
    if (wasUSD) {
      description += ` (Estimated from ${originalUSD.toFixed(2)} USD at ₹${conversionRateUSDToINR}/USD)`;
    }

    // Send response
    res.json({
      amount: roundedTotal,
      date: date || new Date(),
      dateDetected: Boolean(date),
      category: 'Bills',
      description,
      type: 'expense',
    });
  } catch (error) {
    if (req.file?.mimetype === 'application/pdf') {
      return res
        .status(422)
        .json({
          error: 'Could not read this PDF. Try an unlocked PDF with selectable text or upload a photo.',
        });
    }
    console.error('Receipt processing error:', error.message);
    res.status(500).json({ error: 'Receipt processing failed. Please try a clearer image.' });
  }
};
