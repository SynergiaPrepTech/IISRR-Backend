// Recognised by their first bytes; the name and type sent by the client are
// not trusted.
const PDF = { extension: "pdf", signature: Buffer.from("%PDF-") };
const JPG = { extension: "jpg", signature: Buffer.from([0xff, 0xd8, 0xff]) };
const PNG = {
  extension: "png",
  signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
};
// "RIFF", four bytes of size, then "WEBP". Other formats also start with "RIFF".
const WEBP = {
  extension: "webp",
  signature: Buffer.from("RIFF"),
  marker: { offset: 8, bytes: Buffer.from("WEBP") },
};

export const RECEIPT_FILE_TYPES = [PDF, JPG, PNG];
export const NOTE_FILE_TYPES = [PDF];
export const PHOTO_FILE_TYPES = [JPG, PNG, WEBP];
