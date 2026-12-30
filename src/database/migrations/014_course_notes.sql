-- Notes for the people who take a course. file is the name of an uploaded PDF.
-- Deleting a course deletes its notes.
CREATE TABLE course_notes (
  id CHAR(36) NOT NULL PRIMARY KEY,
  course_id CHAR(36) NOT NULL,
  title VARCHAR(150) NOT NULL,
  file VARCHAR(60) NOT NULL,
  size INT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY ix_course_notes_course (course_id, created_at),
  CONSTRAINT fk_course_notes_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
