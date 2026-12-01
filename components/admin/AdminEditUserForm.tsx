"use client";

import React, { useState, useTransition, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  User,
  ShieldCheck,
  MapPin,
  FileText,
  Video,
  GraduationCap,
  ExternalLink,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Camera,
  Coins,
  Map as MapIcon,
  Navigation,
  Check,
  BookOpen,
  Sparkles,
  Award,
  Briefcase,
  Calendar,
  CheckSquare,
  Square,
  Star,
  ChevronRight,
  Sliders,
  UserCheck,
  ChevronDown,
  MessageSquare,
  Bell,
  Clock,
  Send,
  Plus,
  Info,
  History,
  Tag,
  Trash2,
  Edit3,
  Mail,
  Smartphone,
  X as CloseIcon,
} from "lucide-react";
import { TutorOnboardingWizard } from "@/components/tutor/onboarding/TutorOnboardingWizard";
import { OpenStreetMapPickerModal } from "@/components/ui/OpenStreetMapPickerModal";
import { ProfilePhotoUpload } from "@/components/ui/ProfilePhotoUpload";
import { SubjectPicker } from "@/components/ui/SubjectPicker";
import { CLASS_LEVELS, BOARDS } from "@/lib/validations";
import { ActionOverlay } from "@/components/ui/LoadingState";
import {
  adminUpdateFullUserAction,
  addAdminUserNoteAction,
  sendAdminCustomNotificationAction,
  adminUpsertStudentProfileAction,
  adminDeleteStudentProfileAction,
  adminUpdateTutorSubjectsAndClassesAction,
} from "@/app/actions/admin.actions";
import { maskPhoneNumber } from "@/lib/mask-utils";

interface PresignedUrls {
  idViewUrl: string | null;
  addressViewUrl: string | null;
  selfieViewUrl: string | null;
  introVideoViewUrl: string | null;
}

export interface AdminNoteItem {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

interface UserData {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  role: "PARENT" | "TUTOR" | "SUPER_ADMIN" | "SUB_ADMIN";
  subAdminRole: string | null;
  isActive: boolean;
  image?: string | null;
  createdAt: string;
  parentProfile?: {
    city: string | null;
    state?: string | null;
    pincode: string | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    students?: Array<{
      id: string;
      name: string;
      classLevel?: string;
      board?: string | null;
      subjects?: string[];
      notes?: string | null;
      image?: string | null;
    }>;
  } | null;
  tutorProfile?: {
    id?: string;
    onboardingStep: number;
    gender: string | null;
    dateOfBirth: string | null;
    maritalStatus: string | null;
    profession: string | null;
    qualification: string | null;
    educationCourse: string | null;
    educationSubjects: string | null;
    educationUniversity: string | null;
    educationYear: string | null;
    teachingStartYear: number | null;
    interestedIn: string[];
    teachingMode: string;
    teachingRadius: number;
    isVerified: boolean;
    isFeatured: boolean;
    subscriptionPlan: string;
    city: string | null;
    state: string | null;
    pincode: string | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    kycStatus: string;
    kycRejectionNote: string | null;
    kycIdProofUrl: string | null;
    kycAddressUrl: string | null;
    kycSelfieUrl: string | null;
    introVideoUrl: string | null;
    subjects: string[];
    classLevels: string[];
    experience: number | null;
    feeMin: number | null;
    feeMax: number | null;
    bio: string | null;
    wallet?: { balance: number } | null;
  } | null;
}

export function AdminEditUserForm({
  user,
  presignedUrls,
  adminNotes = [],
  isSuperAdmin = false,
  whatsappWindow,
}: {
  user: UserData;
  presignedUrls: PresignedUrls;
  adminNotes?: AdminNoteItem[];
  isSuperAdmin?: boolean;
  whatsappWindow?: { lastInboundAt: string | null; windowExpiresAt: string | null };
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash === "#admin-notify") {
      document.getElementById("admin-notify")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // User details
  const [role, setRole] = useState<"PARENT" | "TUTOR" | "SUPER_ADMIN" | "SUB_ADMIN">(user.role);

  // Tutor and Parent profiles
  const tutorProfile = user.tutorProfile;
  const parentProfile = user.parentProfile;

  const [onboardingStep, setOnboardingStep] = useState<number>(tutorProfile?.onboardingStep ?? 7);
  const [isVerified, setIsVerified] = useState<boolean>(tutorProfile?.isVerified ?? false);
  const [isFeatured, setIsFeatured] = useState<boolean>(tutorProfile?.isFeatured ?? false);
  const [subscriptionPlan, setSubscriptionPlan] = useState<string>(tutorProfile?.subscriptionPlan ?? "NONE");

  // Document view URLs
  const [idViewUrl] = useState<string | null>(presignedUrls.idViewUrl);
  const [addressViewUrl] = useState<string | null>(presignedUrls.addressViewUrl);
  const [selfieViewUrl] = useState<string | null>(presignedUrls.selfieViewUrl);
  const [introVideoViewUrl] = useState<string | null>(presignedUrls.introVideoViewUrl);

  // Tutor Subjects & Class Levels State
  const [tutorSubjects, setTutorSubjects] = useState<string[]>(
    Array.isArray(tutorProfile?.subjects) ? tutorProfile.subjects : []
  );
  const [tutorClassLevels, setTutorClassLevels] = useState<string[]>(
    Array.isArray(tutorProfile?.classLevels) ? tutorProfile.classLevels : []
  );
  const [isSavingSubjects, setIsSavingSubjects] = useState(false);
  const [subjectFeedback, setSubjectFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isAddSubjectModalOpen, setIsAddSubjectModalOpen] = useState(false);
  const [isAddClassModalOpen, setIsAddClassModalOpen] = useState(false);
  const [customSubjectInput, setCustomSubjectInput] = useState("");
  const [customClassInput, setCustomClassInput] = useState("");

  const handleRemoveSubject = async (subjectToRemove: string) => {
    const nextSubjects = tutorSubjects.filter((s) => s !== subjectToRemove);
    setTutorSubjects(nextSubjects);
    setIsSavingSubjects(true);
    const res = await adminUpdateTutorSubjectsAndClassesAction(user.id, nextSubjects, tutorClassLevels);
    setIsSavingSubjects(false);
    if (res.success) {
      setSubjectFeedback({ type: "success", message: `Removed subject "${subjectToRemove}"` });
      setTimeout(() => setSubjectFeedback(null), 3000);
    } else {
      setSubjectFeedback({ type: "error", message: res.error || "Failed to remove subject." });
    }
  };

  const handleRemoveClassLevel = async (classToRemove: string) => {
    const nextClasses = tutorClassLevels.filter((c) => c !== classToRemove);
    setTutorClassLevels(nextClasses);
    setIsSavingSubjects(true);
    const res = await adminUpdateTutorSubjectsAndClassesAction(user.id, tutorSubjects, nextClasses);
    setIsSavingSubjects(false);
    if (res.success) {
      setSubjectFeedback({ type: "success", message: `Removed class "${classToRemove}"` });
      setTimeout(() => setSubjectFeedback(null), 3000);
    } else {
      setSubjectFeedback({ type: "error", message: res.error || "Failed to remove class level." });
    }
  };

  const handleAddCustomSubject = async () => {
    const trimmed = customSubjectInput.trim();
    if (!trimmed) return;
    if (tutorSubjects.includes(trimmed)) {
      alert("This subject is already added.");
      return;
    }
    const nextSubjects = [...tutorSubjects, trimmed];
    setTutorSubjects(nextSubjects);
    setCustomSubjectInput("");
    setIsSavingSubjects(true);
    const res = await adminUpdateTutorSubjectsAndClassesAction(user.id, nextSubjects, tutorClassLevels);
    setIsSavingSubjects(false);
    if (res.success) {
      setSubjectFeedback({ type: "success", message: `Added subject "${trimmed}"` });
      setTimeout(() => setSubjectFeedback(null), 3000);
    } else {
      setSubjectFeedback({ type: "error", message: res.error || "Failed to add subject." });
    }
  };

  const handleToggleClassLevel = async (classLevel: string) => {
    const exists = tutorClassLevels.includes(classLevel);
    const nextClasses = exists
      ? tutorClassLevels.filter((c) => c !== classLevel)
      : [...tutorClassLevels, classLevel];
    setTutorClassLevels(nextClasses);
    setIsSavingSubjects(true);
    const res = await adminUpdateTutorSubjectsAndClassesAction(user.id, tutorSubjects, nextClasses);
    setIsSavingSubjects(false);
    if (res.success) {
      setSubjectFeedback({
        type: "success",
        message: exists ? `Removed "${classLevel}"` : `Added "${classLevel}"`,
      });
      setTimeout(() => setSubjectFeedback(null), 3000);
    } else {
      setSubjectFeedback({ type: "error", message: res.error || "Failed to update class levels." });
    }
  };

  const handleAddCustomClassLevel = async () => {
    const trimmed = customClassInput.trim();
    if (!trimmed) return;
    if (tutorClassLevels.includes(trimmed)) {
      alert("This class level is already in the list.");
      return;
    }
    const nextClasses = [...tutorClassLevels, trimmed];
    setTutorClassLevels(nextClasses);
    setCustomClassInput("");
    setIsSavingSubjects(true);
    const res = await adminUpdateTutorSubjectsAndClassesAction(user.id, tutorSubjects, nextClasses);
    setIsSavingSubjects(false);
    if (res.success) {
      setSubjectFeedback({ type: "success", message: `Added class level "${trimmed}"` });
      setTimeout(() => setSubjectFeedback(null), 3000);
    } else {
      setSubjectFeedback({ type: "error", message: res.error || "Failed to add class level." });
    }
  };

  const handleSaveModalSubjects = async (selectedSubjects: string[]) => {
    setTutorSubjects(selectedSubjects);
    setIsSavingSubjects(true);
    const res = await adminUpdateTutorSubjectsAndClassesAction(user.id, selectedSubjects, tutorClassLevels);
    setIsSavingSubjects(false);
    setIsAddSubjectModalOpen(false);
    if (res.success) {
      setSubjectFeedback({ type: "success", message: "Subjects updated successfully!" });
      setTimeout(() => setSubjectFeedback(null), 3000);
    } else {
      setSubjectFeedback({ type: "error", message: res.error || "Failed to update subjects." });
    }
  };

  // Location profile state (falls back to tutorProfile when editing a tutor)
  const [parentCity, setParentCity] = useState<string>(parentProfile?.city || tutorProfile?.city || "");
  const [parentState, setParentState] = useState<string>(parentProfile?.state || tutorProfile?.state || "");
  const [parentPincode, setParentPincode] = useState<string>(parentProfile?.pincode || tutorProfile?.pincode || "");
  const [parentAddress, setParentAddress] = useState<string>(parentProfile?.address || tutorProfile?.address || "");
  const [parentLat, setParentLat] = useState<number | null>(parentProfile?.latitude ?? tutorProfile?.latitude ?? null);
  const [parentLng, setParentLng] = useState<number | null>(parentProfile?.longitude ?? tutorProfile?.longitude ?? null);
  const [isParentMapOpen, setIsParentMapOpen] = useState(false);

  // Parent Students State
  const [studentsList, setStudentsList] = useState<any[]>(parentProfile?.students || []);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [studentBoard, setStudentBoard] = useState("");
  const [studentSubjects, setStudentSubjects] = useState<string[]>([]);
  const [studentImage, setStudentImage] = useState("");
  const [studentNotes, setStudentNotes] = useState("");
  const [isSavingStudent, setIsSavingStudent] = useState(false);

  const handleOpenAddStudent = () => {
    setEditingStudentId(null);
    setStudentName("");
    setStudentClass("");
    setStudentBoard("");
    setStudentSubjects([]);
    setStudentImage("");
    setStudentNotes("");
    setIsStudentModalOpen(true);
  };

  const handleOpenEditStudent = (s: any) => {
    setEditingStudentId(s.id);
    setStudentName(s.name || "");
    setStudentClass(s.classLevel || "");
    setStudentBoard(s.board || "");
    setStudentSubjects(Array.isArray(s.subjects) ? s.subjects : []);
    setStudentImage(s.image || "");
    setStudentNotes(s.notes || "");
    setIsStudentModalOpen(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingStudent(true);

    const res = await adminUpsertStudentProfileAction(user.id, {
      studentId: editingStudentId || undefined,
      name: studentName,
      classLevel: studentClass,
      board: studentBoard,
      subjects: studentSubjects,
      notes: studentNotes,
      image: studentImage || null,
    });

    setIsSavingStudent(false);
    if (!res.success) {
      alert(res.error || "Failed to save student.");
    } else {
      if (editingStudentId) {
        setStudentsList((prev) =>
          prev.map((item) =>
            item.id === editingStudentId
              ? {
                  ...item,
                  name: studentName || "Child",
                  classLevel: studentClass || "General",
                  board: studentBoard || null,
                  subjects: studentSubjects,
                  notes: studentNotes || null,
                  image: studentImage || null,
                }
              : item
          )
        );
      } else {
        setStudentsList((prev) => [
          ...prev,
          {
            id: res.data?.studentId || String(Date.now()),
            name: studentName || "Child",
            classLevel: studentClass || "General",
            board: studentBoard || null,
            subjects: studentSubjects,
            notes: studentNotes || null,
            image: studentImage || null,
          },
        ]);
      }
      setIsStudentModalOpen(false);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (!confirm("Are you sure you want to remove this child profile?")) return;
    const res = await adminDeleteStudentProfileAction(studentId, user.id);
    if (!res.success) {
      alert(res.error || "Failed to delete student.");
    } else {
      setStudentsList((prev) => prev.filter((item) => item.id !== studentId));
    }
  };

  // Internal Notes State
  const [notesList, setNotesList] = useState<AdminNoteItem[]>(adminNotes);
  const [newNoteText, setNewNoteText] = useState("");
  const [isAddingNote, setIsAddingNote] = useState(false);

  // Custom Notification State
  const initialChannel: "ALL" | "WEB" | "EMAIL" | "SMS" | "WHATSAPP" | "PUSH" =
    user.phone && user.phone.replace(/\D/g, "").length >= 10
      ? "WHATSAPP"
      : user.email && !user.email.includes("@apnatutorhub")
        ? "EMAIL"
        : "WEB";
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifChannel, setNotifChannel] = useState<"ALL" | "WEB" | "EMAIL" | "SMS" | "WHATSAPP" | "PUSH">(initialChannel);
  const windowExpiresMs = whatsappWindow?.windowExpiresAt
    ? new Date(whatsappWindow.windowExpiresAt).getTime()
    : 0;
  const is24hWindowOpen = windowExpiresMs > Date.now();
  const [waMode, setWaMode] = useState<"text" | "template">(is24hWindowOpen ? "text" : "template");
  const [waTemplateId, setWaTemplateId] = useState<string>("tutor_first_class_update");
  const [waCustomTemplateId, setWaCustomTemplateId] = useState<string>("");
  const [waPlaceholdersText, setWaPlaceholdersText] = useState<string>(user.name?.trim() || "Teacher");
  const [notifDeliveryReport, setNotifDeliveryReport] = useState<{ summary: string; success: boolean } | null>(null);
  const [isScheduleMode, setIsScheduleMode] = useState(false);
  const [scheduledAtDate, setScheduledAtDate] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const ch = params.get("channel")?.toUpperCase();
      if (ch && ["ALL", "WHATSAPP", "EMAIL", "SMS", "WEB", "PUSH"].includes(ch)) {
        setNotifChannel(ch as any);
      }
    }
  }, []);

