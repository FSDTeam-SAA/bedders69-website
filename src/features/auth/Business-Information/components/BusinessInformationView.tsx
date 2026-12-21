"use client";

import React, { useState, useRef, FormEvent } from "react";
import { isValidWebsite, normalizeWebsite, WEBSITE_PLACEHOLDER } from "@/lib/url";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Upload,
  Check,
  X,
  Loader2,
  Eye,
  EyeOff,
  ExternalLink,
} from "lucide-react";
import {
  CQC_FIND_NUMBER_URL,
  CQC_NUMBER_HINT,
  isValidCqcNumber,
  normalizeCqcNumber,
  ORGANIZATION_TYPES,
} from "@/lib/cqc";

// Field wording per account type. CQC-registered companies see CQC labels so
// they know to enter the details exactly as registered with CQC.
const FORM_TEXT = {
  cqc: {
    title: "CQC Registered Company Details",
    subtitle: "Enter your details exactly as they appear on your CQC registration.",
    name: "CQC Registered Company Name",
    namePlaceholder: "Company name as registered with CQC",
    email: "CQC Registered Email",
    emailPlaceholder: "Email address registered with CQC",
    phone: "CQC Registered Phone Number",
    phonePlaceholder: "Phone number registered with CQC",
    address: "CQC Registered Address",
    addressPlaceholder: "Registered address as shown on CQC",
  },
  default: {
    title: "Business Information",
    subtitle: "Provide your business details to create your organization profile.",
    name: "Company Name",
    namePlaceholder: "Enter your company name",
    email: "Email",
    emailPlaceholder: "Enter your email address",
    phone: "Phone Number",
    phonePlaceholder: "Enter your phone number",
    address: "Address",
    addressPlaceholder: "Enter your business address",
  },
};

