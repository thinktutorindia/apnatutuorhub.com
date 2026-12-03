import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { InvestorDashboardClient } from "@/components/admin/InvestorDashboardClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Investor Dashboard — Admin" };

export default async function AdminInvestorDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") {
    redirect("/admin/dashboard");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Executive Deck"
        title="Investor & Executive Dashboard"
        description="Coin-based revenue (without commission), 28,000+ tutor database, acquisition channels, unit economics & P&L"
      />
      <InvestorDashboardClient />
    </div>
  );
}
