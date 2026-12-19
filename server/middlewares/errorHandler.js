const errorHandler = (err, _req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Receipt must be 10 MB or smaller.' });
  }
  if (err.status === 400) return res.status(400).json({ message: 'Invalid request.' });
  res.status(500).json({ message: 'Server error' });
};

export default errorHandler;
