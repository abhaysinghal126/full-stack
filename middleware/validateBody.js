export function validateBody(schema, resourceName) {
  return (req, res, next) => {
    const resolved = typeof schema === "function" ? schema() : schema;
    const { error, value } = resolved.validate(req.body ?? {}, { abortEarly: false });

    if (error) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: `${resourceName} data is invalid`,
          details: error.details.map((detail) => detail.message),
        },
      });
    }

    req.body = value;
    next();
  };
}
