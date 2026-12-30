import { z } from "zod";
import { NotFoundError } from "../core/errors/NotFoundError.js";
import { localStorage } from "../integrations/storage/local.provider.js";

export const photoFileSchema = {
  params: z.object({
    file: z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/),
  }),
};

// Sends a public photograph. Use after validate(photoFileSchema).
export const sendPhoto = (directory) => (req, res, next) => {
  // Lets the admin panel show the photograph from another address.
  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  // Every upload gets a new name, so a file never changes.
  const options = { root: directory, maxAge: "1y", immutable: true };
  res.sendFile(req.params.file, options, (error) => {
    if (!error || res.headersSent) return;
    next(
      error.code === "ENOENT"
        ? new NotFoundError("Photograph not found")
        : error,
    );
  });
};

// Saves the file and hands its name to `store`, which returns false when the
// record no longer exists. The file goes again if storing its name fails.
export const storePhoto = async (directory, file, store) => {
  const name = await localStorage.save(directory, file);
  try {
    if (!(await store(name))) throw new NotFoundError();
  } catch (error) {
    await localStorage.remove(directory, name);
    throw error;
  }
};

export const removePhotos = (directory, ...names) =>
  Promise.all(
    names.filter(Boolean).map((name) => localStorage.remove(directory, name)),
  );
