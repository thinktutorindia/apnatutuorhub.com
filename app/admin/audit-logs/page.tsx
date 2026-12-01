import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ClipboardList, Activity, UserCheck, Bot, ArrowRight } from "lucide-react";
import { AuditLogFilterBar } from "@/components/admin/AuditLogFilterBar";
import { parseAuditDetails, formatAuditValue } from "@/lib/audit-diff";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sub-Admin & Audit Activity Logs — Admin" };

const ACTION_COLOR: Record<string, { bg: string; text: string; border: string }> = {
  SUSPEND_USER: { bg: "bg-red-100", text: "text-red-950", border: "border-red-300" },
  REACTIVATE_USER: { bg: "bg-emerald-100", text: "text-emerald-950", border: "border-emerald-300" },
  DELETE_USER: { bg: "bg-red-100", text: "text-red-950", border: "border-red-300" },
  ADMIN_RESET_PASSWORD: { bg: "bg-amber-100", text: "text-amber-950", border: "border-amber-300" },
  KYC_APPROVE: { bg: "bg-emerald-100", text: "text-emerald-950", border: "border-emerald-300" },
  KYC_REJECT: { bg: "bg-red-100", text: "text-red-950", border: "border-red-300" },
  LEAD_FORCE_CLOSE: { bg: "bg-red-100", text: "text-red-950", border: "border-red-300" },
  LEAD_FORCE_EXPIRE: { bg: "bg-slate-100", text: "text-slate-800", border: "border-slate-300" },
  LEAD_FORCE_RADIUS_EXPAND: { bg: "bg-amber-100", text: "text-amber-950", border: "border-amber-300" },
  WALLET_ADMIN_CREDIT: { bg: "bg-emerald-100", text: "text-emerald-950", border: "border-emerald-300" },
  WALLET_ADMIN_DEBIT: { bg: "bg-red-100", text: "text-red-950", border: "border-red-300" },
  SETTING_UPDATE: { bg: "bg-blue-100", text: "text-blue-950", border: "border-blue-300" },
  WHATSAPP_STAFF_REPLY: { bg: "bg-emerald-100", text: "text-emerald-950", border: "border-emerald-300" },
  WHATSAPP_CUSTOM_NOTICE: { bg: "bg-teal-100", text: "text-teal-950", border: "border-teal-300" },
  BOT_PROFILE_UPDATE: { bg: "bg-indigo-100", text: "text-indigo-950", border: "border-indigo-300" },
  LEAD_UPDATE: { bg: "bg-blue-100", text: "text-blue-950", border: "border-blue-300" },
  EDIT_USER_FULL: { bg: "bg-blue-100", text: "text-blue-950", border: "border-blue-300" },
  EDIT_USER_SUBJECTS: { bg: "bg-blue-100", text: "text-blue-950", border: "border-blue-300" },
};

const ENTITY_ICON: Record<string, string> = {
  User: "👤",
  TutorProfile: "🧑‍🏫",
  Lead: "📄",
  Wallet: "💰",
  PlatformSetting: "⚙️",
  WhatsApp: "💬",
  WhatsAppBot: "🤖",
};

