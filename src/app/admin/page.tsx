"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Loader2,
  ShieldCheck,
  KeyRound,
  Copy,
  Check,
  Power,
  RefreshCw,
} from "lucide-react";
import type { PublicUser, UserRole } from "@/domain/entities/User";
import { AppShell } from "@/presentation/components/AppShell";

function generateQuickPassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export default function AdminPage() {
  const router = useRouter();
  const [me, setMe] = useState<PublicUser | null>(null);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("ORGANIZER");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  const [resetTarget, setResetTarget] = useState<PublicUser | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const meRes = await fetch("/api/auth/me");
        const meData = await meRes.json();
        if (!meData.user) {
          router.replace("/login");
          return;
        }
        if (meData.user.role !== "ADMIN") {
          router.replace("/dashboard");
          return;
        }
        setMe(meData.user);

        const usersRes = await fetch("/api/admin/users");
        if (usersRes.ok) {
          const usersData = await usersRes.json();
          setUsers(usersData.users || []);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedCredentials(null);
    setCreating(true);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo crear el usuario");
        return;
      }

      setUsers((prev) => [data.user, ...prev]);
      setCreatedCredentials({
        name: data.user.name,
        email: data.user.email,
        password,
      });
      setName("");
      setEmail("");
      setPassword("");
      setRole("ORGANIZER");
    } catch {
      setError("Error de conexión al crear usuario");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(target: PublicUser) {
    setUpdatingId(target.id);
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers((prev) => prev.map((u) => (u.id === target.id ? data.user : u)));
      } else {
        alert(data.error || "No se pudo actualizar el usuario");
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget || resetPassword.length < 6) return;
    setUpdatingId(resetTarget.id);
    try {
      const res = await fetch(`/api/admin/users/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: resetPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setResetTarget(null);
        setResetPassword("");
        alert("Contraseña actualizada correctamente");
      } else {
        alert(data.error || "No se pudo cambiar la contraseña");
      }
    } finally {
      setUpdatingId(null);
    }
  }

  function copyCreatedCreds() {
    if (!createdCredentials) return;
    const text = `Acceso a Rifa Solidaria\nURL: ${window.location.origin}/login\nUsuario: ${createdCredentials.email}\nContraseña: ${createdCredentials.password}`;
    navigator.clipboard.writeText(text);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2000);
  }

  if (loading || !me) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <AppShell user={me}>
      <div className="mb-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-indigo-600" />
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Panel de Administrador
          </h1>
        </div>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Crea cuentas de organizadores rápido y controla accesos
        </p>
      </div>

      {/* Formulario rápido para crear usuario */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
          <UserPlus className="h-4 w-4 text-indigo-600" />
          Crear usuario rápido
        </h2>

        {error && (
          <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        {createdCredentials && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold">Usuario creado: {createdCredentials.name}</p>
                <p className="mt-1 text-xs">
                  Correo: <strong>{createdCredentials.email}</strong> • Clave:{" "}
                  <strong className="font-mono">{createdCredentials.password}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={copyCreatedCreds}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {copiedCreds ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCreds ? "Copiado" : "Copiar acceso"}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleCreateUser} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Nombre completo
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Carlos Mamani"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Correo electrónico
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="carlos@correo.com"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Contraseña
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mín. 6 caracteres"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="button"
                onClick={() => setPassword(generateQuickPassword())}
                title="Generar contraseña aleatoria"
                className="shrink-0 rounded-xl border border-slate-300 px-3 text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Rol
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            >
              <option value="ORGANIZER">Organizador (crea y gestiona sus rifas)</option>
              <option value="ADMIN">Administrador (acceso total)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 sm:w-auto"
            >
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              Crear Usuario
            </button>
          </div>
        </form>
      </div>

      {/* Lista de usuarios */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-3 text-base font-bold text-slate-900">
          Usuarios registrados ({users.length})
        </h2>

        <div className="divide-y divide-slate-100">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900">{u.name}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      u.role === "ADMIN"
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {u.role}
                  </span>
                  {!u.isActive && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                      Desactivado
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-slate-500">{u.email}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setResetTarget(u);
                    setResetPassword(generateQuickPassword());
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Clave
                </button>

                {u.id !== me.id && (
                  <button
                    type="button"
                    disabled={updatingId === u.id}
                    onClick={() => handleToggleActive(u)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                      u.isActive
                        ? "border-red-200 text-red-600 hover:bg-red-50"
                        : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {u.isActive ? "Desactivar" : "Activar"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal cambiar contraseña */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4">
          <div className="w-full rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-sm sm:rounded-2xl">
            <h3 className="text-base font-bold text-slate-900">
              Cambiar clave de {resetTarget.name}
            </h3>
            <p className="mb-3 text-xs text-slate-500">{resetTarget.email}</p>
            <form onSubmit={handleResetPassword} className="space-y-3">
              <input
                type="text"
                required
                minLength={6}
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-indigo-500"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updatingId === resetTarget.id}
                  className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
