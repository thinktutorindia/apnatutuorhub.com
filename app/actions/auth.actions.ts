"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signIn } from "@/auth";
import { AuthError } from "next-auth";
import { registerSchema, loginSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/security-audit";
import { sendEmailOtp, verifyEmailOtp } from "@/lib/email-otp";
import { canonicalIndiaPhone, buildIndiaUserLookupOr } from "@/lib/india-phone";

// ────────────────────────────────────────────────
// Types
// ────────────────────────────────────────────────

export type RegisterFormState = {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  role?: string;
  redirectTo?: string;
};

export type LoginFormState = {
  success: boolean;
  error?: string;
  redirectTo?: string;
};

// ────────────────────────────────────────────────
// Register Action
// ────────────────────────────────────────────────

export async function registerAction(
  _prevState: RegisterFormState,
  formData: FormData
): Promise<RegisterFormState> {
  const rawPhone = String(formData.get("phone") || "").replace(/\D/g, "");

  const raw = {
    name: formData.get("name"),
    email: formData.get("email"),
    phone: rawPhone,
    password: formData.get("password"),
    role: formData.get("role"),
    referralCode: formData.get("referralCode") || undefined,
  };

  const parsed = registerSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { name, email, phone, password, role, referralCode } = parsed.data;
  const rawSignupSrc = formData.get("signupSource")?.toString().trim() || "";
  const safeSignupSource =
    rawSignupSrc.startsWith("LINK:") && /^LINK:[A-Z0-9_-]{1,40}$/.test(rawSignupSrc)
      ? rawSignupSrc
      : "WEBSITE";

  const { allowed } = await checkRateLimit(`register:${email}`, 5);
  if (!allowed) {
    return {
      success: false,
      error: "Too many registration attempts. Please wait a minute and try again.",
    };
  }

  // Check if email or phone already exists
  const existingEmail = await prisma.user.findUnique({
    where: { email },
  });

  if (existingEmail) {
    return {
      success: false,
      error: "An account with this email already exists. Please log in instead.",
    };
  }

  const canonPhone = canonicalIndiaPhone(phone) || phone;
  const existingPhone = await prisma.user.findFirst({
    where: { OR: buildIndiaUserLookupOr(phone) as never },
  });

  if (existingPhone) {
    return {
      success: false,
      error: "An account with this mobile number already exists. Please log in instead.",
    };
  }

  // Validate referral code if provided
  let referrer: { id: string } | null = null;
  if (referralCode && referralCode.trim() !== "") {
    referrer = await prisma.user.findUnique({
      where: { referralCode: referralCode.trim().toUpperCase() },
      select: { id: true },
    });
    // Silently ignore invalid codes — don't block registration
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user with the correct role
  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone: canonPhone,
      passwordHash,
      role: role as "PARENT" | "TUTOR",
      signupSource: safeSignupSource,
    },
  });

  // Create corresponding profile based on role
  if (role === "PARENT") {
    await prisma.parentProfile.create({
      data: { userId: user.id },
    });
  } else if (role === "TUTOR") {
    const tutorProfile = await prisma.tutorProfile.create({
      data: {
        userId: user.id,
        ...(safeSignupSource.startsWith("LINK:") ? { referralSource: safeSignupSource } : {}),
      },
    });
    // Create wallet for tutor
    await prisma.wallet.create({
      data: { tutorProfileId: tutorProfile.id },
    });
  }

  // Record referral relationship so rewards can be granted on KYC approval
  if (referrer && referrer.id !== user.id) {
    await prisma.referral.create({
      data: {
        referrerId: referrer.id,
        refereeId: user.id,
        code: referralCode!.trim().toUpperCase(),
        status: "PENDING",
        rewardCoins: 50,
        refereeCoins: 25,
      },
    });
  }

  // For tutors, dispatch an Email OTP verification code
  if (role === "TUTOR") {
    try {
      await sendEmailOtp(email, name);
    } catch (err) {
      console.error("[Auth Action] Failed to send registration email OTP:", err);
    }
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
  } catch {
    return {
      success: true,
      role,
      redirectTo: role === "TUTOR"
        ? `/verify-email?email=${encodeURIComponent(email)}&role=tutor`
        : "/login?registered=true",
    };
  }

  return {
    success: true,
    role,
    redirectTo: role === "TUTOR"
      ? `/verify-email?email=${encodeURIComponent(email)}&role=tutor`
      : "/parent/post-requirement",
  };
}

// ────────────────────────────────────────────────
// Login Action
// ────────────────────────────────────────────────

