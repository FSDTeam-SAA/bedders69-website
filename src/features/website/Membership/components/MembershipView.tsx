"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  X,
  Star,
  Sparkles,
  Building2,
  Zap,
  CheckCircle2,
  Tag,
  AlertCircle,
  Loader2,
} from "lucide-react";
import membershipApi from "../api/membershipApi";
import { PackageItem } from "../types/membership.types";

/** Plans for the signed-in user's account type (audience = their role). */
export const MembershipView = ({ audience }: { audience?: string } = {}) => {
  const router = useRouter();
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [backendPackages, setBackendPackages] = useState<PackageItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modal / Success states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [loginNotice, setLoginNotice] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponError, setCouponError] = useState("");
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  // Monthly or annual billing (plans are created per duration in admin).
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/membership/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => setCurrentPlanId(res?.data?.planId ?? null))
      .catch(() => setCurrentPlanId(null));
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadPackages() {
      setIsLoading(true);
      try {
        const pkgs = await membershipApi.getMembershipPackages(
          audience ? { audience } : undefined
        );
        if (pkgs && pkgs.length > 0 && isMounted) {
          setBackendPackages(pkgs);
        }
      } catch (err) {
        console.warn("Could not load membership packages:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadPackages();
    return () => {
      isMounted = false;
    };
  }, [audience]);

  // Map backend packages to UI presentation plans
  const plans = useMemo<any[]>(() => {
    if (backendPackages && backendPackages.length > 0) {
      const mapped = backendPackages.map((pkg: any) => {
        const title = pkg.title || pkg.name || "Membership Plan";
        const isFree = pkg.price === 0;
        const isEnterprise = pkg.price >= 100;
        const isPopular =
          typeof pkg.isPopular === "boolean"
            ? pkg.isPopular
            : !isFree && !isEnterprise;

        const price = pkg.price;
        const period = pkg.duration === "yearly" ? "/year" : "/month";
        const normalizedTitle = title.toLowerCase();
        const registrationLabel = normalizedTitle.includes("carer")
          ? "as a carer"
          : normalizedTitle.includes("agency")
            ? "as an agency"
            : normalizedTitle.includes("cqc") || normalizedTitle.includes("company")
              ? "as a CQC registered company"
              : `for ${title}`;

        let icon = Zap;
        let accent = "text-slate-500";

        if (isPopular) {
          icon = Sparkles;
          accent = "text-[#2D6A9F]";
        } else if (isEnterprise) {
          icon = Building2;
          accent = "text-indigo-600";
        }

        let features: string[] = [];
        if (Array.isArray(pkg.features) && pkg.features.length > 0) {
          features = pkg.features;
        } else if (typeof pkg.content === "string" && pkg.content.trim()) {
          features = pkg.content
            .split(/\r?\n|,/)
            .map((f: string) => f.trim())
            .filter(Boolean);
        }

        return {
          id: pkg._id || pkg.id || title.toLowerCase().replace(/\s+/g, "-"),
          name: title,
          price,
          period,
          duration: pkg.duration,
          description: "",
          registrationLabel,
          icon,
          accent,
          isPopular,
          features,
        };
      });

      const sorted = [...mapped];
      const popularIndex = sorted.findIndex((p) => p.isPopular);
      if (popularIndex !== -1 && sorted.length >= 2) {
        const [popularPlan] = sorted.splice(popularIndex, 1);
        sorted.splice(1, 0, popularPlan);
      }
      return sorted;
    }

    return [];
  }, [backendPackages]);

  const hasMonthly = plans.some((p) => p.duration !== "yearly");
  const hasYearly = plans.some((p) => p.duration === "yearly");
  const visiblePlans = plans.filter((p) =>
    billing === "yearly" ? p.duration === "yearly" : p.duration !== "yearly"
  );

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[1];

  const handlePlanAction = async (planId: string) => {
    setSelectedPlanId(planId);
    setAppliedCoupon(null);
    setCouponError("");
    setCouponInput("");
    setIsSuccess(false);

    const auth = await fetch("/api/auth/me").then((response) =>
      response.json(),
    );
    if (!auth.authenticated) {
      window.localStorage.setItem("bedders_membership_plan_id", planId);
      setLoginNotice(true);
      window.setTimeout(() => {
        const redirect = encodeURIComponent(
          `/choose-plan?membershipPlan=${planId}`,
        );
        router.push(
          `/login?redirect=${redirect}&reason=membership&message=Please%20sign%20in%20to%20upgrade%20your%20membership.`,
        );
      }, 1400);
      return;
    }

    setIsModalOpen(true);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError("Please enter a coupon code");
      return;
    }

    setIsValidatingCoupon(true);
    setCouponError("");

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          couponCode: code,
          category: "SUBSCRIPTION",
          amount: selectedPlan?.price || 0,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponError(data?.message || "Invalid coupon code");
      } else if (data?.data) {
        setAppliedCoupon(data.data);
        setCouponInput("");
        setCouponError("");
      }
    } catch {
      setCouponError("Failed to validate coupon");
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError("");
    setCouponInput("");
  };

  const handleConfirmPlan = async () => {
    if (!selectedPlan) return;
    if (selectedPlan.price <= 0) {
      setIsProcessing(true);
      setTimeout(() => {
        setIsProcessing(false);
        setIsSuccess(true);
      }, 1200);
      return;
    }

    setIsProcessing(true);
    try {
      const response = await fetch(
        `/api/membership/checkout/${encodeURIComponent(selectedPlan.id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            couponCode: appliedCoupon?.couponCode || undefined,
          }),
        },
      );
      const payload = await response.json().catch(() => ({}));
      setIsProcessing(false);
      const checkoutUrl = payload?.data?.checkoutUrl;
      if (response.ok && checkoutUrl) {
        window.location.assign(checkoutUrl);
      } else {
        setCouponError(payload?.message || "Checkout failed");
      }
    } catch {
      setIsProcessing(false);
      setCouponError("Failed to initiate checkout");
    }
  };

  return (
    <div className="bg-[#F4F7FC] min-h-screen pb-24 font-['Wix_Madefor_Text'] overflow-x-hidden">
      {loginNotice && (
        <div
          role="status"
          className="fixed right-4 top-4 z-[100] max-w-sm rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-900 shadow-lg"
        >
          Login required. Redirecting you to the login page...
        </div>
      )}
      {/* Hero Header Section */}
      <div className="relative overflow-hidden bg-white border-b border-slate-100 py-16 md:py-24 px-6 md:px-12 lg:px-20 xl:px-32">
        <div className="absolute inset-0 bg-[radial-gradient(#2d6a9f_1px,transparent_1px)] [background-size:16px_16px] opacity-10" />

        <div className="container mx-auto max-w-4xl text-center relative z-10 flex flex-col gap-6">
          <span className="text-xs font-bold text-[#0A66C2] bg-[#E5F2FC] px-4 py-1.5 rounded-full uppercase tracking-wider mx-auto">
            Flexible Care Provider Plans
          </span>
          <h1 className="text-4xl md:text-6xl font-extrabold text-[#1B2C54] tracking-tight leading-tight">
            Grow Your Care Business with the Right Plan
          </h1>
          <p className="text-base md:text-xl text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
            Start free and upgrade as you grow. Connect with thousands of
            clients, care staff, and suppliers across the UK.
          </p>
        </div>

        {hasMonthly && hasYearly && (
          <div className="relative z-10 mt-10 flex justify-center">
            <div role="tablist" aria-label="Billing period" className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-1">
              {(["monthly", "yearly"] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  role="tab"
                  aria-selected={billing === b}
                  onClick={() => setBilling(b)}
                  className={`rounded-full px-6 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    billing === b ? "bg-[#2D6A9F] text-white shadow" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {b === "monthly" ? "Monthly" : "Annual"}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Plan Pricing Cards Grid */}
      <div className="container mx-auto px-6 md:px-12 lg:px-20 xl:px-32 -mt-10 relative z-20">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm flex flex-col justify-between animate-pulse min-h-[460px]"
              >
                <div className="space-y-4">
                  <div className="h-6 w-1/3 bg-slate-200 rounded" />
                  <div className="h-10 w-1/2 bg-slate-200 rounded" />
                  <div className="h-24 w-full bg-slate-200 rounded" />
                </div>
                <div className="h-12 w-full bg-slate-200 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : visiblePlans.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center shadow-sm max-w-xl mx-auto">
            <h3 className="text-xl font-bold text-slate-800">
              No Membership Plans Available
            </h3>
            <p className="text-sm text-slate-500 mt-2">
              There are currently no membership plans listed. Please check back
              later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
            {visiblePlans.map((plan) => {
              const Icon = plan.icon;

              return (
                <div
                  key={plan.id}
                  className={`bg-white border rounded-3xl p-8 flex flex-col justify-between transition-all duration-300 relative group ${
                    plan.isPopular
                      ? "border-[#2D6A9F] shadow-lg ring-4 ring-[#2D6A9F]/5 scale-102 lg:scale-105"
                      : "border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200"
                  }`}
                >
                  {/* Popular Pill Tag */}
                  {plan.isPopular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#2D6A9F] text-white text-xs font-extrabold px-4 py-1.5 rounded-full flex items-center gap-1 shadow-sm uppercase tracking-wider">
                      <Star className="size-3.5 fill-white" />
                      Most Popular
                    </div>
                  )}

                  <div>
                    {/* Plan Meta Header */}
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex flex-col gap-1">
                        <h3 className="text-xl font-bold text-slate-800">
                          {plan.name}
                        </h3>
                        {plan.description && (
                          <p className="text-xs text-slate-400 font-semibold">
                            {plan.description}
                          </p>
                        )}
                      </div>
                      <div
                        className={`p-2.5 rounded-2xl bg-slate-50 group-hover:bg-slate-100 transition-colors ${plan.accent}`}
                      >
                        <Icon className="size-6 stroke-[2.5]" />
                      </div>
                    </div>

                    {/* Price Block */}
                    <div className="flex items-baseline gap-1 mb-8">
                      <span className="text-5xl font-extrabold text-slate-800 tracking-tight">
                        £{plan.price}
                      </span>
                      <span className="text-sm font-semibold text-slate-400">
                        {plan.period}
                      </span>
                    </div>

                    {/* Features List */}
                    {plan.features && plan.features.length > 0 && (
                      <div className="flex flex-col gap-3.5 mb-8 border-t border-slate-100 pt-6">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          Included Features
                        </span>
                        {plan.features.map((feature: string, idx: number) => (
                          <div
                            key={idx}
                            className="flex items-start gap-3 text-sm"
                          >
                            <Check className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="text-slate-600 font-medium">
                              {feature}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Action Button */}
                  {currentPlanId === plan.id ? (
                    <button
                      type="button"
                      disabled
                      className="w-full rounded-2xl border-2 border-emerald-600 bg-emerald-50 px-4 py-3.5 text-center text-base font-bold text-emerald-700 cursor-default"
                    >
                      Your current plan
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePlanAction(plan.id)}
                      className="w-full rounded-2xl border-2 border-[#007C9C] bg-white px-4 py-3.5 text-center text-base font-bold text-[#007C9C] transition-colors duration-200 hover:bg-[#007C9C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007C9C] cursor-pointer active:scale-[0.99]"
                    >
                      {currentPlanId ? "Switch to this plan" : "Choose plan"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Plan Selection Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in font-['Wix_Madefor_Text']">
          <div className="bg-white rounded-3xl w-full max-w-lg border border-slate-100 shadow-2xl p-6 md:p-8 flex flex-col gap-6 relative animate-scale-up">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-50 transition cursor-pointer"
            >
              <X className="size-5" />
            </button>

            {!isSuccess ? (
              <>
                <div className="border-b border-slate-100 pb-4">
                  <span className="text-xs font-bold text-[#0A66C2] uppercase tracking-wider">
                    Plan Activation
                  </span>
                  <h3 className="text-2xl font-bold text-[#1B2C54] mt-1">
                    {selectedPlan.name}
                  </h3>
                  <div className="flex items-baseline gap-2 mt-2">
                    {appliedCoupon ? (
                      <>
                        <span className="text-xl line-through text-slate-400">
                          £{selectedPlan?.price}
                        </span>
                        <span className="text-3xl font-extrabold text-[#2D6A9F]">
                          £{Math.max(0, (selectedPlan?.price || 0) - (appliedCoupon.totalDiscount || 0)).toFixed(2)}
                        </span>
                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                          Save £{appliedCoupon.totalDiscount.toFixed(2)} ({appliedCoupon.discountValue}% off)
                        </span>
                      </>
                    ) : (
                      <span className="text-3xl font-extrabold text-slate-800">
                        £{selectedPlan?.price}
                      </span>
                    )}
                    <span className="text-xs text-slate-500 font-medium">
                      {selectedPlan?.period}
                    </span>
                  </div>
                </div>

                {selectedPlan?.features && selectedPlan.features.length > 0 && (
                  <div className="flex flex-col gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <span className="text-xs font-bold text-slate-700">
                      What is included:
                    </span>
                    {selectedPlan.features
                      .slice(0, 5)
                      .map((f: string, idx: number) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 text-xs text-slate-600"
                        >
                          <Check className="size-3.5 text-emerald-600" />
                          <span>{f}</span>
                        </div>
                      ))}
                  </div>
                )}

                {/* Coupon Code Section */}
                {selectedPlan?.price > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-xs font-bold text-slate-700 block mb-2">
                      Have a Coupon Code?
                    </span>

                    {appliedCoupon ? (
                      <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Tag className="size-4 text-emerald-600" />
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-xs text-emerald-800">
                                {appliedCoupon.couponCode}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                                {appliedCoupon.appliesTo}
                              </span>
                            </div>
                            <span className="text-[10px] text-emerald-600 font-medium">
                              {appliedCoupon.discountValue}% Off applied
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className="p-1 rounded-full text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                          title="Remove Coupon"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleApplyCoupon} className="flex flex-col gap-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                            placeholder="Enter coupon code"
                            className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs uppercase focus:outline-none focus:border-[#2D6A9F] font-semibold"
                          />
                          <button
                            type="submit"
                            disabled={isValidatingCoupon || !couponInput.trim()}
                            className="px-4 py-2 bg-[#2D6A9F] hover:bg-[#20527F] disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            {isValidatingCoupon ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              "Apply"
                            )}
                          </button>
                        </div>

                        {couponError && (
                          <div className="flex items-center gap-1.5 p-2 bg-red-50 text-red-600 rounded-xl text-[11px] font-semibold">
                            <AlertCircle className="size-3.5 shrink-0" />
                            <span>{couponError}</span>
                          </div>
                        )}
                      </form>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmPlan}
                    disabled={isProcessing}
                    className="px-6 py-2.5 rounded-xl bg-[#2D6A9F] hover:bg-[#20527F] disabled:bg-slate-300 text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center gap-2"
                  >
                    {isProcessing ? "Activating Plan..." : "Confirm & Proceed"}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-6 gap-4">
                <div className="size-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="size-8" />
                </div>
                <div className="flex flex-col gap-1">
                  <h4 className="text-2xl font-bold text-[#1B2C54]">
                    Plan Selected!
                  </h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    You have chosen the <strong>{selectedPlan?.name}</strong>{" "}
                    plan. Your entitlements and dashboard access have been
                    configured.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="mt-2 w-36 py-2.5 bg-[#2D6A9F] hover:bg-[#20527F] text-white text-xs font-bold rounded-xl shadow-sm transition"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MembershipView;
