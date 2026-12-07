import * as dashboardController from "../controllers/dashboardController.js";

export const dashboardRoutes = [
  {
    method: "GET",
    pattern: /^\/api\/dashboard$/,
    access: "authenticated",
    handler: dashboardController.summary,
  },
];
