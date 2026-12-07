"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { Bell, LogOut, User as UserIcon, CheckCircle2, AlertCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { NotificationItem } from "@/types";

export function Header() {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchNotifications = async () => {
      try {
        const notifs: NotificationItem[] = await apiFetch("/notifications");
        setNotifications(notifs);
        setUnreadCount(notifs.filter((n) => !n.is_read).length);
      } catch {
        // Ignore
      }
    };
    fetchNotifications();
  }, [user]);

  const markAllRead = async () => {
    try {
      await apiFetch("/notifications/read-all", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  if (!user) return null;

  return (
    <header className="h-16 sm:h-20 bg-white border-b border-slate-200 sticky top-0 z-40 px-3 sm:px-8 flex items-center justify-between gap-2">
      {/* Left title / Breadcrumb */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 py-1.5 min-w-0">
        <img
          src="/logo.png"
          alt="Vaishnavi Classes"
          className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl object-cover shadow-sm border border-slate-200 shrink-0"
        />
        <div className="min-w-0">
          <h1 className="text-base sm:text-xl font-black text-slate-900 truncate leading-tight">
            {user.institute_name || "Vaishnavi Classes"}
          </h1>
          <span className="text-[11px] sm:text-sm text-indigo-700 font-extrabold block truncate">Since 1996 • Excellence Always</span>
        </div>
      </div>

      {/* Right User info & notifications */}
      <div className="flex items-center gap-3">
        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors relative"
            title="Notifications"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-4 w-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="fixed inset-x-3 top-16 sm:top-20 sm:inset-x-auto sm:right-8 sm:w-96 rounded-2xl bg-white shadow-2xl border border-slate-200 p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-2">
                <span className="text-sm font-black text-slate-900">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs text-indigo-600 hover:underline font-bold"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto space-y-2">
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">No notifications</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-xl text-xs transition-colors border ${
                        n.is_read
                          ? "bg-slate-50 border-slate-100 text-slate-700"
                          : "bg-indigo-50/80 border-indigo-100 text-slate-900"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {n.notification_type === "payment" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 leading-snug">{n.title}</p>
                          <p className="text-slate-700 mt-0.5 leading-snug">{n.message}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Badge */}
        <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-900 leading-tight">
              {user?.full_name || "Vaishnavi User"}
            </p>
            <p className="text-xs text-slate-600 font-mono font-bold uppercase">
              {user?.role || "user"} • {user?.login_id || ""}
            </p>
          </div>
          <div className="h-10 w-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm uppercase shadow-xs">
            {(user?.full_name || "V").charAt(0).toUpperCase()}
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
            title="Sign Out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
