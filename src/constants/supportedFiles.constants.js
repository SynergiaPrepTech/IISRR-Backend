// Recognised by their first bytes; the name and type sent by the client are
// not trusted.
export const RECEIPT_FILE_TYPES = [
  { extension: "pdf", signature: Buffer.from("%PDF-") },
  { extension: "jpg", signature: Buffer.from([0xff, 0xd8, 0xff]) },
  {
    extension: "png",
    signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
];