  const isTutor = role === "TUTOR";

  const handleAdminControlsSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    formData.set("isVerified", isVerified ? "true" : "false");
    formData.set("isFeatured", isFeatured ? "true" : "false");

    startTransition(async () => {
      const res = await adminUpdateFullUserAction(formData);
      if (!res.success) {
        setErrorMsg(res.error || "Failed to update admin controls.");
      } else {
        setSuccessMsg("🎉 Super Admin controls & system features saved successfully!");
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    });
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;

    setIsAddingNote(true);
    startTransition(async () => {
      const res = await addAdminUserNoteAction(user.id, newNoteText);
      setIsAddingNote(false);

      if (!res.success) {
        alert(res.error || "Failed to add internal note.");
      } else {
        setNotesList((prev) => [
          {
            id: res.data?.id || String(Date.now()),
            authorName: "You (Admin Staff)",
            content: newNoteText.trim(),
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        setNewNoteText("");
        setSuccessMsg("📝 Internal admin note added!");
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    });
  };

  const handleSendNotification = (e: React.FormEvent) => {
    e.preventDefault();
    const usingWaTemplate =
      (notifChannel === "WHATSAPP" || notifChannel === "ALL") && waMode === "template";
    const resolvedTemplateId =
      waTemplateId === "__custom__" ? waCustomTemplateId.trim() : waTemplateId.trim();
    const resolvedPlaceholders = waPlaceholdersText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    if (usingWaTemplate && !resolvedTemplateId) {
      alert("Please select or enter an approved WhatsApp template ID.");
      return;
    }

    const finalTitle =
      notifTitle.trim() || (usingWaTemplate ? `WhatsApp Template: ${resolvedTemplateId}` : "");
    const finalMessage =
      notifMessage.trim() ||
      (usingWaTemplate
        ? `Sent approved template ${resolvedTemplateId}${resolvedPlaceholders.length ? ` (${resolvedPlaceholders.join(", ")})` : ""}.`
        : "");

    if (!finalTitle || !finalMessage) {
      alert("Please fill in both notification title and message.");
      return;
    }

    setNotifDeliveryReport(null);
    startTransition(async () => {
      const res = await sendAdminCustomNotificationAction({
        targetUserId: user.id,
        title: finalTitle,
        message: finalMessage,
        channel: notifChannel,
        scheduledAt: isScheduleMode && scheduledAtDate ? scheduledAtDate : undefined,
        waTemplateId: usingWaTemplate ? resolvedTemplateId : undefined,
        waPlaceholders: usingWaTemplate ? resolvedPlaceholders : undefined,
      });

      if (!res.success) {
        const errText = res.error || "Failed to send notification.";
        setNotifDeliveryReport({ summary: errText, success: false });
        alert(`❌ ${errText}`);
      } else {
        const summaryText = res.data?.summary || "🚀 Notification sent to user successfully!";
        setNotifDeliveryReport({ summary: summaryText, success: true });
        alert(summaryText);
        setNotifTitle("");
        setNotifMessage("");
        setScheduledAtDate("");
        setIsScheduleMode(false);
      }
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-7 pb-20">
      <ActionOverlay
        isOpen={isPending}
        title="Updating User Records & Actions"
        subtitle="Saving parameters, internal staff notes, and notification schedules..."
      />

      {/* Header Bar */}
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-xs font-black transition-colors hover:underline text-[#2D9E6B]"
        >
          <ArrowLeft size={14} /> Back to User Directory
        </Link>
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {user.image ? (
              <img
                src={user.image}
                alt={user.name || user.email}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow-md ring-2 ring-emerald-500/20 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white font-black text-xl flex items-center justify-center border-2 border-white shadow-md shrink-0">
                {(user.name || user.email).charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1
                className="text-2xl sm:text-3xl font-black text-[#0F2540] tracking-tight"
                style={{ fontFamily: "'Poppins', sans-serif" }}
              >
                User Management: {user.name || user.email}
              </h1>
              <p className="text-xs text-slate-600 font-bold mt-1 font-mono break-all">
                User ID: <span className="text-[#0F2540] font-black">{user.id}</span> · Joined:{" "}
                <span className="text-[#0F2540] font-black">
                  {new Date(user.createdAt).toLocaleDateString("en-IN")}
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider shadow-2xs border ${
                role === "SUPER_ADMIN"
                  ? "bg-purple-100 text-purple-900 border-purple-300"
                  : role === "SUB_ADMIN"
                    ? "bg-amber-100 text-amber-900 border-amber-300"
                    : role === "TUTOR"
                      ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                      : "bg-blue-100 text-blue-900 border-blue-300"
              }`}
            >
              {role}
            </span>
            {isTutor && (
              <span
                className={`px-4 py-1.5 rounded-full text-xs font-black shadow-2xs border ${
                  onboardingStep >= 7
                    ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                    : "bg-amber-100 text-amber-900 border-amber-300"
                }`}
              >
                {onboardingStep >= 7 ? "Step 7/7 (100% Onboarded)" : `Onboarding Step ${onboardingStep}/7`}
              </span>
            )}
            <span
              className={`px-4 py-1.5 rounded-full text-xs font-black shadow-2xs border ${
                user.isActive
                  ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                  : "bg-red-100 text-red-900 border-red-300"
              }`}
            >
              {user.isActive ? "Active Account" : "Suspended"}
            </span>
          </div>
        </div>
      </div>

      {/* Success / Error Banners */}
      {successMsg && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-300 p-4 text-xs font-black text-emerald-900 shadow-sm animate-in fade-in">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-red-50 border border-red-300 p-4 text-xs font-black text-red-900 shadow-sm animate-in fade-in">
          <AlertCircle size={18} className="shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ── CARD 1: SUPER ADMIN GOVERNANCE & ACCOUNT CONTROLS (CLEAN LIGHT CARD) ── */}
      <form onSubmit={handleAdminControlsSubmit} className="space-y-6">
        <input type="hidden" name="userId" value={user.id} />
        <input type="hidden" name="subjects" value={JSON.stringify(tutorSubjects)} />
        <input type="hidden" name="classLevels" value={JSON.stringify(tutorClassLevels)} />

        <div className="rounded-3xl p-6 sm:p-8 space-y-6 bg-white border border-slate-200 shadow-xl shadow-slate-200/50">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-100 border border-purple-200 flex items-center justify-center text-purple-700">
                <Sliders size={20} />
              </div>
              <div>
                <h2 className="text-lg font-black text-[#0F2540]">
                  Super Admin Governance &amp; Account Controls
                </h2>
                <p className="text-xs text-slate-500 font-semibold">
                  Manage user roles, access status, badges, onboarding progress, and subscription plans.
                </p>
              </div>
            </div>
            <span className="text-xs font-black text-purple-700 bg-purple-100 px-3.5 py-1.5 rounded-full border border-purple-200">
              Admin Governance
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Full Name *</label>
              <input
                name="name"
                defaultValue={user.name || ""}
                required
                className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] focus:ring-2 focus:ring-[#2D9E6B]/20 transition-all font-bold"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Email Address *</label>
              <input
                name="email"
                type="email"
                defaultValue={user.email}
                required
                className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] focus:ring-2 focus:ring-[#2D9E6B]/20 transition-all font-bold"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-extrabold text-slate-700">
                  Phone Number {isTutor ? <span className="text-red-600">*</span> : null}
                </label>
                {!isSuperAdmin && (
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    🔒 Masked for Staff
                  </span>
                )}
              </div>
              {isSuperAdmin || !user.phone ? (
                <input
                  name="phone"
                  defaultValue={user.phone || ""}
                  required={isTutor}
                  placeholder="9000000000 (mandatory for tutors)"
                  className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] focus:ring-2 focus:ring-[#2D9E6B]/20 transition-all font-bold"
                  title={
                    !user.phone && !isSuperAdmin
                      ? "Add the tutor/parent mobile here — it was missing when the account was created."
                      : undefined
                  }
                />
              ) : (
                <input
                  type="text"
                  readOnly
                  disabled
                  value={user.phone ? maskPhoneNumber(user.phone) || "—" : "—"}
                  className="w-full rounded-2xl px-4 py-3 text-sm text-slate-500 bg-slate-100 border border-slate-200 cursor-not-allowed font-mono font-bold"
                  title="Phone is on file (masked). Only Super Admin can change an existing number."
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-slate-700">User System Role</label>
              <select
                name="role"
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full rounded-2xl px-3.5 py-3 text-sm text-slate-900 outline-none bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-extrabold cursor-pointer"
              >
                <option value="PARENT" className="text-slate-900 font-bold">PARENT (Student / Guardian)</option>
                <option value="TUTOR" className="text-slate-900 font-bold">TUTOR (Educator)</option>
                <option value="SUPER_ADMIN" className="text-slate-900 font-bold">SUPER_ADMIN (Owner / Master)</option>
                <option value="SUB_ADMIN" className="text-slate-900 font-bold">SUB_ADMIN (Staff Member)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Sub-Admin Department</label>
              <select
                name="subAdminRole"
                defaultValue={user.subAdminRole || ""}
                disabled={role !== "SUB_ADMIN"}
                className="w-full rounded-2xl px-3.5 py-3 text-sm text-slate-900 outline-none bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-extrabold disabled:opacity-40 cursor-pointer"
              >
                <option value="" className="text-slate-900 font-bold">None (Standard User)</option>
                <option value="SUPPORT" className="text-slate-900 font-bold">SUPPORT (User Desk)</option>
                <option value="VERIFICATION" className="text-slate-900 font-bold">VERIFICATION (KYC Team)</option>
                <option value="FINANCE" className="text-slate-900 font-bold">FINANCE (Wallets / Refunds)</option>
                <option value="OPERATIONS" className="text-slate-900 font-bold">OPERATIONS (Leads / Bookings)</option>
                <option value="MARKETING" className="text-slate-900 font-bold">MARKETING (Coupons / Alerts)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Account Access Status</label>
              <select
                name="isActive"
                defaultValue={user.isActive ? "true" : "false"}
                className="w-full rounded-2xl px-3.5 py-3 text-sm text-slate-900 outline-none bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-extrabold cursor-pointer"
              >
                <option value="true" className="text-slate-900 font-bold">Active (Normal Access)</option>
                <option value="false" className="text-slate-900 font-bold">Suspended (Blocked from Login)</option>
              </select>
            </div>
          </div>

          {isTutor && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-3 border-t border-slate-100">
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                  Onboarding Progress Step Override
                </label>
                <select
                  name="onboardingStep"
                  value={onboardingStep}
                  onChange={(e) => setOnboardingStep(Number(e.target.value))}
                  className="w-full rounded-2xl px-3.5 py-3 text-sm text-slate-900 outline-none bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-extrabold cursor-pointer"
                >
                  <option value={0} className="text-slate-900 font-bold">Step 0: Not Started (0%)</option>
                  <option value={1} className="text-slate-900 font-bold">Step 1: Location Address Pinned</option>
                  <option value={2} className="text-slate-900 font-bold">Step 2: Personal Details Entered</option>
                  <option value={3} className="text-slate-900 font-bold">Step 3: Subjects &amp; Classes Selected</option>
                  <option value={4} className="text-slate-900 font-bold">Step 4: Education &amp; Degree Added</option>
                  <option value={5} className="text-slate-900 font-bold">Step 5: Preferences &amp; Rates Set</option>
                  <option value={6} className="text-slate-900 font-bold">Step 6: Bio &amp; Intro Video Submitted</option>
                  <option value={7} className="text-slate-900 font-bold">Step 7: 100% Onboarding Complete ✅</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                  Subscription Plan Tier
                </label>
                <select
                  name="subscriptionPlan"
                  value={subscriptionPlan}
                  onChange={(e) => setSubscriptionPlan(e.target.value)}
                  className="w-full rounded-2xl px-3.5 py-3 text-sm text-slate-900 outline-none bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-extrabold cursor-pointer"
                >
                  <option value="NONE" className="text-slate-900 font-bold">NONE (Free Tier)</option>
                  <option value="BRONZE" className="text-slate-900 font-bold">BRONZE Plan</option>
                  <option value="SILVER" className="text-slate-900 font-bold">SILVER Plan</option>
                  <option value="GOLD" className="text-slate-900 font-bold">GOLD Plan</option>
                  <option value="PLATINUM" className="text-slate-900 font-bold">PLATINUM Plan</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                  Wallet Coin Balance
                </label>
                <input
                  name="coinBalance"
                  type="number"
                  defaultValue={tutorProfile?.wallet?.balance ?? 0}
                  placeholder="0"
                  className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] transition-all font-bold"
                />
              </div>
            </div>
          )}

          {/* ── PARENT ADDRESS & LOCATION CONTROLS ── */}
          {role === "PARENT" && (
            <div className="space-y-4 pt-4 border-t border-slate-100 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#2D9E6B] flex items-center justify-center font-bold">
                    <MapPin size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F2540]">
                      Parent Doorstep &amp; Residence Location
                    </h3>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      Edit city, pincode, doorstep address, and GPS coordinates on user's behalf
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsParentMapOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-[#0F2540] hover:bg-[#1A3C5E] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <MapIcon size={14} className="text-[#2D9E6B]" />
                  <span>🗺️ Pick on Map</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">City</label>
                  <input
                    name="city"
                    value={parentCity}
                    onChange={(e) => setParentCity(e.target.value)}
                    placeholder="e.g. South Delhi"
                    className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">State</label>
                  <input
                    name="state"
                    value={parentState}
                    onChange={(e) => setParentState(e.target.value)}
                    placeholder="e.g. Delhi"
                    className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Pincode</label>
                  <input
                    name="pincode"
                    value={parentPincode}
                    onChange={(e) => setParentPincode(e.target.value)}
                    placeholder="e.g. 110080"
                    className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Full Doorstep Address</label>
                <textarea
                  name="address"
                  rows={2}
                  value={parentAddress}
                  onChange={(e) => setParentAddress(e.target.value)}
                  placeholder="House / Flat No., Society / Apartment, Landmark, Locality"
                  className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Latitude (GPS)</label>
                  <input
                    name="latitude"
                    value={parentLat !== null ? parentLat : ""}
                    onChange={(e) => setParentLat(e.target.value ? parseFloat(e.target.value) : null)}
                    placeholder="e.g. 28.6139"
                    className="w-full rounded-2xl px-4 py-2.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Longitude (GPS)</label>
                  <input
                    name="longitude"
                    value={parentLng !== null ? parentLng : ""}
                    onChange={(e) => setParentLng(e.target.value ? parseFloat(e.target.value) : null)}
                    placeholder="e.g. 77.2090"
                    className="w-full rounded-2xl px-4 py-2.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-mono font-bold"
                  />
                </div>
              </div>

              {/* ── REGISTERED CHILDREN / STUDENT PROFILES LIST ── */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GraduationCap size={16} className="text-blue-600" />
                    <h4 className="text-xs font-extrabold text-[#0F2540]">
                      Registered Children ({studentsList.length})
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenAddStudent}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                  >
                    <Plus size={14} />
                    <span>Add Child Profile</span>
                  </button>
                </div>

                {studentsList.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {studentsList.map((student) => (
                      <div
                        key={student.id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 relative group"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {student.image && student.image.length <= 4 && !student.image.startsWith("http") ? (
                              <span className="text-base">{student.image}</span>
                            ) : student.image ? (
                              <img src={student.image} alt={student.name || "Child"} className="w-6 h-6 rounded-full object-cover border border-slate-200" />
                            ) : (
                              <span>🎓</span>
                            )}
                            <span className="text-xs font-extrabold text-[#0F2540]">{student.name || "Child"}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold bg-blue-100 text-blue-900 px-2 py-0.5 rounded-md border border-blue-200">
                              {student.classLevel || "General"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenEditStudent(student)}
                              className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 flex items-center justify-center transition-colors cursor-pointer"
                              title="Edit Child Details"
                            >
                              <Edit3 size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(student.id)}
                              className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-300 flex items-center justify-center transition-colors cursor-pointer"
                              title="Delete Child Profile"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                        {student.board && (
                          <p className="text-[11px] font-bold text-slate-600">
                            Board: <span className="text-slate-900 font-extrabold">{student.board}</span>
                          </p>
                        )}
                        {student.subjects && student.subjects.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {student.subjects.map((sub: string, i: number) => (
                              <span
                                key={i}
                                className="text-[10px] font-bold bg-emerald-50 text-[#15803D] px-1.5 py-0.5 rounded border border-emerald-200"
                              >
                                {sub}
                              </span>
                            ))}
                          </div>
                        )}
                        {student.notes && (
                          <p className="text-[10px] font-semibold text-slate-500 italic pt-0.5">
                            &ldquo;{student.notes}&rdquo;
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-500 font-bold flex flex-col items-center gap-2">
                    <span>No child profiles added yet for this parent.</span>
                    <button
                      type="button"
                      onClick={handleOpenAddStudent}
                      className="text-blue-600 hover:underline font-bold text-xs cursor-pointer inline-flex items-center gap-1"
                    >
                      <Plus size={13} /> Add first child profile (optional)
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Badges & KYC Controls for Tutor */}
          {isTutor && (
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">KYC Verification Status</label>
                  <select
                    name="kycStatus"
                    defaultValue={tutorProfile?.kycStatus || "NOT_SUBMITTED"}
                    className="w-full rounded-2xl px-3.5 py-3 text-sm text-slate-900 outline-none bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-extrabold cursor-pointer"
                  >
                    <option value="NOT_SUBMITTED" className="text-slate-900 font-bold">NOT_SUBMITTED</option>
                    <option value="PENDING" className="text-slate-900 font-bold">PENDING (In Admin Queue)</option>
                    <option value="APPROVED" className="text-slate-900 font-bold">APPROVED (Verified Badge ✅)</option>
                    <option value="REJECTED" className="text-slate-900 font-bold">REJECTED (Requires Re-submission)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">KYC Rejection Reason / Admin Note</label>
                  <input
                    name="kycRejectionNote"
                    defaultValue={tutorProfile?.kycRejectionNote || ""}
                    placeholder="e.g. Blurry ID proof photo."
                    className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  onClick={() => setIsVerified(!isVerified)}
                  className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
                    isVerified
                      ? "bg-emerald-50 border-emerald-300 text-emerald-950 shadow-xs"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck size={22} className={isVerified ? "text-[#2D9E6B]" : "text-slate-400"} />
                    <div>
                      <p className="text-xs font-black text-[#0F2540]">Verified Educator Badge ✅</p>
                      <p className="text-[11px] text-slate-500 font-semibold">Shows verified checkmark badge on tutor profile card</p>
                    </div>
                  </div>
                  {isVerified ? <CheckSquare size={20} className="text-[#2D9E6B]" /> : <Square size={20} className="text-slate-400" />}
                </div>

                <div
                  onClick={() => setIsFeatured(!isFeatured)}
                  className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
                    isFeatured
                      ? "bg-amber-50 border-amber-300 text-amber-950 shadow-xs"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Star size={22} className={isFeatured ? "text-amber-500" : "text-slate-400"} />
                    <div>
                      <p className="text-xs font-black text-[#0F2540]">Featured Tutor Badge ⭐</p>
                      <p className="text-[11px] text-slate-500 font-semibold">Boosts search ranking and homepage placement</p>
                    </div>
                  </div>
                  {isFeatured ? <CheckSquare size={20} className="text-amber-500" /> : <Square size={20} className="text-slate-400" />}
                </div>
              </div>
            </div>
          )}

          {/* Universal Submit Button for All Roles */}
          <div className="pt-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 rounded-2xl py-4 text-xs sm:text-sm font-black text-white transition-all cursor-pointer shadow-lg hover:opacity-95 active:scale-98"
              style={{ background: "linear-gradient(135deg, #2D9E6B, #1A3C5E)" }}
            >
              <Save size={18} />
              <span>Save Super Admin Controls &amp; User Details</span>
            </button>
          </div>
        </div>
      </form>

      {/* ── CARD 2: EXACT TUTOR ONBOARDING WIZARD COMPONENT (1:1 ONBOARD FORM FROM TUTOR/ONBOARD) ── */}
      {isTutor && (
        <div className="space-y-3">
          <div className="p-4 sm:p-5 rounded-3xl bg-[#0F2540] text-white shadow-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                <Sparkles size={20} />
              </div>
              <div>
                <h3 className="text-base font-black text-white">
                  Live Tutor Onboarding Form (Fill on User's Behalf)
                </h3>
                <p className="text-xs text-slate-300 font-semibold">
                  Exact same 7-step wizard component as <code className="bg-slate-800 px-1.5 py-0.5 rounded font-mono text-emerald-300">/tutor/onboarding</code>
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 overflow-hidden shadow-xl shadow-slate-200/50 bg-white">
            <TutorOnboardingWizard
              isAdminMode={true}
              targetUserId={user.id}
              onStepSaved={(step, data) => {
                if (Array.isArray(data.subjects)) {
                  setTutorSubjects(data.subjects);
                }
                if (Array.isArray(data.classLevels)) {
                  setTutorClassLevels(data.classLevels);
                }
                if (step === 3) {
                  setSubjectFeedback({
                    type: "success",
                    message: "Subjects & class levels synced from Onboarding Form!",
                  });
                  setTimeout(() => setSubjectFeedback(null), 3000);
                }
                router.refresh();
              }}
              profile={{
                id: tutorProfile?.id || "",
                onboardingStep: tutorProfile?.onboardingStep ?? 0,
                city: tutorProfile?.city ?? "",
                state: tutorProfile?.state ?? "",
                pincode: tutorProfile?.pincode ?? "",
                address: tutorProfile?.address ?? "",
                latitude: tutorProfile?.latitude ?? null,
                longitude: tutorProfile?.longitude ?? null,
                gender: tutorProfile?.gender ?? "",
                teachingStartYear: tutorProfile?.teachingStartYear ?? null,
                subjects: tutorSubjects,
                classLevels: tutorClassLevels,
                teachingMode: tutorProfile?.teachingMode ?? "EITHER",
                teachingRadius: tutorProfile?.teachingRadius ?? 10,
                educationCourse: tutorProfile?.educationCourse ?? "",
                educationSubjects: tutorProfile?.educationSubjects ?? "",
                educationUniversity: tutorProfile?.educationUniversity ?? "",
                educationYear: tutorProfile?.educationYear ?? "",
                interestedIn: tutorProfile?.interestedIn ?? [],
                profession: tutorProfile?.profession ?? "",
                dateOfBirth: tutorProfile?.dateOfBirth ?? "",
                referralSource: "",
                maritalStatus: tutorProfile?.maritalStatus ?? "",
                bio: tutorProfile?.bio ?? "",
                photoUrl: user.name ?? "",
                tutorName: user.name ?? "",
              }}
            />
          </div>
        </div>
      )}

      {/* ── CARD 3: COMPLETE USER PROFILE OVERVIEW (ALL DATA IN ONE PLACE) ── */}
      <div className="rounded-3xl p-6 sm:p-8 space-y-6 bg-white border border-slate-200 shadow-xl shadow-slate-200/50">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-100 border border-cyan-200 flex items-center justify-center text-cyan-700">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#0F2540]">
                Complete User Profile Overview &amp; Master Summary
              </h2>
              <p className="text-xs text-slate-500 font-semibold">
                Unified master view of all tutor onboarding data, contact information, and verification files.
              </p>
            </div>
          </div>
          <span className="text-xs font-black text-cyan-700 bg-cyan-100 px-3.5 py-1.5 rounded-full border border-cyan-200">
            Master Summary
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Box 1: Core Credentials & Account Details */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="font-black text-[#0F2540] text-sm flex items-center gap-2 border-b border-slate-200 pb-2">
              <User size={16} className="text-blue-600" />
              Account Credentials
            </h3>
            <div className="space-y-2 text-slate-700">
              <p><strong className="text-slate-600 font-extrabold">User ID:</strong> <span className="font-mono text-[#0F2540] font-black">{user.id}</span></p>
              <p><strong className="text-slate-600 font-extrabold">Full Name:</strong> <span className="text-[#0F2540] font-black">{user.name || "N/A"}</span></p>
              <p><strong className="text-slate-600 font-extrabold">Email Address:</strong> <span className="text-[#0F2540] font-black">{user.email}</span></p>
              <p><strong className="text-slate-600 font-extrabold">Phone Number:</strong> <span className="text-[#0F2540] font-black">{user.phone || "Not provided"}</span></p>
              <p><strong className="text-slate-600 font-extrabold">System Role:</strong> <span className="text-[#2D9E6B] font-black uppercase">{user.role}</span></p>
              <p><strong className="text-slate-600 font-extrabold">Registered Date:</strong> <span className="text-slate-900 font-bold">{new Date(user.createdAt).toLocaleString("en-IN")}</span></p>
            </div>
          </div>

          {/* Box 2: Location & Coordinates */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="font-black text-[#0F2540] text-sm flex items-center gap-2 border-b border-slate-200 pb-2">
              <MapPin size={16} className="text-[#2D9E6B]" />
              Location &amp; Address Details
            </h3>
            <div className="space-y-2 text-slate-700">
              <p><strong className="text-slate-600 font-extrabold">City:</strong> <span className="text-[#0F2540] font-black">{tutorProfile?.city || parentProfile?.city || "N/A"}</span></p>
              <p><strong className="text-slate-600 font-extrabold">State:</strong> <span className="text-[#0F2540] font-black">{tutorProfile?.state || "N/A"}</span></p>
              <p><strong className="text-slate-600 font-extrabold">Pincode:</strong> <span className="text-[#0F2540] font-black">{tutorProfile?.pincode || parentProfile?.pincode || "N/A"}</span></p>
              <p><strong className="text-slate-600 font-extrabold">Full Address:</strong> <span className="text-[#0F2540] font-black">{tutorProfile?.address || parentProfile?.address || "N/A"}</span></p>
              <p><strong className="text-slate-600 font-extrabold">GPS Lat/Lng:</strong> <span className="text-[#2D9E6B] font-black">{tutorProfile?.latitude != null ? `${tutorProfile.latitude.toFixed(4)}, ${tutorProfile.longitude?.toFixed(4)}` : "Not pinned"}</span></p>
            </div>
          </div>

          {/* Box 3: Academic Background & Experience */}
          {isTutor && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <h3 className="font-black text-[#0F2540] text-sm flex items-center gap-2 border-b border-slate-200 pb-2">
                <GraduationCap size={16} className="text-indigo-600" />
                Academic Background &amp; Experience
              </h3>
              <div className="space-y-2 text-slate-700">
                <p><strong className="text-slate-600 font-extrabold">Highest Qualification:</strong> <span className="text-[#0F2540] font-black">{tutorProfile?.qualification || "N/A"}</span></p>
                <p><strong className="text-slate-600 font-extrabold">Degree / Course:</strong> <span className="text-[#0F2540] font-black">{tutorProfile?.educationCourse || "N/A"}</span></p>
                <p><strong className="text-slate-600 font-extrabold">Specialization:</strong> <span className="text-[#0F2540] font-black">{tutorProfile?.educationSubjects || "N/A"}</span></p>
                <p><strong className="text-slate-600 font-extrabold">University:</strong> <span className="text-[#0F2540] font-black">{tutorProfile?.educationUniversity || "N/A"}</span> ({tutorProfile?.educationYear || "N/A"})</p>
                <p><strong className="text-slate-600 font-extrabold">Teaching Experience:</strong> <span className="text-[#2D9E6B] font-black">{tutorProfile?.experience != null ? `${tutorProfile.experience} years` : "N/A"}</span> (Started {tutorProfile?.teachingStartYear || "N/A"})</p>
              </div>
            </div>
          )}

          {/* Box 4: Preferences & Rates */}
          {isTutor && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <h3 className="font-black text-[#0F2540] text-sm flex items-center gap-2 border-b border-slate-200 pb-2">
                <Briefcase size={16} className="text-cyan-600" />
                Preferences &amp; Rate Range
              </h3>
              <div className="space-y-2 text-slate-700">
                <p><strong className="text-slate-600 font-extrabold">Teaching Mode:</strong> <span className="text-cyan-700 font-black">{tutorProfile?.teachingMode}</span></p>
                <p><strong className="text-slate-600 font-extrabold">Travel Radius:</strong> <span className="text-[#0F2540] font-black">{tutorProfile?.teachingRadius} km</span></p>
                <p><strong className="text-slate-600 font-extrabold">Fee Range:</strong> <span className="text-[#2D9E6B] font-black">₹{tutorProfile?.feeMin ?? 0} - ₹{tutorProfile?.feeMax ?? 0} / hr</span></p>
                <p><strong className="text-slate-600 font-extrabold">Options Interested:</strong> <span className="text-slate-900 font-bold">{tutorProfile?.interestedIn?.join(", ") || "None specified"}</span></p>
                <p><strong className="text-slate-600 font-extrabold">Coins Balance:</strong> <span className="text-amber-600 font-black">🪙 {tutorProfile?.wallet?.balance ?? 0} Coins</span></p>
              </div>
            </div>
          )}
        </div>

        {/* Subjects & Class Levels Pill Grid */}
        {isTutor && (
          <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-black text-[#0F2540] text-sm uppercase tracking-wider flex items-center gap-2">
                  <BookOpen size={18} className="text-[#2D9E6B]" />
                  Selected Taught Subjects &amp; Class Levels
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  Click the <span className="text-red-500 font-black">✕</span> on any chip to remove it, or use the buttons to add more.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddSubjectModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <Plus size={14} /> Add Subjects
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddClassModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <Plus size={14} /> Add Classes
                </button>
              </div>
            </div>

            {/* Feedback Message Banner */}
            {subjectFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  subjectFeedback.type === "success"
                    ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                    : "bg-red-100 text-red-900 border border-red-300"
                }`}
              >
                {subjectFeedback.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                <span>{subjectFeedback.message}</span>
              </div>
            )}

            {/* Quick Add Inline Subject Input */}
            <div className="flex flex-col sm:flex-row items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs">
              <input
                type="text"
                value={customSubjectInput}
                onChange={(e) => setCustomSubjectInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomSubject();
                  }
                }}
                placeholder="Type any subject (e.g. Maths for Class X, Physics for NEET) and press Enter..."
                className="flex-1 px-3.5 py-2 text-xs font-bold text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
              />
              <button
                type="button"
                disabled={!customSubjectInput.trim() || isSavingSubjects}
                onClick={handleAddCustomSubject}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#2D9E6B] hover:bg-[#238357] disabled:opacity-40 text-white text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
              >
                {isSavingSubjects ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
                Add Subject
              </button>
            </div>

            {/* Subjects List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Taught Subjects ({tutorSubjects.length})
                </span>
                {tutorSubjects.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm("Are you sure you want to clear all subjects for this tutor?")) return;
                      setTutorSubjects([]);
                      setIsSavingSubjects(true);
                      await adminUpdateTutorSubjectsAndClassesAction(user.id, [], tutorClassLevels);
                      setIsSavingSubjects(false);
                      setSubjectFeedback({ type: "success", message: "All subjects cleared." });
                    }}
                    className="text-[11px] font-bold text-red-500 hover:text-red-700 hover:underline cursor-pointer"
                  >
                    Clear All Subjects
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {tutorSubjects.length > 0 ? (
                  tutorSubjects.map((sub) => (
                    <span
                      key={sub}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-950 border border-emerald-300 text-xs font-black shadow-2xs group hover:bg-emerald-200 transition-all"
                    >
                      <span>📚 {sub}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSubject(sub)}
                        disabled={isSavingSubjects}
                        title={`Remove "${sub}"`}
                        className="w-4 h-4 rounded-full bg-emerald-200 text-emerald-800 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <CloseIcon size={11} strokeWidth={3} />
                      </button>
                    </span>
                  ))
                ) : (
                  <span className="text-slate-400 text-xs italic font-semibold">
                    No subjects added yet. Type a subject above or click &quot;Add Subjects&quot;.
                  </span>
                )}
              </div>
            </div>

            {/* Class Levels List */}
            <div className="space-y-2 pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Target Class Levels ({tutorClassLevels.length})
                </span>
                {tutorClassLevels.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm("Are you sure you want to clear all class levels for this tutor?")) return;
                      setTutorClassLevels([]);
                      setIsSavingSubjects(true);
                      await adminUpdateTutorSubjectsAndClassesAction(user.id, tutorSubjects, []);
                      setIsSavingSubjects(false);
                      setSubjectFeedback({ type: "success", message: "All class levels cleared." });
                    }}
                    className="text-[11px] font-bold text-red-500 hover:text-red-700 hover:underline cursor-pointer"
                  >
                    Clear All Classes
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {tutorClassLevels.length > 0 ? (
                  tutorClassLevels.map((lvl) => (
                    <span
                      key={lvl}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-100 text-cyan-950 border border-cyan-300 text-xs font-black shadow-2xs group hover:bg-cyan-200 transition-all"
                    >
                      <span>🎯 {lvl}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveClassLevel(lvl)}
                        disabled={isSavingSubjects}
                        title={`Remove "${lvl}"`}
                        className="w-4 h-4 rounded-full bg-cyan-200 text-cyan-800 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <CloseIcon size={11} strokeWidth={3} />
                      </button>
                    </span>
                  ))
                ) : (
                  <span className="text-slate-400 text-xs italic font-semibold">
                    No class levels selected yet. Click &quot;Add Classes&quot; to pick levels.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Verification & Document Links Summary */}
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <h3 className="font-black text-[#0F2540] text-xs uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck size={16} className="text-amber-500" />
            Verification Badges &amp; Document Links
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            {idViewUrl ? (
              <a href={idViewUrl} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-xl bg-blue-100 text-blue-900 hover:bg-blue-200 text-xs font-black flex items-center gap-1.5 border border-blue-300 shadow-2xs">
                <ExternalLink size={14} /> Govt ID Proof
              </a>
            ) : (
              <span className="text-xs text-slate-500 font-semibold">No ID Proof uploaded</span>
            )}
            {addressViewUrl ? (
              <a href={addressViewUrl} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-xl bg-emerald-100 text-emerald-900 hover:bg-emerald-200 text-xs font-black flex items-center gap-1.5 border border-emerald-300 shadow-2xs">
                <ExternalLink size={14} /> Address Proof
              </a>
            ) : (
              <span className="text-xs text-slate-500 font-semibold">No Address Proof uploaded</span>
            )}
            {selfieViewUrl ? (
              <a href={selfieViewUrl} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-xl bg-amber-100 text-amber-900 hover:bg-amber-200 text-xs font-black flex items-center gap-1.5 border border-amber-300 shadow-2xs">
                <ExternalLink size={14} /> Selfie Photo
              </a>
            ) : (
              <span className="text-xs text-slate-500 font-semibold">No Selfie Photo</span>
            )}
            {introVideoViewUrl && (
              <a href={introVideoViewUrl} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-xl bg-purple-100 text-purple-900 hover:bg-purple-200 text-xs font-black flex items-center gap-1.5 border border-purple-300 shadow-2xs">
                <ExternalLink size={14} /> Intro Video Link
              </a>
            )}
          </div>
        </div>
      </div>

      {/* ── CARD 4: INTERNAL STAFF NOTES & AUDIT TRAIL ── */}
      <div className="rounded-3xl p-6 sm:p-8 space-y-6 bg-white border border-slate-200 shadow-xl shadow-slate-200/50">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700">
              <MessageSquare size={20} />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#0F2540]">
                Internal Staff Notes &amp; Handover Instructions
              </h2>
              <p className="text-xs text-slate-500 font-semibold">
                Leave notes for sub-admins or staff members to document ongoing status and next tasks.
              </p>
            </div>
          </div>
          <span className="text-xs font-black text-amber-700 bg-amber-100 px-3.5 py-1.5 rounded-full border border-amber-200">
            {notesList.length} Notes Logged
          </span>
        </div>

        {/* Add Note Form */}
        <form onSubmit={handleAddNote} className="space-y-3">
          <textarea
            rows={3}
            value={newNoteText}
            onChange={(e) => setNewNoteText(e.target.value)}
            placeholder="Type internal staff note (e.g. 'Spoke to tutor: Aadhaar verified, pending degree certificate upload. Next sub-admin please approve after check.')..."
            className="w-full rounded-2xl p-4 text-xs text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold resize-none"
          />
          <button
            type="submit"
            disabled={isAddingNote || !newNoteText.trim()}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#0F2540] hover:bg-[#1A3C5E] text-white font-black text-xs transition-all cursor-pointer shadow-md active:scale-98 disabled:opacity-50"
          >
            {isAddingNote ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            <span>Post Internal Note to Audit Log</span>
          </button>
        </form>

        {/* Notes Timeline Stream */}
        <div className="space-y-3 pt-2">
          {notesList.length > 0 ? (
            notesList.map((n) => (
              <div key={n.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-[#0F2540] flex items-center gap-1.5">
                    <User size={14} className="text-[#2D9E6B]" /> {n.authorName}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono font-bold">
                    {new Date(n.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-slate-800 whitespace-pre-wrap font-bold leading-relaxed">
                  {n.content}
                </p>
              </div>
            ))
          ) : (
            <div className="p-6 text-center rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 font-bold">
              No internal staff notes posted yet for this user.
            </div>
          )}
        </div>
      </div>

      {/* ── CARD 5: SEND & SCHEDULE CUSTOM NOTIFICATION ── */}
      <div
        id="admin-notify"
        className="rounded-3xl p-6 sm:p-8 space-y-6 bg-white border border-slate-200 shadow-xl shadow-slate-200/50 scroll-mt-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-[#2D9E6B]">
              <Bell size={20} />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#0F2540]">
                Send Custom Notification (WhatsApp, Email &amp; In-App)
              </h2>
              <p className="text-xs text-slate-500 font-semibold">
                Direct dispatch via Aqua SMS (WhatsApp) and Resend (Email), or schedule for later.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsScheduleMode(!isScheduleMode)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
              isScheduleMode
                ? "bg-purple-600 text-white shadow-md"
                : "bg-blue-100 text-blue-900 border border-blue-300"
            }`}
          >
            {isScheduleMode ? "🗓️ Schedule Mode Active" : "⚡ Instant Dispatch"}
          </button>
        </div>

        {/* Recipient Contact Status Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-bold">
          <div className="flex items-center gap-2.5">
            <Smartphone size={16} className={user.phone ? "text-emerald-600" : "text-amber-500"} />
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-extrabold tracking-wider">Mobile / WhatsApp</span>
              <span className="text-slate-900 font-black">
                {user.phone ? `+91 ${user.phone}` : "No mobile on file (WhatsApp disabled)"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Mail size={16} className={user.email && !user.email.includes("@apnatutorhub") ? "text-blue-600" : "text-slate-400"} />
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-extrabold tracking-wider">Email (Resend)</span>
              <span className="text-slate-900 font-black truncate max-w-[200px] block">
                {user.email || "No email on file"}
                {user.email?.includes("@apnatutorhub") && " (Auto-assigned)"}
              </span>
            </div>
          </div>
        </div>

        {/* Live Delivery Report Banner */}
        {notifDeliveryReport && (
          <div
            className={`p-4 rounded-2xl border text-xs font-bold whitespace-pre-line animate-in fade-in ${
              notifDeliveryReport.success
                ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                : "bg-rose-50 border-rose-300 text-rose-950"
            }`}
          >
            <div className="flex items-center gap-2 font-black mb-1">
              {notifDeliveryReport.success ? <CheckCircle2 size={16} className="text-emerald-600" /> : <AlertCircle size={16} className="text-rose-600" />}
              <span>{notifDeliveryReport.success ? "Dispatch Summary" : "Dispatch Error"}</span>
            </div>
            <div>{notifDeliveryReport.summary}</div>
          </div>
        )}

        {/* Quick Message Templates */}
        <div>
          <label className="mb-2 block text-xs font-extrabold text-slate-700">Quick Template Fill</label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setNotifTitle("Action Required: Complete Your KYC Verification");
                setNotifMessage(
                  `Hello ${user.name || "Tutor"},\n\nPlease upload your pending KYC documents (Aadhaar/ID proof & photo) in your ApnaTutorHub account so our team can approve your profile and grant you access to student enquiries.`
                );
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold border border-slate-200 transition-colors cursor-pointer"
            >
              📋 KYC Verification Alert
            </button>
            <button
              type="button"
              onClick={() => {
                setNotifTitle("New Tuition Enquiries Available in Your Area");
                setNotifMessage(
                  `Hello ${user.name || "Tutor"},\n\nNew tuition enquiries matching your subjects have just been posted in your locality. Log in to your ApnaTutorHub account to review details and apply before the slots fill up.`
                );
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold border border-slate-200 transition-colors cursor-pointer"
            >
              🎯 New Student Lead Alert
            </button>
            <button
              type="button"
              onClick={() => {
                setNotifTitle("Message from ApnaTutorHub Admin Team");
                setNotifMessage(
                  `Hello ${user.name || "User"},\n\nWe are following up regarding your ApnaTutorHub account. Please feel free to reply directly or contact our support if you have any questions or require assistance.`
                );
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold border border-slate-200 transition-colors cursor-pointer"
            >
              💬 General Support Notice
            </button>
          </div>
        </div>

        <form onSubmit={handleSendNotification} className="space-y-4">
          {/* Channel Selector Cards */}
          <div>
            <label className="mb-2 block text-xs font-extrabold text-slate-700">
              Select Delivery Channel *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => setNotifChannel("WHATSAPP")}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  notifChannel === "WHATSAPP"
                    ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-sm ring-2 ring-emerald-500/20"
                    : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-base">🟢</span>
                  <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">Aqua</span>
                </div>
                <div className="font-extrabold text-xs">WhatsApp Direct</div>
                <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Phone message</div>
              </button>

              <button
                type="button"
                onClick={() => setNotifChannel("EMAIL")}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  notifChannel === "EMAIL"
                    ? "bg-blue-50 border-blue-500 text-blue-950 shadow-sm ring-2 ring-blue-500/20"
                    : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-base">✉️</span>
                  <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">Resend</span>
                </div>
                <div className="font-extrabold text-xs">Direct Email</div>
                <div className="text-[10px] text-slate-500 font-semibold mt-0.5">HTML via Resend</div>
              </button>

              <button
                type="button"
                onClick={() => setNotifChannel("ALL")}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  notifChannel === "ALL"
                    ? "bg-purple-50 border-purple-500 text-purple-950 shadow-sm ring-2 ring-purple-500/20"
                    : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-base">🚀</span>
                  <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">Multi</span>
                </div>
                <div className="font-extrabold text-xs">All Channels</div>
                <div className="text-[10px] text-slate-500 font-semibold mt-0.5">WA + Email + Bell</div>
              </button>

              <button
                type="button"
                onClick={() => setNotifChannel("WEB")}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  notifChannel === "WEB"
                    ? "bg-slate-100 border-slate-400 text-slate-900 shadow-sm ring-2 ring-slate-400/20"
                    : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-base">🔔</span>
                  <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">In-App</span>
                </div>
                <div className="font-extrabold text-xs">Dashboard Bell</div>
                <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Bell only (no SMS)</div>
              </button>
            </div>
          </div>

          {(notifChannel === "WHATSAPP" || notifChannel === "ALL") && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
              {/* 24-Hour Customer Service Window Status Banner */}
              {(() => {
                const nowMs = Date.now();
                const lastInboundMs = whatsappWindow?.lastInboundAt
                  ? new Date(whatsappWindow.lastInboundAt).getTime()
                  : 0;
                const formatAgo = (ms: number) => {
                  if (!ms) return "Never";
                  const diffMin = Math.max(1, Math.floor((nowMs - ms) / 60000));
                  if (diffMin < 60) return `${diffMin}m ago`;
                  const diffHr = Math.floor(diffMin / 60);
                  if (diffHr < 24) return `${diffHr}h ${diffMin % 60}m ago`;
                  const diffDays = Math.floor(diffHr / 24);
                  return `${diffDays}d ago`;
                };
                if (is24hWindowOpen) {
                  const remMin = Math.max(1, Math.floor((windowExpiresMs - nowMs) / 60000));
                  const remHr = Math.floor(remMin / 60);
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-100/80 px-3 py-2 text-[11px] font-bold text-emerald-950">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        24h Window OPEN ({remHr}h {remMin % 60}m left) — Custom Text allowed
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-800">
                        Last reply: {formatAgo(lastInboundMs)}
                      </span>
                    </div>
                  );
                }
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-900">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                      24h Window CLOSED — Use Approved Template (free-form text may fail)
                    </span>
                    <span className="text-[10px] font-semibold text-rose-700">
                      Last reply: {formatAgo(lastInboundMs)}
                    </span>
                  </div>
                );
              })()}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-emerald-950">
                  WhatsApp Send Mode
                </label>
                <div className="inline-flex rounded-xl bg-white p-1 border border-emerald-200 gap-1">
                  <button
                    type="button"
                    onClick={() => setWaMode("text")}
                    className={`px-3 py-1 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                      waMode === "text"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    💬 Custom Text (24h Window)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWaMode("template")}
                    className={`px-3 py-1 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                      waMode === "template"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    📋 Approved Template (Anytime)
                  </button>
                </div>
              </div>

              {waMode === "template" && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      Select Approved WhatsApp Template *
                    </label>
                    <select
                      value={waTemplateId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setWaTemplateId(val);
                        if (val === "tutor_first_class_update") {
                          setWaPlaceholdersText(user.name?.trim() || "Teacher");
                          setNotifTitle("First Class Update — No Upfront Fee");
                          setNotifMessage(
                            `Hello ${user.name?.trim() || "Teacher"}, Your ApnaTutorHub tutor registration is active. No upfront payment is required for your first class allotment. A platform service fee of 50% of the first month's tuition fee applies only after a class is finalized.`
                          );
                        } else if (val === "tuition_enquiry_direct" || val === "tutor_location_details") {
                          setWaPlaceholdersText("");
                        }
                      }}
                      className="w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 bg-white border border-emerald-200 font-bold outline-none focus:border-emerald-500"
                    >
                      <option value="tutor_first_class_update">
                        tutor_first_class_update — Zero Upfront First Class Update (1 var: Name)
                      </option>
                      <option value="tuition_enquiry_direct">
                        tuition_enquiry_direct — Tuition Enquiry Alert (Direct)
                      </option>
                      <option value="tutor_location_details">
                        tutor_location_details — Tutor Location &amp; Student Details
                      </option>
                      <option value="information2">
                        information2 — Default Tuition Enquiry Alert (8 vars)
                      </option>
                      <option value="__custom__">
                        Other Approved Template ID...
                      </option>
                    </select>
                  </div>

                  {waTemplateId === "__custom__" && (
                    <div>
                      <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                        Custom Approved Template Name / ID *
                      </label>
                      <input
                        value={waCustomTemplateId}
                        onChange={(e) => setWaCustomTemplateId(e.target.value)}
                        placeholder="e.g. tutor_first_class_update"
                        className="w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 bg-white border border-emerald-200 font-bold outline-none focus:border-emerald-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      Template Variables / Placeholders (one per line for {"{{1}}"}, {"{{2}}"}...)
                    </label>
                    <textarea
                      rows={2}
                      value={waPlaceholdersText}
                      onChange={(e) => setWaPlaceholdersText(e.target.value)}
                      placeholder={"Line 1 -> {{1}} (e.g. Tutor Name)\nLine 2 -> {{2}} (if template has more)"}
                      className="w-full rounded-xl p-3 text-xs text-slate-900 bg-white border border-emerald-200 font-bold outline-none focus:border-emerald-500 resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Notification Title *</label>
            <input
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              placeholder="e.g. Document Update Required or Lead Matched!"
              required
              className="w-full rounded-2xl px-4 py-3 text-xs text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Notification Message Body *</label>
            <textarea
              rows={4}
              value={notifMessage}
              onChange={(e) => setNotifMessage(e.target.value)}
              placeholder="Enter custom message to send to user..."
              required
              className="w-full rounded-2xl p-4 text-xs text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold resize-none"
            />
          </div>

          {isScheduleMode && (
            <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 space-y-2 animate-in fade-in">
              <label className="text-xs font-black text-purple-900 flex items-center gap-2">
                <Clock size={16} />
                Schedule Notification Delivery Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={scheduledAtDate}
                onChange={(e) => setScheduledAtDate(e.target.value)}
                required={isScheduleMode}
                className="w-full rounded-xl px-4 py-2.5 text-xs text-slate-900 outline-none bg-white border border-purple-200 font-mono font-bold"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isPending || !notifTitle.trim() || !notifMessage.trim()}
            className="flex items-center justify-center gap-2.5 w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 text-white font-black text-xs sm:text-sm transition-all cursor-pointer shadow-lg shadow-emerald-500/20 active:scale-98 disabled:opacity-50"
          >
            {isScheduleMode ? <Clock size={18} /> : <Send size={18} />}
            <span>
              {isScheduleMode
                ? "Schedule Notification for Later"
                : notifChannel === "ALL"
                  ? "🚀 Send Instant Broadcast (WhatsApp + Email + In-App)"
                  : notifChannel === "WHATSAPP"
                    ? "🟢 Send Instant WhatsApp Message via Aqua"
                    : notifChannel === "EMAIL"
                      ? "✉️ Send Instant Email via Resend"
                      : "🔔 Post In-App Notification Bell"}
            </span>
          </button>
        </form>
      </div>

      {/* ── PARENT LEAFLET MAP PICKER MODAL (ADMIN ON-BEHALF) ── */}
      <OpenStreetMapPickerModal
        isOpen={isParentMapOpen}
        onClose={() => setIsParentMapOpen(false)}
        initialLat={parentLat || 28.6139}
        initialLon={parentLng || 77.209}
        onConfirmLocation={(result) => {
          if (result.city) setParentCity(result.city);
          if (result.state) setParentState(result.state);
          if (result.pincode) setParentPincode(result.pincode);
          if (result.fullAddress) setParentAddress(result.fullAddress);
          if (result.lat != null) setParentLat(result.lat);
          if (result.lon != null) setParentLng(result.lon);
        }}
      />

      {/* ── CHILD / STUDENT PROFILE ADD/EDIT MODAL FOR ADMIN ── */}
      {isStudentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 py-6 sm:py-10 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl border border-slate-200 space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <GraduationCap size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-[#0F2540]">
                    {editingStudentId ? "Edit Child / Student Profile" : "Add New Child / Student"}
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    All fields below are optional &mdash; fill whatever information you have
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsStudentModalOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-5">
              {/* Child Profile Photo / Avatar Picker */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <ProfilePhotoUpload
                  name="studentImage"
                  value={studentImage}
                  onChange={setStudentImage}
                  docType="student-avatar"
                  fallbackName={studentName || "Student"}
                  label="Child Profile Picture / Avatar"
                  showPresets={true}
                />
              </div>

              {/* Student Name */}
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-[#0F2540]">
                  Child Name <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold"
                />
              </div>

              {/* Class Level & Board Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-[#0F2540]">
                    Class / Grade <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <select
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                    className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold cursor-pointer"
                  >
                    <option value="">Select Class / Grade (Optional)</option>
                    {CLASS_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-[#0F2540]">
                    Educational Board <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <select
                    value={studentBoard}
                    onChange={(e) => setStudentBoard(e.target.value)}
                    className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold cursor-pointer"
                  >
                    <option value="">Select Board (Optional)</option>
                    {BOARDS.map((board) => (
                      <option key={board} value={board}>
                        {board}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Real Interactive SubjectPicker */}
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-[#0F2540] flex items-center justify-between">
                  <span>Subjects Needed <span className="text-slate-400 font-normal">(optional)</span></span>
                  <span className="text-[11px] font-bold text-emerald-600">
                    {studentSubjects.length} selected
                  </span>
                </label>
                <SubjectPicker
                  value={studentSubjects}
                  onChange={setStudentSubjects}
                  classLevel={studentClass}
                />
              </div>

              {/* Notes */}
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-[#0F2540]">
                  Notes / Learning Goals <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={studentNotes}
                  onChange={(e) => setStudentNotes(e.target.value)}
                  placeholder="e.g. Preparing for board exams, weak in physics numericals, school name..."
                  className="w-full rounded-2xl px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#2D9E6B] font-bold resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsStudentModalOpen(false)}
                  className="px-5 py-3 rounded-2xl border border-slate-200 text-xs font-extrabold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingStudent}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-lg shadow-blue-500/20 transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50 active:scale-95"
                >
                  {isSavingStudent ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  <span>{editingStudentId ? "Save Child Changes" : "Create Child Profile"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD / EDIT SUBJECTS (SUBJECTPICKER) ── */}
      {isAddSubjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <BookOpen size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#0F2540]">
                    Select Taught Subjects
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    Pick from the full subject taxonomy or search by name.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddSubjectModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <CloseIcon size={20} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              <SubjectPicker
                value={tutorSubjects}
                onChange={setTutorSubjects}
                max={60}
              />
            </div>

            <div className="flex items-center justify-between p-4 border-t border-slate-100 bg-slate-50">
              <span className="text-xs font-bold text-slate-600">
                {tutorSubjects.length} subjects selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddSubjectModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={isSavingSubjects}
                  onClick={() => handleSaveModalSubjects(tutorSubjects)}
                  className="px-5 py-2 rounded-xl bg-[#2D9E6B] hover:bg-[#238357] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  {isSavingSubjects ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Save Subjects
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD / EDIT CLASS LEVELS ── */}
      {isAddClassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-cyan-100 text-cyan-700 flex items-center justify-center font-bold">
                  <GraduationCap size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#0F2540]">
                    Select Target Class Levels
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    Toggle which classes and exam levels this tutor teaches.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddClassModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <CloseIcon size={20} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {/* Standard Class Levels Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CLASS_LEVELS.map((cl) => {
                  const isSelected = tutorClassLevels.includes(cl);
                  return (
                    <button
                      key={cl}
                      type="button"
                      onClick={() => handleToggleClassLevel(cl)}
                      className={`p-3 rounded-2xl border-2 text-left text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? "bg-cyan-50 border-cyan-500 text-cyan-950 shadow-2xs"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:border-cyan-300 hover:bg-white"
                      }`}
                    >
                      <span>🎯 {cl}</span>
                      {isSelected && <Check size={14} className="text-cyan-600 shrink-0" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>

              {/* Custom Class Level Input */}
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <label className="text-xs font-black text-slate-700 block">
                  Add Custom Class / Competitive Exam:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customClassInput}
                    onChange={(e) => setCustomClassInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomClassLevel();
                      }
                    }}
                    placeholder="e.g. UPSC, SAT, Olympiad, Grade 11-12..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    disabled={!customClassInput.trim() || isSavingSubjects}
                    onClick={handleAddCustomClassLevel}
                    className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-40 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 border-t border-slate-100 bg-slate-50">
              <span className="text-xs font-bold text-slate-600">
                {tutorClassLevels.length} class levels selected
              </span>
              <button
                type="button"
                onClick={() => setIsAddClassModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-black cursor-pointer shadow-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
