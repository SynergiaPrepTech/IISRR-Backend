import { z } from "zod";

const params = z.object({ courseId: z.uuid() });

export const courseNotesSchema = { params };
export const noteSchema = { params: params.extend({ noteId: z.uuid() }) };
export const addNoteSchema = { body: z.object({ title: z.string().trim().min(1).max(150) }) };
