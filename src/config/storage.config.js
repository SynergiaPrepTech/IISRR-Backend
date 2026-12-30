import { fileURLToPath } from "node:url";

// These folders are never served directly. Receipts are private and only leave
// through a route that checks who is asking; member photographs are public.
export const storageConfig = {
  receipts: {
    directory: fileURLToPath(
      new URL("../../storage/receipts", import.meta.url),
    ),
    maxBytes: 5 * 1024 * 1024,
  },
  governingBodyPhotos: {
    directory: fileURLToPath(
      new URL("../../storage/members/governing-body", import.meta.url),
    ),
    maxBytes: 5 * 1024 * 1024,
  },
  editorialBoardPhotos: {
    directory: fileURLToPath(
      new URL("../../storage/members/editorial-board", import.meta.url),
    ),
    maxBytes: 5 * 1024 * 1024,
  },
  galleryPhotos: {
    directory: fileURLToPath(
      new URL("../../storage/gallery", import.meta.url),
    ),
    maxBytes: 10 * 1024 * 1024,
  },
  heroPhotos: {
    directory: fileURLToPath(new URL("../../storage/hero", import.meta.url)),
    maxBytes: 10 * 1024 * 1024,
  },
};
