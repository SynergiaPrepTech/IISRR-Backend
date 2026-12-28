import bcrypt from "bcrypt";
import { securityConfig } from "../../../config/security.config.js";

export const hashPassword = (password) => bcrypt.hash(password, securityConfig.bcryptRounds);

const placeholderHash = hashPassword("placeholder");

// With no account the comparison still runs, so response time does not reveal
// which emails are registered.
export const verifyPassword = async (password, hash) => {
  const matches = await bcrypt.compare(password, hash ?? (await placeholderHash));
  return Boolean(hash) && matches;
};
