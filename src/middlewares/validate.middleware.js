import { ValidationError } from "../core/errors/ValidationError.js";

// schema: { body?, params? }. Each part is replaced by its parsed value.
export const validate = (schema) => (req, res, next) => {
  const issues = [];
  for (const [part, partSchema] of Object.entries(schema)) {
    const result = partSchema.safeParse(req[part] ?? {});
    if (result.success) req[part] = result.data;
    else {
      issues.push(
        ...result.error.issues.map(({ path, message }) => ({ field: path.join("."), message })),
      );
    }
  }
  if (issues.length) throw new ValidationError("Invalid input", issues);
  next();
};
