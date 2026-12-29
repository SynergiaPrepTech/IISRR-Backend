export const setup = async (project) => {
  Object.assign(process.env, project.config.env);
  const { migrate } = await import("../../scripts/migrate.js");
  await migrate();
};
