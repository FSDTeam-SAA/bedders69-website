"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import CareCompanySidebar from "@/features/care-company/components/CareCompanySidebar";
import CareCompanyHeaderBadge from "@/features/care-company/components/CareCompanyHeaderBadge";
import { Check, Sparkles, X, Loader2, CalendarClock, Briefcase } from "lucide-react";
import { useMembership } from "../hooks/useMembership";
import membershipApi from "../api/membershipApi";
import { MembershipPlan } from "../types/membership.types";

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "";

export default function Membership() {
  const { plans, current, allowance, isLoading, error, refetch } = useMembership();
  const searchParams = useSearchParams();
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [selected, setSelected] = useState<MembershipPlan | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [notice, setNotice] = useState<string | null>(
    searchParams.get("checkout") === "cancelled" ? "Checkout was cancelled — you have not been charged." : null
  );

  // Open on the billing period of the current plan.
  useEffect(() => {
    if (current?.duration === "yearly") setBilling("yearly");
  }, [current?.duration]);

  const hasMonthly = plans.some((p) => p.duration === "monthly");
  const hasYearly = plans.some((p) => p.duration === "yearly");
  const visiblePlans = useMemo(() => plans.filter((p) => p.duration === billing), [plans, billing]);

  const startCheckout = async () => {
    if (!selected) return;
    setActionError("");
    setIsRedirecting(true);
    try {
      const url = await membershipApi.startCheckout(selected.id, couponCode.trim());
      window.location.assign(url);
    } catch (err: any) {
      setActionError(err?.message || "Could not start checkout");
      setIsRedirecting(false);
    }
  };

  const cancelMembership = async () => {
    setIsCancelling(true);
    setActionError("");
    try {
      await membershipApi.cancelMembership();
      setConfirmCancel(false);
      setNotice("Auto-renew is off. You keep your plan until the end of the current period.");
      await refetch();
    } catch (err: any) {
      setActionError(err?.message || "Could not cancel membership");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f8f9fa] font-['Wix_Madefor_Text',Arial,sans-serif] text-[#203746]">
      {notice && (
        <div role="status" className="fixed top-6 right-6 z-50 flex max-w-sm items-start gap-2.5 rounded-xl bg-slate-800 px-5 py-3 text-white shadow-xl">
          <span className="text-sm font-medium">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="text-white/70 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mx-auto flex min-h-screen w-full max-w-[1920px] flex-col lg:flex-row">
        <CareCompanySidebar activeHref="/care-company/membership" />

        <div className="min-w-0 flex-1">
          <header className="flex min-h-[96px] w-full items-center justify-between bg-white px-6 py-6 border-b border-[#f0f1f2]">
            <div className="flex flex-col justify-start items-start gap-1">
              <h1 className="text-2xl font-bold leading-7 text-[#2b6ea6]">Membership</h1>
              <p className="text-xs font-normal leading-4 text-gray-500">
                Your plan, billing and job posting allowance
              </p>
            </div>
            <CareCompanyHeaderBadge />
          </header>

          <div className="mx-auto container p-4 sm:p-6 lg:p-8 space-y-6 pb-20 max-w-[1486px]">
            {/* Current plan */}
            {!isLoading && (
              <section className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-cyan-700 p-6 text-white">
                  <p className="text-xs font-semibold uppercase tracking-wide text-cyan-100">Current plan</p>
                  {current ? (
                    <>
                      <h2 className="mt-1 text-2xl font-bold">{current.title}</h2>
                      <p className="mt-1 text-sm text-cyan-50">
                        £{current.price} {current.duration === "yearly" ? "per year" : "per month"}
                      </p>
                      <p className="mt-3 flex items-center gap-2 text-sm text-cyan-50">
                        <CalendarClock className="size-4" />
                        {current.cancelAtPeriodEnd
                          ? `Ends on ${formatDate(current.renewsAt)} (auto-renew off)`
                          : current.isRecurring
                            ? `Renews on ${formatDate(current.renewsAt)}`
                            : `Active until ${formatDate(current.renewsAt)}`}
                      </p>
                      {current.isRecurring && !current.cancelAtPeriodEnd && (
                        <button
                          type="button"
                          onClick={() => setConfirmCancel(true)}
                          className="mt-4 text-xs font-semibold text-cyan-100 underline hover:text-white"
                        >
                          Cancel auto-renew
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <h2 className="mt-1 text-2xl font-bold">No membership yet</h2>
                      <p className="mt-1 text-sm text-cyan-50">Choose a plan below to unlock membership features.</p>
                    </>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-6">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Briefcase className="size-4" /> Job posts this period
                  </p>
                  {allowance ? (
                    <>
                      <p className="mt-2 text-3xl font-bold text-slate-800">
                        {allowance.used}
                        <span className="text-base font-medium text-slate-400">
                          {allowance.limit === null ? " · unlimited" : ` of ${allowance.limit}`}
                        </span>
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {allowance.canPost
                          ? allowance.remaining === null
                            ? "You can post as many jobs as you need."
                            : `${allowance.remaining} job post${allowance.remaining === 1 ? "" : "s"} left.`
                          : allowance.reason}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-slate-400">Not available right now.</p>
                  )}
                  <Link href="/faq#membership" className="mt-4 inline-block text-xs font-semibold text-[#2b6ea6] underline">
                    Membership questions
                  </Link>
                </div>
              </section>
            )}

            {/* Billing toggle */}
            {hasMonthly && hasYearly && (
              <div className="flex justify-center">
                <div role="tablist" aria-label="Billing period" className="inline-flex rounded-full border border-slate-200 bg-white p-1">
                  {(["monthly", "yearly"] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      role="tab"
                      aria-selected={billing === b}
                      onClick={() => setBilling(b)}
                      className={`rounded-full px-6 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                        billing === b ? "bg-cyan-700 text-white" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {b === "monthly" ? "Monthly" : "Annual"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading ? (
              <div className="w-full min-h-[400px] flex flex-col items-center justify-center gap-3 bg-white rounded-2xl border border-sky-950/10 p-12">
                <Loader2 className="h-9 w-9 animate-spin text-[#2b6ea6]" />
                <p className="text-slate-600 font-medium text-sm">Loading membership plans...</p>
              </div>
            ) : error || visiblePlans.length === 0 ? (
              <div className="w-full min-h-[240px] flex flex-col items-center justify-center gap-3 bg-white rounded-2xl border border-sky-950/10 p-12 text-center">
                <p className="text-slate-700 font-semibold text-base">
                  {error ? "Could not load membership plans" : "No membership plans available"}
                </p>
                <p className="text-slate-500 text-xs">{error || "Please check back later."}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {visiblePlans.map((plan) => {
                  const isCurrent = current?.planId === plan.id;
                  return (
                    <div
                      key={plan.id}
                      className={`p-6 rounded-2xl flex flex-col justify-between gap-6 bg-white ${
                        isCurrent
                          ? "border-2 border-emerald-600"
                          : plan.isPopular
                            ? "border-2 border-cyan-700 shadow-[3px_5px_10px_0px_rgba(0,0,0,0.14)]"
                            : "border border-neutral-100 shadow-[0px_0px_10px_0px_rgba(0,0,0,0.12)]"
                      }`}
                    >
                      <div className="space-y-4">
                        <h2 className="text-gray-900 text-2xl font-semibold leading-7">{plan.name}</h2>
                        <div>
                          <span className="text-cyan-700 text-4xl font-bold leading-10">{plan.price}</span>
                          <span className="text-cyan-700 text-base">{plan.period}</span>
                        </div>
                        <div className="flex flex-col gap-3">
                          {plan.jobPostLimit !== undefined && (
                            <div className="flex items-center gap-2 text-sm text-gray-900">
                              <span className="size-5 bg-green-700 rounded-full flex justify-center items-center shrink-0">
                                <Check className="size-3 text-white stroke-[3]" />
                              </span>
                              {plan.jobPostLimit === null
                                ? "Unlimited job posts"
                                : `${plan.jobPostLimit} job post${plan.jobPostLimit === 1 ? "" : "s"} per ${plan.duration === "yearly" ? "year" : "month"}`}
                            </div>
                          )}
                          {plan.features.map((feature, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-sm text-gray-900">
                              <span className="size-5 bg-green-700 rounded-full flex justify-center items-center shrink-0">
                                <Check className="size-3 text-white stroke-[3]" />
                              </span>
                              {feature}
                            </div>
                          ))}
                        </div>
                      </div>

                      {isCurrent ? (
                        <button type="button" disabled className="w-full px-8 py-4 rounded-lg border border-emerald-600 text-emerald-700 font-semibold cursor-default">
                          Current Plan
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setActionError(""); setSelected(plan); }}
                          className="w-full px-8 py-4 bg-cyan-700 hover:bg-cyan-800 text-white font-semibold rounded-lg cursor-pointer transition-all"
                        >
                          {current ? "Switch to this plan" : "Choose plan"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Checkout confirmation */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="plan-dialog-title" className="relative w-full max-w-md bg-white rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col gap-5">
            <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="absolute right-5 top-5 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100">
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center text-cyan-700">
                <Sparkles className="size-6" />
              </div>
              <div>
                <h3 id="plan-dialog-title" className="text-xl font-bold text-slate-800">{selected.name}</h3>
                <p className="text-xs text-gray-500">
                  {selected.price}
                  {selected.period} · billed {selected.duration === "yearly" ? "every year" : "every month"} until you cancel
                </p>
              </div>
            </div>
            {current && (
              <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                Your current plan ({current.title}) will stop once this payment goes through.
              </p>
            )}
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
              Coupon code (optional)
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="e.g. WELCOME10"
                className="h-11 rounded-lg border border-neutral-300 px-3 text-sm font-normal outline-none focus:border-cyan-700"
              />
            </label>
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
            <div className="flex items-center gap-3 pt-1">
              <button type="button" onClick={() => setSelected(null)} className="flex-1 py-3 rounded-lg border border-neutral-300 text-slate-700 text-sm font-semibold hover:bg-neutral-50 cursor-pointer">
                Not now
              </button>
              <button
                type="button"
                onClick={startCheckout}
                disabled={isRedirecting}
                className="flex-1 py-3 bg-cyan-700 hover:bg-cyan-800 text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {isRedirecting && <Loader2 className="size-4 animate-spin" />}
                Continue to payment
              </button>
            </div>
            <p className="text-center text-[11px] text-slate-400">Secure payment by Stripe. Prices in GBP.</p>
          </div>
        </div>
      )}

      {/* Cancel auto-renew confirmation */}
      {confirmCancel && current && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div role="dialog" aria-modal="true" className="w-full max-w-md bg-white rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col gap-4">
            <h3 className="text-lg font-bold text-slate-800">Turn off auto-renew?</h3>
            <p className="text-sm text-slate-600">
              You keep {current.title} until {formatDate(current.renewsAt)}. After that you will not be charged again and
              membership features will stop.
            </p>
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmCancel(false)} className="flex-1 py-3 rounded-lg border border-neutral-300 text-sm font-semibold">
                Keep my plan
              </button>
              <button
                type="button"
                onClick={cancelMembership}
                disabled={isCancelling}
                className="flex-1 py-3 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {isCancelling && <Loader2 className="size-4 animate-spin" />}
                Turn off auto-renew
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
