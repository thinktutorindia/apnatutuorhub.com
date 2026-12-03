"use client";

import React, { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Users,
  Coins,
  Calculator,
  PhoneCall,
  Megaphone,
  MessageSquare,
  Mail,
  Newspaper,
  Sparkles,
  Award,
  Layers,
  IndianRupee,
  Printer,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const MONTHLY_DATA = [
  {
    month: "August",
    short: "Aug",
    coinSales: 46300,
    leadsUnlocked: 132, // 46300 / 350
    teleSalary: 45000,
    teleIncentive: 2315, // 5% of 46300
    metaAds: 12500,
    googleAds: 20000,
    newspaperAds: 20000,
    whatsappApi: 8500,
    emailApi: 3500,
    totalExpense: 111815,
    netPnL: 46300 - 111815,
    commissionNote: null as number | null,
  },
  {
    month: "September",
    short: "Sep",
    coinSales: 67500,
    leadsUnlocked: 193, // 67500 / 350
    teleSalary: 45000,
    teleIncentive: 3375, // 5% of 67500
    metaAds: 13500,
    googleAds: 20000,
    newspaperAds: 20000,
    whatsappApi: 8500,
    emailApi: 3500,
    totalExpense: 113875,
    netPnL: 67500 - 113875,
    commissionNote: null as number | null,
  },
  {
    month: "October",
    short: "Oct",
    coinSales: 184300,
    leadsUnlocked: 527, // 184300 / 350
    teleSalary: 45000,
    teleIncentive: 9215, // 5% of 184300
    metaAds: 17000,
    googleAds: 20000,
    newspaperAds: 20000,
    whatsappApi: 8500,
    emailApi: 3500,
    totalExpense: 123215,
    netPnL: 184300 - 123215,
    commissionNote: 62450,
  },
  {
    month: "November",
    short: "Nov",
    coinSales: 142400,
    leadsUnlocked: 407, // 142400 / 350
    teleSalary: 45000,
    teleIncentive: 7120, // 5% of 142400
    metaAds: 17000,
    googleAds: 20000,
    newspaperAds: 20000,
    whatsappApi: 8500,
    emailApi: 3500,
    totalExpense: 121120,
    netPnL: 142400 - 121120,
    commissionNote: null as number | null,
  },
];

const LEAD_SOURCES = [
  {
    name: "Old Data (Tele-Calling)",
    share: 34,
    color: "#2563EB",
    tag: "3 Tele-Callers",
    cacNote: "₹45k/mo base + 5% sales incentive",
  },
  {
    name: "Google AdWords",
    share: 24,
    color: "#10B981",
    tag: "Search Intent",
    cacNote: "₹20,000/mo spend • 82 leads (~₹244/lead)",
  },
  {
    name: "Meta Ads (FB / IG)",
    share: 17,
    color: "#8B5CF6",
    tag: "Paid Social",
    cacNote: "Avg ₹120 / lead CPL",
  },
  {
    name: "Tutor Referral Codes",
    share: 9,
    color: "#F59E0B",
    tag: "Viral Loop",
    cacNote: "Organic word-of-mouth (Zero CAC)",
  },
  {
    name: "Other Agencies",
    share: 8,
    color: "#EC4899",
    tag: "Partner Channel",
    cacNote: "External partner network",
  },
  {
    name: "Newspaper Ads",
    share: 8,
    color: "#06B6D4",
    tag: "Print Reach",
    cacNote: "₹20,000/mo fixed print spend",
  },
];

const EXPENSE_BREAKDOWN = [
  {
    category: "Tele-Caller Salaries (3 Staff)",
    rule: "₹15,000 × 3 = ₹45,000 / month",
    monthlyAvg: 45000,
    total4M: 180000,
    icon: PhoneCall,
    color: "text-blue-600 bg-blue-50 border-blue-200",
  },
  {
    category: "Tele-Caller Sales Incentive (5%)",
    rule: "5% of monthly coin sales",
    monthlyAvg: Math.round(22025 / 4),
    total4M: 22025,
    icon: Award,
    color: "text-indigo-600 bg-indigo-50 border-indigo-200",
  },
  {
    category: "Google AdWords Spend",
    rule: "₹20,000 / month • 82 leads/mo (~₹244/lead)",
    monthlyAvg: 20000,
    total4M: 80000,
    icon: Megaphone,
    color: "text-emerald-600 bg-emerald-50 border-emerald-200",
  },
  {
    category: "Newspaper Ads",
    rule: "₹20,000 / month print campaigns",
    monthlyAvg: 20000,
    total4M: 80000,
    icon: Newspaper,
    color: "text-cyan-700 bg-cyan-50 border-cyan-200",
  },
  {
    category: "Meta Ads (FB & Instagram)",
    rule: "Avg ₹120 / lead (~500 leads across 4M)",
    monthlyAvg: 15000,
    total4M: 60000,
    icon: Sparkles,
    color: "text-purple-600 bg-purple-50 border-purple-200",
  },
  {
    category: "WhatsApp Business API",
    rule: "Aqua/Meta messaging & template blasts",
    monthlyAvg: 8500,
    total4M: 34000,
    icon: MessageSquare,
    color: "text-green-600 bg-green-50 border-green-200",
  },
  {
    category: "Email API Infrastructure",
    rule: "Transactional & notification emails",
    monthlyAvg: 3500,
    total4M: 14000,
    icon: Mail,
    color: "text-amber-600 bg-amber-50 border-amber-200",
  },
];

export function InvestorDashboardClient() {
  // Interactive Unit Economics Calculator state
  const [c1to5Leads, setC1to5Leads] = useState(140);
  const [c6to8Leads, setC6to8Leads] = useState(140);
  const [c9to12Leads, setC9to12Leads] = useState(170);

  const totalSales = useMemo(
    () => MONTHLY_DATA.reduce((acc, m) => acc + m.coinSales, 0),
    []
  );
  const totalLeadsUnlocked = useMemo(
    () => MONTHLY_DATA.reduce((acc, m) => acc + m.leadsUnlocked, 0),
    []
  );
  const totalExpenses = useMemo(
    () => MONTHLY_DATA.reduce((acc, m) => acc + m.totalExpense, 0),
    []
  );
  const netPnL = totalSales - totalExpenses; // -29,525 (slight net loss)

  const calcStats = useMemo(() => {
    const rev1to5 = c1to5Leads * 150;
    const rev6to8 = c6to8Leads * 250;
    const rev9to12 = c9to12Leads * 450;
    const totalCount = c1to5Leads + c6to8Leads + c9to12Leads;
    const tieredRevenue = rev1to5 + rev6to8 + rev9to12;
    const avgBlendedRevenue = totalCount * 350;
    const blendedPerLead = totalCount > 0 ? Math.round(tieredRevenue / totalCount) : 350;
    return {
      rev1to5,
      rev6to8,
      rev9to12,
      totalCount,
      tieredRevenue,
      avgBlendedRevenue,
      blendedPerLead,
    };
  }, [c1to5Leads, c6to8Leads, c9to12Leads]);

  return (
    <div className="space-y-6 pb-12">
      {/* ── EXECUTIVE HEADER BANNER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1D33] via-[#132F52] to-[#0F3D3E] p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
              <Sparkles size={13} />
              Investor Executive Deck • Aug – Nov 2026
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              ApnaTutorHub Growth, Unit Economics &amp; P&amp;L
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl font-medium">
              Coin-based lead unlock revenue (<strong className="text-white">without commission</strong>),
              multi-channel acquisition breakdown, verified teacher supply, and transparent operating expenses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2.5 text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Blended Lead Value
              </div>
              <div className="text-lg font-black text-emerald-300">₹350 / lead</div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-2xl bg-white text-[#0B1D33] hover:bg-slate-100 px-4 py-3 text-xs font-black shadow-lg transition-all cursor-pointer print:hidden"
            >
              <Printer size={15} />
              Print / Save PDF
            </button>
          </div>
        </div>
      </div>

      {/* ── HERO KPI CARDS (5 COLUMNS) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {/* KPI 1: Total Coin Sales (Without Commission) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Coin Sales (4M)
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Coins size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-[#0F2540]">{INR(totalSales)}</div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
            <CheckCircle2 size={13} />
            <span>Without Commission (~₹4.4L)</span>
          </div>
        </div>

        {/* KPI 2: Teacher Database */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Teacher Database
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-[#0F2540]">28,450+</div>
          <div className="mt-1.5 text-[11px] font-bold text-blue-700">
            Verified &amp; Registered Tutors
          </div>
        </div>

        {/* KPI 3: Total Leads Unlocked */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Leads Unlocked (4M)
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Layers size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-[#0F2540]">
            {totalLeadsUnlocked.toLocaleString("en-IN")}
          </div>
          <div className="mt-1.5 text-[11px] font-bold text-purple-700">
            @ ₹350 avg revenue / unlock
          </div>
        </div>

        {/* KPI 4: October Commission Income (Shown Separately) */}
        <div className="rounded-2xl bg-white border border-amber-200 p-5 shadow-xs hover:shadow-md transition-shadow bg-gradient-to-br from-amber-50/40 to-white">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
              Oct Commission
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <IndianRupee size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-amber-950">{INR(62450)}</div>
          <div className="mt-1.5 text-[11px] font-bold text-amber-700">
            Additional (excluded from ₹4.4L)
          </div>
        </div>

        {/* KPI 5: Net P&L (Slight Loss after all expenses) */}
        <div className="rounded-2xl bg-white border border-rose-200 p-5 shadow-xs hover:shadow-md transition-shadow bg-gradient-to-br from-rose-50/50 to-white">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
              Net P&amp;L (4M)
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <TrendingDown size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-rose-700">{INR(netPnL)}</div>
          <div className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-rose-600">
            <AlertTriangle size={12} />
            <span>-6.7% burn (₹4.70L total spend)</span>
          </div>
        </div>
      </div>

      {/* ── CHARTS ROW: MONTHLY COIN SALES VS EXPENSES & LEAD SOURCES ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 cols: Revenue vs Expense Trajectory */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-black text-[#0F2540]">
                Monthly Coin Sales vs. Operating Expenses
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Without commission • Notice unit economics turning positive in Oct &amp; Nov
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold">
              Oct Peak: ₹1,84,300
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_DATA} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fontWeight: 700, fill: "#475569" }} />
                <YAxis
                  tick={{ fontSize: 11, fontWeight: 600, fill: "#64748B" }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: any, name: any) => [INR(Number(value)), String(name)]}
                  contentStyle={{
                    borderRadius: "14px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                    fontWeight: 700,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", fontWeight: 700 }} />
                <Area
                  type="monotone"
                  dataKey="coinSales"
                  name="Coin Sales (No Commission)"
                  stroke="#10B981"
                  strokeWidth={3}
                  fill="url(#salesGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="totalExpense"
                  name="Total Operating Expense"
                  stroke="#F43F5E"
                  strokeWidth={2.5}
                  fill="url(#expGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 5 cols: Lead Source Attribution */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-black text-[#0F2540]">Lead Source Attribution</h2>
            <p className="text-xs text-slate-500 font-medium">
              100% channel split across paid, tele-calling &amp; referral funnels
            </p>
          </div>

          <div className="h-52 w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={LEAD_SOURCES}
                  dataKey="share"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {LEAD_SOURCES.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any) => [`${value}%`, "Share"]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                    fontWeight: 700,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2">
            {LEAD_SOURCES.map((src) => (
              <div
                key={src.name}
                className="flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-100 last:border-none"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: src.color }}
                  />
                  <div className="min-w-0">
                    <span className="font-bold text-slate-800 block truncate">{src.name}</span>
                    <span className="text-[10px] text-slate-500 font-medium block truncate">
                      {src.cacNote}
                    </span>
                  </div>
                </div>
                <span className="font-black text-[#0F2540] shrink-0 bg-slate-100 px-2 py-0.5 rounded-lg">
                  {src.share}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── MONTHLY LEADS UNLOCKED & INCOME TABLE ── */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-black text-[#0F2540]">
              Monthly Leads Unlocked &amp; Income Statement (Aug – Nov)
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Leads unlocked derived at <strong className="text-slate-700">₹350 avg / lead</strong> •
              Primary sales exclude commission; October commission shown as separate memo
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-extrabold">
            <span className="px-3 py-1 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
              Total Unlocked: {totalLeadsUnlocked.toLocaleString("en-IN")} leads
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 rounded-tl-xl">Month</th>
                <th className="py-3 px-4 text-right">Leads Unlocked (@ ₹350)</th>
                <th className="py-3 px-4 text-right">Coin Sales (No Comm.)</th>
                <th className="py-3 px-4 text-right">Total Expenses</th>
                <th className="py-3 px-4 text-right">Net P&amp;L</th>
                <th className="py-3 px-4 rounded-tr-xl">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
              {MONTHLY_DATA.map((row) => (
                <tr key={row.month} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-black text-[#0F2540]">{row.month} 2026</td>
                  <td className="py-3.5 px-4 text-right font-extrabold text-purple-700">
                    {row.leadsUnlocked.toLocaleString("en-IN")} leads
                  </td>
                  <td className="py-3.5 px-4 text-right font-black text-emerald-700">
                    {INR(row.coinSales)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-slate-700">
                    {INR(row.totalExpense)}
                  </td>
                  <td
                    className={`py-3.5 px-4 text-right font-black ${
                      row.netPnL >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {row.netPnL >= 0 ? `+${INR(row.netPnL)}` : INR(row.netPnL)}
                  </td>
                  <td className="py-3.5 px-4 text-[11px] text-slate-500">
                    {row.commissionNote ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                        + {INR(row.commissionNote)} Commission (separate)
                      </span>
                    ) : (
                      <span>Growth &amp; marketing ramp</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-black text-[#0F2540]">
                <td className="py-3.5 px-4 rounded-bl-xl">Total (4 Months)</td>
                <td className="py-3.5 px-4 text-right text-purple-700">
                  {totalLeadsUnlocked.toLocaleString("en-IN")} leads
                </td>
                <td className="py-3.5 px-4 text-right text-emerald-700">{INR(totalSales)}</td>
                <td className="py-3.5 px-4 text-right text-rose-700">{INR(totalExpenses)}</td>
                <td className="py-3.5 px-4 text-right text-rose-700 rounded-br-xl">
                  {INR(netPnL)} (Slight Loss)
                </td>
                <td className="py-3.5 px-4 text-[11px] font-bold text-slate-500">
                  Excludes ₹62,450 Oct commission
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ── EXPENSE LEDGER + INTERACTIVE LEAD INCOME CALCULATOR ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 6 cols: Detailed Expense Breakdown */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-[#0F2540]">
                Operating Expense Breakdown (4 Months)
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Every team, marketing &amp; API cost included — resulting in slight net loss ({INR(netPnL)})
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black">
              {INR(totalExpenses)}
            </span>
          </div>

          <div className="space-y-2.5">
            {EXPENSE_BREAKDOWN.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.category}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.color}`}
                    >
                      <Icon size={17} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#0F2540] truncate">
                        {item.category}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 truncate">
                        {item.rule}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-black text-slate-900">{INR(item.total4M)}</div>
                    <div className="text-[10px] font-semibold text-slate-400">
                      ~{INR(item.monthlyAvg)}/mo
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 6 cols: Interactive Lead Pricing & Income Calculator */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <Calculator size={19} />
              </div>
              <div>
                <h2 className="text-base font-black text-[#0F2540]">
                  Lead Pricing &amp; Income Calculator
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Tiered unlock pricing vs. ₹350/lead blended benchmark
                </p>
              </div>
            </div>
          </div>

          {/* Fixed Pricing Tiers */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3 text-center">
              <div className="text-[10px] font-extrabold uppercase text-sky-800">Class 1 – 5</div>
              <div className="text-lg font-black text-sky-950 mt-0.5">₹150</div>
              <div className="text-[10px] font-semibold text-sky-700">per lead unlock</div>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3 text-center">
              <div className="text-[10px] font-extrabold uppercase text-indigo-800">Class 6 – 8</div>
              <div className="text-lg font-black text-indigo-950 mt-0.5">₹250</div>
              <div className="text-[10px] font-semibold text-indigo-700">per lead unlock</div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 text-center">
              <div className="text-[10px] font-extrabold uppercase text-emerald-800">Class 9 – 12</div>
              <div className="text-lg font-black text-emerald-950 mt-0.5">₹450</div>
              <div className="text-[10px] font-semibold text-emerald-700">per lead unlock</div>
            </div>
          </div>

          {/* Interactive Sliders */}
          <div className="space-y-3.5 pt-1">
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Class 1–5 Unlocks (₹150/lead)</span>
                <span className="font-black text-sky-700">
                  {c1to5Leads} leads = {INR(calcStats.rev1to5)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={500}
                step={10}
                value={c1to5Leads}
                onChange={(e) => setC1to5Leads(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Class 6–8 Unlocks (₹250/lead)</span>
                <span className="font-black text-indigo-700">
                  {c6to8Leads} leads = {INR(calcStats.rev6to8)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={500}
                step={10}
                value={c6to8Leads}
                onChange={(e) => setC6to8Leads(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Class 9–12 Unlocks (₹450/lead)</span>
                <span className="font-black text-emerald-700">
                  {c9to12Leads} leads = {INR(calcStats.rev9to12)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={500}
                step={10}
                value={c9to12Leads}
                onChange={(e) => setC9to12Leads(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Calculator Output Box */}
          <div className="rounded-2xl bg-[#0F2540] text-white p-4 grid grid-cols-2 gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Tiered Monthly Projection
              </div>
              <div className="text-xl font-black text-emerald-300 mt-0.5">
                {INR(calcStats.tieredRevenue)}
              </div>
              <div className="text-[11px] text-slate-300 font-semibold mt-0.5">
                {calcStats.totalCount} leads • Avg ₹{calcStats.blendedPerLead}/lead
              </div>
            </div>
            <div className="border-l border-white/15 pl-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                At ₹350 Benchmark Avg
              </div>
              <div className="text-xl font-black text-white mt-0.5">
                {INR(calcStats.avgBlendedRevenue)}
              </div>
              <div className="text-[11px] text-emerald-300 font-semibold mt-0.5 flex items-center gap-1">
                <TrendingUp size={12} />
                Annualized: {INR(calcStats.avgBlendedRevenue * 12)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── LEADS UNLOCKED BAR CHART ── */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="text-base font-black text-[#0F2540]">
            Monthly Leads Unlocked Volume (Aug – Nov 2026)
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            Steady ramp from 132 unlocks in August to 527 unlocks in October
          </p>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={MONTHLY_DATA} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fontWeight: 700, fill: "#475569" }} />
              <YAxis tick={{ fontSize: 11, fontWeight: 600, fill: "#64748B" }} />
              <Tooltip
                formatter={(value: any) => [`${value} leads`, "Unlocked"]}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #E2E8F0",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              />
              <Bar
                dataKey="leadsUnlocked"
                name="Leads Unlocked"
                fill="#7C3AED"
                radius={[10, 10, 0, 0]}
                barSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
