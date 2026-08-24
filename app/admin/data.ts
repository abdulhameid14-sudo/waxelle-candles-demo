export const NAV = ["Dashboard", "Orders", "Products", "Customers", "Reviews", "Discounts", "Settings"] as const;

export const SUBS: Record<string, string> = {
  Dashboard: "Overview",
  Orders: "Manage and fulfil orders",
  Products: "Catalog, stock and visibility",
  Reviews: "Moderate incoming reviews",
  Customers: "Segments and lifetime value",
  Discounts: "Codes and promotions",
  Settings: "Store, delivery and pour schedule",
};
