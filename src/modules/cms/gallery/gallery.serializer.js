import { env } from "../../../config/env.config.js";
import { GALLERY_PATH } from "./gallery.constants.js";

// The website validates this format; see docs/api-integration.md in its repository.
// It accepts a missing category, but not null.
export const serializePhoto = ({ id, photo, alt, caption, category, createdAt }) => ({
  id,
  src: photo.startsWith("/") ? photo : `${env.PUBLIC_URL}${GALLERY_PATH}/photos/${photo}`,
  alt,
  caption,
  ...(category && { category }),
  createdAt,
});
