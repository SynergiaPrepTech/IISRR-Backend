import multer from "multer";
import { ValidationError } from "../core/errors/ValidationError.js";

// Reads one file from a multipart form into req.file as { buffer, extension }.
// The text fields go to req.body.
export const uploadFile = ({ field, maxBytes, types }) => {
  const parse = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1, fields: 20, fieldSize: 10 * 1024 },
  }).single(field);

  return (req, res, next) =>
    parse(req, res, (error) => {
      const fail = (message) =>
        next(new ValidationError("Invalid input", [{ field, message }]));

      if (error?.code === "LIMIT_FILE_SIZE") {
        return fail(`Must be at most ${maxBytes / 1024 / 1024} MB`);
      }
      if (error) return next(new ValidationError("The upload could not be read"));
      if (!req.file) return fail("A file is required");

      const { buffer } = req.file;
      const type = types.find(({ signature }) =>
        buffer.subarray(0, signature.length).equals(signature),
      );
      if (!type) {
        return fail(`Must be one of: ${types.map(({ extension }) => extension).join(", ")}`);
      }

      req.file = { buffer, extension: type.extension };
      next();
    });
};
