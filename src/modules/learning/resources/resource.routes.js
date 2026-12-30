import { Router } from "express";
import { storageConfig } from "../../../config/storage.config.js";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { ROLES } from "../../../constants/roles.constants.js";
import { NOTE_FILE_TYPES } from "../../../constants/supportedFiles.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { uploadFile } from "../../../middlewares/upload.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import { add, file, list, remove } from "./resource.controller.js";
import { takesCourse } from "./resource.policy.js";
import {
  addNoteSchema,
  courseNotesSchema,
  noteSchema,
} from "./resource.validation.js";

const mayRead = authorize(PERMISSIONS.LESSON_ACCESS, {
  isOwner: (req) => takesCourse(req.auth.userId, req.params.courseId),
  managers: [ROLES.COURSE_ADMIN],
});
const mayManage = authorize(PERMISSIONS.COURSE_CREATE);

// Mounted at /courses/:courseId/notes. Nothing here is public.
export const resourceRoutes = Router({ mergeParams: true });

resourceRoutes
  .use(authenticate)

  // Students of the course and course admins
  .get("/", validate(courseNotesSchema), mayRead, list)
  .get("/:noteId/file", validate(noteSchema), mayRead, file)

  // Course admin
  .post(
    "/",
    validate(courseNotesSchema),
    mayManage,
    uploadFile({
      field: "file",
      maxBytes: storageConfig.courseNotes.maxBytes,
      types: NOTE_FILE_TYPES,
    }),
    validate(addNoteSchema),
    add,
  )
  .delete("/:noteId", validate(noteSchema), mayManage, remove);
