import { env } from "../../../config/env.config.js";
import { INSTRUCTORS_PATH } from "./instructor.constants.js";

export const instructorPhoto = ({ name, photo }) =>
  photo && { src: `${env.PUBLIC_URL}${INSTRUCTORS_PATH}/photos/${photo}`, alt: name };

export const serializeInstructor = (instructor) => ({
  ...instructor,
  photo: instructorPhoto(instructor),
});
