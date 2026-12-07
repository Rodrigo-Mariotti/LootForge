import * as authController from "../controllers/authController.js";
import * as userController from "../controllers/userController.js";

export const authRoutes = [
  { method: "POST", pattern: /^\/api\/auth\/register$/, handler: authController.register },
  { method: "POST", pattern: /^\/api\/auth\/login$/, handler: authController.login },
  { method: "POST", pattern: /^\/api\/auth\/refresh$/, handler: authController.refresh },
  { method: "POST", pattern: /^\/api\/auth\/logout$/, handler: authController.logout },
  {
    method: "GET",
    pattern: /^\/api\/auth\/me$/,
    access: "authenticated",
    handler: userController.me,
  },
];