export async function loginAction(
  _prevState: LoginFormState,
  formData: FormData
): Promise<LoginFormState> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = loginSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      success: false,
      error: "Please enter a valid email/mobile number and password.",
    };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });

    // Look up the user's role to redirect them to the correct dashboard
    const rawId = parsed.data.email.trim();
    const isEmail = rawId.includes("@");
    let user: { role: string; email?: string | null; emailVerified?: Date | null } | null = null;
    if (isEmail) {
      user = await prisma.user.findUnique({
        where: { email: rawId.toLowerCase() },
        select: { role: true, email: true, emailVerified: true },
      });
      if (!user) {
        try {
          const ws = await prisma.whatsappSession.findFirst({
            where: {
              data: {
                path: ["email"],
                equals: rawId.toLowerCase(),
              },
            },
          });
          if (ws) {
            const digits = ws.phone.replace(/\D/g, "");
            const phone10 = digits.slice(-10);
            user = await prisma.user.findFirst({
              where: {
                OR: [
                  { phone: ws.phone },
                  { phone: digits },
                  { phone: phone10 },
                  { phone: `91${phone10}` },
                ],
              },
              select: { role: true, email: true, emailVerified: true },
            });
          }
        } catch {
          // Ignore json path query errors
        }
      }
    } else {
      const digits = rawId.replace(/\D/g, "");
      const phone10 = digits.slice(-10);
      user = await prisma.user.findFirst({
        where: {
          OR: [
            { phone: rawId },
            { phone: digits },
            { phone: phone10 },
            { phone: `91${phone10}` },
          ],
        },
        select: { role: true, email: true, emailVerified: true },
      });
    }

    const redirectMap: Record<string, string> = {
      TUTOR: "/tutor/dashboard",
      SUPER_ADMIN: "/admin/dashboard",
      SUB_ADMIN: "/admin/dashboard",
      PARENT: "/parent/dashboard",
    };

    const redirectTo = redirectMap[user?.role ?? "PARENT"] ?? "/parent/dashboard";

    return { success: true, redirectTo };
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { success: false, error: "Invalid email/mobile number or password. Please try again." };
        default:
          return { success: false, error: "Something went wrong. Please try again." };
      }
    }
    throw error;
  }
}

// ────────────────────────────────────────────────
// Password Reset Actions
// ────────────────────────────────────────────────

export async function requestPasswordResetAction(
  email: string
): Promise<{ success: boolean; error?: string }> {
  if (!email || !email.includes("@")) {
    return { success: false, error: "Please enter a valid email address." };
  }

  const cleanEmail = email.toLowerCase().trim();

  const { allowed } = await checkRateLimit(`forgot:${cleanEmail}`, 3);
  if (!allowed) {
    return { success: false, error: "Too many reset requests. Please wait a minute and try again." };
  }

  const user = await prisma.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true, name: true, email: true },
  });

  // Always return success even if user not found to prevent email enumeration attacks
  if (!user) {
    return { success: true };
  }

  // Generate a cryptographically secure 32-byte random token
  const { randomBytes } = await import("crypto");
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  // Clear any existing tokens (OTP or previous reset) to avoid unique constraint conflicts
  await prisma.verificationToken.deleteMany({
    where: { identifier: cleanEmail },
  });

  await prisma.verificationToken.create({
    data: {
      identifier: cleanEmail,
      token,
      expires,
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const resetUrl = `${appUrl}/reset-password?token=${token}&email=${encodeURIComponent(cleanEmail)}`;

  // Send reset email via Resend
  const { sendEmail } = await import("@/lib/resend-service");
  await sendEmail({
    to: cleanEmail,
    subject: "🔑 Reset Your Password — ApnaTutorHub",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 500px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0f172a; margin-top: 0;">Password Reset Request</h2>
        <p style="color: #475569; font-size: 14px;">Hi ${user.name || "there"},</p>
        <p style="color: #475569; font-size: 14px;">We received a request to reset your password on ApnaTutorHub. Click the button below to set a new password:</p>
        <div style="text-align: center; margin: 28px 0;">
          <a href="${resetUrl}" style="background-color: #22c55e; color: #0f172a; font-weight: bold; padding: 12px 24px; border-radius: 8px; text-decoration: none; display: inline-block;">Reset Password →</a>
        </div>
        <p style="color: #94a3b8; font-size: 12px;">This link is valid for 1 hour. If you didn't request a password reset, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { success: true };
}

export async function resetPasswordWithTokenAction(
  token: string,
  email: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  if (!token || !email || !newPassword || newPassword.length < 8) {
    return { success: false, error: "Password must be at least 8 characters." };
  }

  const cleanEmail = email.toLowerCase().trim();

  const record = await prisma.verificationToken.findFirst({
    where: {
      identifier: cleanEmail,
      token,
      expires: { gte: new Date() },
    },
  });

  if (!record) {
    return { success: false, error: "This password reset link is invalid or has expired." };
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { email: cleanEmail },
      data: {
        passwordHash,
        emailVerified: new Date(), // Verified via email reset token
      },
    }),
    prisma.verificationToken.deleteMany({
      where: { identifier: cleanEmail },
    }),
  ]);

  return { success: true };
}

// ────────────────────────────────────────────────
// Role Selection & Dual Privilege Actions
// ────────────────────────────────────────────────

export async function selectUserRoleAction(
  targetRole: "PARENT" | "TUTOR"
): Promise<{ success: boolean; redirectTo?: string; error?: string }> {
  const { auth: getAuth } = await import("@/auth");
  const session = await getAuth();

  if (!session?.user?.id) {
    return { success: false, error: "Please log in first." };
  }

  const userId = session.user.id;

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, tutorProfile: { select: { id: true, onboardingStep: true } }, parentProfile: { select: { id: true } } },
  });

  if (!dbUser) {
    return { success: false, error: "User session expired. Please sign in again.", redirectTo: "/login" };
  }

  if (targetRole === "TUTOR") {
    // Check if tutor profile exists or create it
    let tutorProfile = dbUser.tutorProfile;

    if (!tutorProfile) {
      tutorProfile = await prisma.tutorProfile.create({
        data: { userId },
        select: { id: true, onboardingStep: true },
      });
    }

    // Ensure wallet exists
    const wallet = await prisma.wallet.findUnique({
      where: { tutorProfileId: tutorProfile.id },
    });
    if (!wallet) {
      await prisma.wallet.create({
        data: { tutorProfileId: tutorProfile.id },
      });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role: "TUTOR" },
    });

    const dest = (tutorProfile.onboardingStep ?? 1) < 7 ? "/tutor/onboarding" : "/tutor/dashboard";
    return { success: true, redirectTo: dest };
  } else {
    // Target role PARENT
    let parentProfile = dbUser.parentProfile;

    if (!parentProfile) {
      parentProfile = await prisma.parentProfile.create({
        data: { userId },
      });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role: "PARENT" },
    });

    return { success: true, redirectTo: "/parent/post-requirement" };
  }
}

