-- Messages sent with the contact form of the website.
CREATE TABLE contact_messages (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(400) NOT NULL,
  email VARCHAR(400) NOT NULL,
  subject VARCHAR(400) NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status ENUM('new', 'handled') NOT NULL DEFAULT 'new',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_contact_messages_status (status, created_at),
  KEY idx_contact_messages_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
