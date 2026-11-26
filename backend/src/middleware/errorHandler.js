export const errorHandler = (err, req, res, next) => {
  console.error("Error:", err);

  if (err.code === "P2002") {
    const fields = err.meta?.target || "field";
    return res.status(400).json({
      success: false,
      message: `A record with this ${Array.isArray(fields) ? fields.join(", ") : fields} already exists.`,
    });
  }

  if (err.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: err.meta?.cause || "The requested record was not found.",
    });
  }

  const statusCode = err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === "production";
  res.status(statusCode).json({
    success: false,
    message: isProduction && statusCode === 500
      ? "An unexpected internal server error occurred."
      : (err.message || "An unexpected internal server error occurred."),
    ...(!isProduction ? { stack: err.stack } : {}),
  });
};
