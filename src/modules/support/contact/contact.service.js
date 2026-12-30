import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { contactRepository } from "./contact.repository.js";

const getMessage = async (id) => {
  const message = await contactRepository.findById(id);
  if (!message) throw new NotFoundError("Message not found");
  return message;
};

export const receiveMessage = (message) => contactRepository.create(message);

export const listMessages = (filter) => contactRepository.findPage(filter);

export const setMessageStatus = async (id, status) => {
  await getMessage(id);
  await contactRepository.setStatus(id, status);
  return getMessage(id);
};

export const removeMessage = async (id) => {
  await getMessage(id);
  await contactRepository.remove(id);
};
