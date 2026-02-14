// Tab names we expect in the Google Sheet template.
// Shared between server (client.ts) and client components (setup dialog).
export const EXPECTED_TABS = [
  "Company Info",
  "Metrics",
  "Funding",
  "Products",
  "ICPs",
  "Team",
  "Market",
] as const;

export type TabName = (typeof EXPECTED_TABS)[number];
