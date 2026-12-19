"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Compass,
  Menu,
  Package,
  Shield,
  Sparkles,
  Store,
  Trash2,
  User,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_META, UserRole, useRole } from "@/context/RoleContext";

interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const ROLES_LIST: UserRole[] = ["BUYER", "SELLER", "ADMIN"];

function RoleIcon({ role, className }: { role: UserRole; className?: string }) {
  if (role === "SELLER") return <Store className={className} />;
  if (role === "ADMIN") return <Shield className={className} />;
  return <User className={className} />;
}

export function Navbar({
  onSelectExpress,
}: {
  onSelectExpress?: () => void;
}) {
  const { role, meta, setRole } = useRole();
  const { user, isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [menuOpen, setMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const roleDropdownRef = useRef<HTMLDivElement>(null);

  // Close role dropdown on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        roleDropdownRef.current &&
        !roleDropdownRef.current.contains(e.target as Node)
      ) {
        setRoleMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const loadNotifications = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch(`/api/notifications?role=${role}`, { signal });
        if (!res.ok) return;
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(Number(data.unreadCount || 0));
      } catch {
        // Quiet retry on transient hiccup
      }
    },
    [role]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadNotifications(controller.signal);
    const timer = setInterval(() => loadNotifications(controller.signal), 12000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [loadNotifications]);

  const handleSwitchRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setRoleMenuOpen(false);
    setMenuOpen(false);
    router.push(ROLE_META[nextRole].homePath);
  };

  const markAllRead = async () => {
    try {
      await fetch("/api/notifications/read-all", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const clearAll = async () => {
    try {
      const res = await fetch(`/api/notifications?role=${role}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setNotifications([]);
        setUnreadCount(0);
      }
    } catch {
      // ignore
    }
  };

  const isActive = (href: string) => pathname === href;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E6DDD0]/80 bg-[#FAF6F0]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Hamburger Menu Button + Brand Mark */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E6DDD0] bg-white text-[#1F1915] transition-colors hover:border-[#B5492B]/40 hover:bg-[#FFF9F4]"
            >
              <Menu className="h-4 w-4" />
            </button>

            <Link href="/" className="group flex items-baseline gap-2">
              <span className="font-serif text-xl font-semibold tracking-tight text-[#1F1915] sm:text-2xl">
                Craftfully Yours
              </span>
              <span className="hidden text-[11px] font-medium tracking-widest text-[#8C7B6B] sm:inline">
                INDIA
              </span>
            </Link>
          </div>

          {/* Center: Clean Editorial Links (visible on wider screens) */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-[#5A4F45] lg:flex">
            <Link
              href="/#collection"
              className="transition-colors hover:text-[#B5492B]"
            >
              Explore Crafts
            </Link>
            {onSelectExpress ? (
              <button
                type="button"
                onClick={onSelectExpress}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#1E4D3B]"
              >
                <Zap className="h-3.5 w-3.5 text-[#1E4D3B]" />
                24-Hr Express
              </button>
            ) : (
              <Link
                href="/#collection"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#1E4D3B]"
              >
                <Zap className="h-3.5 w-3.5 text-[#1E4D3B]" />
                24-Hr Express
              </Link>
            )}
            <Link
              href="/custom"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#B5492B]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B5492B]" />
              Bespoke
            </Link>
            <Link
              href="/orders"
              className="transition-colors hover:text-[#B5492B]"
            >
              My Orders
            </Link>
          </nav>

          {/* Right: Active Role Indicator / Switcher + Notifications Bell */}
          <div className="flex items-center gap-2">
            {/* Active User Role Pill */}
            <div className="relative" ref={roleDropdownRef}>
              <button
                type="button"
                onClick={() => setRoleMenuOpen((v) => !v)}
                aria-label="Current user role"
                className={`inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors ${meta.pillClass}`}
              >
                <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                <RoleIcon role={role} className="h-3.5 w-3.5" />
                <span>{meta.shortLabel}</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </button>

              {roleMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-[#E6DDD0] bg-white p-1.5 shadow-xl">
                  <div className="border-b border-[#F2EAE0] px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
                      Active Role
                    </p>
                    <p className="text-xs font-semibold text-[#1F1915]">
                      {isAuthenticated && user ? `${user.name} (+91 ${user.phone})` : `${meta.label} • ${meta.workspace}`}
                    </p>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {ROLES_LIST.map((r) => {
                      const item = ROLE_META[r];
                      const selected = role === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => handleSwitchRole(r)}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors ${
                            selected
                              ? "bg-[#FAF6F0] text-[#1F1915]"
                              : "text-[#5A4F45] hover:bg-[#FAF6F0]/70 hover:text-[#1F1915]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <RoleIcon role={r} className="h-4 w-4 text-[#B5492B]" />
                            <div>
                              <p className="text-xs font-semibold">{item.label}</p>
                              <p className="text-[11px] text-[#7D7063]">
                                {item.workspace}
                              </p>
                            </div>
                          </div>
                          {selected && (
                            <span className="rounded-full bg-[#1E4D3B]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1E4D3B]">
                              Active
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-1 border-t border-[#F2EAE0] pt-1">
                    {isAuthenticated ? (
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setRoleMenuOpen(false);
                          router.push("/login");
                        }}
                        className="flex w-full items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold text-[#B5492B] hover:bg-[#FFF3EE]"
                      >
                        Sign Out (Clear Cached Login)
                      </button>
                    ) : (
                      <Link
                        href="/login"
                        onClick={() => setRoleMenuOpen(false)}
                        className="flex w-full items-center justify-center rounded-xl bg-[#1F1915] px-3 py-2 text-xs font-semibold text-[#FAF6F0] hover:bg-[#B5492B]"
                      >
                        Sign In with Mobile OTP
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={() => {
                loadNotifications();
                setNotifOpen(true);
              }}
              aria-label="Activity notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E6DDD0] bg-white text-[#1F1915] transition-colors hover:border-[#B5492B]/40 hover:bg-[#FFF9F4]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B5492B] px-1 text-[10px] font-semibold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Left Slide-Over Hamburger Navigation Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#1F1915]/35 backdrop-blur-[2px]"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-xs flex-col bg-[#FAF6F0] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DDD0] bg-white px-5 py-4">
              <div>
                <p className="font-serif text-lg font-semibold text-[#1F1915]">
                  Craftfully Yours
                </p>
                <p className="text-[11px] text-[#6C6157]">
                  Viewing as <span className="font-semibold text-[#1F1915]">{meta.label}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-full p-1.5 text-[#6C6157] hover:bg-[#F3ECE2] hover:text-[#1F1915]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {/* Role Switcher inside Drawer */}
              <div className="rounded-2xl border border-[#E6DDD0] bg-white p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
                  Active User Role
                </p>
                <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-[#F5EFE6] p-1">
                  {ROLES_LIST.map((r) => {
                    const active = role === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleSwitchRole(r)}
                        className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? "bg-[#1F1915] text-[#FAF6F0] shadow-sm"
                            : "text-[#5A4F45] hover:text-[#1F1915]"
                        }`}
                      >
                        {ROLE_META[r].shortLabel}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-[#6C6157]">
                  {meta.workspace} &bull; Notifications synced to {meta.shortLabel}
                </p>
              </div>

              {/* Shopper Navigation */}
              <div className="mt-5">
                <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
                  Shopper Marketplace
                </p>
                <div className="mt-2 space-y-1">
                  <Link
                    href="/"
                    onClick={() => {
                      setRole("BUYER");
                      setMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive("/")
                        ? "bg-white text-[#B5492B] shadow-xs"
                        : "text-[#3E352E] hover:bg-white/80"
                    }`}
                  >
                    <Compass className="h-4 w-4" />
                    Explore Crafts
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setRole("BUYER");
                      setMenuOpen(false);
                      if (onSelectExpress) {
                        onSelectExpress();
                      } else {
                        router.push("/#collection");
                      }
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1E4D3B] transition-colors hover:bg-white/80"
                  >
                    <Zap className="h-4 w-4" />
                    24-Hr Local Express
                  </button>
                  <Link
                    href="/orders"
                    onClick={() => {
                      setRole("BUYER");
                      setMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive("/orders")
                        ? "bg-white text-[#B5492B] shadow-xs"
                        : "text-[#3E352E] hover:bg-white/80"
                    }`}
                  >
                    <Package className="h-4 w-4" />
                    My Orders &amp; Escrow
                  </Link>
                  <Link
                    href="/custom"
                    onClick={() => {
                      setRole("BUYER");
                      setMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive("/custom")
                        ? "bg-white text-[#B5492B] shadow-xs"
                        : "text-[#3E352E] hover:bg-white/80"
                    }`}
                  >
                    <Sparkles className="h-4 w-4" />
                    Bespoke Commissions
                  </Link>
                </div>
              </div>

              {/* Studio & Operations Navigation */}
              <div className="mt-6">
                <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
                  Workspaces
                </p>
                <div className="mt-2 space-y-1">
                  <Link
                    href="/studio"
                    onClick={() => {
                      setRole("SELLER");
                      setMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive("/studio")
                        ? "bg-white text-[#1E4D3B] shadow-xs"
                        : "text-[#3E352E] hover:bg-white/80"
                    }`}
                  >
                    <Store className="h-4 w-4" />
                    Artisan Studio (Seller)
                  </Link>
                  <Link
                    href="/admin"
                    onClick={() => {
                      setRole("ADMIN");
                      setMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive("/admin")
                        ? "bg-white text-[#1F1915] shadow-xs"
                        : "text-[#3E352E] hover:bg-white/80"
                    }`}
                  >
                    <Shield className="h-4 w-4" />
                    Admin Operations
                  </Link>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E6DDD0] bg-[#F5EFE6] px-5 py-3.5">
              {isAuthenticated && user ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#1F1915]">{user.name}</p>
                    <p className="text-[11px] text-[#6C6157]">+91 {user.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMenuOpen(false);
                      router.push("/login");
                    }}
                    className="rounded-full border border-[#DFD4C4] bg-white px-3 py-1 text-[11px] font-semibold text-[#B5492B]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center justify-center rounded-full bg-[#B5492B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#93381F]"
                >
                  Sign In with Mobile OTP
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Right Slide-Over Activity Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#1F1915]/30 backdrop-blur-[2px]"
            onClick={() => setNotifOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FAF6F0] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DDD0] bg-white px-5 py-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#1F1915]">
                  {meta.shortLabel} Activity &amp; Updates
                </h2>
                <p className="text-xs text-[#6C6157]">
                  Showing live alerts for {meta.label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="rounded-full p-1.5 text-[#6C6157] hover:bg-[#F3ECE2] hover:text-[#1F1915]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {notifications.length > 0 && (
              <div className="flex items-center justify-end gap-3 border-b border-[#E6DDD0]/70 bg-[#FAF6F0] px-5 py-2.5 text-xs">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 font-medium text-[#1E4D3B] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-1 font-medium text-[#6C6157] hover:text-[#B5492B]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear all
                </button>
              </div>
            )}

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD4C4] bg-white/70 px-6 py-14 text-center">
                  <Bell className="mb-3 h-7 w-7 text-[#C4B5A3]" />
                  <p className="font-medium text-[#1F1915]">All caught up</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#6C6157]">
                    No new notifications for {meta.label} right now.
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      item.isRead
                        ? "border-[#E6DDD0] bg-white/80"
                        : "border-[#B5492B]/30 bg-white shadow-sm"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B5492B]">
                        {item.type}
                      </span>
                      {!item.isRead && (
                        <span className="mt-1 h-2 w-2 rounded-full bg-[#B5492B]" />
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#1F1915]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#6C6157]">
                      {item.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
