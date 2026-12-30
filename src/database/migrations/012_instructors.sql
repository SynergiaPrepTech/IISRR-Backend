-- The people who teach courses. This is a public profile, not an account: the
-- "instructor" role is given separately.
-- expertise is a JSON list of text, links a JSON list of { label, url }.
-- photo is the name of an uploaded file.
CREATE TABLE instructors (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  designation VARCHAR(150) NULL,
  institute_id CHAR(36) NULL,
  expertise JSON NOT NULL,
  biography TEXT NULL,
  photo VARCHAR(255) NULL,
  links JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_instructors_name (name),
  CONSTRAINT fk_instructors_institute FOREIGN KEY (institute_id) REFERENCES institutes (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