const SUB_ADMIN_ROLE_BADGE: Record<string, { bg: string; text: string; label: string }> = {
  VERIFICATION: { bg: "bg-[#E8F7F0] border-emerald-300", text: "text-[#0F2540]", label: "Verification" },
  SUPPORT: { bg: "bg-[#E0F2FE] border-sky-300", text: "text-sky-950", label: "Support" },
  FINANCE: { bg: "bg-amber-100 border-amber-300", text: "text-amber-950", label: "Finance" },
  OPERATIONS: { bg: "bg-orange-100 border-orange-300", text: "text-orange-950", label: "Operations" },
  MARKETING: { bg: "bg-pink-100 border-pink-300", text: "text-pink-950", label: "Marketing" },
};

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    action?: string;
    entity?: string;
    adminId?: string;
    subAdminOnly?: string;
    page?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const params = await searchParams;
  const activeTab = params.tab === "chatbot" ? "chatbot" : "staff";
  const actionFilter = params.action?.trim() ?? "";
  const entityFilter = params.entity ?? "";
  const adminIdFilter = params.adminId ?? "";
  const isSubAdminOnly = params.subAdminOnly === "true";
  const page = Math.max(1, Number(params.page ?? 1));
  const take = 25;
  const skip = (page - 1) * take;

  const adminUsers = await prisma.user.findMany({
    where: { role: { in: ["SUPER_ADMIN", "SUB_ADMIN"] } },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      subAdminRole: true,
    },
  });

  const adminMap = new Map(adminUsers.map((u) => [u.id, u]));
  const subAdminIds = adminUsers.filter((u) => u.role === "SUB_ADMIN").map((u) => u.id);

  const whereConditions: any[] = [
    { adminId: { not: "CHATBOT_SYSTEM" } },
    { entityType: { not: "WhatsAppBot" } },
  ];

  if (actionFilter) {
    whereConditions.push({ action: { contains: actionFilter, mode: "insensitive" as const } });
  }

  if (entityFilter) {
    whereConditions.push({ entityType: entityFilter });
  }

  if (adminIdFilter) {
    whereConditions.push({ adminId: adminIdFilter });
  } else if (isSubAdminOnly) {
    whereConditions.push({ adminId: { in: subAdminIds } });
  }

  const where = { AND: whereConditions };

  const [logs, total, totalSubAdminLogs, botAuditLogs, botMessages] = await Promise.all([
    activeTab === "staff"
      ? prisma.auditLog.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take,
        })
      : Promise.resolve([]),
    prisma.auditLog.count({ where }),
    prisma.auditLog.count({ where: { adminId: { in: subAdminIds } } }),
    activeTab === "chatbot"
      ? prisma.auditLog.findMany({
          where: {
            OR: [
              { adminId: "CHATBOT_SYSTEM" },
              { entityType: "WhatsAppBot" },
              { action: { startsWith: "BOT_" } },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: 30,
        })
      : Promise.resolve([]),
    activeTab === "chatbot"
      ? prisma.whatsappChatMessage.findMany({
          where: {
            direction: "OUTBOUND",
            step: { notIn: ["STAFF_REPLY", "ADMIN_CUSTOM", "ADMIN_TEMPLATE"] },
          },
          orderBy: { createdAt: "desc" },
          take: 40,
          select: {
            id: true,
            phone: true,
            body: true,
            step: true,
            status: true,
            createdAt: true,
          },
        })
      : Promise.resolve([]),
  ]);

  // For chatbot turns, fetch the latest inbound message per phone to show User Said -> Bot Replied
  const botPhones = Array.from(new Set(botMessages.map((m) => m.phone)));
  const recentInboundsForBot =
    activeTab === "chatbot" && botPhones.length > 0
      ? await prisma.whatsappChatMessage.findMany({
          where: { phone: { in: botPhones }, direction: "INBOUND" },
          orderBy: { createdAt: "desc" },
          take: 120,
          select: { phone: true, body: true, contactName: true, createdAt: true },
        })
      : [];

  const totalPages = Math.ceil(total / take);

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header */}
      <div className="ath-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E8F1FB] text-[#2563EB] shrink-0">
            <ClipboardList size={22} />
          </div>
          <div className="space-y-0.5">
            <span className="text-[11px] font-800 uppercase tracking-widest text-[#2D9E6B]">Operations</span>
            <h1 className="text-xl sm:text-2xl font-800 text-[#0F2540]" style={{ fontFamily: "Poppins, sans-serif" }}>
              Audit Logs
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-600">
              Approvals, rejections, and settings changes by staff
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-full bg-[#FFF3DC] px-4 py-2">
            <UserCheck size={16} className="text-[#0F2540]" />
            <span className="text-xs font-800 text-[#0F2540]">
              {totalSubAdminLogs} staff actions
            </span>
          </div>
        </div>
      </div>

      {/* Tab Switcher: Staff & Admin Changes vs Chatbot Activity */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin/audit-logs?tab=staff"
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-800 border transition-all ${
            activeTab === "staff"
              ? "bg-[#0F2540] text-white border-[#0F2540] shadow-sm"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <UserCheck size={15} />
          <span>Staff &amp; Admin Changes ({total})</span>
        </Link>
        <Link
          href="/admin/audit-logs?tab=chatbot"
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-800 border transition-all ${
            activeTab === "chatbot"
              ? "bg-[#0F2540] text-white border-[#0F2540] shadow-sm"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Bot size={15} />
          <span>Chatbot Activity</span>
        </Link>
      </div>

      {activeTab === "staff" ? (
        <>
          {/* Filter Component */}
          <AuditLogFilterBar
            initialAction={actionFilter}
            initialEntity={entityFilter}
            initialAdminId={adminIdFilter}
            initialSubAdminOnly={isSubAdminOnly}
            adminUsers={adminUsers}
          />

          {/* Logs Table */}
          <div className="overflow-hidden ath-panel">
            {logs.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-20">
                <ClipboardList size={40} className="text-slate-400" />
                <p className="text-base font-800 text-[#0F2540]">No audit log entries match your filters.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {logs.map((log) => {
                  const color = ACTION_COLOR[log.action] ?? { bg: "bg-slate-100", text: "text-slate-900", border: "border-slate-300" };
                  const entityEmoji = ENTITY_ICON[log.entityType] ?? "🔧";
                  const adminUser = adminMap.get(log.adminId);
                  const isSubAdmin = adminUser?.role === "SUB_ADMIN";
                  const subAdminBadge = isSubAdmin && adminUser.subAdminRole
                    ? SUB_ADMIN_ROLE_BADGE[adminUser.subAdminRole]
                    : null;
                  const parsed = parseAuditDetails(log.details);

                  return (
                    <div
                      key={log.id}
                      className="flex flex-col md:flex-row md:items-start justify-between gap-4 p-5 transition-colors hover:bg-slate-50/80"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 border border-blue-200 text-[#2563EB]">
                          <Activity size={18} />
                        </div>

                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-3 py-0.5 text-xs font-800 uppercase tracking-wider border ${color.bg} ${color.text} ${color.border}`}>
                              {log.action.replace(/_/g, " ")}
                            </span>

                            <span className="text-xs font-800 text-slate-800">
                              {entityEmoji} {log.entityType}
                              {log.entityId && (
                                <span className="text-slate-500 font-normal ml-1">
                                  (ID: {log.entityId.slice(0, 10)}…)
                                </span>
                              )}
                            </span>

                            {parsed.targetLabel && (
                              <span className="text-xs font-800 text-[#0F2540] bg-slate-100 px-2 py-0.5 rounded-lg">
                                {parsed.targetLabel}
                              </span>
                            )}
                          </div>

                          {parsed.summary && (
                            <p className="text-xs font-700 text-slate-800 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                              {parsed.summary}
                            </p>
                          )}

                          {parsed.changes.length > 0 && (
                            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                              <div className="grid grid-cols-12 bg-slate-100/80 px-3 py-1.5 text-[10px] font-900 uppercase tracking-wider text-slate-600">
                                <div className="col-span-3">Field</div>
                                <div className="col-span-4">Earlier (Before)</div>
                                <div className="col-span-5">Changed (After)</div>
                              </div>
                              <div className="divide-y divide-slate-100">
                                {parsed.changes.map((c, idx) => (
                                  <div key={idx} className="grid grid-cols-12 items-start gap-2 px-3 py-2 text-xs">
                                    <div className="col-span-3 font-800 text-slate-700">{c.label}</div>
                                    <div className="col-span-4 text-rose-700 bg-rose-50/70 px-2 py-0.5 rounded font-600 break-words">
                                      {formatAuditValue(c.oldValue)}
                                    </div>
                                    <div className="col-span-5 text-emerald-800 bg-emerald-50/70 px-2 py-0.5 rounded font-700 break-words flex items-start gap-1">
                                      <ArrowRight size={12} className="shrink-0 mt-0.5 text-emerald-600" />
                                      <span>{formatAuditValue(c.newValue)}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {parsed.resolutionReason && (
                            <p className="text-[11px] font-700 text-amber-900 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                              Reason: {parsed.resolutionReason}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-slate-600 font-600">
                            <span className="font-800 text-[#0F2540]">
                              By: {parsed.editorName || (adminUser ? (adminUser.name || adminUser.email) : `ID: ${log.adminId.slice(0, 10)}`)}
                            </span>

                            {isSubAdmin ? (
                              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-800 uppercase tracking-wider border ${subAdminBadge?.bg} ${subAdminBadge?.text}`}>
                                Sub-Admin ({subAdminBadge?.label ?? adminUser?.subAdminRole})
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-100 text-emerald-950 border border-emerald-300 px-2.5 py-0.5 text-[10px] font-800 uppercase tracking-wider">
                                {parsed.editorRole || "Super Admin"}
                              </span>
                            )}

                            {log.ipAddress && (
                              <span className="text-slate-500 text-[10px]">
                                IP: {log.ipAddress}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-left md:text-right text-xs font-700 text-slate-700">
                        <p className="font-800 text-[#0F2540]">
                          {new Date(log.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                            timeZone: "Asia/Kolkata",
                          })}
                        </p>
                        <p className="text-[11px] text-slate-500 font-600">
                          {new Date(log.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            timeZone: "Asia/Kolkata",
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between px-4 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 text-xs font-700 text-slate-700">
                <p>Page {page} of {totalPages} · {total} audit records</p>
                <div className="flex gap-2">
                  {page > 1 && (
                    <Link
                      href={`/admin/audit-logs?tab=staff&action=${encodeURIComponent(actionFilter)}&entity=${entityFilter}&adminId=${adminIdFilter}&subAdminOnly=${isSubAdminOnly}&page=${page - 1}`}
                      className="rounded-xl px-4 py-2 bg-white border border-slate-300 text-slate-900 font-800 hover:bg-slate-100"
                    >
                      ← Prev
                    </Link>
                  )}
                  {page < totalPages && (
                    <Link
                      href={`/admin/audit-logs?tab=staff&action=${encodeURIComponent(actionFilter)}&entity=${entityFilter}&adminId=${adminIdFilter}&subAdminOnly=${isSubAdminOnly}&page=${page + 1}`}
                      className="rounded-xl px-4 py-2 bg-[#2D9E6B] text-white font-800 hover:bg-[#238357]"
                    >
                      Next →
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="space-y-6">
          {/* Chatbot DB Profile Updates (Before -> After) */}
          <div className="overflow-hidden ath-panel">
            <div className="px-5 py-4 border-b border-slate-200 bg-indigo-50/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot size={18} className="text-indigo-700" />
                <h2 className="text-sm font-900 text-[#0F2540]">
                  Chatbot Profile &amp; Database Changes ({botAuditLogs.length})
                </h2>
              </div>
              <span className="text-[11px] font-700 text-indigo-800">
                Shows exact Earlier ➔ Changed values updated automatically by the bot
              </span>
            </div>

            {botAuditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs font-700 text-slate-500">
                No chatbot database updates logged yet — new bot updates will appear here automatically with full Before ➔ After diffs.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {botAuditLogs.map((log) => {
                  const parsed = parseAuditDetails(log.details);
                  return (
                    <div key={log.id} className="p-5 space-y-2 hover:bg-slate-50/70">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full px-3 py-0.5 text-xs font-800 uppercase tracking-wider border bg-indigo-100 text-indigo-950 border-indigo-300">
                            {log.action.replace(/_/g, " ")}
                          </span>
                          {parsed.targetLabel && (
                            <span className="text-xs font-800 text-[#0F2540]">
                              {parsed.targetLabel}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-700 text-slate-500">
                          {new Date(log.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                        </span>
                      </div>

                      {parsed.summary && (
                        <p className="text-xs font-700 text-slate-700">{parsed.summary}</p>
                      )}

                      {parsed.changes.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                          <div className="grid grid-cols-12 bg-slate-100/80 px-3 py-1.5 text-[10px] font-900 uppercase tracking-wider text-slate-600">
                            <div className="col-span-3">Field</div>
                            <div className="col-span-4">Earlier (Before)</div>
                            <div className="col-span-5">Changed (After)</div>
                          </div>
                          <div className="divide-y divide-slate-100">
                            {parsed.changes.map((c, idx) => (
                              <div key={idx} className="grid grid-cols-12 items-start gap-2 px-3 py-2 text-xs">
                                <div className="col-span-3 font-800 text-slate-700">{c.label}</div>
                                <div className="col-span-4 text-rose-700 bg-rose-50/70 px-2 py-0.5 rounded font-600 break-words">
                                  {formatAuditValue(c.oldValue)}
                                </div>
                                <div className="col-span-5 text-emerald-800 bg-emerald-50/70 px-2 py-0.5 rounded font-700 break-words flex items-start gap-1">
                                  <ArrowRight size={12} className="shrink-0 mt-0.5 text-emerald-600" />
                                  <span>{formatAuditValue(c.newValue)}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Chatbot Replies Feed */}
          <div className="overflow-hidden ath-panel">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-900 text-[#0F2540]">
                Recent Automated Chatbot Replies ({botMessages.length})
              </h2>
              <span className="text-[11px] font-700 text-slate-500">
                Latest bot turns (User message ➔ Chatbot reply)
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {botMessages.map((msg) => {
                const prevInbound = recentInboundsForBot.find(
                  (inb) => inb.phone === msg.phone && inb.createdAt <= msg.createdAt
                );
                return (
                  <div key={msg.id} className="p-4 space-y-2 hover:bg-slate-50/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-800 text-[#0F2540]">
                          +{msg.phone}
                        </span>
                        {prevInbound?.contactName && (
                          <span className="text-xs font-700 text-slate-600">
                            ({prevInbound.contactName})
                          </span>
                        )}
                        {msg.step && (
                          <span className="rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 px-2 py-0.5 text-[10px] font-800 uppercase">
                            {msg.step}
                          </span>
                        )}
                        {msg.status && (
                          <span className="rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[10px] font-800 uppercase">
                            {msg.status}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-700 text-slate-500">
                        {new Date(msg.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                      </span>
                    </div>

                    {prevInbound && (
                      <div className="text-xs bg-slate-100 text-slate-800 px-3 py-2 rounded-xl border border-slate-200">
                        <span className="font-900 text-slate-600 mr-1.5">User:</span>
                        <span className="whitespace-pre-wrap">{prevInbound.body.slice(0, 300)}</span>
                      </div>
                    )}

                    <div className="text-xs bg-emerald-50/70 text-emerald-950 px-3 py-2 rounded-xl border border-emerald-200">
                      <span className="font-900 text-emerald-800 mr-1.5">Chatbot:</span>
                      <span className="whitespace-pre-wrap">{msg.body.slice(0, 500)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
