"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Users, DollarSign, Shield, Activity, Layers } from "lucide-react";
import type {
  AppRole,
  AuditLogItem,
  PlatformSettingsMap,
  PricingPackage,
  UserProfile,
  WebsiteTemplate,
} from "@/types/domain";
import { TemplateStudioPreview } from "@/components/factory/TemplateStudioPreview";

export function SuperAdminClient({
  users,
  packages,
  templates,
  auditLogs,
  platformSettings,
  metrics,
}: {
  users: UserProfile[];
  packages: PricingPackage[];
  templates: WebsiteTemplate[];
  auditLogs: AuditLogItem[];
  platformSettings: PlatformSettingsMap;
  metrics: {
    totalUsers: number;
    totalLeads: number;
    activeProjects: number;
    openTickets: number;
  };
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"overview" | "roles" | "pricing" | "templates" | "audit">(
    "overview"
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [editingPkg, setEditingPkg] = useState<PricingPackage | null>(packages[0] ?? null);
  const [priceInr, setPriceInr] = useState(
    editingPkg?.startingPriceInr !== null && editingPkg?.startingPriceInr !== undefined
      ? String(editingPkg.startingPriceInr)
      : ""
  );
  const [priceUsd, setPriceUsd] = useState(
    editingPkg?.startingPriceUsd !== null && editingPkg?.startingPriceUsd !== undefined
      ? String(editingPkg.startingPriceUsd)
      : ""
  );
  const [pkgTagline, setPkgTagline] = useState(editingPkg?.tagline ?? "");

  async function updateRole(userId: string, role: AppRole, accountStatus: UserProfile["accountStatus"]) {
    setStatusMsg(null);
    const res = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId: userId, roles: [role], accountStatus }),
    });
    const json = await res.json();
    setStatusMsg(res.ok ? "Updated user role & status." : json.error ?? "Failed to update role.");
    if (res.ok) router.refresh();
  }

  function selectPackage(pkg: PricingPackage) {
    setEditingPkg(pkg);
    setPriceInr(pkg.startingPriceInr !== null ? String(pkg.startingPriceInr) : "");
    setPriceUsd(pkg.startingPriceUsd !== null ? String(pkg.startingPriceUsd) : "");
    setPkgTagline(pkg.tagline);
  }

  async function savePackage(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPkg) return;
    setStatusMsg(null);
    const res = await fetch("/api/admin/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingPkg.id,
        name: editingPkg.name,
        tagline: pkgTagline,
        startingPriceInr: priceInr.trim() ? Number(priceInr) : null,
        startingPriceUsd: priceUsd.trim() ? Number(priceUsd) : null,
        billingLabel: editingPkg.billingLabel,
        features: editingPkg.features,
        isHighlighted: editingPkg.isHighlighted,
      }),
    });
    const json = await res.json();
    setStatusMsg(res.ok ? `Saved ${editingPkg.name} package.` : json.error ?? "Update failed.");
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "overview", label: "Overview", icon: Activity },
          { id: "roles", label: "Users & Roles", icon: Users },
          { id: "pricing", label: "Pricing Packages", icon: DollarSign },
          { id: "templates", label: "Website Factory", icon: Layers },
          { id: "audit", label: "Audit Logs", icon: Shield },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                tab === item.id
                  ? "bg-[#8B5CF6] text-white"
                  : "border border-white/10 bg-[#0B1220] text-[#A1AAB8] hover:text-[#EAF1FF]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[#43E8F5]/40 bg-[#43E8F5]/10 px-4 py-2.5 text-xs text-[#EAF1FF]">
          {statusMsg}
        </div>
      )}

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Registered Profiles", value: metrics.totalUsers },
              { label: "Captured Leads", value: metrics.totalLeads },
              { label: "Active Projects", value: metrics.activeProjects },
              { label: "Open Support Tickets", value: metrics.openTickets },
            ].map((stat) => (
              <div key={stat.label} className="glass-panel rounded-2xl p-5">
                <p className="font-mono-tech text-[11px] uppercase text-[#A1AAB8]">{stat.label}</p>
                <p className="mt-2 font-heading text-3xl font-bold text-[#43E8F5]">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h2 className="font-heading text-lg font-bold text-[#EAF1FF]">
              Platform Integration Status (Read-Only Snapshot)
            </h2>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-[#070910] p-4">
                <span className="text-[#A1AAB8]">AI Assistant Mode</span>
                <p className="mt-1 font-mono-tech text-[#43E8F5]">
                  {platformSettings.aiAssistant.mode}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070910] p-4">
                <span className="text-[#A1AAB8]">n8n Webhook Integration</span>
                <p className="mt-1 font-mono-tech text-[#EAF1FF]">
                  {platformSettings.n8nIntegration.webhookConfigured ? "Configured" : "Not configured"}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070910] p-4">
                <span className="text-[#A1AAB8]">Email Provider</span>
                <p className="mt-1 font-mono-tech text-[#EAF1FF]">
                  {platformSettings.emailNotifications.provider}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "roles" && (
        <div className="glass-panel rounded-2xl p-6 space-y-4 overflow-x-auto">
          <h2 className="font-heading text-lg font-bold text-[#EAF1FF]">
            Role &amp; Account Governance (Super Admin Only)
          </h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[#A1AAB8]">
                <th className="py-2.5 pr-4">User</th>
                <th className="py-2.5 pr-4">Current Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-[#EAF1FF]">{u.fullName}</div>
                    <div className="text-[#A1AAB8]">{u.email}</div>
                  </td>
                  <td className="py-3 pr-4 font-mono-tech text-[#43E8F5]">
                    {u.roles.join(", ")}
                  </td>
                  <td className="py-3 pr-4">{u.accountStatus}</td>
                  <td className="py-3 flex flex-wrap gap-1.5">
                    {(["super_admin", "admin", "staff", "customer"] as AppRole[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => updateRole(u.id, r, u.accountStatus)}
                        className="rounded-md border border-white/15 px-2 py-1 text-[11px] hover:border-[#43E8F5]"
                      >
                        Set {r}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateRole(
                          u.id,
                          u.roles[0] ?? "customer",
                          u.accountStatus === "active" ? "suspended" : "active"
                        )
                      }
                      className="rounded-md border border-amber-400/30 px-2 py-1 text-[11px] text-amber-200"
                    >
                      {u.accountStatus === "active" ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "pricing" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {packages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPackage(p)}
                className={`w-full rounded-xl border p-4 text-left ${
                  editingPkg?.id === p.id
                    ? "border-[#43E8F5] bg-[#43E8F5]/10"
                    : "border-white/10 bg-[#0B1220]"
                }`}
              >
                <div className="font-heading font-semibold text-[#EAF1FF]">{p.name}</div>
                <div className="font-mono-tech text-xs text-[#A1AAB8] mt-1">
                  {p.startingPriceInr !== null ? `₹${p.startingPriceInr} / $${p.startingPriceUsd}` : "Custom Quote"}
                </div>
              </button>
            ))}
          </div>

          {editingPkg && (
            <form onSubmit={savePackage} className="glass-panel rounded-2xl p-6 space-y-4 lg:col-span-8">
              <h3 className="font-heading text-lg font-bold text-[#EAF1FF]">
                Edit {editingPkg.name} Display Pricing
              </h3>
              <p className="text-xs text-[#A1AAB8]">
                Updates reflect immediately on the public /pricing page. No payment gateway is connected.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#A1AAB8] mb-1">Starting Price (INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    placeholder="Leave blank for Custom"
                    className="w-full rounded-xl border border-white/10 bg-[#070910] px-3 py-2 text-sm text-[#EAF1FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1AAB8] mb-1">Starting Price (USD)</label>
                  <input
                    type="number"
                    min={0}
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(e.target.value)}
                    placeholder="Leave blank for Custom"
                    className="w-full rounded-xl border border-white/10 bg-[#070910] px-3 py-2 text-sm text-[#EAF1FF]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Tagline</label>
                <input
                  value={pkgTagline}
                  onChange={(e) => setPkgTagline(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070910] px-3 py-2 text-sm text-[#EAF1FF]"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#43E8F5] px-5 py-2.5 text-sm font-semibold text-[#070910]"
              >
                Save Pricing Package
              </button>
            </form>
          )}
        </div>
      )}

      {tab === "templates" && <TemplateStudioPreview templates={templates} canSaveConfig />}

      {tab === "audit" && (
        <div className="glass-panel rounded-2xl p-6 space-y-3">
          <h2 className="font-heading text-lg font-bold text-[#EAF1FF]">Immutable Audit Trail</h2>
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070910] px-4 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono-tech text-[#43E8F5]">{log.action}</span>
                  <span className="text-[#A1AAB8] ml-2">
                    ({log.resourceType} {log.resourceId ?? ""})
                  </span>
                </div>
                <span className="font-mono-tech text-[11px] text-[#A1AAB8]">
                  {log.actorRole ?? "system"} • {log.createdAt.slice(0, 19).replace("T", " ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
