export const serializeUser = ({ id, fullName, email, status, createdAt }) => ({
  id,
  fullName,
  email,
  status,
  createdAt,
});
