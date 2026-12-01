/**
 * GET /api/cron/whatsapp-followup — every 2 hours.
 * Sends a single gentle follow-up within the free 24-hour Meta window
 * to users who started chatting (WELCOME / onboarding) and haven't replied
 * for 2–22 hours. Never messages unsubscribed users or expired 24h windows.
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendAquaWhatsAppMessage } from "@/lib/aqua-whatsapp";
import { upsertWhatsAppChatMessage } from "@/lib/whatsapp-chat-log";

export const dynamic = "force-dynamic";

const ONBOARDING_FOLLOWUP_STEPS = [
  "WELCOME",
  "ASK_ROLE",
  "ASK_SUBJECTS",
  "ASK_CLASSES",
  "ASK_LOCATION",
  "ASK_NAME",
  "ASK_EMAIL",
  "ASK_PASSWORD",
  "T_CONVO",
  "P_CONVO",
];

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET ?? "";
  const isProd = process.env.NODE_ENV === "production";
  if ((isProd || cronSecret) && (!cronSecret || authHeader !== `Bearer ${cronSecret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = Date.now();
    const minIdleCutoff = new Date(now - 2 * 60 * 60 * 1000); // idle >= 2 hours
    const maxWindowCutoff = new Date(now - 22 * 60 * 60 * 1000); // still within 24h window

    const candidates = await prisma.whatsappSession.findMany({
      where: {
        unsubscribed: false,
        step: { in: ONBOARDING_FOLLOWUP_STEPS },
        lastMessageAt: {
          gte: maxWindowCutoff,
          lte: minIdleCutoff,
        },
      },
      orderBy: { lastMessageAt: "desc" },
      take: 100,
    });

    let sent = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const s of candidates) {
      if (sent >= 50) break;
      const data = (s.data as Record<string, any>) || {};
      if (data.lastFollowUpAt) {
        const lastFu = new Date(data.lastFollowUpAt).getTime();
        if (!Number.isNaN(lastFu) && now - lastFu < 24 * 60 * 60 * 1000) {
          skipped++;
          continue;
        }
      }

      const recentMsgs = await prisma.whatsappChatMessage.findMany({
        where: { phone: s.phone, createdAt: { gte: maxWindowCutoff } },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { direction: true, step: true, createdAt: true },
      });

      if (recentMsgs.length === 0) {
        skipped++;
        continue;
      }

      const latest = recentMsgs[0];
      const hasInboundInWindow = recentMsgs.some((m) => m.direction === "INBOUND");
      const alreadyFollowedUp = recentMsgs.some((m) => m.step === "BOT_FOLLOWUP");

      // Only follow up if user had an inbound message in window, bot spoke last, and we haven't followed up yet
      if (!hasInboundInWindow || latest.direction !== "OUTBOUND" || alreadyFollowedUp) {
        skipped++;
        continue;
      }

      const isRoleStep = s.step === "WELCOME" || s.step === "ASK_ROLE";
      const text = isRoleStep
        ? `Hi! 👋 Just checking in — are you looking to *join as a Tutor* (reply *1*) or *find a Tutor for your child* (reply *2*)?\n\nReply anytime and I'll help you right away! 🎓`
        : `Hi! 👋 Just following up so we can finish your ApnaTutorHub profile and start sending matching tuition leads.\n\nReply anytime to continue! 📚`;

      const res = await sendAquaWhatsAppMessage({
        to: s.phone,
        mode: "text",
        text,
        bypassDailyCap: true,
        bypassOutboundGate: false,
      });

      if (res.ok) {
        sent++;
        await Promise.all([
          upsertWhatsAppChatMessage({
            phone: s.phone,
            direction: "OUTBOUND",
            senderName: "Bot Follow-Up",
            body: text,
            step: "BOT_FOLLOWUP",
            messageId: res.providerMessageId || null,
            messageType: "text",
            status: res.rawStatus || "accepted",
            isRead: true,
          }),
          prisma.whatsappSession.update({
            where: { id: s.id },
            data: {
              data: { ...data, lastFollowUpAt: new Date(now).toISOString() },
            },
          }),
        ]);
      } else {
        skipped++;
        if (res.error) errors.push(`${s.phone}: ${res.error}`);
      }
    }

    return NextResponse.json({
      success: true,
      scanned: candidates.length,
      sent,
      skipped,
      errors: errors.slice(0, 10),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[cron/whatsapp-followup]", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
