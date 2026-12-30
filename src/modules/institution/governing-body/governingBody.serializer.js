import { env } from "../../../config/env.config.js";
import { GOVERNING_BODY_PATH } from "./governingBody.constants.js";

const photoUrl = (photo) =>
  photo.startsWith("/")
    ? photo
    : `${env.PUBLIC_URL}${GOVERNING_BODY_PATH}/photos/${photo}`;

// The website validates this format; see docs/api-integration.md in its repository.
export const serializeMember = ({ photo, ...member }) => ({
  ...member,
  photo: photo && { src: photoUrl(photo), alt: member.name },
});
