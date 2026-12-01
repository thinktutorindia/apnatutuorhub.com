import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function JoinTutorRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ src?: string; ref?: string }>;
}) {
  const params = await searchParams;
  const rawSrc = (params.src || "TUTOR_INVITE").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "_");
  const qs = new URLSearchParams({
    role: "tutor",
    src: rawSrc || "TUTOR_INVITE",
  });
  if (params.ref?.trim()) {
    qs.set("ref", params.ref.trim());
  }
  redirect(`/register?${qs.toString()}`);
}
