import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { storageConfig } from "../../../config/storage.config.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeNote } from "./resource.serializer.js";
import { addNote, getNote, listNotes, removeNote } from "./resource.service.js";

export const list = asyncHandler(async (req, res) => {
  const notes = await listNotes(req.params.courseId);
  res.locals.audit = { targetId: req.params.courseId };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, notes.map(serializeNote));
});

export const add = asyncHandler(async (req, res) => {
  const note = await addNote(req.params.courseId, req.body, req.file);
  res.locals.audit = {
    targetId: note.courseId,
    details: { note: note.title, change: "note added" },
  };
  return APIRES(res, HTTP_STATUS_CODE.CREATED, serializeNote(note), "Note added");
});

export const remove = asyncHandler(async (req, res) => {
  const note = await removeNote(req.params.courseId, req.params.noteId);
  res.locals.audit = {
    targetId: note.courseId,
    details: { note: note.title, change: "note deleted" },
  };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Note deleted");
});

export const file = asyncHandler(async (req, res, next) => {
  const note = await getNote(req.params.courseId, req.params.noteId);
  res.locals.audit = { targetId: note.courseId, details: { note: note.title } };
  res.attachment(`${note.title}.pdf`);
  res.set("Cache-Control", "private, no-store");
  res.sendFile(note.file, { root: storageConfig.courseNotes.directory }, (error) => {
    if (!error || res.headersSent) return;
    res.removeHeader("Content-Disposition");
    next(error.code === "ENOENT" ? new NotFoundError("Note file not found") : error);
  });
});
