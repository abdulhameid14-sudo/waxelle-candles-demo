"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiClientError, adminLogout, adminMe } from "../lib/api";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { CustomersSection } from "./sections/CustomersSection";
import { DashboardSection } from "./sections/DashboardSection";
import { DiscountsSection } from "./sections/DiscountsSection";
import { OrdersSection } from "./sections/OrdersSection";
import { ProductsSection } from "./sections/ProductsSection";
import { ReviewsSection } from "./sections/ReviewsSection";
import { SettingsSection } from "./sections/SettingsSection";
import { colors, font } from "./theme";
import type { AdminPage, CustomerSegment, OrderStatus } from "./types";

export default function AdminHome() {
  const router = useRouter();
  const [admin, setAdmin] = useState<{ email: string; name: string | null } | null>(null);
  const [checking, setChecking] = useState(true);
  const [page, setPage] = useState<AdminPage>("Dashboard");
  const [orderTab, setOrderTab] = useState<"All" | OrderStatus>("All");
  const [selectedOrder, setSelectedOrder] = useState(0);
  const [customerSeg, setCustomerSeg] = useState<"All" | CustomerSegment>("All");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    adminMe()
      .then((res) => setAdmin(res.data))
      .catch((err: unknown) => {
        if (err instanceof ApiClientError && err.status === 401) {
          router.replace("/admin/login");
        }
      })
      .finally(() => setChecking(false));
  }, [router]);

  async function signOut() {
    try {
      await adminLogout();
    } finally {
      router.replace("/admin/login");
    }
  }

  if (checking || !admin) {
    return <div style={{ minHeight: "100vh", background: colors.bg }} />;
  }

  function navigate(next: AdminPage) {
    setPage(next);
    setSidebarOpen(false);
  }

  return (
    <div
      className="wx-admin-shell"
      style={{
        display: "grid",
        gridTemplateColumns: "248px 1fr",
        minHeight: "100vh",
        background: colors.bg,
        color: colors.ink,
        fontFamily: font,
        WebkitFontSmoothing: "antialiased",
      }}
    >
      <div className={`wx-admin-scrim${sidebarOpen ? " wx-open" : ""}`} onClick={() => setSidebarOpen(false)} />
      <Sidebar page={page} onNavigate={navigate} open={sidebarOpen} />

      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
        <Header page={page} adminName={admin.name ?? admin.email} onSignOut={signOut} onToggleSidebar={() => setSidebarOpen((v) => !v)} sidebarOpen={sidebarOpen} />

        <div className="wx-admin-content" style={{ padding: "30px 34px 48px", display: "flex", flexDirection: "column", gap: 26 }}>
          {page === "Dashboard" && <DashboardSection onNavigate={navigate} />}

          {page === "Products" && <ProductsSection />}

          {page === "Orders" && (
            <OrdersSection
              tab={orderTab}
              onTabChange={setOrderTab}
              sel={selectedOrder}
              onSelect={setSelectedOrder}
            />
          )}

          {page === "Reviews" && <ReviewsSection />}

          {page === "Customers" && <CustomersSection seg={customerSeg} onSegChange={setCustomerSeg} />}

          {page === "Discounts" && <DiscountsSection />}

          {page === "Settings" && <SettingsSection />}
        </div>
      </div>
    </div>
  );
}
