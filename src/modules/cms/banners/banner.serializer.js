import { env } from "../../../config/env.config.js";
import { HERO_SLIDES_PATH } from "./banner.constants.js";

// The website validates this format; see docs/api-integration.md in its repository.
export const serializeSlide = (slide) => ({
  id: slide.id,
  src: slide.photo.startsWith("/")
    ? slide.photo
    : `${env.PUBLIC_URL}${HERO_SLIDES_PATH}/photos/${slide.photo}`,
  alt: slide.alt,
  // Required for every photograph of the website. The hero shows the title instead.
  caption: slide.title,
  objectPosition: slide.focus,
  mobileObjectPosition: slide.mobileFocus,
  mobileWide: slide.mobileWide,
  story: {
    title: slide.title,
    description: slide.description,
    cta: { label: slide.buttonLabel, href: slide.buttonLink },
  },
});
