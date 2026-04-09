"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Hammer,
  ShoppingCart,
  Flame,
  Package,
  Settings,
  Menu,
  X,
} from "lucide-react";

const NAV = [
  { href: "/",           label: "Dashboard",  Icon: LayoutDashboard },
  { href: "/workers",    label: "Workers",    Icon: Users },
  { href: "/attendance", label: "Attendance", Icon: CalendarCheck },
  { href: "/production", label: "Production", Icon: Hammer },
  { href: "/inventory",  label: "Inventory",  Icon: Package },
  { href: "/sales",      label: "Sales",      Icon: ShoppingCart },
  { href: "/fuel",       label: "Fuel",       Icon: Flame },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close sidebar when navigating on mobile
  useEffect(() => { setOpen(false); }, [pathname]);

  // Prevent body scroll when sidebar open on mobile
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const SidebarContent = () => (
    <>
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <Hammer size={18} />
        </div>
        <div>
          <div className="sidebar-brand-name">Munshi</div>
          <div className="sidebar-brand-sub">Kiln Management</div>
        </div>
      </div>

      <div style={{ paddingBottom: "0.5rem", flex: 1 }}>
        <div className="sidebar-section-label">Navigation</div>
        <nav className="sidebar-nav">
          {NAV.map(({ href, label, Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`nav-link ${isActive ? "active" : ""}`}
              >
                <Icon size={17} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="flex items-center gap-2">
          <Settings size={13} />
          <span>Version 1.0.0 — Local Only</span>
        </div>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      {/* Mobile top bar */}
      <div className="mobile-topbar">
        <div className="mobile-topbar-brand">
          <Hammer size={18} />
          Munshi App
        </div>
        <button className="mobile-menu-btn" onClick={() => setOpen(o => !o)} aria-label="Toggle menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Sidebar overlay (mobile) */}
      <div
        className={`sidebar-overlay ${open ? "open" : ""}`}
        onClick={() => setOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <SidebarContent />
      </aside>

      {/* Main */}
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