export const BusinessInformationView = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const accountType = searchParams.get("type") || "care_company";
  const isCqcCompany = accountType === "care_company";
  const text = isCqcCompany ? FORM_TEXT.cqc : FORM_TEXT.default;

  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [cqcNumber, setCqcNumber] = useState("");
  const [organizationType, setOrganizationType] = useState("");
  const [postCode, setPostCode] = useState("");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");

  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [coverPhotoPreview, setCoverPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const compressImage = (file: File, maxWidth = 1200, quality = 0.85): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL("image/jpeg", quality));
          } else {
            resolve((e.target?.result as string) || "");
          }
        };
        img.onerror = () => resolve((e.target?.result as string) || "");
        img.src = (e.target?.result as string) || "";
      };
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await compressImage(file, 600, 0.85);
      setLogoPreview(base64 || URL.createObjectURL(file));
    }
  };

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await compressImage(file, 1200, 0.85);
      setCoverPhotoPreview(base64 || URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setError("Please enter a valid email address (e.g. name@example.com).");
      return;
    }

    if (isCqcCompany) {
      if (!organizationType) {
        setError("Please select your organization type.");
        return;
      }
      if (!isValidCqcNumber(cqcNumber)) {
        setError(`Please enter a valid CQC registration number. ${CQC_NUMBER_HINT}`);
        return;
      }
      if (!postCode.trim()) {
        setError("Please enter your postcode.");
        return;
      }
    }

    if (!isValidWebsite(website)) {
      setError("Please enter a valid website, e.g. www.yourcompany.co.uk");
      return;
    }

    if (!password) {
      setError("Password is required.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);

    try {
      // 1. Register in backend
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: companyName.trim(),
          email: email.trim(),
          password,
          role: accountType,
          phoneNumber: phoneNumber.trim(),
          address: address.trim(),
          registrationNumber: registrationNumber.trim(),
          registerNumber: registrationNumber.trim(),
          ...(isCqcCompany
            ? {
                cqcRegistrationNumber: normalizeCqcNumber(cqcNumber),
                organizationType,
                postCode: postCode.trim().toUpperCase(),
              }
            : {}),
          website: normalizeWebsite(website),
          websiteLink: normalizeWebsite(website),
          logoUrl: logoPreview || "",
          logo: logoPreview || "",
          bannerUrl: coverPhotoPreview || "",
          coverPhoto: coverPhotoPreview || "",
        }),
      });

      const resData = await res.json();
      if (!res.ok) {
        setLoading(false);
        setError(resData?.message || "Registration failed. Please try again.");
        return;
      }

      // Save business profile information in localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem(
          "bedders_business_info",
          JSON.stringify({
            accountType,
            companyName: companyName.trim(),
            email: email.trim(),
            phoneNumber: phoneNumber.trim(),
            registrationNumber: registrationNumber.trim(),
            registerNumber: registrationNumber.trim(),
            website: website.trim(),
            websiteLink: website.trim(),
            address: address.trim(),
            password,
            logoUrl: logoPreview || "",
            bannerUrl: coverPhotoPreview || "",
          })
        );
      }

      // 2. Trigger sending OTP
      await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      }).catch(() => {});

      const isProductSupplierOrServiceProvider =
        accountType === "supplier" ||
        accountType === "product_supplier" ||
        accountType === "service_provider" ||
        accountType === "service";

      setLoading(false);
      if (isProductSupplierOrServiceProvider) {
        router.push(
          `/verify-otp?email=${encodeURIComponent(email.trim())}&type=${accountType}&from=business`
        );
      } else {
        router.push(
          `/upload-documents?type=${accountType}&email=${encodeURIComponent(email.trim())}`
        );
      }
    } catch (err: any) {
      setLoading(false);
      setError("Failed to connect to server. Please try again.");
    }
  };

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#F5F9FD] via-[#EEF5FC] to-[#E5F0FA] px-4 py-12 font-['Wix_Madefor_Text',Arial,sans-serif]">
      {/* Background Medical Shield & Pulse Watermark Graphics */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none">
        {/* Soft Medical Shield Watermark on Left */}
        <div className="absolute -left-20 top-1/2 -translate-y-1/2 opacity-[0.08] lg:left-10 lg:opacity-[0.14]">
          <svg
            width="600"
            height="700"
            viewBox="0 0 600 700"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="text-cyan-600"
          >
            <path
              d="M300 30L550 140V380C550 530 440 640 300 680C160 640 50 530 50 380V140L300 30Z"
              fill="currentColor"
            />
            <path
              d="M260 220H340V310H430V390H340V480H260V390H170V310H260V220Z"
              fill="white"
            />
          </svg>
        </div>

        {/* Subtle Heartbeat Pulse Wave Graphic on Right */}
        <div className="absolute -right-20 top-1/2 -translate-y-1/2 opacity-[0.06] lg:right-10 lg:opacity-[0.12]">
          <svg
            width="750"
            height="350"
            viewBox="0 0 750 350"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="text-cyan-600"
          >
            <path
              d="M0 175H200L230 110L270 240L310 70L360 280L400 140L430 200L460 175H750"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Subtle Hexagonal / Grid Overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(#0e7490_1px,transparent_1px)] [background-size:32px_32px] opacity-[0.035]" />
      </div>

      {/* Main Container */}
      <div className="relative z-10 mx-auto flex w-full max-w-[820px] flex-col items-center">
        {/* Header */}
        <div className="flex w-full flex-col items-center gap-2 text-center">
          <h1 className="text-3xl font-semibold leading-[48px] text-slate-800 sm:text-4xl">
            {text.title}
          </h1>
          <p className="text-base font-normal leading-6 text-gray-500 sm:text-xl">
            {text.subtitle}
          </p>
        </div>

        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="mt-8 flex w-full flex-col gap-6 rounded-2xl border border-slate-100/90 bg-white p-6 shadow-[0px_10px_35px_rgba(27,44,84,0.06)] sm:p-8"
        >
          {/* Error Alert */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-sm font-medium text-red-600 animate-fade-in"
            >
              {error}
            </div>
          )}

          {/* Company Name */}
          <div className="flex flex-col gap-3">
            <label className="text-base font-medium leading-5 text-slate-800">
              {text.name}
            </label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder={text.namePlaceholder}
              className="h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700"
            />
          </div>

          {/* CQC: organization type + registration number */}
          {isCqcCompany && (
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="flex-1 flex flex-col gap-3">
                <label htmlFor="organizationType" className="text-base font-medium leading-5 text-slate-800">
                  Organization Type <span className="text-red-500">*</span>
                </label>
                <select
                  id="organizationType"
                  required
                  value={organizationType}
                  onChange={(e) => setOrganizationType(e.target.value)}
                  className={`h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700 cursor-pointer ${organizationType ? "" : "text-gray-400"}`}
                >
                  <option value="" disabled>
                    Select organization type
                  </option>
                  {ORGANIZATION_TYPES.map((t) => (
                    <option key={t.value} value={t.value} className="text-slate-700">
                      {t.label} — {t.hint}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 flex flex-col gap-3">
                <label htmlFor="cqcNumber" className="text-base font-medium leading-5 text-slate-800">
                  CQC Registration Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="cqcNumber"
                  type="text"
                  required
                  value={cqcNumber}
                  onChange={(e) => setCqcNumber(e.target.value)}
                  placeholder="CQC ID, e.g. 1-101234567"
                  className="h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700"
                />
                <p className="text-xs text-gray-500">
                  Shown on your CQC registration certificate.{" "}
                  <a
                    href={CQC_FIND_NUMBER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold text-cyan-700 hover:underline"
                  >
                    Find it on CQC <ExternalLink className="size-3" />
                  </a>
                </p>
              </div>
            </div>
          )}

          {/* Email & Phone Number Row */}
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="flex-1 flex flex-col gap-3">
              <label className="text-base font-medium leading-5 text-slate-800">
                {text.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={text.emailPlaceholder}
                className="h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700"
              />
            </div>

            <div className="flex-1 flex flex-col gap-3">
              <label className="text-base font-medium leading-5 text-slate-800">
                {text.phone}
              </label>
              <input
                type="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder={text.phonePlaceholder}
                className="h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700"
              />
            </div>
          </div>

          {/* Password & Confirm Password Row */}
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="flex-1 flex flex-col gap-3">
              <label className="text-base font-medium leading-5 text-slate-800">
                Password
              </label>
              <div className="relative w-full">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter account password (min. 6 chars)"
                  className="h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 pr-12 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-slate-600 focus:outline-none"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="size-5" />
                  ) : (
                    <Eye className="size-5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-3">
              <label className="text-base font-medium leading-5 text-slate-800">
                Confirm Password
              </label>
              <div className="relative w-full">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  className="h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 pr-12 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((p) => !p)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-slate-600 focus:outline-none"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="size-5" />
                  ) : (
                    <Eye className="size-5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Registration Number & Website Row */}
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="flex-1 flex flex-col gap-3">
              {isCqcCompany ? (
                <>
                  <label htmlFor="postCode" className="text-base font-medium leading-5 text-slate-800">
                    CQC Registered Postcode <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="postCode"
                    type="text"
                    required
                    value={postCode}
                    onChange={(e) => setPostCode(e.target.value)}
                    placeholder="e.g. B61 8DA"
                    autoComplete="postal-code"
                    className="h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700 uppercase placeholder:normal-case"
                  />
                </>
              ) : (
                <>
                  <label className="text-base font-medium leading-5 text-slate-800">
                    Registration Number
                  </label>
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="Enter your company Reg. No."
                    className="h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700"
                  />
                </>
              )}
            </div>

            <div className="flex-1 flex flex-col gap-3">
              <label className="text-base font-medium leading-5 text-slate-800">
                Website
              </label>
              <input
                type="text"
                inputMode="url"
                autoComplete="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder={WEBSITE_PLACEHOLDER}
                className="h-14 w-full rounded-lg border border-neutral-400/80 bg-white px-4 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700"
              />
            </div>
          </div>

          {/* Address */}
          <div className="flex flex-col gap-3">
            <label className="text-base font-medium leading-5 text-slate-800">
              {text.address}
            </label>
            <textarea
              rows={3}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={text.addressPlaceholder}
              className="w-full rounded-lg border border-neutral-400/80 bg-white p-4 text-base font-normal text-slate-700 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-700 focus:ring-1 focus:ring-cyan-700 resize-none"
            />
          </div>

          {/* Logo & Cover Photo Upload */}
          <div className="flex flex-col gap-5 sm:flex-row">
            {/* Logo Upload Box */}
            <div className="flex-1 flex flex-col gap-2">
              <label className="text-base font-medium leading-5 text-slate-800">
                Logo
              </label>
              <input
                type="file"
                ref={logoInputRef}
                onChange={handleLogoChange}
                accept="image/*"
                className="hidden"
              />
              <div
                onClick={() => logoInputRef.current?.click()}
                className="flex h-48 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-neutral-400/80 border-dashed bg-slate-50/50 p-6 text-center transition hover:border-cyan-700 hover:bg-cyan-50/20"
              >
                {logoPreview ? (
                  <div className="relative size-24 overflow-hidden rounded-lg border border-slate-200">
                    <img
                      src={logoPreview}
                      alt="Logo preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLogoPreview(null);
                      }}
                      className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-slate-900/80 text-white"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex size-12 items-center justify-center rounded-full bg-cyan-700/10 text-cyan-700">
                      <Camera className="size-6" strokeWidth={1.8} />
                    </div>
                    <p className="text-sm font-normal text-gray-500">
                      Drag and drop files or <span className="font-semibold text-cyan-700">click to browse</span>
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Cover Photo Upload Box */}
            <div className="flex-1 flex flex-col gap-2">
              <label className="text-base font-medium leading-5 text-slate-800">
                Cover Photo
              </label>
              <input
                type="file"
                ref={coverInputRef}
                onChange={handleCoverChange}
                accept="image/*"
                className="hidden"
              />
              <div
                onClick={() => coverInputRef.current?.click()}
                className="flex h-48 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-neutral-400/80 border-dashed bg-slate-50/50 p-6 text-center transition hover:border-cyan-700 hover:bg-cyan-50/20"
              >
                {coverPhotoPreview ? (
                  <div className="relative size-24 overflow-hidden rounded-lg border border-slate-200">
                    <img
                      src={coverPhotoPreview}
                      alt="Cover preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCoverPhotoPreview(null);
                      }}
                      className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-slate-900/80 text-white"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex size-12 items-center justify-center rounded-full bg-cyan-700/10 text-cyan-700">
                      <Camera className="size-6" strokeWidth={1.8} />
                    </div>
                    <p className="text-sm font-normal text-gray-500">
                      Drag and drop files or <span className="font-semibold text-cyan-700">click to browse</span>
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Actions inside form */}
          <div className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-6">
            <button
              type="button"
              onClick={() => router.push("/select-type")}
              className="flex items-center gap-2 text-base font-medium text-slate-700 transition-colors hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="size-4.5" />
              <span>Back</span>
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-lg bg-cyan-700 px-8 py-3.5 text-base font-medium leading-5 text-white shadow-sm transition-all hover:bg-cyan-800 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <span>Continue</span>
                  <ArrowRight className="size-4.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};
