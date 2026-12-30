-- group_name is the heading a member is listed under, and role the designation.
-- positions is a JSON list of text, links a JSON list of { label, url }.
-- photo is the name of an uploaded file, or a path starting with "/" for a
-- photograph that is part of the website itself.
CREATE TABLE governing_body_members (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  group_name VARCHAR(100) NOT NULL,
  role VARCHAR(150) NULL,
  positions JSON NOT NULL,
  biography TEXT NULL,
  photo VARCHAR(255) NULL,
  links JSON NOT NULL,
  sort_order INT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_governing_body_members_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE editorial_board_members (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  group_name VARCHAR(100) NOT NULL,
  role VARCHAR(150) NULL,
  positions JSON NOT NULL,
  biography TEXT NULL,
  photo VARCHAR(255) NULL,
  links JSON NOT NULL,
  sort_order INT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_editorial_board_members_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
