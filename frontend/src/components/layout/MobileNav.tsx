"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Receipt,
  MessageSquare,
  BarChart3,
  User,
  Settings,
  Menu,
  X,
  GraduationCap,
  Wallet,
  BellRing,
  UserCheck,
  MessageCircleQuestion,
  FileSpreadsheet,
  LogOut
} from "lucide-react";

export function MobileNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!user || typeof user !== "object" || Array.isArray(user) || !user.role) return null;

  const role = user.role;

  const adminNav = [
    { label: "Home", href: "/admin", icon: LayoutDashboard },
    { label: "Students", href: "/admin/students", icon: Users },
    { label: "Pay", href: "/admin/payments", icon: CreditCard },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ];

  const adminAllLinks = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Website Enquiries", href: "/admin/enquiries", icon: MessageCircleQuestion },
    { label: "Students & Discounts", href: "/admin/students", icon: Users },
    { label: "Staff & Roles", href: "/admin/staff", icon: UserCheck },
    { label: "Academic & Batches", href: "/admin/academic", icon: GraduationCap },
    { label: "Fee Plans", href: "/admin/fees", icon: Wallet },
    { label: "Payments & UPI", href: "/admin/payments", icon: CreditCard },
    { label: "PDF Receipts", href: "/admin/receipts", icon: Receipt },
    { label: "WhatsApp Reminders", href: "/admin/reminders", icon: BellRing },
    { label: "Live Chat", href: "/admin/chat", icon: MessageSquare },
    { label: "Reports & Analytics", href: "/admin/reports", icon: BarChart3 },
    { label: "Settings & E-Sign", href: "/admin/settings", icon: Settings },
  ];

  const staffNav = [
    { label: "Home", href: "/staff", icon: LayoutDashboard },
    { label: "Students", href: "/staff/students", icon: Users },
    { label: "Collect", href: "/staff/payments", icon: CreditCard },
    { label: "Chat", href: "/staff/chat", icon: MessageSquare },
  ];

  const staffAllLinks = [
    { label: "Staff Dashboard", href: "/staff", icon: LayoutDashboard },
    { label: "Students", href: "/staff/students", icon: Users },
    { label: "Collect Payments", href: "/staff/payments", icon: CreditCard },
    { label: "WhatsApp Reminders", href: "/staff/reminders", icon: BellRing },
    { label: "Live Chat", href: "/staff/chat", icon: MessageSquare },
    { label: "Reports", href: "/staff/reports", icon: BarChart3 },
  ];

  const studentNav = [
    { label: "Home", href: "/student", icon: LayoutDashboard },
    { label: "Ledger", href: "/student/fees", icon: FileSpreadsheet },
    { label: "Pay UPI", href: "/student/payments", icon: CreditCard },
    { label: "Receipts", href: "/student/receipts", icon: Receipt },
  ];

  const studentAllLinks = [
    { label: "Dashboard", href: "/student", icon: LayoutDashboard },
    { label: "My Fee Ledger", href: "/student/fees", icon: FileSpreadsheet },
    { label: "Pay & UPI Ref", href: "/student/payments", icon: CreditCard },
    { label: "My Receipts", href: "/student/receipts", icon: Receipt },
    { label: "Chat Support", href: "/student/chat", icon: MessageSquare },
    { label: "Profile", href: "/student/profile", icon: User },
  ];

  const nav = role === "admin" ? adminNav : role === "staff" ? staffNav : studentNav;
  const allLinks = role === "admin" ? adminAllLinks : role === "staff" ? staffAllLinks : studentAllLinks;

  return (
    <>
      {/* Full Mobile Menu Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 max-h-[82dvh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">Portal Navigation</h3>
                <p className="text-xs text-slate-500 font-semibold">
                  {user.full_name} ({user.login_id})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-700"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-2.5">
              {allLinks.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 p-3 rounded-xl border text-xs font-bold transition-all",
                      isActive
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                        : "bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-white" : "text-indigo-600")} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Vaishnavi Classes (Since 1996)</span>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  logout();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Top Mobile Portal Bar (below Header, away from bottom-right Netlify badge) */}
      <nav className="lg:hidden sticky top-16 sm:top-20 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-2 py-1.5 shadow-2xs">
        <div className="grid grid-cols-5 gap-1 items-center">
          {nav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[11px] font-semibold transition-colors min-w-0",
                  isActive ? "text-indigo-600 font-bold bg-indigo-50/80" : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Icon className={cn("h-4 w-4 mb-0.5 shrink-0", isActive ? "text-indigo-600 stroke-[2.5]" : "text-slate-500")} />
                <span className="truncate w-full text-center">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[11px] font-semibold text-slate-600 hover:text-slate-900 min-w-0"
          >
            <Menu className="h-4 w-4 mb-0.5 shrink-0 text-slate-500" />
            <span className="truncate w-full text-center">Menu</span>
          </button>
        </div>
      </nav>
    </>
  );
}
