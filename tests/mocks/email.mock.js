export const sentEmails = [];

export const sendEmail = async (email) => {
  sentEmails.push(email);
};

export const lastEmailTo = (to) => sentEmails.findLast((email) => email.to === to);
