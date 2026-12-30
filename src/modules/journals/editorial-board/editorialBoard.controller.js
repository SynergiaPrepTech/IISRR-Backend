import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { storageConfig } from "../../../config/storage.config.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeMember } from "./editorialBoard.serializer.js";
import {
  createMember,
  listMembers,
  removeMember,
  removeMemberPhoto,
  reorderMembers,
  setMemberPhoto,
  updateMember,
} from "./editorialBoard.service.js";

const audit = (res, member, change) => {
  res.locals.audit = { targetId: member.id, details: { name: member.name, change } };
};

export const list = asyncHandler(async (req, res) => {
  const members = await listMembers();
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, members.map(serializeMember));
});

export const photo = asyncHandler(async (req, res, next) => {
  // Lets the admin panel show the photograph from another address.
  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  // Every upload gets a new name, so a file never changes.
  const options = {
    root: storageConfig.editorialBoardPhotos.directory,
    maxAge: "1y",
    immutable: true,
  };
  res.sendFile(req.params.file, options, (error) => {
    if (!error || res.headersSent) return;
    next(error.code === "ENOENT" ? new NotFoundError("Photograph not found") : error);
  });
});

export const create = asyncHandler(async (req, res) => {
  const member = await createMember(req.body);
  audit(res, member, "added");
  return APIRES(res, HTTP_STATUS_CODE.CREATED, serializeMember(member), "Member added");
});

export const update = asyncHandler(async (req, res) => {
  const member = await updateMember(req.params.memberId, req.body);
  audit(res, member, "updated");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeMember(member), "Member updated");
});

export const setPhoto = asyncHandler(async (req, res) => {
  const member = await setMemberPhoto(req.params.memberId, req.file);
  audit(res, member, "photo updated");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeMember(member), "Photo updated");
});

export const removePhoto = asyncHandler(async (req, res) => {
  const member = await removeMemberPhoto(req.params.memberId);
  audit(res, member, "photo removed");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeMember(member), "Photo removed");
});

export const reorder = asyncHandler(async (req, res) => {
  const members = await reorderMembers(req.body.ids);
  res.locals.audit = { details: { change: "reordered" } };
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    members.map(serializeMember),
    "Order updated",
  );
});

export const remove = asyncHandler(async (req, res) => {
  const member = await removeMember(req.params.memberId);
  audit(res, member, "removed");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Member removed");
});
