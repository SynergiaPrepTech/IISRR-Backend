import { fileURLToPath } from "node:url";

// Private files. This folder is never served directly; files only leave it
// through a route that checks who is asking.
export const storageConfig = {
  receipts: {
    directory: fileURLToPath(new URL("../../storage/receipts", import.meta.url)),
    maxBytes: 5 * 1024 * 1024,
  },
};
