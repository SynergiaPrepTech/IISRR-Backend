import { env } from "../../../config/env.config.js";
import { INSTITUTES_PATH } from "./partner.constants.js";

export const instituteLogo = ({ name, logo }) =>
  logo && { src: `${env.PUBLIC_URL}${INSTITUTES_PATH}/photos/${logo}`, alt: name };

export const serializeInstitute = (institute) => ({
  ...institute,
  logo: instituteLogo(institute),
});
