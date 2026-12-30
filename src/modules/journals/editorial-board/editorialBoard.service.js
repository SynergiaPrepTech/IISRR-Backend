import { storageConfig } from "../../../config/storage.config.js";
import { withTransaction } from "../../../core/database/transaction.js";
import { ConflictError } from "../../../core/errors/ConflictError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { localStorage } from "../../../integrations/storage/local.provider.js";
import { editorialBoardRepository } from "./editorialBoard.repository.js";

const { directory } = storageConfig.editorialBoardPhotos;

const getMember = async (id) => {
  const member = await editorialBoardRepository.findById(id);
  if (!member) throw new NotFoundError("Member not found");
  return member;
};

// A path starting with "/" is a photograph of the website, not an upload.
const removeFile = async (photo) => {
  if (photo && !photo.startsWith("/")) await localStorage.remove(directory, photo);
};

export const listMembers = () => editorialBoardRepository.findAll();

export const createMember = async (details) =>
  getMember(await editorialBoardRepository.create(details));

export const updateMember = async (id, changes) => {
  await editorialBoardRepository.update(id, { ...(await getMember(id)), ...changes });
  return getMember(id);
};

export const setMemberPhoto = async (id, file) => {
  const { photo: previous } = await getMember(id);
  const photo = await localStorage.save(directory, file);
  try {
    if (!(await editorialBoardRepository.setPhoto(id, photo))) {
      throw new NotFoundError("Member not found");
    }
  } catch (error) {
    await localStorage.remove(directory, photo);
    throw error;
  }
  await removeFile(previous);
  return getMember(id);
};

export const removeMemberPhoto = async (id) => {
  const { photo } = await getMember(id);
  await editorialBoardRepository.setPhoto(id, null);
  await removeFile(photo);
  return getMember(id);
};

export const reorderMembers = async (ids) => {
  await withTransaction(async (connection) => {
    const current = await editorialBoardRepository.findIdsForUpdate(connection);
    if (current.length !== ids.length || !current.every((id) => ids.includes(id))) {
      throw new ConflictError("The list of members has changed, please reload it");
    }
    for (const [index, id] of ids.entries()) {
      await editorialBoardRepository.setOrder(id, index + 1, connection);
    }
  });
  return listMembers();
};

export const removeMember = async (id) => {
  const member = await getMember(id);
  await editorialBoardRepository.remove(id);
  await removeFile(member.photo);
  return member;
};
