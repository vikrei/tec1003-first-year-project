import { request } from "./api-client.js";

export function getAdminInsights(slug, { from = "", to = "" } = {}) {
    const query = new URLSearchParams();
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    const suffix = query.size ? `?${query.toString()}` : "";
    return request(`/admin/insights/${encodeURIComponent(slug)}${suffix}`);
}