/**
 * Allows an existing Parent (or user) to register / onboard as a Tutor.
 * Creates tutor profile, wallet, and upgrades active role to TUTOR.
 */
export async function registerParentAsTutorAction(): Promise<{
  success: boolean;
  redirectTo?: string;
  error?: string;
}> {
  const { auth: getAuth } = await import("@/auth");
  const session = await getAuth();

  if (!session?.user?.id) {
    return { success: false, error: "Please log in first.", redirectTo: "/login?callbackUrl=/tutor/onboarding" };
  }

  const userId = session.user.id;

  try {
    let tutorProfile = await prisma.tutorProfile.findUnique({
      where: { userId },
      select: { id: true, onboardingStep: true },
    });

    if (!tutorProfile) {
      tutorProfile = await prisma.tutorProfile.create({
        data: { userId },
        select: { id: true, onboardingStep: true },
      });
    }

    // Ensure wallet exists for tutor
    await prisma.wallet.upsert({
      where: { tutorProfileId: tutorProfile.id },
      create: { tutorProfileId: tutorProfile.id },
      update: {},
    });

    // Set user role to TUTOR
    await prisma.user.update({
      where: { id: userId },
      data: { role: "TUTOR" },
    });

    const dest = (tutorProfile.onboardingStep ?? 1) < 7 ? "/tutor/onboarding" : "/tutor/dashboard";
    return { success: true, redirectTo: dest };
  } catch (err: any) {
    console.error("[registerParentAsTutorAction] error:", err);
    return { success: false, error: "Failed to register as tutor. Please try again." };
  }
}

/**
 * Switch active view between PARENT and TUTOR for dual-role users
 */
export async function switchUserRoleAction(
  targetRole: "PARENT" | "TUTOR"
): Promise<{ success: boolean; redirectTo?: string; error?: string }> {
  return selectUserRoleAction(targetRole);
}

// ────────────────────────────────────────────────
// Email OTP Verification Actions
// ────────────────────────────────────────────────

export async function verifyEmailOtpAction(
  email: string,
  otp: string
): Promise<{ success: boolean; error?: string; redirectTo?: string }> {
  const result = await verifyEmailOtp(email, otp);
  if (!result.success) {
    return result;
  }

  // Find user to check onboarding status
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: {
      role: true,
      tutorProfile: {
        select: {
          id: true,
          onboardingStep: true,
          subjects: true,
          city: true,
          address: true,
        },
      },
    },
  });

  // If user already has profile details (subjects, city, address, or completed onboarding), go to dashboard
  const isExistingProfile = Boolean(
    user?.tutorProfile &&
    ((user.tutorProfile.onboardingStep ?? 1) >= 7 ||
      (user.tutorProfile.subjects && user.tutorProfile.subjects.length > 0) ||
      user.tutorProfile.city ||
      user.tutorProfile.address)
  );

  const dest = isExistingProfile ? "/tutor/dashboard" : "/tutor/onboarding";

  return {
    success: true,
    redirectTo: dest,
  };
}

