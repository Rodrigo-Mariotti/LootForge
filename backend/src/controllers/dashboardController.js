import * as dashboardModel from "../models/dashboardModel.js";
import { sendJson } from "../views/jsonView.js";
import { presentDashboard } from "../views/dashboardView.js";

export async function summary(_context, response) {
  const dashboard = await dashboardModel.getSummary();
  sendJson(response, 200, presentDashboard(dashboard), { "Cache-Control": "no-store" });
}
