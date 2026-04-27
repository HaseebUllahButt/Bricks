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
  CloudSun,
  BookOpen,
  FileText,
  Building2,
  ChevronDown,
} from "lucide-react";

const NAV = [
  { href: "/",           label: "Dashboard",  Icon: LayoutDashboard },
  { href: "/workers",    label: "Workers",    Icon: Users },
  { href: "/attendance", label: "Attendance", Icon: CalendarCheck },
  { href: "/production", label: "Production", Icon: Hammer },
  { href: "/inventory",  label: "Inventory",  Icon: Package },
  { href: "/sales",      label: "Sales",      Icon: ShoppingCart },
  { href: "/fuel",       label: "Fuel",       Icon: Flame },
  { href: "/weather",    label: "Weather",    Icon: CloudSun },
  { href: "/registers",  label: "Registers",  Icon: BookOpen },
  { href: "/branches",   label: "Branches",   Icon: Building2 },
  { href: "/audit",      label: "Audit Trail",Icon: FileText },
];

import { useBranches } from "@/components/DBProvider";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { activeBranch, allBranches, switchBranch } = useBranches();

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const SidebarContent = () => (
    <>
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon"><Hammer size={18} /></div>
        <div>
          <div className="sidebar-brand-name">Munshi</div>
          <div className="sidebar-brand-sub">Kiln Management</div>
        </div>
      </div>

      {/* Branch selector inline */}
      {allBranches.length > 1 && (
        <div style={{ padding: "0 1rem 0.75rem" }}>
          <div className="text-xs text-muted font-semibold uppercase tracking-wider mb-1">Branch</div>
          <select
            className="input"
            style={{ padding: "0.3rem 0.5rem", fontSize: "0.85rem", height: "auto" }}
            value={activeBranch?.id ?? ""}
            onChange={e => switchBranch(e.target.value)}
          >
            {allBranches.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      )}

      <div style={{ paddingBottom: "0.5rem", flex: 1 }}>
        <div className="sidebar-section-label">Navigation</div>
        <nav className="sidebar-nav">
          {NAV.map(({ href, label, Icon }) => {
            const isActive = pathname === href;
            return (
              <Link key={href} href={href} className={`nav-link ${isActive ? "active" : ""}`}>
                <Icon size={17} />{label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <div style={{ marginBottom: "0.5rem" }}>
          <div className="text-xs text-muted font-semibold uppercase tracking-wider mb-1">Active Branch</div>
          <div className="font-bold text-primary" style={{ fontSize: "0.85rem" }}>{activeBranch?.name}</div>
          <div className="text-xs text-muted mt-1">
            {activeBranch?.registers.find(r => r.id === activeBranch.activeRegisterId)?.label}
          </div>
        </div>
        <div className="flex items-center gap-2 opacity-50 mt-2">
          <Settings size={13} />
          <span className="text-xs">v2.0.0 — Multi-Branch</span>
        </div>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <div className="mobile-topbar">
        <div className="mobile-topbar-brand"><Hammer size={18} />Munshi App</div>
        <button className="mobile-menu-btn" onClick={() => setOpen(o => !o)} aria-label="Toggle menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <div className={`sidebar-overlay ${open ? "open" : ""}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? "open" : ""}`}><SidebarContent /></aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
