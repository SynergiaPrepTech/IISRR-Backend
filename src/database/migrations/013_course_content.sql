-- Everything here is optional, so courses added before this stay valid.
-- key_knowledge and important_notes are JSON lists of text, and
-- additional_details a JSON list of { label, value }. NULL means an empty list.
-- banner and thumbnail are the names of uploaded files.
ALTER TABLE courses
  ADD COLUMN institute_id CHAR(36) NULL AFTER instructor,
  ADD COLUMN key_knowledge JSON NULL AFTER eligibility,
  ADD COLUMN important_notes JSON NULL AFTER key_knowledge,
  ADD COLUMN additional_details JSON NULL AFTER important_notes,
  ADD COLUMN banner VARCHAR(255) NULL AFTER additional_details,
  ADD COLUMN thumbnail VARCHAR(255) NULL AFTER banner,
  ADD CONSTRAINT fk_courses_institute FOREIGN KEY (institute_id) REFERENCES institutes (id);

-- An instructor who teaches a course cannot be deleted. Deleting the course
-- deletes only the connection.
CREATE TABLE course_instructors (
  course_id CHAR(36) NOT NULL,
  instructor_id CHAR(36) NOT NULL,
  sort_order INT UNSIGNED NOT NULL,
  PRIMARY KEY (course_id, instructor_id),
  CONSTRAINT fk_course_instructors_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  CONSTRAINT fk_course_instructors_instructor FOREIGN KEY (instructor_id) REFERENCES instructors (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
