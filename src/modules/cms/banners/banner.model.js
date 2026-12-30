// The table is defined in src/database/migrations/008_hero_slides.sql.
export const toHeroSlide = (row) =>
  row && {
    id: row.id,
    photo: row.photo,
    alt: row.alt,
    title: row.title,
    description: row.description,
    buttonLabel: row.button_label,
    buttonLink: row.button_link,
    focus: row.focus,
    mobileFocus: row.mobile_focus,
    mobileWide: Boolean(row.mobile_wide),
  };
