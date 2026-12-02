import type { Kpi } from "@/lib/admin-dashboard-data";

/**
 * Colors for the four activity series: the first four slots of the validated
 * categorical palette, in fixed order, with their dark-mode steps. A series
 * keeps its color whatever is shown or hidden. Validated with the dataviz
 * palette checker (light on #ffffff, dark on #0f172a); aqua and yellow are
 * below 3:1 on white, so the chart always shows a legend with values and
 * offers a table view.
 */
export const SERIES_STYLE: Record<Kpi["id"], { label: string; stroke: string; key: string }> = {
  users: { label: "Users", stroke: "stroke-[#2a78d6] dark:stroke-[#3987e5]", key: "bg-[#2a78d6] dark:bg-[#3987e5]" },
  companies: { label: "Companies", stroke: "stroke-[#eb6834] dark:stroke-[#d95926]", key: "bg-[#eb6834] dark:bg-[#d95926]" },
  products: { label: "Listings", stroke: "stroke-[#1baf7a] dark:stroke-[#199e70]", key: "bg-[#1baf7a] dark:bg-[#199e70]" },
  leads: { label: "Leads", stroke: "stroke-[#eda100] dark:stroke-[#c98500]", key: "bg-[#eda100] dark:bg-[#c98500]" },
};
