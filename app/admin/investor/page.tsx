import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { InvestorDashboardClient } from "@/components/admin/InvestorDashboardClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Business & P&L Overview — Admin" };

export default async function AdminInvestorDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") {
    redirect("/admin/dashboard");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Owner Finance & Planning"
        title="Business & P&L Overview"
        description="Track coin sales (excl. commission), tutor supply, channel CAC, monthly lead unlocks, and operating burn to plan growth"
      />
      <InvestorDashboardClient />
    </div>
  );
}
