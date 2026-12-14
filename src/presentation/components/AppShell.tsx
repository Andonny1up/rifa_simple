"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Ticket, ShieldCheck, LogOut, UserCircle2 } from "lucide-react";
import type { PublicUser } from "@/domain/entities/User";

interface AppShellProps {
  user: PublicUser;
  children: React.ReactNode;
  title?: string;
}

export function AppShell({ user, children, title }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/rifas");
  const isAdmin = pathname.startsWith("/admin");

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-8">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur no-print">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/dashboard" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Ticket className="h-4 w-4" />
            </span>
            <span className="text-base tracking-tight">
              {title || "Rifa Solidaria"}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-2 md:flex">
            <Link
              href="/dashboard"
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                isDashboard
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Mis Rifas
            </Link>
            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isAdmin
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1.5 text-right sm:flex">
              <UserCircle2 className="h-5 w-5 text-slate-400" />
              <div className="leading-tight">
                <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                <p className="text-[11px] text-slate-500">
                  {user.role === "ADMIN" ? "Administrador" : "Organizador"}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Cerrar sesión"
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-3 py-4 sm:px-4 sm:py-6">{children}</main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden no-print">
        <div className={`grid ${user.role === "ADMIN" ? "grid-cols-3" : "grid-cols-2"} h-14`}>
          <Link
            href="/dashboard"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              isDashboard ? "text-indigo-600" : "text-slate-500"
            }`}
          >
            <Ticket className="h-5 w-5" />
            <span>Mis Rifas</span>
          </Link>

          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                isAdmin ? "text-indigo-600" : "text-slate-500"
              }`}
            >
              <ShieldCheck className="h-5 w-5" />
              <span>Admin</span>
            </Link>
          )}

          <button
            onClick={handleLogout}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 active:text-red-600"
          >
            <LogOut className="h-5 w-5" />
            <span>Salir</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
