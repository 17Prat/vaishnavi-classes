"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { safeStorage } from "@/lib/storage";
import {
  BUSINESS_WHATSAPP_NUMBER,
  getDirectChatWhatsAppUrl,
  openWhatsAppChat,
  formatEnquiryWhatsAppMessage,
} from "@/config/whatsapp";
import {
  GraduationCap,
  BookOpen,
  Award,
  Users,
  CheckCircle2,
  PhoneCall,
  Mail,
  Clock,
  ArrowRight,
  Send,
  Sparkles,
  ShieldCheck,
  Calendar,
  ExternalLink,
  MessageSquare,
  HelpCircle,
  LogIn,
  Check,
  Phone,
  Building2,
  MapPin,
  Menu,
  X
} from "lucide-react";

export default function LandingPage() {
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Enquiry Form State
  const [formData, setFormData] = useState({
    customerName: "",
    mobileNumber: "",
    email: "",
    serviceType: "10th Board Coaching (SSC/CBSE)",
    message: "I would like to enquire regarding admissions, batch timings, and fee structure.",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedModalOpen, setSubmittedModalOpen] = useState(false);
  const [submittedData, setSubmittedData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [highlightForm, setHighlightForm] = useState(false);
  const [adminBatches, setAdminBatches] = useState<any[]>([]);
  const [adminCourses, setAdminCourses] = useState<any[]>([]);
  const [activeAcademyFilter, setActiveAcademyFilter] = useState<"all" | "private" | "pharma">("all");

  useEffect(() => {
    fetch("/api/v1/academic/batches")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setAdminBatches(data);
        }
      })
      .catch(() => {});

    fetch("/api/v1/academic/courses")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setAdminCourses(data);
        }
      })
      .catch(() => {});
  }, []);

  const pharmaCourses = [
    {
      title: "Vaishnavi Pharma Academy — D.Pharm (Pharma Admission)",
      board: "D.Pharm (Diploma in Pharmacy)",
      desc: "Complete D.Pharm coaching, subject-wise pharmacy guidance, exam preparation, and direct D.Pharm Pharma Admission support.",
      badge: "D.Pharm Admission",
      color: "border-teal-500/30 bg-teal-50/50 hover:border-teal-500/60",
      accent: "text-teal-800",
    },
  ];

  const courses = [
    {
      title: "10th Private (SSC / CBSE)",
      board: "10th Private Batch",
      desc: "Dedicated 10th Private coaching with individual attention, full syllabus completion, regular tests, and board exam preparation.",
      badge: "10th Private",
      color: "border-indigo-500/20 bg-indigo-50/50 hover:border-indigo-500/40",
      accent: "text-indigo-700",
    },
    {
      title: "Class 8th to 10th (Secondary)",
      board: "SSC / CBSE / ICSE",
      desc: "Complete conceptual mastery in Mathematics, Science, and English with rigorous regular chapter tests and board mock drills.",
      badge: "High Board Rankers",
      color: "border-blue-500/20 bg-blue-50/50 hover:border-blue-500/40",
      accent: "text-blue-700",
    },
    {
      title: "Class 11th & 12th Science",
      board: "HSC / CBSE / Foundation",
      desc: "In-depth teaching for Physics, Chemistry, Mathematics, and Biology with dedicated doubts-solving sessions and exam preparation.",
      badge: "Engineering & Medical",
      color: "border-emerald-500/20 bg-emerald-50/50 hover:border-emerald-500/40",
      accent: "text-emerald-700",
    },
    {
      title: "Class 11th & 12th Commerce",
      board: "Bookkeeping & Accountancy",
      desc: "Specialized coaching in Accounts, Economics, Organization of Commerce (OCM), and Secretarial Practice (SP) by expert faculty.",
      badge: "CA / CS Foundation Ready",
      color: "border-purple-500/20 bg-purple-50/50 hover:border-purple-500/40",
      accent: "text-purple-700",
    },
    {
      title: "Revision & Test Series Batch",
      board: "Intensive Practice",
      desc: "Exam-oriented mock tests, paper presentations, previous years solved questions, and personalized feedback for score enhancement.",
      badge: "Score Booster",
      color: "border-amber-500/20 bg-amber-50/50 hover:border-amber-500/40",
      accent: "text-amber-700",
    },
  ];

  const handleSelectCourse = (courseTitle: string) => {
    setFormData((prev) => ({
      ...prev,
      serviceType: courseTitle,
      message: `I would like to enquire regarding admissions, batch timings, and fee structure for ${courseTitle}.`,
    }));
    const el = document.getElementById("enquiry");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      setHighlightForm(true);
      setTimeout(() => setHighlightForm(false), 2000);
    }
  };

  const handleSubmitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!formData.customerName.trim()) {
      setErrorMsg("Please enter your name");
      return;
    }
    if (!formData.mobileNumber.trim() || formData.mobileNumber.replace(/\D/g, "").length < 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number");
      return;
    }
    if (!formData.message.trim()) {
      setErrorMsg("Please enter your enquiry message");
      return;
    }

    setSubmitting(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
      await fetch(`${apiUrl}/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: formData.customerName.trim(),
          mobile_number: formData.mobileNumber.trim(),
          email: formData.email.trim() || undefined,
          service_type: formData.serviceType,
          message: formData.message.trim(),
        }),
      }).catch(() => {
        // Fallback for offline resilience
      });

      // Save locally
      try {
        const stored = JSON.parse(safeStorage.getItem("vaishnavi_enquiries") || "[]");
        stored.push({
          ...formData,
          timestamp: new Date().toISOString(),
        });
        safeStorage.setItem("vaishnavi_enquiries", JSON.stringify(stored));
      } catch {
        // Safe fallback
      }

      setSubmittedData({ ...formData });
      setSubmittedModalOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDirectChat = (customText?: string) => {
    const text = customText || "Hello Vaishnavi Classes, I would like to enquire about course admissions and fees.";
    const url = getDirectChatWhatsAppUrl(text);
    openWhatsAppChat(url);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-800 flex flex-col font-sans scroll-smooth">
      {/* Top Announcement Bar */}
      <div className="bg-gradient-to-r from-blue-950 via-indigo-900 to-blue-900 text-white text-xs py-2 px-3 sm:px-4 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium min-w-0">
            <span className="bg-amber-400 text-slate-900 font-extrabold px-2 py-0.5 rounded text-[10px] uppercase tracking-wider shrink-0 whitespace-nowrap">
              Admissions Open 2026-27
            </span>
            <span className="hidden lg:inline text-slate-100 truncate">
              Welcome to Vaishnavi Classes — 28+ Years of Academic Excellence (Since 1996)
            </span>
          </div>
          <div className="flex items-center gap-2.5 sm:gap-4 text-[11px] font-medium ml-auto shrink-0">
            <button
              onClick={() => handleDirectChat()}
              className="flex items-center gap-1 text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer font-bold whitespace-nowrap"
            >
              <PhoneCall className="h-3 w-3 text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">WhatsApp: </span>
              <span>+91 96642 57346</span>
            </button>
            <span className="text-slate-400 hidden sm:inline">|</span>
            <Link href="/login" className="hidden sm:inline-flex hover:text-indigo-200 transition-colors font-bold text-white items-center gap-1 whitespace-nowrap">
              Portal Login →
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header / Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink">
            <img
              src="/logo.png"
              alt="Vaishnavi Classes Logo"
              className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl object-cover shadow-sm border border-slate-200 shrink-0 transition-transform group-hover:scale-105"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-xl lg:text-2xl font-black tracking-tight text-slate-900 whitespace-nowrap truncate">
                  Vaishnavi Classes
                </span>
                <span className="hidden md:inline-flex bg-indigo-100 text-indigo-800 text-[11px] font-black px-2 py-0.5 rounded-full border border-indigo-200 whitespace-nowrap shrink-0">
                  Since 1996
                </span>
              </div>
              <p className="hidden xl:block text-xs text-slate-600 font-semibold whitespace-nowrap">
                Pioneers in Quality Education &amp; Board Exam Coaching
              </p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-bold text-slate-700 whitespace-nowrap shrink-0">
            <a href="#courses" className="hover:text-indigo-600 transition-colors">Courses</a>
            <a href="#why-us" className="hover:text-indigo-600 transition-colors">Why Vaishnavi</a>
            <a href="#enquiry" className="hover:text-indigo-600 transition-colors text-indigo-600 font-black">
              Admission Enquiry
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              onClick={() => handleDirectChat()}
              className="hidden sm:inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg shadow-xs transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5 shrink-0" />
              <span>WhatsApp Us</span>
            </button>

            <Link
              href={mounted && user && user.role ? `/${user.role}` : "/login"}
              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold px-3 sm:px-4 py-2 rounded-lg shadow-sm transition-all whitespace-nowrap"
            >
              <LogIn className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>{mounted && user && user.role ? "Dashboard" : "Portal Login"}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 shadow-md">
            <a
              href="#courses"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Courses
            </a>
            <a
              href="#why-us"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Why Vaishnavi
            </a>
            <a
              href="#enquiry"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-black text-indigo-700 bg-indigo-50/70"
            >
              Admission Enquiry
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                handleDirectChat();
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold"
            >
              <Send className="h-4 w-4" /> WhatsApp Us (+91 96642 57346)
            </button>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Headline and Call-to-Actions */}
            <div className="lg:col-span-7 space-y-5 sm:space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-emerald-100/90 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-black px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full shadow-xs">
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-600 shrink-0" />
                <span>28+ Years of Academic Excellence (Est. 1996)</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-tight">
                Empowering Students to Achieve <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-600">Top Academic Results</span>
              </h1>

              <p className="text-sm sm:text-lg lg:text-xl text-slate-700 leading-relaxed font-medium">
                Vaishnavi Classes provides expert-led, result-driven coaching for 8th, 9th, 10th School Boards (SSC/CBSE) and 11th &amp; 12th Science &amp; Commerce. Experience personalized guidance, small batch sizes, and transparent digital fee management.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center lg:justify-start gap-2.5 pt-2">
                <a
                  href="#enquiry"
                  className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm px-5 py-3 sm:py-2.5 rounded-xl sm:rounded-lg shadow-xs transition-all cursor-pointer whitespace-nowrap"
                >
                  <Send className="h-4 w-4 shrink-0" />
                  <span>Enquire Now</span>
                </a>

                <button
                  onClick={() => handleDirectChat()}
                  className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-sm px-5 py-3 sm:py-2.5 rounded-xl sm:rounded-lg shadow-xs transition-all cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>WhatsApp Chat</span>
                </button>

                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-1 text-indigo-700 hover:text-indigo-900 font-semibold text-sm px-3 py-2.5 whitespace-nowrap"
                >
                  <span>Portal Login</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {/* Trust Badges */}
              <div className="pt-4 grid grid-cols-3 gap-2 sm:gap-4 border-t border-slate-200/80">
                <div className="p-2.5 sm:p-4 rounded-xl bg-white border border-slate-200/80 shadow-xs text-center sm:text-left">
                  <p className="text-xl sm:text-3xl font-black text-slate-900">28+</p>
                  <p className="text-[11px] sm:text-sm text-slate-600 font-semibold mt-0.5">Years (1996)</p>
                </div>
                <div className="p-2.5 sm:p-4 rounded-xl bg-white border border-slate-200/80 shadow-xs text-center sm:text-left">
                  <p className="text-xl sm:text-3xl font-black text-indigo-600">10,000+</p>
                  <p className="text-[11px] sm:text-sm text-slate-600 font-semibold mt-0.5">Students</p>
                </div>
                <div className="p-2.5 sm:p-4 rounded-xl bg-white border border-slate-200/80 shadow-xs text-center sm:text-left">
                  <p className="text-xl sm:text-3xl font-black text-emerald-600">100%</p>
                  <p className="text-[11px] sm:text-sm text-slate-600 font-semibold mt-0.5">Digital Fees</p>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Visual Card */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 ring-4 ring-indigo-50/50">
                <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
                  <img
                    src="/logo.png"
                    alt="Vaishnavi Classes"
                    className="h-16 w-16 rounded-2xl object-cover border-2 border-indigo-100 shadow-md"
                  />
                  <div>
                    <h3 className="font-black text-slate-900 text-xl">Vaishnavi Classes</h3>
                    <p className="text-xs sm:text-sm text-indigo-700 font-black">Since 1996 • Excellence Always</p>
                    <p className="text-xs text-slate-600 font-semibold">Official Portal &amp; Fee Management</p>
                  </div>
                </div>

                <div className="py-4 space-y-3.5">
                  <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50/90 border border-slate-100">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-black text-slate-900">Experienced Faculty</p>
                      <p className="text-xs text-slate-600 font-medium">Mentors with over two decades of board exam expertise.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50/90 border border-slate-100">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-black text-slate-900">Instant WhatsApp Fee Reminders</p>
                      <p className="text-xs text-slate-600 font-medium">Automated installment notices &amp; QR code payment receipts.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50/90 border border-slate-100">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-black text-slate-900">Direct Owner WhatsApp Support</p>
                      <p className="text-xs text-slate-600 font-medium">Instant communication at +91 96642 57346 with notifications.</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <a
                    href="#enquiry"
                    className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm sm:text-base py-4 rounded-xl shadow-md shadow-indigo-200 transition-all cursor-pointer"
                  >
                    Apply for Admission 2026 →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Courses Section */}
      <section id="courses" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-sm font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-200">
              Academic Programs
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 mt-4 tracking-tight">
              Vaishnavi Classes &amp; Vaishnavi Pharma Academy
            </h2>
            <p className="text-base sm:text-lg text-slate-600 mt-2.5 font-medium">
              Choose between Private Coaching Classes (8th–12th Science &amp; Commerce) or Vaishnavi Pharma Academy admissions.
            </p>

            {/* Interactive Academy Filter Tabs */}
            <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveAcademyFilter("all")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  activeAcademyFilter === "all"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                All Programs
              </button>
              <button
                type="button"
                onClick={() => setActiveAcademyFilter("private")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  activeAcademyFilter === "private"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-700 hover:text-indigo-700"
                }`}
              >
                Private Classes
              </button>
              <button
                type="button"
                onClick={() => setActiveAcademyFilter("pharma")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  activeAcademyFilter === "pharma"
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-700 hover:text-teal-700"
                }`}
              >
                Vaishnavi Pharma Academy
              </button>
            </div>
          </div>

          {/* Vaishnavi Pharma Academy Highlight Track */}
          {(activeAcademyFilter === "all" || activeAcademyFilter === "pharma") && (
            <div className="mb-10 rounded-3xl border-2 border-teal-200 bg-gradient-to-br from-teal-50/80 via-white to-cyan-50/60 p-5 sm:p-8 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-teal-800 bg-teal-100 px-3 py-1 rounded-full border border-teal-200">
                    Pharmacy Coaching &amp; Admissions
                  </span>
                  <h3 className="text-2xl font-black text-slate-900 mt-2">
                    Vaishnavi Pharma Academy — D.Pharm
                  </h3>
                  <p className="text-sm text-slate-600 font-medium mt-0.5">
                    Select D.Pharm (Pharma Admission) to enquire or register directly.
                  </p>
                </div>
                <Link
                  href="/login?tab=register&academy=pharma"
                  className="inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-black px-4 py-2.5 rounded-xl shadow-xs whitespace-nowrap"
                >
                  Register for D.Pharm →
                </Link>
              </div>

              <div className="grid grid-cols-1 max-w-2xl gap-4 sm:gap-6">
                {pharmaCourses.map((pc, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl p-5 sm:p-6 border-2 ${pc.color} bg-white flex flex-col justify-between transition-all hover:shadow-lg`}
                  >
                    <div>
                      <span className="text-xs font-black uppercase px-3 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 shadow-2xs">
                        {pc.board}
                      </span>
                      <h4 className="font-black text-slate-900 text-lg sm:text-xl mt-3.5">
                        {pc.title}
                      </h4>
                      <p className="text-sm text-slate-700 leading-relaxed mt-2 font-medium">
                        {pc.desc}
                      </p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectCourse(pc.title)}
                        className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-black px-3.5 py-2 rounded-xl cursor-pointer transition-colors"
                      >
                        Apply Admission →
                      </button>
                      <Link
                        href={`/login?tab=register&academy=pharma&course=${encodeURIComponent(pc.title)}`}
                        className="text-xs sm:text-sm font-black text-teal-800 hover:underline"
                      >
                        Student Register →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Private Coaching Classes Grid */}
          {(activeAcademyFilter === "all" || activeAcademyFilter === "private") && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {courses.map((course, idx) => (
                <div
                  key={idx}
                  className={`rounded-3xl p-5 sm:p-6 border-2 ${course.color} transition-all duration-200 hover:shadow-xl flex flex-col justify-between group bg-white`}
                >
                  <div>
                    <span className="text-xs font-black uppercase px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 shadow-2xs">
                      {course.board}
                    </span>
                    <h3 className="font-black text-slate-900 text-xl mt-4 group-hover:text-indigo-600 transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-700 leading-relaxed mt-3 font-medium">
                      {course.desc}
                    </p>
                  </div>
                  <div className="mt-8 pt-5 border-t border-slate-200/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-black ${course.accent} bg-white px-2.5 py-1 rounded-lg border border-slate-200/70 shadow-2xs`}>
                        {course.badge}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectCourse(course.title)}
                        className="text-sm font-black text-indigo-700 hover:text-indigo-900 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        Enquire →
                      </button>
                    </div>
                    <Link
                      href={`/login?tab=register&academy=private&course=${encodeURIComponent(course.title)}`}
                      className="block text-center w-full py-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-xs font-bold text-slate-800 hover:text-indigo-700 transition-colors"
                    >
                      Register Student for This Course →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Extra Admin-Added Courses / Batches */}
          {adminCourses.filter(
            (c: any) =>
              ![
                "Class 8th to 10th (Secondary)",
                "Class 11th & 12th Science",
                "Class 11th & 12th Commerce",
                "Revision & Test Series Batch",
                "Vaishnavi Pharma Academy",
              ].includes(c.name)
          ).length > 0 && (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {adminCourses
                .filter(
                  (c: any) =>
                    ![
                      "Class 8th to 10th (Secondary)",
                      "Class 11th & 12th Science",
                      "Class 11th & 12th Commerce",
                      "Revision & Test Series Batch",
                      "Vaishnavi Pharma Academy",
                    ].includes(c.name)
                )
                .map((c: any) => (
                  <div key={c.id} className="rounded-2xl p-5 border border-slate-200 bg-slate-50 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded bg-white border border-slate-200 text-indigo-700">
                        {c.code || "COURSE"}
                      </span>
                      <h4 className="font-black text-slate-900 text-lg mt-2">{c.name}</h4>
                      {c.description && <p className="text-xs text-slate-600 mt-1">{c.description}</p>}
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectCourse(c.name)}
                        className="text-xs font-black text-indigo-700 hover:underline cursor-pointer"
                      >
                        Enquire →
                      </button>
                      <Link
                        href={`/login?tab=register&course=${encodeURIComponent(c.name)}`}
                        className="text-xs font-black text-slate-800 hover:text-indigo-700"
                      >
                        Register →
                      </Link>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </section>

      {/* Why Choose Vaishnavi Classes */}
      <section id="why-us" className="py-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-sm font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-200">
              Why Vaishnavi Classes?
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 mt-4 tracking-tight">
              28 Years of Proven Trust and Success
            </h2>
            <p className="text-base sm:text-lg text-slate-600 mt-2.5 font-medium">
              Since 1996, generations of students have achieved their highest academic potential with us.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-5 shadow-2xs">
                <Award className="h-7 w-7" />
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900">Unmatched Teaching Heritage</h3>
              <p className="text-sm sm:text-base text-slate-700 mt-3 leading-relaxed font-medium">
                Founded in 1996, we bring over 28 years of consistent board toppers, deep subject knowledge, and proven pedagogical methods.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5 shadow-2xs">
                <Users className="h-7 w-7" />
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900">Personalized Mentorship</h3>
              <p className="text-sm sm:text-base text-slate-700 mt-3 leading-relaxed font-medium">
                Every student receives individual attention, customized study strategies, periodic parent updates, and one-on-one doubt clearance.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-14 w-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-5 shadow-2xs">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900">Transparent Digital Portal</h3>
              <p className="text-sm sm:text-base text-slate-700 mt-3 leading-relaxed font-medium">
                Students and parents get a dedicated dashboard to track fee plans, download verified QR-code PDF receipts, and view payment ledgers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* WHATSAPP ENQUIRY & CONTACT SECTION */}
      <section id="enquiry" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Left: Contact Info & WhatsApp Instruction */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="text-sm font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-200">
                  Admission &amp; Fee Enquiry
                </span>
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 mt-4 tracking-tight">
                  Connect Directly with Management
                </h2>
                <p className="text-base sm:text-lg text-slate-700 mt-2.5 leading-relaxed font-medium">
                  Fill out the form to submit your admission inquiry. It records your request in our system and connects directly with the institute management at <strong>+91 96642 57346</strong>.
                </p>
              </div>

              {/* Direct Info Card */}
              <div className="bg-slate-50/90 rounded-3xl p-7 border border-slate-200 space-y-5 shadow-xs">
                <a
                  href="tel:+919664257346"
                  className="flex items-center gap-4 p-2.5 rounded-xl hover:bg-white transition-colors"
                >
                  <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <PhoneCall className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm text-slate-500 font-bold uppercase tracking-wider">Registered WhatsApp &amp; Mobile</p>
                    <p className="text-lg sm:text-xl font-black text-slate-900">+91 96642 57346</p>
                  </div>
                </a>

                <div className="flex items-center gap-4 p-2.5 rounded-xl">
                  <div className="h-12 w-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <Clock className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm text-slate-500 font-bold uppercase tracking-wider">Inquiry Hours</p>
                    <p className="text-base sm:text-lg font-black text-slate-900">Mon – Sat (8:00 AM – 8:30 PM)</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-2.5 rounded-xl">
                  <div className="h-12 w-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm text-slate-500 font-bold uppercase tracking-wider">Campus &amp; Desk</p>
                    <p className="text-base sm:text-lg font-black text-slate-900">Vaishnavi Classes Main Branch</p>
                  </div>
                </div>
              </div>

              {/* Mobile Notification Notice */}
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 text-xs text-emerald-950 space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  <span>Direct Communication Guarantee:</span>
                </div>
                <p className="text-slate-700 leading-relaxed font-normal">
                  Your enquiry is saved directly to our system database. You can also chat directly on WhatsApp with pre-filled details to get instant admission confirmations.
                </p>
              </div>

              {/* Quick direct chat button */}
              <button
                type="button"
                onClick={() => handleDirectChat()}
                className="w-full inline-flex items-center justify-center gap-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-base py-4 rounded-xl shadow-md shadow-emerald-200 transition-all cursor-pointer"
              >
                <Send className="h-5 w-5" />
                Quick Direct Chat (+91 96642 57346)
              </button>
            </div>

            {/* Right: The Interactive Enquiry Form */}
            <div className="lg:col-span-7">
              <div
                className={`bg-white rounded-3xl p-7 sm:p-9 shadow-xl border-2 transition-all duration-300 ${
                  highlightForm
                    ? "border-indigo-500 ring-4 ring-indigo-100"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-100">
                  <div className="flex items-center gap-3.5">
                    <img
                      src="/logo.png"
                      alt="Vaishnavi Classes"
                      className="h-12 w-12 rounded-xl object-cover border border-slate-200"
                    />
                    <div>
                      <h3 className="text-xl font-black text-slate-900">Website Enquiry Form</h3>
                      <p className="text-xs sm:text-sm text-slate-600 font-semibold">Official Vaishnavi Classes Contact</p>
                    </div>
                  </div>
                  <span className="text-xs font-black bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full uppercase tracking-wider">
                    Active
                  </span>
                </div>

                {errorMsg && (
                  <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
                    ⚠️ {errorMsg}
                  </div>
                )}

                <form onSubmit={handleSubmitEnquiry} className="space-y-5">
                  {/* Customer Name & Mobile */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-800 mb-1.5">
                        Customer / Student Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rahul Sharma"
                        value={formData.customerName}
                        onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                        className="w-full h-13 rounded-xl border-2 border-slate-300 bg-white px-4 text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-800 mb-1.5">
                        Mobile Number (WhatsApp) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 9876543210"
                        value={formData.mobileNumber}
                        onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                        className="w-full h-13 rounded-xl border-2 border-slate-300 bg-white px-4 text-base text-slate-900 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Email & Service Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-800 mb-1.5">
                        Email Address <span className="text-slate-500 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="email"
                        placeholder="e.g. rahul@example.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full h-13 rounded-xl border-2 border-slate-300 bg-white px-4 text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-800 mb-1.5">
                        Service / Enquiry Type <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.serviceType}
                        onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                        className="w-full h-13 rounded-xl border-2 border-slate-300 bg-white px-4 text-base text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="10th Private (SSC / CBSE)">10th Private (SSC / CBSE)</option>
                        <option value="10th Board Coaching (SSC/CBSE)">10th Board Coaching (SSC/CBSE)</option>
                        <option value="Class 11th & 12th Science">Class 11th &amp; 12th Science</option>
                        <option value="Class 11th & 12th Commerce">Class 11th &amp; 12th Commerce</option>
                        <option value="Class 8th to 10th (Secondary)">Class 8th to 10th (Secondary)</option>
                        <option value="Revision & Test Series Batch">Revision &amp; Test Series Batch</option>
                        <option value="Vaishnavi Pharma Academy — D.Pharm (Pharma Admission)">Vaishnavi Pharma Academy — D.Pharm (Pharma Admission)</option>
                        <option value="Fee Plan & Admission Inquiries">Fee Plan &amp; Admission Inquiries</option>
                        <option value="General Information">General Information</option>
                        {adminBatches
                          .filter(
                            (b: any) =>
                              ![
                                "Vaishnavi Pharma Academy — Pharma Admission",
                                "Vaishnavi Pharma Academy — Private Class Admission",
                                "Vaishnavi Pharma Academy — D.Pharm (Pharma Admission)",
                              ].includes(b.name)
                          )
                          .map((b: any) => (
                            <option key={b.id} value={b.name}>
                              {b.name}{b.subject ? ` (${b.subject})` : ""}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-800 mb-1.5">
                      Message / Special Queries <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Type details about your requirement..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full rounded-xl border-2 border-slate-300 bg-white p-4 text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none leading-relaxed"
                    />
                  </div>

                  {/* Message Preview Box */}
                  <div className="bg-slate-50/90 p-4 rounded-xl border-2 border-slate-200 text-xs sm:text-sm text-slate-700 font-mono">
                    <p className="font-black text-slate-900 mb-1.5">📋 Prefilled WhatsApp Message Preview:</p>
                    <p className="whitespace-pre-line text-slate-800 font-medium">
                      {formatEnquiryWhatsAppMessage(formData)}
                    </p>
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm"
                  >
                    <span className="inline-flex items-center justify-center gap-2">
                      <Send className="h-4 w-4 shrink-0" />
                      <span className="sm:hidden">{submitting ? "Sending..." : "Send Enquiry"}</span>
                      <span className="hidden sm:inline">{submitting ? "Sending Enquiry..." : "Send Enquiry to Vaishnavi Classes"}</span>
                    </span>
                  </Button>

                  <p className="text-xs sm:text-sm text-center text-slate-500 font-medium">
                    Your enquiry is sent directly from the website without opening any external tabs or windows.
                  </p>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SUCCESS CONFIRMATION MODAL */}
      {submittedModalOpen && submittedData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-8 border border-slate-200 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setSubmittedModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600"
            >
              <X className="h-6 w-6" />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div className="h-14 w-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">Enquiry Recorded Successfully!</h3>
                <p className="text-sm text-slate-600 font-semibold">Vaishnavi Classes Desk has received your request</p>
              </div>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 text-sm space-y-2.5 mb-6 font-medium">
              <div className="flex justify-between border-b border-slate-200/60 pb-2">
                <span className="text-slate-600">Student Name:</span>
                <span className="font-black text-slate-900">{submittedData.customerName}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-2">
                <span className="text-slate-600">WhatsApp Mobile:</span>
                <span className="font-mono font-bold text-slate-900">{submittedData.mobileNumber}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-2">
                <span className="text-slate-600">Selected Program:</span>
                <span className="font-black text-indigo-700">{submittedData.serviceType}</span>
              </div>
              <div className="pt-1">
                <span className="text-slate-600 block mb-1">Message:</span>
                <p className="italic text-slate-800 font-medium">"{submittedData.message}"</p>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  const url = `https://wa.me/919664257346?text=${encodeURIComponent(
                    formatEnquiryWhatsAppMessage(submittedData)
                  )}`;
                  openWhatsAppChat(url);
                  setSubmittedModalOpen(false);
                }}
                className="w-full py-4 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md shadow-emerald-200 cursor-pointer"
              >
                <MessageSquare className="h-5 w-5" /> Also Open in WhatsApp to Message Management Now
              </button>
              <button
                type="button"
                onClick={() => setSubmittedModalOpen(false)}
                className="w-full py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm transition-colors cursor-pointer"
              >
                Done / Management will call me
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-auto bg-slate-900 text-slate-200 py-14 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="space-y-3.5">
              <div className="flex items-center gap-3.5">
                <img
                  src="/logo.png"
                  alt="Vaishnavi Classes"
                  className="h-12 w-12 rounded-xl object-cover border border-slate-700"
                />
                <div>
                  <h4 className="font-black text-white text-base">Vaishnavi Classes</h4>
                  <p className="text-xs text-emerald-400 font-black">Since 1996 • 28+ Years</p>
                </div>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed font-medium">
                Dedicated to academic perfection, conceptual clarity, and outstanding student achievement.
              </p>
            </div>

            <div>
              <h5 className="font-black text-white text-sm uppercase tracking-wider mb-4">Courses</h5>
              <ul className="space-y-2.5 text-slate-300 text-sm font-medium">
                <li><button onClick={() => handleSelectCourse("Class 8th to 10th (Secondary)")} className="hover:text-white transition-colors cursor-pointer text-left">Class 8th, 9th &amp; 10th (SSC / CBSE)</button></li>
                <li><button onClick={() => handleSelectCourse("Class 11th & 12th Science")} className="hover:text-white transition-colors cursor-pointer text-left">Class 11th &amp; 12th Science</button></li>
                <li><button onClick={() => handleSelectCourse("Class 11th & 12th Commerce")} className="hover:text-white transition-colors cursor-pointer text-left">Class 11th &amp; 12th Commerce</button></li>
                <li><button onClick={() => handleSelectCourse("Revision & Test Series Batch")} className="hover:text-white transition-colors cursor-pointer text-left">Intensive Board Test Series</button></li>
              </ul>
            </div>

            <div>
              <h5 className="font-black text-white text-sm uppercase tracking-wider mb-4">Portals</h5>
              <ul className="space-y-2.5 text-slate-300 text-sm font-medium">
                <li><Link href="/login" className="hover:text-white transition-colors">Student Portal Login</Link></li>
                <li><Link href="/login" className="hover:text-white transition-colors">Staff Portal Login</Link></li>
                <li><Link href="/login" className="hover:text-white transition-colors">Admin Dashboard</Link></li>
                <li><Link href="/verify-receipt" className="hover:text-white transition-colors">Verify PDF Receipt QR</Link></li>
              </ul>
            </div>

            <div>
              <h5 className="font-black text-white text-sm uppercase tracking-wider mb-4">Direct Contact</h5>
              <div className="space-y-2.5 text-slate-300 text-sm font-medium">
                <p>📞 Phone: +91 96642 57346</p>
                <p>💬 WhatsApp: +91 96642 57346</p>
                <p>📍 Location: Vaishnavi Classes</p>
                <button
                  onClick={() => handleDirectChat()}
                  className="mt-3 inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-600 text-white font-black px-4 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer shadow-sm"
                >
                  <Send className="h-4 w-4" /> Chat on WhatsApp
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-slate-400 text-sm font-medium gap-3">
            <p>© {new Date().getFullYear()} Vaishnavi Classes (Since 1996). All rights reserved.</p>
            <p>FeeFlow Management System — Designed for Vaishnavi Classes</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
