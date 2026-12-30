export const serializeMessage = ({ id, name, email, subject, message, status, createdAt }) => ({
  id,
  name,
  email,
  subject,
  message,
  status,
  createdAt,
});
