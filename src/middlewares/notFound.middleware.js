import { NotFoundError } from "../core/errors/NotFoundError.js";

export const notFound = () => {
  throw new NotFoundError("Route not found");
};
