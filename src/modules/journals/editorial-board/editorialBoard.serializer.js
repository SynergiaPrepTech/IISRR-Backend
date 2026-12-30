import { env } from "../../../config/env.config.js";
import { EDITORIAL_BOARD_PATH } from "./editorialBoard.constants.js";

const photoUrl = (photo) =>
  photo.startsWith("/")
    ? photo
    : `${env.PUBLIC_URL}${EDITORIAL_BOARD_PATH}/photos/${photo}`;

// The website validates this format; see docs/api-integration.md in its repository.
export const serializeMember = ({ photo, ...member }) => ({
  ...member,
  photo: photo && { src: photoUrl(photo), alt: member.name },
});
