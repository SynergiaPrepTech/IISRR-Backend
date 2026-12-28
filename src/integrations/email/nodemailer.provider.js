import { readFile } from "node:fs/promises";
import Handlebars from "handlebars";
import nodemailer from "nodemailer";
import { env } from "../../config/env.config.js";
import { mailConfig } from "../../config/mail.config.js";
import { logger } from "../../utils/logger.js";

const transporter = mailConfig.transport && nodemailer.createTransport(mailConfig.transport);
const templates = new Map();

const render = async (template, data) => {
  if (!templates.has(template)) {
    const url = new URL(`../../templates/emails/${template}.hbs`, import.meta.url);
    templates.set(template, Handlebars.compile(await readFile(url, "utf8")));
  }
  return templates.get(template)(data);
};

export const sendEmail = async ({ to, subject, template, data }) => {
  const html = await render(template, data);

  if (!transporter) {
    // The body can hold a login code, so it is only ever printed in development.
    if (env.NODE_ENV === "development") {
      logger.info("SMTP is not configured, email printed instead", { to, subject, data });
    }
    return;
  }
  await transporter.sendMail({ from: mailConfig.from, to, subject, html });
};
