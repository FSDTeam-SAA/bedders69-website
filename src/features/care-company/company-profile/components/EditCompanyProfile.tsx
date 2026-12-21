"use client";

import React, { useState, useEffect } from "react";
import { displayWebsite, isValidWebsite, normalizeWebsite } from "@/lib/url";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CareCompanySidebar from "@/features/care-company/components/CareCompanySidebar";
import {
  Calendar,
  ChevronLeft,
  Clock,
  MapPin,
  Plus,
  X,
  Check,
  Loader2,
  Camera,
} from "lucide-react";
import { useCompanyProfile } from "../hooks/useCompanyProfile";
import {
  CQC_FIND_NUMBER_URL,
  CQC_NUMBER_HINT,
  isValidCqcNumber,
  normalizeCqcNumber,
  ORGANIZATION_TYPES,
} from "@/lib/cqc";

export default function EditCompanyProfile() {
  const router = useRouter();
  const { profile, updateProfile, isUpdating, isLoading, updateError } = useCompanyProfile();

  // Form states
  const [companyName, setCompanyName] = useState("");
  const [tradingName, setTradingName] = useState("");
  const [about, setAbout] = useState("");
  const [services, setServices] = useState<string[]>([]);
  const [isAddingService, setIsAddingService] = useState(false);
  const [newServiceText, setNewServiceText] = useState("");

  const [serviceHourDay, setServiceHourDay] = useState("");
  const [serviceHourTime, setServiceHourTime] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [founded, setFounded] = useState("");
  const [staffCount, setStaffCount] = useState("");
  const [locationsCount, setLocationsCount] = useState("");
  const [cqcRating, setCqcRating] = useState("");
  const [cqcNumber, setCqcNumber] = useState("");
  const [organizationType, setOrganizationType] = useState("care_company");
  const [postCode, setPostCode] = useState("");
  const [website, setWebsite] = useState("");
  const [formError, setFormError] = useState("");
  const [cqcError, setCqcError] = useState("");
  // New images picked by the user (uploaded on save) + their local previews.
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");

  const MAX_IMAGE_MB = 5;
  const pickImage = (
    file: File | undefined,
    setFile: (f: File | null) => void,
    setPreview: (url: string | null) => void
  ) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImageError("Please choose an image file (JPG, PNG or WebP).");
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setImageError(`Images must be smaller than ${MAX_IMAGE_MB} MB.`);
      return;
    }
    setImageError("");
    setFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync profile data from hook
  useEffect(() => {
    if (profile) {
      setCompanyName(profile.companyName || "");
      setTradingName(profile.tradingName || "");
      setAbout(profile.about || "");
      setServices(Array.isArray(profile.serviceOffered) ? profile.serviceOffered.filter(Boolean) : []);
      setServiceArea(profile.address || "");
      setFounded(profile.founded || "");
      setStaffCount(profile.staffCount || "");
      setLocationsCount(profile.locationsCount || "");
      setCqcRating(profile.cqcRating || "");
      setCqcNumber(profile.cqcRegistrationNumber || "");
      setOrganizationType(profile.organizationType || "care_company");
      setPostCode(profile.postCode || "");
      setWebsite(displayWebsite(profile.websiteLink));
      if (profile.serviceHours) {
        const parts = profile.serviceHours.split("·");
        setServiceHourDay(parts[0]?.trim() || "");
        setServiceHourTime(parts.slice(1).join("·").trim() || "");
      } else {
        setServiceHourDay("");
        setServiceHourTime("");
      }
    }
  }, [profile]);

  const handleAddService = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (newServiceText.trim() && !services.includes(newServiceText.trim())) {
      setServices([...services, newServiceText.trim()]);
      setNewServiceText("");
      setIsAddingService(false);
    }
  };

  const handleRemoveService = (serviceToRemove: string) => {
    setServices(services.filter((s) => s !== serviceToRemove));
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (cqcNumber.trim() && !isValidCqcNumber(cqcNumber)) {
      setCqcError(`Invalid CQC registration number. ${CQC_NUMBER_HINT}`);
      return;
    }
    setCqcError("");
    if (!isValidWebsite(website)) {
      setFormError("Please enter a valid website, e.g. www.yourcompany.co.uk");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setFormError("");

    const combinedHours = [serviceHourDay, serviceHourTime].filter(Boolean).join(" · ");
    const success = await updateProfile({
      companyName,
      tradingName,
      about,
      serviceOffered: services,
      serviceHours: combinedHours,
      address: serviceArea,
      founded,
      staffCount,
      locationsCount,
      cqcRating,
      organizationType,
      postCode: postCode.trim().toUpperCase(),
      ...(website.trim() ? { websiteLink: normalizeWebsite(website) } : {}),
      ...(cqcNumber.trim() ? { cqcRegistrationNumber: normalizeCqcNumber(cqcNumber) } : {}),
    }, { logo: logoFile, coverPhoto: coverFile });

    if (success) {
      setToastMessage("Changes saved successfully!");
      setTimeout(() => {
        setToastMessage(null);
        router.push("/care-company/company-profile");
      }, 1000);
    } else {
      setToastMessage(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#f8f9fa] font-['Wix_Madefor_Text',Arial,sans-serif] text-[#203746]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-white shadow-xl animate-fade-in">
          <Check className="h-5 w-5" />
          <span className="font-semibold text-sm">{toastMessage}</span>
        </div>
      )}

      <div className="mx-auto flex min-h-screen w-full max-w-[1920px] flex-col lg:flex-row">
        {/* Left Sidebar */}
        <CareCompanySidebar activeHref="/care-company/company-profile" />

        {/* Right Main Content */}
        <div className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12">
          {/* Header */}
          <div className="mb-8">
            <Link
              href="/care-company/company-profile"
              className="inline-flex items-center gap-2 text-[#2b6ea6] hover:text-[#20527f] transition-colors group cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6 stroke-[2.5] group-hover:-translate-x-0.5 transition-transform" />
              <h1 className="text-2xl font-bold leading-7 text-[#2b6ea6]">
                Edit Profile
              </h1>
            </Link>
            <p className="mt-1 text-xs leading-4 text-[#667481] pl-8">
              Your public company profile on the platform
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-6 max-w-6xl pb-16">
            {(formError || updateError) && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                {formError || updateError}
              </div>
            )}

            {/* 0. Logo & Cover Photo */}
            <div className="w-full rounded-2xl bg-white p-6 sm:p-8 shadow-[0px_4px_6px_0px_rgba(0,0,0,0.05)] border border-slate-100">
              <h2 className="text-xl font-bold leading-6 text-slate-800 mb-1">Logo & Cover Photo</h2>
              <p className="mb-6 text-xs text-[#667481]">
                Shown on your public profile and in search results. JPG, PNG or WebP, up to {MAX_IMAGE_MB} MB.
              </p>
              <div className="flex flex-col gap-6 sm:flex-row">
                <label className="flex w-full flex-col gap-2 sm:w-48">
                  <span className="text-base font-medium text-slate-800">Logo</span>
                  <span className="group relative flex size-40 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-neutral-300 bg-slate-50 hover:border-[#2b6ea6]">
                    {logoPreview || profile?.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoPreview || profile?.logo} alt="Company logo" className="h-full w-full object-cover" />
                    ) : (
                      <Camera className="size-8 text-slate-400" />
                    )}
                    <span className="absolute inset-x-0 bottom-0 bg-slate-900/60 py-1.5 text-center text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
                      Change logo
                    </span>
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => pickImage(e.target.files?.[0], setLogoFile, setLogoPreview)}
                  />
                </label>

                <label className="flex flex-1 flex-col gap-2">
                  <span className="text-base font-medium text-slate-800">Cover Photo</span>
                  <span className="group relative flex h-40 w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-neutral-300 bg-slate-50 hover:border-[#2b6ea6]">
                    {coverPreview || profile?.coverPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={coverPreview || profile?.coverPhoto} alt="Cover photo" className="h-full w-full object-cover" />
                    ) : (
                      <Camera className="size-8 text-slate-400" />
                    )}
                    <span className="absolute inset-x-0 bottom-0 bg-slate-900/60 py-1.5 text-center text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
                      Change cover photo
                    </span>
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => pickImage(e.target.files?.[0], setCoverFile, setCoverPreview)}
                  />
                </label>
              </div>
              {imageError && <p className="mt-3 text-sm text-red-600">{imageError}</p>}
              {(logoFile || coverFile) && !imageError && (
                <p className="mt-3 text-xs font-medium text-[#2b6ea6]">New image selected — it will be uploaded when you click Save Changes.</p>
              )}
            </div>

            {/* 1. Company Details Card */}
            <div className="w-full rounded-2xl bg-white p-6 sm:p-8 shadow-[0px_4px_6px_0px_rgba(0,0,0,0.05)] border border-slate-100">
              <h2 className="text-xl font-bold leading-6 text-slate-800 mb-6">
                Company Details
              </h2>

              <div className="space-y-5">
                {/* Company Name */}
                <div className="space-y-2">
                  <label className="block text-base font-medium text-slate-800">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all"
                    placeholder="Company Name"
                  />
                </div>

                {/* Trading Name */}
                <div className="space-y-2">
                  <label className="block text-base font-medium text-slate-800">
                    Trading Name
                  </label>
                  <input
                    type="text"
                    value={tradingName}
                    onChange={(e) => setTradingName(e.target.value)}
                    className="w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all"
                    placeholder="Trading Name"
                  />
                </div>

                {/* About */}
                <div className="space-y-2">
                  <label className="block text-base font-medium text-slate-800">
                    About
                  </label>
                  <textarea
                    rows={6}
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                    placeholder="Write here..."
                    className="w-full p-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all resize-none placeholder:text-gray-400"
                  />
                </div>

                {/* Services */}
                <div className="space-y-2">
                  <label className="block text-base font-medium text-slate-800">
                    Services
                  </label>
                  <div className="w-full min-h-[52px] p-2.5 rounded-md border border-neutral-200 bg-white flex flex-wrap items-center gap-2 focus-within:border-[#2b6ea6]">
                    {services.map((service) => (
                      <span
                        key={service}
                        className="inline-flex items-center gap-1.5 bg-[#eaf1f6] text-[#2b6ea6] text-xs font-semibold px-3.5 py-1.5 rounded-full"
                      >
                        {service}
                        <button
                          type="button"
                          onClick={() => handleRemoveService(service)}
                          className="hover:text-red-500 transition-colors cursor-pointer"
                          aria-label={`Remove ${service}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}

                    {isAddingService ? (
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="text"
                          autoFocus
                          value={newServiceText}
                          onChange={(e) => setNewServiceText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddService();
                            } else if (e.key === "Escape") {
                              setIsAddingService(false);
                            }
                          }}
                          placeholder="Service name..."
                          className="h-7 px-2 text-xs border border-[#2b6ea6] rounded-full outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddService()}
                          className="h-7 px-2.5 bg-[#2b6ea6] text-white text-xs font-bold rounded-full cursor-pointer hover:bg-[#20527f]"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsAddingService(false)}
                          className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsAddingService(true)}
                        className="bg-[#2b6ea6] hover:bg-[#20527f] text-white text-xs font-bold px-4 py-1.5 rounded-full transition-colors cursor-pointer shadow-sm"
                      >
                        ADD +
                      </button>
                    )}
                  </div>
                </div>

                {/* Service Hours */}
                <div className="space-y-2">
                  <label className="block text-base font-medium text-slate-800">
                    Service Hours
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={serviceHourDay}
                        onChange={(e) => setServiceHourDay(e.target.value)}
                        placeholder="Day"
                        className="w-full h-12 pl-4 pr-11 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all placeholder:text-gray-400"
                      />
                      <Calendar className="absolute right-3.5 h-5 w-5 text-[#2b6ea6] pointer-events-none stroke-[1.8]" />
                    </div>

                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={serviceHourTime}
                        onChange={(e) => setServiceHourTime(e.target.value)}
                        placeholder="Time"
                        className="w-full h-12 pl-4 pr-11 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all placeholder:text-gray-400"
                      />
                      <Clock className="absolute right-3.5 h-5 w-5 text-[#2b6ea6] pointer-events-none stroke-[1.8]" />
                    </div>
                  </div>
                </div>

                {/* Service Area & Founded */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Service Area */}
                  <div className="space-y-2">
                    <label className="block text-base font-medium text-slate-800">
                      Service Area
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={serviceArea}
                        onChange={(e) => setServiceArea(e.target.value)}
                        className="w-full h-12 pl-4 pr-11 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all"
                        placeholder="e.g. Manchester, Greater Manchester"
                      />
                      <MapPin className="absolute right-3.5 h-5 w-5 text-[#2b6ea6] pointer-events-none stroke-[1.8]" />
                    </div>
                  </div>

                  {/* Founded */}
                  <div className="space-y-2">
                    <label className="block text-base font-medium text-slate-800">
                      Founded
                    </label>
                    <input
                      type="text"
                      value={founded}
                      onChange={(e) => setFounded(e.target.value)}
                      className="w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all"
                      placeholder="2008"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Additional Information Card */}
            <div className="w-full rounded-2xl bg-white p-6 sm:p-8 shadow-[0px_4px_6px_0px_rgba(0,0,0,0.05)] border border-slate-100">
              <h2 className="text-xl font-bold leading-6 text-slate-800 mb-6">
                Additional Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Staff Count */}
                <div className="space-y-2">
                  <label className="block text-base font-medium text-slate-800">
                    Staff Count
                  </label>
                  <input
                    type="text"
                    value={staffCount}
                    onChange={(e) => setStaffCount(e.target.value)}
                    className="w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all"
                    placeholder="e.g. 50+"
                  />
                </div>

                {/* Locations */}
                <div className="space-y-2">
                  <label className="block text-base font-medium text-slate-800">
                    Locations
                  </label>
                  <input
                    type="text"
                    value={locationsCount}
                    onChange={(e) => setLocationsCount(e.target.value)}
                    className="w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all"
                    placeholder="e.g. 3"
                  />
                </div>

                {/* Organization Type */}
                <div className="space-y-2">
                  <label htmlFor="organizationType" className="block text-base font-medium text-slate-800">
                    Organization Type
                  </label>
                  <select
                    id="organizationType"
                    value={organizationType}
                    onChange={(e) => setOrganizationType(e.target.value)}
                    className="w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all cursor-pointer"
                  >
                    {ORGANIZATION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* CQC Registration Number */}
                <div className="space-y-2">
                  <label htmlFor="cqcNumber" className="block text-base font-medium text-slate-800">
                    CQC Registration Number
                  </label>
                  <input
                    id="cqcNumber"
                    type="text"
                    value={cqcNumber}
                    onChange={(e) => {
                      setCqcNumber(e.target.value);
                      setCqcError("");
                    }}
                    className={`w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all ${cqcError ? "border-red-400" : ""}`}
                    placeholder="CQC ID, e.g. 1-101234567"
                  />
                  {cqcError ? (
                    <p className="text-xs text-red-600">{cqcError}</p>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Not sure?{" "}
                      <a href={CQC_FIND_NUMBER_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#2b6ea6] hover:underline">
                        Find it on the CQC website
                      </a>
                    </p>
                  )}
                </div>

                {/* Postcode */}
                <div className="space-y-2">
                  <label htmlFor="postCode" className="block text-base font-medium text-slate-800">
                    CQC Registered Postcode
                  </label>
                  <input
                    id="postCode"
                    type="text"
                    value={postCode}
                    onChange={(e) => setPostCode(e.target.value)}
                    className="w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all uppercase placeholder:normal-case"
                    placeholder="e.g. B61 8DA"
                  />
                </div>

                {/* Website */}
                <div className="space-y-2">
                  <label htmlFor="website" className="block text-base font-medium text-slate-800">
                    Website
                  </label>
                  <input
                    id="website"
                    type="text"
                    inputMode="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all"
                    placeholder="e.g. www.yourcompany.co.uk"
                  />
                </div>

                {/* CQC Rating */}
                <div className="space-y-2">
                  <label className="block text-base font-medium text-slate-800">
                    CQC Rating
                  </label>
                  <input
                    type="text"
                    value={cqcRating}
                    onChange={(e) => setCqcRating(e.target.value)}
                    className="w-full h-12 px-4 rounded-md border border-neutral-200 outline-none text-base text-slate-700 bg-white focus:border-[#2b6ea6] focus:ring-1 focus:ring-[#2b6ea6] transition-all"
                    placeholder="e.g. Good or Outstanding"
                  />
                </div>
              </div>
            </div>

            {/* Actions: Save & Cancel */}
            <div className="flex items-center justify-end gap-4 pt-4">
              <Link
                href="/care-company/company-profile"
                className="h-12 px-6 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-base hover:bg-slate-50 transition-colors flex items-center justify-center"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isUpdating}
                className="h-12 px-8 rounded-xl bg-[#2b6ea6] hover:bg-[#245e8f] text-white font-semibold text-base transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
              >
                {isUpdating && <Loader2 className="h-5 w-5 animate-spin" />}
                {isUpdating ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
