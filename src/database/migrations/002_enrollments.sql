CREATE TABLE courses (
  id CHAR(36) NOT NULL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  fee DECIMAL(10, 2) NOT NULL,
  status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- course_fee is the fee when the user applied, so later fee changes do not
-- affect how an old receipt is judged.
-- is_open is NULL once rejected: a user may apply again after a rejection, but
-- can never hold two pending or approved applications for one course.
CREATE TABLE enrollments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  course_id CHAR(36) NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  course_fee DECIMAL(10, 2) NOT NULL,
  amount_paid DECIMAL(10, 2) NOT NULL,
  payment_method VARCHAR(20) NOT NULL,
  transaction_reference VARCHAR(100) NOT NULL,
  paid_on DATE NOT NULL,
  receipt_file VARCHAR(60) NOT NULL,
  rejection_reason VARCHAR(500) NULL,
  decided_by CHAR(36) NULL,
  decided_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  is_open TINYINT GENERATED ALWAYS AS (IF(status = 'rejected', NULL, 1)) STORED,
  UNIQUE KEY uq_enrollments_open (user_id, course_id, is_open),
  KEY ix_enrollments_status (status, created_at),
  CONSTRAINT fk_enrollments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_enrollments_course FOREIGN KEY (course_id) REFERENCES courses (id),
  CONSTRAINT fk_enrollments_decider FOREIGN KEY (decided_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
