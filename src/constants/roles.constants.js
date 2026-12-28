export const ROLES = {
  // Every signed-in account has USER. It is never stored or assigned.
  USER: "user",
  SUPER_ADMIN: "super_admin",

  MEMBERSHIP_MANAGER: "membership_manager",
  MEMBER: "member",

  EDITOR_IN_CHIEF: "editor_in_chief",
  CO_EDITOR: "co_editor",
  REVIEWER: "reviewer",
  PRODUCTION_EDITOR: "production_editor",
  AUTHOR: "author",

  FINANCE_MANAGER: "finance_manager",
  ACCOUNTANT: "accountant",

  COURSE_ADMIN: "course_admin",
  INSTRUCTOR: "instructor",
  STUDENT: "student",
};

// Who may assign (and remove) which role. Super Admin itself is only created
// by scripts/createSuperAdmin.js.
export const ASSIGNABLE_ROLES = {
  [ROLES.SUPER_ADMIN]: [
    ROLES.MEMBERSHIP_MANAGER,
    ROLES.EDITOR_IN_CHIEF,
    ROLES.FINANCE_MANAGER,
    ROLES.COURSE_ADMIN,
  ],
  [ROLES.MEMBERSHIP_MANAGER]: [ROLES.MEMBER],
  [ROLES.EDITOR_IN_CHIEF]: [
    ROLES.CO_EDITOR,
    ROLES.REVIEWER,
    ROLES.PRODUCTION_EDITOR,
    ROLES.AUTHOR,
  ],
  [ROLES.FINANCE_MANAGER]: [ROLES.ACCOUNTANT],
  [ROLES.COURSE_ADMIN]: [ROLES.INSTRUCTOR, ROLES.STUDENT],
};
