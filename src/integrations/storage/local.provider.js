import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const localStorage = {
  save: async (directory, { buffer, extension }) => {
    const name = `${randomUUID()}.${extension}`;
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, name), buffer, { flag: "wx", mode: 0o600 });
    return name;
  },

  remove: (directory, name) => rm(join(directory, name), { force: true }),
};
