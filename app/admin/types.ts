export type OrderStatus = "pending" | "packed" | "shipped" | "delivered" | "cancelled" | "refunded";

export type CustomerSegment = "new" | "repeat" | "vip" | "wholesale";

export type DiscountState = "scheduled" | "active" | "expired" | "disabled";

export type AdminPage =
  | "Dashboard"
  | "Orders"
  | "Products"
  | "Customers"
  | "Reviews"
  | "Discounts"
  | "Settings";
