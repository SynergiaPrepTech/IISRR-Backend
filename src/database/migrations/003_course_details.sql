-- Everything here is optional, so courses added before this stay valid.
ALTER TABLE courses
  ADD COLUMN summary VARCHAR(300) NULL AFTER title,
  ADD COLUMN description TEXT NULL AFTER summary,
  ADD COLUMN instructor VARCHAR(100) NULL AFTER description,
  ADD COLUMN level VARCHAR(20) NULL AFTER instructor,
  ADD COLUMN mode VARCHAR(20) NULL AFTER level,
  ADD COLUMN duration VARCHAR(100) NULL AFTER mode,
  ADD COLUMN start_date DATE NULL AFTER duration,
  ADD COLUMN eligibility VARCHAR(1000) NULL AFTER start_date;
