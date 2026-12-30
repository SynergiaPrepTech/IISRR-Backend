-- The slides at the top of the website's homepage, in order.
-- photo is the name of an uploaded file, or a path starting with "/" for a
-- photograph that is part of the website itself.
-- focus is the part of the photo that stays visible when it is cropped: "left% top%".
CREATE TABLE hero_slides (
  id CHAR(36) NOT NULL PRIMARY KEY,
  photo VARCHAR(255) NOT NULL,
  alt VARCHAR(300) NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(250) NOT NULL,
  button_label VARCHAR(40) NOT NULL,
  button_link VARCHAR(500) NOT NULL,
  focus VARCHAR(9) NOT NULL DEFAULT '50% 40%',
  mobile_focus VARCHAR(9) NOT NULL DEFAULT '50% 40%',
  mobile_wide BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_hero_slides_photo (photo),
  KEY idx_hero_slides_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