export async function resendEmailOtpAction(
  email: string
): Promise<{ success: boolean; error?: string }> {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { name: true },
  });

  return await sendEmailOtp(email, user?.name);
}

// ────────────────────────────────────────────────
// Mandatory Phone Gate Action ("No Phone No Entry")
// ────────────────────────────────────────────────

export async function completePhoneNumberAction(
  rawPhone: string
): Promise<{ success: boolean; error?: string; redirectTo?: string }> {
  const { auth: getAuth } = await import("@/auth");
  const session = await getAuth();

  if (!session?.user?.id) {
    return { success: false, error: "Please log in first." };
  }

  const digits = rawPhone.replace(/\D/g, "");
  const phone10 = digits.slice(-10);

  if (!/^[6-9]\d{9}$/.test(phone10)) {
    return {
      success: false,
      error: "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
    };
  }

  // Check if another active user already owns this phone (check both 10-digit and 91-prefixed)
  const phoneVariants = [phone10, `91${phone10}`, `+91${phone10}`];
  const existing = await prisma.user.findFirst({
    where: {
      phone: { in: phoneVariants },
      id: { not: session.user.id },
    },
    select: {
      id: true,
      email: true,
      signupSource: true,
      tutorProfile: {
        select: {
          id: true,
          onboardingStep: true,
          city: true,
          address: true,
          subjects: true,
          classLevels: true,
          teachingMode: true,
          wallet: { select: { balance: true } },
          _count: {
            select: {
              purchases: true,
              bookings: true,
              subscriptions: true,
              manualPayments: true,
            },
          },
        },
      },
      parentProfile: {
        select: {
          id: true,
          _count: { select: { leads: true } },
        },
      },
    },
  });

  if (existing) {
    const isUnusedWaShell =
      existing.signupSource === "WHATSAPP" &&
      (existing.email.startsWith("wa.") || existing.email.startsWith("wa_")) &&
      (existing.tutorProfile?.onboardingStep ?? 0) <= 0 &&
      (existing.tutorProfile?.wallet?.balance ?? 0) <= 0 &&
      (existing.tutorProfile?._count.purchases ?? 0) === 0 &&
      (existing.tutorProfile?._count.bookings ?? 0) === 0 &&
      (existing.tutorProfile?._count.subscriptions ?? 0) === 0 &&
      (existing.tutorProfile?._count.manualPayments ?? 0) === 0 &&
      (existing.parentProfile?._count.leads ?? 0) === 0;

    if (isUnusedWaShell) {
      // Release phone from the empty auto-created WhatsApp stub so the verified website user can claim it
      await prisma.user.delete({ where: { id: existing.id } }).catch(async () => {
        await prisma.user.update({ where: { id: existing.id }, data: { phone: null } });
      });
    } else {
      return {
        success: false,
        error: "This mobile number is already linked to another ApnaTutorHub account.",
      };
    }
  }

  // Update user with phone and clear incomplete tag
  const currentUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { customPermissions: true },
  });
  const cleanedPerms = (currentUser?.customPermissions ?? []).filter((p) => p !== "tag:incomplete");

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      phone: phone10,
      customPermissions: cleanedPerms,
    },
  });

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      role: true,
      tutorProfile: { select: { id: true, onboardingStep: true } },
      parentProfile: { select: { id: true } },
    },
  });

  // Ensure role-specific profile exists
  if (dbUser?.role === "TUTOR" && !dbUser.tutorProfile) {
    const newTutorProfile = await prisma.tutorProfile.create({
      data: { userId: session.user.id, onboardingStep: 1 },
      select: { id: true },
    });
    await prisma.wallet.upsert({
      where: { tutorProfileId: newTutorProfile.id },
      create: { tutorProfileId: newTutorProfile.id },
      update: {},
    });
  } else if (dbUser?.role === "PARENT" && !dbUser.parentProfile) {
    await prisma.parentProfile.create({
      data: { userId: session.user.id },
    });
  }

  let dest = "/parent/dashboard";
  if (dbUser?.role === "TUTOR") {
    dest = (dbUser.tutorProfile?.onboardingStep ?? 1) >= 7 ? "/tutor/dashboard" : "/tutor/onboarding";
  } else if (dbUser?.role === "SUPER_ADMIN" || dbUser?.role === "SUB_ADMIN") {
    dest = "/admin/dashboard";
  }

  return { success: true, redirectTo: dest };
}

