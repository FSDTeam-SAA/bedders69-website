"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Phone,
  ArrowLeft,
  Mail,
  Globe,
  CheckCircle2,
  Briefcase,
  MessageSquare,
  Building2,
  Send,
  Calendar,
  Banknote,
  GraduationCap,
  Lock,
  X,
} from "lucide-react";
import servicesApi from "../api/servicesApi";
import { agenciesApi } from "@/features/website/Agencies/api/agenciesApi";
import { CareCompanyItem } from "../types/services.types";
import jobsApi from "@/features/website/Jobs/api/jobsApi";
import { cqcPublicUrl, organizationTypeLabel } from "@/lib/cqc";
import { JobItem } from "@/features/website/Jobs/types/jobs.types";

import contactRequestsApi from "@/features/care-company/contact-requests/api/contactRequestsApi";

export const ServiceDetailView = () => {
  const params = useParams();
  const router = useRouter();
  const rawId = (params?.id as string) || "";
  const decodedSlug = decodeURIComponent(rawId).toLowerCase().replace(/\s+/g, "-");

  const [activeTab, setActiveTab] = useState<"Overview" | "Jobs">("Overview");
  const [company, setCompany] = useState<CareCompanyItem | null>(null);
  const [allJobs, setAllJobs] = useState<JobItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthed, setIsAuthed] = useState<boolean>(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  // Inquiry Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inquiryName, setInquiryName] = useState("");
  const [inquiryPhone, setInquiryPhone] = useState("");
  const [inquiryService, setInquiryService] = useState("");
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Check login status asynchronously without blocking viewing
  useEffect(() => {
    let isMounted = true;
    async function checkAuth() {
      let authed = false;
      try {
        const authRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (authRes.ok) {
          const authData = await authRes.json();
          if (authData.authenticated) authed = true;
        }
      } catch {}

      if (!authed && typeof document !== "undefined") {
        if (
          document.cookie.includes("bedders_role=") ||
          document.cookie.includes("bedders_access_token=")
        ) {
          authed = true;
        }
      }
      if (isMounted) {
        setIsAuthed(authed);
      }
    }
    checkAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleOpenInquiryModal = () => {
    if (!company) return;

    if (!isAuthed) {
      router.push(
        `/login?redirect=/services/${encodeURIComponent(rawId)}&reason=contact&message=${encodeURIComponent(
          "Please sign in to contact " + (company.companyName || "this care provider")
        )}`
      );
      return;
    }

    setFormError(null);
    if (!inquiryService && company.serviceOffered && company.serviceOffered.length > 0) {
      setInquiryService(company.serviceOffered[0]);
    } else if (!inquiryService) {
      setInquiryService("Personal Care");
    }
    setIsModalOpen(true);
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;

    if (!inquiryName.trim() || !inquiryPhone.trim() || !inquiryMessage.trim()) {
      setFormError("Please fill in your name, contact phone number, and care requirements.");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      await contactRequestsApi.createContactRequest({
        targetUserId: company.userId || company.id,
        name: inquiryName.trim(),
        phone: inquiryPhone.trim(),
        category: inquiryService || "Care Inquiry",
        message: inquiryMessage.trim(),
      });

      setIsModalOpen(false);
      setInquiryMessage("");
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 5000);
    } catch (err: any) {
      setFormError(err?.message || "Failed to send inquiry. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDirectContactClick = (
    e: React.MouseEvent,
    type: "phone" | "email"
  ) => {
    if (!isAuthed) {
      e.preventDefault();
      router.push(
        `/login?redirect=/services/${encodeURIComponent(rawId)}&reason=contact&message=${encodeURIComponent(
          "Please sign in to contact " + (company?.companyName || "this care provider")
        )}`
      );
    }
  };

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setIsLoading(true);

      try {
        // Fetch all approved care companies to find exact match
        const [compRes, jobsRes] = await Promise.all([
          servicesApi.getCareCompanies({ limit: 50, page: 1 }),
          jobsApi.getJobs({ limit: 50, page: 1 }),
        ]);

        if (isMounted) {
          const found = compRes?.data?.find(
            (c) =>
              c.id === rawId ||
              c.companyName.toLowerCase().replace(/\s+/g, "-") === decodedSlug ||
              encodeURIComponent(c.companyName.toLowerCase().replace(/\s+/g, "-")) === rawId
          );

          if (found) {
            setCompany(found);
          } else {
            // Not a care company? The same "View Details" link is used for
            // recruitment agencies, so look the id/slug up there too.
            const agency = await agenciesApi.getAgencyByIdOrSlug(rawId).catch(() => null);
            if (agency && isMounted) {
              setCompany({
                id: agency.id,
                userId: agency.userId,
                companyName: agency.organizationName,
                email: agency.email,
                phoneNumber: agency.phoneNumber,
                address: agency.address,
                postCode: agency.postCode,
                websiteLink: agency.websiteLink,
                logo: agency.logo,
                coverPhoto: agency.coverPhoto,
                coverageRegions:
                  agency.city && agency.city !== agency.address ? [agency.city] : [],
                serviceOffered: agency.services || [],
                status: agency.status,
                profileCompletionStatus: agency.profileCompletionStatus,
                createdAt: agency.createdAt,
              });
            }
          }

          if (jobsRes?.data) {
            setAllJobs(jobsRes.data);
          }
        }
      } catch (err) {
        console.error("Error loading service details:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [rawId, decodedSlug]);

  // Filter jobs matching this company
  const companyJobs = useMemo(() => {
    if (!company) return [];
    const compNameLower = company.companyName.toLowerCase();
    const matched = allJobs.filter((job) => {
      if (job.organization?.name && job.organization.name.toLowerCase() === compNameLower) {
        return true;
      }
      if (job.organization?.email && company.email && job.organization.email.toLowerCase() === company.email.toLowerCase()) {
        return true;
      }
      return false;
    });

    // Only this company's own jobs — never borrow another company's.
    return matched;
  }, [company, allJobs]);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#F4F7FC] pb-24 font-['Wix_Madefor_Text'] text-slate-800">
        <div className="bg-[#1B2C54] text-white py-3 px-6 md:px-12 lg:px-24">
          <div className="mx-auto container">
            <div className="h-4 w-28 animate-pulse rounded bg-white/20" />
          </div>
        </div>
        <div className="h-64 w-full animate-pulse bg-slate-300" />
        <div className="mx-auto container px-6 py-8">
          <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
          <div className="mt-4 h-4 w-96 animate-pulse rounded bg-slate-200" />
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              <div className="h-40 animate-pulse rounded-xl bg-white p-6 shadow-sm" />
              <div className="h-32 animate-pulse rounded-xl bg-white p-6 shadow-sm" />
            </div>
            <div className="lg:col-span-4">
              <div className="h-48 animate-pulse rounded-xl bg-white p-6 shadow-sm" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!company) {
    return (
      <main className="min-h-screen bg-[#F4F7FC] flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <Building2 className="mx-auto size-12 text-slate-400" />
          <h2 className="mt-4 text-xl font-bold text-[#1B2C54]">Company Not Found</h2>
          <p className="mt-2 text-sm text-slate-500">
            The care company you are looking for does not exist or is pending verification.
          </p>
          <button
            onClick={() => router.push("/")}
            className="mt-6 rounded-lg bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800"
          >
            Back to Home
          </button>
        </div>
      </main>
    );
  }

  const companyName = company.companyName;
  // Everything below comes from the company profile; empty fields are hidden.
  const location = company.address?.trim() || "";
  const servicesList = (company.serviceOffered || []).filter(Boolean);
  const regionsList = (company.coverageRegions || []).filter(Boolean);
  const typeLabel = organizationTypeLabel(company.organizationType);
  const cqcNumber = company.cqcRegistrationNumber?.trim() || "";
  const facts: { label: string; value: React.ReactNode }[] = [
    { label: "Organization Type", value: typeLabel },
    ...(cqcNumber
      ? [{
          label: "CQC Registration No.",
          value: (
            <a
              href={cqcPublicUrl(cqcNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0A66C2] underline-offset-2 hover:underline"
              title="View on the official CQC website"
            >
              {cqcNumber} ↗
            </a>
          ),
        }]
      : []),
    ...(company.cqcRating ? [{ label: "CQC Rating", value: company.cqcRating }] : []),
    ...(regionsList.length ? [{ label: "Coverage Regions", value: regionsList.join(", ") }] : []),
    ...(company.postCode ? [{ label: "Postcode", value: company.postCode }] : []),
    ...(company.founded ? [{ label: "Founded", value: company.founded }] : []),
    ...(company.staffCount ? [{ label: "Staff", value: company.staffCount }] : []),
    ...(company.phoneNumber ? [{ label: "Phone", value: company.phoneNumber }] : []),
  ];

  return (
    <main className="min-h-screen bg-[#F4F7FC] pb-24 font-['Wix_Madefor_Text'] text-slate-800">
      {/* Back to listings bar */}
      <div className="bg-[#1B2C54] text-white py-3.5 px-6 md:px-12 lg:px-24 border-b border-white/5">
        <div className="mx-auto container">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-white/80 hover:text-white transition-colors cursor-pointer text-xs font-semibold"
          >
            <ArrowLeft className="size-4" />
            Back to Services
          </button>
        </div>
      </div>

      {/* Hero Banner Section */}
      <section
        className="relative w-full h-[260px] bg-cover bg-center flex flex-col justify-center px-6 md:px-12 lg:px-24"
        style={{
          backgroundImage: `linear-gradient(rgba(14, 35, 66, 0.65), rgba(14, 35, 66, 0.75)), url('${company.coverPhoto || "/images/services_detailes_hero.jpg"}')`,
        }}
      >
        <div className="max-w-7xl mx-auto w-full text-center flex flex-col gap-3 text-white">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-semibold leading-tight tracking-tight">
            {companyName}
          </h1>
          <p className="text-sm md:text-base text-white/90 font-normal leading-relaxed max-w-2xl mx-auto">
            {typeLabel}
            {location ? ` · ${location}` : ""}
          </p>
        </div>
      </section>

      {/* Company Header Block */}
      <section className="bg-white border-b border-slate-100 py-6 px-6 md:px-12 lg:px-24">
        <div className="mx-auto container flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            {/* Verified Badge & Company Name */}
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl md:text-3xl font-bold text-[#1B2C54] leading-tight">
                {companyName}
              </h2>
              <span className="inline-flex items-center rounded-full bg-[#E5F2FC] px-3 py-1 text-xs font-bold text-[#0A66C2]">
                {typeLabel}
              </span>
              {cqcNumber && (
                <a
                  href={cqcPublicUrl(cqcNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="View this registration on the official CQC website"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  <CheckCircle2 className="size-3.5" />
                  CQC Registered · {cqcNumber} ↗
                </a>
              )}
            </div>

            {/* Meta Row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 font-medium">
              {location && (
                <>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-slate-400" />
                    <span>{location}</span>
                  </div>
                  <span className="text-slate-300">•</span>
                </>
              )}
              {company.postCode && (
                <>
                  <div className="flex items-center gap-1">
                    <span>Postcode: <strong>{company.postCode}</strong></span>
                  </div>
                  <span className="text-slate-300">•</span>
                </>
              )}
              {company.email && (
                <div className="flex items-center gap-1.5">
                  <Mail className="size-3.5 text-slate-400" />
                  <span>{company.email}</span>
                </div>
              )}
            </div>

          </div>

          {/* Tab Navigation */}
          <div className="flex gap-8 border-t border-slate-100 pt-5">
            {(["Overview", "Jobs"] as const).map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-1 text-sm font-medium transition-all cursor-pointer relative ${
                    isActive ? "text-cyan-700 font-bold" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab}
                  {tab === "Jobs" && companyJobs.length > 0 && (
                    <span className="ml-1.5 rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-bold text-cyan-800">
                      {companyJobs.length}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-[-6px] left-0 right-0 h-[2px] bg-cyan-700 rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Content Columns */}
      <section className="container mx-auto px-6 md:px-12 lg:px-24 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            {/* OVERVIEW TAB */}
            {activeTab === "Overview" && (
              <>
                {/* About Card */}
                {company.about?.trim() && (
                  <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col gap-3">
                    <h3 className="text-base font-bold text-[#1B2C54]">About {companyName}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {company.about}
                    </p>
                  </div>
                )}

                {/* Services Card */}
                {servicesList.length > 0 && (
                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col gap-3">
                  <h3 className="text-base font-bold text-[#1B2C54]">Services Offered</h3>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {servicesList.map((tag, idx) => (
                      <span
                        key={idx}
                        className="bg-[#E5F2FC] text-[#0A66C2] text-xs font-bold px-3.5 py-1.5 rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                )}

                {/* Service Hours Card */}
                {company.serviceHours?.trim() && (
                  <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col gap-3">
                    <h3 className="text-base font-bold text-[#1B2C54]">Service Hours</h3>
                    <div className="flex items-center gap-2.5 text-sm text-slate-600">
                      <Clock className="size-4 text-slate-400 shrink-0" />
                      <span>{company.serviceHours}</span>
                    </div>
                  </div>
                )}

                {/* Registration & Details Card */}
                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col gap-3">
                  <h3 className="text-base font-bold text-[#1B2C54]">Registration & Details</h3>
                  <div className="flex flex-col pt-1 divide-y divide-slate-100">
                    {facts.map((fact) => (
                      <div key={fact.label} className="flex justify-between items-center gap-4 py-2.5">
                        <span className="text-sm text-slate-500 font-medium">{fact.label}</span>
                        <span className="text-sm font-bold text-slate-700 text-right">{fact.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* JOBS TAB */}
            {activeTab === "Jobs" && (
              <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <h3 className="text-base font-bold text-[#1B2C54]">
                    Open Positions ({companyJobs.length})
                  </h3>
                  <span className="text-xs text-slate-400">Apply directly to this company</span>
                </div>

                {companyJobs.length === 0 ? (
                  <div className="py-12 text-center">
                    <Briefcase className="mx-auto size-10 text-slate-300" />
                    <p className="mt-2 text-sm text-slate-500">No open positions currently listed for this company.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 pt-1">
                    {companyJobs.map((job) => (
                      <div
                        key={job.id}
                        className="p-5 border border-slate-100 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-cyan-200 hover:shadow-sm transition-all"
                      >
                        <div className="flex flex-col gap-2">
                          <h4 className="text-base font-bold text-[#1B2C54]">{job.title}</h4>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1 font-semibold text-cyan-700">
                              <MapPin className="size-3.5" />
                              {job.location || location}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="capitalize font-medium">
                              {job.jobType ? job.jobType.replace("_", " ") : "Full Time"}
                            </span>
                            {job.salaryMin && (
                              <>
                                <span className="text-slate-300">•</span>
                                <span className="font-semibold text-slate-700 flex items-center gap-1">
                                  <Banknote className="size-3.5 text-emerald-600" />
                                  £{job.salaryMin.toLocaleString()}{job.salaryMax ? ` - £${job.salaryMax.toLocaleString()}` : ""} / yr
                                </span>
                              </>
                            )}
                          </div>
                          {job.requiredSkills && job.requiredSkills.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {job.requiredSkills.map((skill, sIdx) => (
                                <span
                                  key={sIdx}
                                  className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <a
                          href={company.email ? `mailto:${company.email}?subject=Application for ${job.title}` : "#"}
                          className="shrink-0 bg-cyan-700 hover:bg-cyan-800 text-white px-5 py-2.5 rounded-lg text-xs font-bold transition-all text-center"
                        >
                          Apply Now
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Contact Cards */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
              <h3 className="text-base font-bold text-[#1B2C54]">Direct Contact</h3>

              {!isAuthed && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
                  <Lock className="size-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-amber-950">Sign In to Contact</span>
                    <span className="text-amber-800 leading-relaxed">
                      You can view all details, but an account is required to contact, call, or send connection requests to this provider.
                    </span>
                    <Link
                      href={`/login?redirect=/services/${encodeURIComponent(rawId)}&reason=contact&message=${encodeURIComponent(
                        "Please sign in to contact " + companyName
                      )}`}
                      className="text-cyan-800 font-bold hover:underline inline-flex items-center gap-1 mt-0.5"
                    >
                      Sign in or Register &rarr;
                    </Link>
                  </div>
                </div>
              )}

              {company.phoneNumber ? (
                <a
                  href={isAuthed ? `tel:${company.phoneNumber}` : "#"}
                  onClick={(e) => handleDirectContactClick(e, "phone")}
                  className="w-full bg-[#2D6A9F] hover:bg-[#20527F] text-white py-3.5 px-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Phone className="size-4" />
                  {isAuthed ? `Call: ${company.phoneNumber}` : "Sign In to Call"}
                </a>
              ) : (
                <button
                  disabled
                  className="w-full bg-slate-200 text-slate-400 py-3.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Phone className="size-4" />
                  No Phone Listed
                </button>
              )}

              <button
                type="button"
                onClick={handleOpenInquiryModal}
                className="w-full bg-cyan-700 hover:bg-cyan-800 text-white py-3.5 px-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-98"
              >
                <MessageSquare className="size-4" />
                {isAuthed ? "Request Care / Contact Provider" : "Sign In to Request Care"}
              </button>

              {company.email && (
                <a
                  href={isAuthed ? `mailto:${company.email}?subject=Inquiry for ${companyName}` : "#"}
                  onClick={(e) => handleDirectContactClick(e, "email")}
                  className="w-full border border-cyan-700 text-cyan-700 hover:bg-cyan-50 py-3.5 px-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mail className="size-4" />
                  {isAuthed ? "Send Email Inquiry" : "Sign In to Email"}
                </a>
              )}

              {company.websiteLink && (
                <a
                  href={company.websiteLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full border border-slate-200 text-slate-700 hover:bg-slate-50 py-3.5 px-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2"
                >
                  <Globe className="size-4" />
                  Visit Official Website
                </a>
              )}
            </div>

            {/* Quick Summary Card */}
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col gap-3">
              <h4 className="text-sm font-bold text-[#1B2C54]">Quick Summary</h4>
              <div className="text-xs text-slate-500 space-y-2">
                <p><strong>Provider:</strong> {companyName}</p>
                <p><strong>Type:</strong> {typeLabel}</p>
                {location && <p><strong>Location:</strong> {location}</p>}
                {servicesList.length > 0 && (
                  <p><strong>Available Services:</strong> {servicesList.length} categories</p>
                )}
                <p>
                  <strong>CQC Registration:</strong>{" "}
                  {cqcNumber ? (
                    <a href={cqcPublicUrl(cqcNumber)} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0A66C2] hover:underline">
                      {cqcNumber} ↗
                    </a>
                  ) : (
                    "Not provided"
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Care Inquiry Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in font-['Wix_Madefor_Text']">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative flex flex-col gap-5 border border-slate-100 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex flex-col gap-1">
                <h3 className="text-xl font-bold text-[#1B2C54]">
                  Request Care Support
                </h3>
                <p className="text-xs text-slate-500">
                  Send your care requirements directly to{" "}
                  <span className="font-semibold text-cyan-800">{companyName}</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="size-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Error banner */}
            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3">
                {formError}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleInquirySubmit} className="flex flex-col gap-4 text-xs">
              {/* Name */}
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-slate-700">
                  Your Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={inquiryName}
                  onChange={(e) => setInquiryName(e.target.value)}
                  placeholder="e.g. Margaret Turner"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-600/20 focus:border-cyan-600 text-slate-800"
                />
              </div>

              {/* Phone */}
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-slate-700">
                  Contact Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={inquiryPhone}
                  onChange={(e) => setInquiryPhone(e.target.value)}
                  placeholder="e.g. +44 7700 900123"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-600/20 focus:border-cyan-600 text-slate-800"
                />
              </div>

              {/* Service Required */}
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-slate-700">
                  Service / Care Type Needed
                </label>
                <select
                  value={inquiryService}
                  onChange={(e) => setInquiryService(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-600/20 focus:border-cyan-600 text-slate-800 bg-white"
                >
                  {company?.serviceOffered && company.serviceOffered.length > 0 ? (
                    company.serviceOffered.map((svc) => (
                      <option key={svc} value={svc}>
                        {svc}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Personal Care">Personal Care & Hygiene</option>
                      <option value="Dementia Care">Dementia & Memory Care</option>
                      <option value="Live-in Care">Live-in Care Support</option>
                      <option value="Respite Care">Respite Care</option>
                      <option value="Companionship">Companionship & Social Support</option>
                      <option value="Medication Support">Medication Administration</option>
                      <option value="Palliative Care">Palliative & End of Life Care</option>
                      <option value="General Inquiry">General Care Inquiry</option>
                    </>
                  )}
                </select>
              </div>

              {/* Message */}
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-slate-700">
                  Care Requirements & Details <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={inquiryMessage}
                  onChange={(e) => setInquiryMessage(e.target.value)}
                  placeholder="Please describe your care needs (e.g. Looking for residential or home care for my 82-year-old mother, needs morning and evening support...)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-600/20 focus:border-cyan-600 text-slate-800 resize-none leading-relaxed"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 disabled:bg-slate-300 text-white font-bold transition-all shadow-sm cursor-pointer flex items-center gap-2 active:scale-98"
                >
                  {isSubmitting ? (
                    <span>Submitting...</span>
                  ) : (
                    <>
                      <Send className="size-3.5" />
                      <span>Submit Request</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Success Toast */}
      {showSuccessToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#E8F8F0] border border-emerald-200 text-emerald-800 rounded-2xl p-4 shadow-xl flex items-center gap-3.5 max-w-sm font-['Wix_Madefor_Text'] animate-fade-in">
          <CheckCircle2 className="size-6 text-emerald-600 shrink-0" />
          <div className="flex flex-col">
            <span className="text-sm font-bold">Care Request Sent!</span>
            <span className="text-xs text-emerald-600/95 font-medium mt-0.5">
              Your inquiry has been delivered directly to {companyName}&apos;s dashboard. They will contact you shortly.
            </span>
          </div>
        </div>
      )}
    </main>
  );
};

export default ServiceDetailView;
