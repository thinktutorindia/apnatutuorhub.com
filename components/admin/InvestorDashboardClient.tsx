"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  ReferenceLine,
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
  CheckCircle2,
  AlertTriangle,
  Activity,
  Target,
  Sliders,
} from "lucide-react";

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

function useAnimatedNumber(target: number, duration = 800) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(from + (target - from) * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

const MONTHLY_DATA = [
  {
    key: "aug",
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
    key: "sep",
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
    key: "oct",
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
    key: "nov",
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
    barClass: "bg-blue-600",
    cacNote: "3 Tele-Callers • ₹45k/mo base + 5% sales incentive",
  },
  {
    name: "Google AdWords",
    share: 24,
    color: "#10B981",
    barClass: "bg-emerald-500",
    cacNote: "₹20,000/mo spend • 82 leads (~₹244/lead)",
  },
  {
    name: "Meta Ads (FB / IG)",
    share: 17,
    color: "#8B5CF6",
    barClass: "bg-violet-500",
    cacNote: "Avg ₹120 / lead CPL",
  },
  {
    name: "Tutor Referral Codes",
    share: 9,
    color: "#F59E0B",
    barClass: "bg-amber-500",
    cacNote: "Organic referral loop (Zero paid CAC)",
  },
  {
    name: "Other Agencies",
    share: 8,
    color: "#EC4899",
    barClass: "bg-pink-500",
    cacNote: "Partner lead network",
  },
  {
    name: "Newspaper Ads",
    share: 8,
    color: "#06B6D4",
    barClass: "bg-cyan-500",
    cacNote: "₹20,000/mo fixed print spend",
  },
];

export function InvestorDashboardClient() {
  const [selectedPeriod, setSelectedPeriod] = useState<"all" | "aug" | "sep" | "oct" | "nov">("all");
  const [c1to5Leads, setC1to5Leads] = useState(140);
  const [c6to8Leads, setC6to8Leads] = useState(140);
  const [c9to12Leads, setC9to12Leads] = useState(170);

  const activeRows = useMemo(() => {
    if (selectedPeriod === "all") return MONTHLY_DATA;
    return MONTHLY_DATA.filter((m) => m.key === selectedPeriod);
  }, [selectedPeriod]);

  const periodSales = useMemo(
    () => activeRows.reduce((acc, m) => acc + m.coinSales, 0),
    [activeRows]
  );
  const periodLeads = useMemo(
    () => activeRows.reduce((acc, m) => acc + m.leadsUnlocked, 0),
    [activeRows]
  );
  const periodExpenses = useMemo(
    () => activeRows.reduce((acc, m) => acc + m.totalExpense, 0),
    [activeRows]
  );
  const periodPnL = periodSales - periodExpenses;
  const recoveryPct = periodExpenses > 0 ? Math.min(100, Math.round((periodSales / periodExpenses) * 100)) : 100;

  const animSales = useAnimatedNumber(periodSales);
  const animTutors = useAnimatedNumber(28450);
  const animLeads = useAnimatedNumber(periodLeads);
  const animCommission = useAnimatedNumber(62450);

  const expenseBreakdown = useMemo(() => {
    const sum = (fn: (m: (typeof MONTHLY_DATA)[number]) => number) =>
      activeRows.reduce((a, m) => a + fn(m), 0);
    const months = activeRows.length || 1;
    return [
      {
        category: "Tele-Caller Salaries (3 Staff)",
        rule: "₹15,000 × 3 = ₹45,000 / month",
        total: sum((m) => m.teleSalary),
        monthlyAvg: Math.round(sum((m) => m.teleSalary) / months),
        icon: PhoneCall,
        color: "text-blue-600 bg-blue-50 border-blue-200",
      },
      {
        category: "Tele-Caller Sales Incentive (5%)",
        rule: "5% of monthly coin sales",
        total: sum((m) => m.teleIncentive),
        monthlyAvg: Math.round(sum((m) => m.teleIncentive) / months),
        icon: Award,
        color: "text-indigo-600 bg-indigo-50 border-indigo-200",
      },
      {
        category: "Google AdWords Spend",
        rule: "₹20,000 / mo • 82 leads/mo (~₹244/lead)",
        total: sum((m) => m.googleAds),
        monthlyAvg: Math.round(sum((m) => m.googleAds) / months),
        icon: Megaphone,
        color: "text-emerald-600 bg-emerald-50 border-emerald-200",
      },
      {
        category: "Newspaper Ads",
        rule: "₹20,000 / month print campaigns",
        total: sum((m) => m.newspaperAds),
        monthlyAvg: Math.round(sum((m) => m.newspaperAds) / months),
        icon: Newspaper,
        color: "text-cyan-700 bg-cyan-50 border-cyan-200",
      },
      {
        category: "Meta Ads (FB & Instagram)",
        rule: "Avg ₹120 / lead CPL",
        total: sum((m) => m.metaAds),
        monthlyAvg: Math.round(sum((m) => m.metaAds) / months),
        icon: Sparkles,
        color: "text-purple-600 bg-purple-50 border-purple-200",
      },
      {
        category: "WhatsApp Business API",
        rule: "Aqua/Meta messaging & template blasts",
        total: sum((m) => m.whatsappApi),
        monthlyAvg: Math.round(sum((m) => m.whatsappApi) / months),
        icon: MessageSquare,
        color: "text-green-600 bg-green-50 border-green-200",
      },
      {
        category: "Email API Infrastructure",
        rule: "Transactional & notification emails",
        total: sum((m) => m.emailApi),
        monthlyAvg: Math.round(sum((m) => m.emailApi) / months),
        icon: Mail,
        color: "text-amber-600 bg-amber-50 border-amber-200",
      },
    ];
  }, [activeRows]);

  const calcStats = useMemo(() => {
    const rev1to5 = c1to5Leads * 150;
    const rev6to8 = c6to8Leads * 250;
    const rev9to12 = c9to12Leads * 450;
    const totalCount = c1to5Leads + c6to8Leads + c9to12Leads;
    const tieredRevenue = rev1to5 + rev6to8 + rev9to12;
    const avgBlendedRevenue = totalCount * 350;
    const blendedPerLead = totalCount > 0 ? Math.round(tieredRevenue / totalCount) : 350;
    const fixedMonthlyBurn = 45000 + 20000 + 20000 + 15000 + 8500 + 3500 + Math.round(tieredRevenue * 0.05);
    const projectedNet = tieredRevenue - fixedMonthlyBurn;
    return {
      rev1to5,
      rev6to8,
      rev9to12,
      totalCount,
      tieredRevenue,
      avgBlendedRevenue,
      blendedPerLead,
      fixedMonthlyBurn,
      projectedNet,
    };
  }, [c1to5Leads, c6to8Leads, c9to12Leads]);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-500">
      {/* ── OWNER COMMAND BANNER + MONTH FILTER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1D33] via-[#132F52] to-[#0E3A40] p-6 sm:p-7 text-white shadow-xl">
        <div className="absolute -right-14 -top-14 h-60 w-60 rounded-full bg-emerald-400/15 blur-3xl animate-pulse pointer-events-none" />
        <div className="absolute left-1/3 -bottom-20 h-56 w-56 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              Internal Finance &amp; Planning • Aug – Nov 2026
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Revenue, Lead Economics &amp; Burn Control
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl font-medium">
              Full visibility into coin sales (<strong className="text-white">without commission</strong>),
              tutor supply, channel acquisition cost, and monthly P&amp;L to plan next-quarter scaling.
            </p>
          </div>

          {/* Interactive Month Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white/10 backdrop-blur-md border border-white/15 p-1.5 rounded-2xl">
            {[
              { id: "all", label: "All 4 Months" },
              { id: "aug", label: "Aug" },
              { id: "sep", label: "Sep" },
              { id: "oct", label: "Oct" },
              { id: "nov", label: "Nov" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedPeriod(tab.id as typeof selectedPeriod)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all duration-200 cursor-pointer ${
                  selectedPeriod === tab.id
                    ? "bg-emerald-400 text-[#0B1D33] shadow-md scale-[1.03]"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Breakeven / Cost Recovery Progress Bar */}
        <div className="relative mt-6 pt-5 border-t border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold mb-2">
            <span className="flex items-center gap-1.5 text-slate-200">
              <Target size={14} className="text-emerald-300" />
              Operating Cost Recovery Ratio ({selectedPeriod === "all" ? "Aug – Nov" : activeRows[0]?.month})
            </span>
            <span className={periodPnL >= 0 ? "text-emerald-300 font-black" : "text-amber-300 font-black"}>
              {INR(periodSales)} earned vs {INR(periodExpenses)} spent ({recoveryPct}% recovered)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                periodPnL >= 0
                  ? "bg-gradient-to-r from-emerald-400 to-teal-300"
                  : "bg-gradient-to-r from-amber-400 via-emerald-400 to-emerald-500"
              }`}
              style={{ width: `${recoveryPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── HERO KPI CARDS (5 COLUMNS WITH HOVER LIFT & ANIMATED COUNTERS) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {/* KPI 1: Coin Sales (Without Commission) */}
        <div className="group rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Coin Sales
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Coins size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-[#0F2540]">{INR(animSales)}</div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
            <CheckCircle2 size={13} />
            <span>Without Commission</span>
          </div>
        </div>

        {/* KPI 2: Teacher Database */}
        <div className="group rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Teacher Database
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-[#0F2540]">
            {animTutors.toLocaleString("en-IN")}+
          </div>
          <div className="mt-1.5 text-[11px] font-bold text-blue-700">
            Active &amp; Registered Tutors
          </div>
        </div>

        {/* KPI 3: Leads Unlocked */}
        <div className="group rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Leads Unlocked
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Layers size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-[#0F2540]">
            {animLeads.toLocaleString("en-IN")}
          </div>
          <div className="mt-1.5 text-[11px] font-bold text-purple-700">
            @ ₹350 blended avg / unlock
          </div>
        </div>

        {/* KPI 4: October Commission Income (Separate) */}
        <div className="group rounded-2xl bg-gradient-to-br from-amber-50/60 to-white border border-amber-200 p-5 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
              Oct Commission
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center group-hover:scale-110 transition-transform">
              <IndianRupee size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-amber-950">{INR(animCommission)}</div>
          <div className="mt-1.5 text-[11px] font-bold text-amber-700">
            Tracked separately (Oct)
          </div>
        </div>

        {/* KPI 5: Net P&L */}
        <div
          className={`group rounded-2xl p-5 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 border bg-gradient-to-br ${
            periodPnL >= 0
              ? "from-emerald-50/70 to-white border-emerald-200"
              : "from-rose-50/60 to-white border-rose-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-[11px] font-extrabold uppercase tracking-wider ${
                periodPnL >= 0 ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              Net P&amp;L
            </span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${
                periodPnL >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-600"
              }`}
            >
              {periodPnL >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
            </div>
          </div>
          <div
            className={`mt-3 text-2xl font-black ${
              periodPnL >= 0 ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {periodPnL >= 0 ? `+${INR(periodPnL)}` : INR(periodPnL)}
          </div>
          <div
            className={`mt-1.5 flex items-center gap-1 text-[11px] font-bold ${
              periodPnL >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {periodPnL >= 0 ? <Activity size={12} /> : <AlertTriangle size={12} />}
            <span>
              {periodPnL >= 0
                ? "Net Operating Surplus"
                : `Slight burn (${INR(periodExpenses)} total spend)`}
            </span>
          </div>
        </div>
      </div>

      {/* ── CHARTS ROW: COIN SALES VS EXPENSES & LEAD SOURCE ATTRIBUTION ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 cols: Revenue vs Expense Trajectory */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-black text-[#0F2540]">
                Monthly Coin Sales vs. Operating Expenses
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Coin sales (excl. commission) crossed breakeven in October &amp; November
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
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.26} />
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
                  activeDot={{ r: 6 }}
                />
                <Area
                  type="monotone"
                  dataKey="totalExpense"
                  name="Total Operating Expense"
                  stroke="#F43F5E"
                  strokeWidth={2.5}
                  fill="url(#expGrad)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 5 cols: Lead Source Attribution with Animated Share Bars */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
          <div>
            <h2 className="text-base font-black text-[#0F2540]">Lead Source Mix &amp; Channel CAC</h2>
            <p className="text-xs text-slate-500 font-medium">
              Where leads come from so we can allocate ad budget smartly
            </p>
          </div>

          <div className="h-48 w-full my-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={LEAD_SOURCES}
                  dataKey="share"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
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

          <div className="space-y-2.5">
            {LEAD_SOURCES.map((src) => (
              <div key={src.name} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: src.color }}
                    />
                    <span className="font-bold text-slate-800 truncate">{src.name}</span>
                  </div>
                  <span className="font-black text-[#0F2540] shrink-0">{src.share}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${src.barClass}`}
                    style={{ width: `${src.share}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 font-medium pl-4">{src.cacNote}</div>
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
              Monthly Leads Unlocked &amp; P&amp;L Ledger
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Unlock volume calculated at <strong className="text-slate-700">₹350 avg / lead</strong> •
              Coin sales exclude commission; October commission shown separately
            </p>
          </div>
          <span className="px-3 py-1 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-xs font-extrabold">
            {periodLeads.toLocaleString("en-IN")} leads unlocked
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 rounded-tl-xl">Month</th>
                <th className="py-3 px-4 text-right">Leads Unlocked (@ ₹350)</th>
                <th className="py-3 px-4 text-right">Coin Sales (No Comm.)</th>
                <th className="py-3 px-4 text-right">Operating Expense</th>
                <th className="py-3 px-4 text-right">Net P&amp;L</th>
                <th className="py-3 px-4 rounded-tr-xl">Operational Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
              {activeRows.map((row) => (
                <tr key={row.month} className="hover:bg-slate-50/80 transition-colors">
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
                    ) : row.netPnL >= 0 ? (
                      <span className="text-emerald-700 font-bold">Operating profit month</span>
                    ) : (
                      <span>Initial marketing &amp; team ramp</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-black text-[#0F2540]">
                <td className="py-3.5 px-4 rounded-bl-xl">
                  {selectedPeriod === "all" ? "4-Month Total" : `${activeRows[0]?.month} Total`}
                </td>
                <td className="py-3.5 px-4 text-right text-purple-700">
                  {periodLeads.toLocaleString("en-IN")} leads
                </td>
                <td className="py-3.5 px-4 text-right text-emerald-700">{INR(periodSales)}</td>
                <td className="py-3.5 px-4 text-right text-rose-700">{INR(periodExpenses)}</td>
                <td
                  className={`py-3.5 px-4 text-right rounded-br-xl ${
                    periodPnL >= 0 ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {periodPnL >= 0 ? `+${INR(periodPnL)}` : `${INR(periodPnL)} (Net Loss)`}
                </td>
                <td className="py-3.5 px-4 text-[11px] font-bold text-slate-500">
                  Excludes ₹62,450 Oct commission
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ── EXPENSE LEDGER + INTERACTIVE PLANNER CALCULATOR ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 6 cols: Expense Breakdown */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-[#0F2540]">
                Operating Expense Ledger
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Team salaries, 5% tele-caller incentive, ads &amp; API costs
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black">
              {INR(periodExpenses)}
            </span>
          </div>

          <div className="space-y-2.5">
            {expenseBreakdown.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.category}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-200 transition-all"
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
                    <div className="text-xs font-black text-slate-900">{INR(item.total)}</div>
                    <div className="text-[10px] font-semibold text-slate-400">
                      {INR(item.monthlyAvg)}/mo
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 6 cols: Interactive Monthly Plan & Pricing Simulator */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <Sliders size={18} />
              </div>
              <div>
                <h2 className="text-base font-black text-[#0F2540]">
                  Monthly Target &amp; Lead Pricing Planner
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Adjust class-wise lead targets to simulate monthly revenue &amp; profit
                </p>
              </div>
            </div>
            <Calculator size={18} className="text-slate-400" />
          </div>

          {/* Pricing Tier Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3 text-center">
              <div className="text-[10px] font-extrabold uppercase text-sky-800">Class 1 – 5</div>
              <div className="text-lg font-black text-sky-950 mt-0.5">₹150</div>
              <div className="text-[10px] font-semibold text-sky-700">per lead</div>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3 text-center">
              <div className="text-[10px] font-extrabold uppercase text-indigo-800">Class 6 – 8</div>
              <div className="text-lg font-black text-indigo-950 mt-0.5">₹250</div>
              <div className="text-[10px] font-semibold text-indigo-700">per lead</div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 text-center">
              <div className="text-[10px] font-extrabold uppercase text-emerald-800">Class 9 – 12</div>
              <div className="text-lg font-black text-emerald-950 mt-0.5">₹450</div>
              <div className="text-[10px] font-semibold text-emerald-700">per lead</div>
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3.5 pt-1">
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Class 1–5 Unlocks (₹150)</span>
                <span className="font-black text-sky-700">
                  {c1to5Leads} leads = {INR(calcStats.rev1to5)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={600}
                step={10}
                value={c1to5Leads}
                onChange={(e) => setC1to5Leads(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Class 6–8 Unlocks (₹250)</span>
                <span className="font-black text-indigo-700">
                  {c6to8Leads} leads = {INR(calcStats.rev6to8)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={600}
                step={10}
                value={c6to8Leads}
                onChange={(e) => setC6to8Leads(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Class 9–12 Unlocks (₹450)</span>
                <span className="font-black text-emerald-700">
                  {c9to12Leads} leads = {INR(calcStats.rev9to12)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={600}
                step={10}
                value={c9to12Leads}
                onChange={(e) => setC9to12Leads(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Planner Output */}
          <div className="rounded-2xl bg-[#0F2540] text-white p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Projected Sales
              </div>
              <div className="text-lg font-black text-emerald-300 mt-0.5">
                {INR(calcStats.tieredRevenue)}
              </div>
              <div className="text-[10px] text-slate-300 font-semibold">
                {calcStats.totalCount} leads (₹{calcStats.blendedPerLead}/lead)
              </div>
            </div>
            <div className="sm:border-l border-white/15 sm:pl-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                @ ₹350 Benchmark
              </div>
              <div className="text-lg font-black text-white mt-0.5">
                {INR(calcStats.avgBlendedRevenue)}
              </div>
              <div className="text-[10px] text-slate-300 font-semibold">
                {INR(calcStats.avgBlendedRevenue * 12)} / yr run-rate
              </div>
            </div>
            <div className="sm:border-l border-white/15 sm:pl-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Est. Monthly Net
              </div>
              <div
                className={`text-lg font-black mt-0.5 ${
                  calcStats.projectedNet >= 0 ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {calcStats.projectedNet >= 0
                  ? `+${INR(calcStats.projectedNet)}`
                  : INR(calcStats.projectedNet)}
              </div>
              <div className="text-[10px] text-slate-300 font-semibold">
                vs ~{INR(calcStats.fixedMonthlyBurn)} burn
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── MONTHLY NET P&L & LEADS UNLOCKED BAR CHART ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-black text-[#0F2540]">Monthly Leads Unlocked Volume</h2>
            <p className="text-xs text-slate-500 font-medium">
              Derived @ ₹350 avg per unlock across Aug – Nov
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
                  barSize={44}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-black text-[#0F2540]">Monthly Net Profit / Loss</h2>
            <p className="text-xs text-slate-500 font-medium">
              Moved from -₹65.5k in Aug to +₹61.1k in Oct &amp; +₹21.3k in Nov
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_DATA} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fontWeight: 700, fill: "#475569" }} />
                <YAxis
                  tick={{ fontSize: 11, fontWeight: 600, fill: "#64748B" }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1.5} />
                <Tooltip
                  formatter={(value: any) => [INR(Number(value)), "Net P&L"]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                    fontWeight: 700,
                  }}
                />
                <Bar dataKey="netPnL" name="Net P&L" radius={[8, 8, 8, 8]} barSize={44}>
                  {MONTHLY_DATA.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.netPnL >= 0 ? "#10B981" : "#F43F5E"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
