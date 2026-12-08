module.exports = (error, req, res, next) => {
  console.error(`[${req.method} ${req.originalUrl}]`, error);
  if (error.name === 'MulterError') {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Image file size must be 5 MB or smaller'
      : error.message;
    return res.status(400).json({ message });
  }
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Duplicate value already exists' });
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ message: 'Referenced record does not exist' });
  }
  if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({ message: 'This record is referenced by other records and cannot be deleted' });
  }
  if (process.env.NODE_ENV === 'production' && (error.status || 500) >= 500) {
    return res.status(500).json({ message: 'Internal server error' });
  }
  res.status(error.status || 500).json({ message: error.message || 'Internal server error' });
};
