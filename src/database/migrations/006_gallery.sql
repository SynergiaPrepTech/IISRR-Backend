-- Photographs are shown newest first, by position.
-- photo is the name of an uploaded file, or a path starting with "/" for a
-- photograph that is part of the website itself.
CREATE TABLE gallery_photos (
  id CHAR(36) NOT NULL PRIMARY KEY,
  position INT UNSIGNED NOT NULL AUTO_INCREMENT,
  photo VARCHAR(255) NOT NULL,
  alt VARCHAR(300) NOT NULL,
  caption VARCHAR(500) NOT NULL,
  category VARCHAR(100) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_gallery_photos_position (position),
  UNIQUE KEY uq_gallery_photos_photo (photo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
