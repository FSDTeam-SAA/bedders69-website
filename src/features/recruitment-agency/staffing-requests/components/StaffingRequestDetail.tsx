"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import RecruitmentAgencySidebar from "@/features/recruitment-agency/components/RecruitmentAgencySidebar";
import AgencyHeaderBadge from "@/features/recruitment-agency/components/AgencyHeaderBadge";
import { Briefcase, Check, ChevronLeft, Loader2, MapPin, PoundSterling, Users, X } from "lucide-react";
import { mapBackendStaffingRequest, StaffingRequest } from "./StaffingRequests";

/** One staffing request, loaded from the agency's real requests. */
export default function StaffingRequestDetail({ id }: { id: string }) {
  const [request, setRequest] = useState<StaffingRequest | null>(null);
  const [rawStatus, setRawStatus] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<"Accepted" | "Rejected" | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/recruitment-agency/staffing-requests", { cache: "no-store" });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.message || "Could not load this request");
        const list: any[] = Array.isArray(body?.data) ? body.data : Array.isArray(body) ? body : [];
        const raw = list.find((r) => String(r._id || r.id) === id);
        if (!alive) return;
        if (!raw) {
          setError("This request was not found. It may have been removed.");
        } else {
          setRequest(mapBackendStaffingRequest(raw));
          setRawStatus(String(raw.status || "Pending"));
        }
      } catch (err: any) {
        if (alive) setError(err?.message || "Could not load this request");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  const respond = async (status: "Accepted" | "Rejected") => {
    setSaving(status);
    try {
      const res = await fetch(`/api/recruitment-agency/staffing-requests/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || "Could not update the request");
      setRawStatus(status);
      setToast(`Request ${status.toLowerCase()}`);
    } catch (err: any) {
      setToast(err?.message || "Could not update the request");
    } finally {
      setSaving(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const facts = request
    ? [
        { icon: Briefcase, label: "Position", value: request.position },
        { icon: Users, label: "Carers needed", value: String(request.carersNeeded) },
        { icon: MapPin, label: "Location", value: request.location },
        { icon: PoundSterling, label: "Pay", value: request.salary },
      ]
    : [];

  return (
    <main className="min-h-screen bg-[#f8f9fa] font-['Wix_Madefor_Text',Arial,sans-serif] text-[#203746]">
      {toast && (
        <div role="status" className="fixed top-6 right-6 z-50 rounded-xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      <div className="mx-auto flex min-h-screen w-full max-w-[1920px] flex-col lg:flex-row">
        <RecruitmentAgencySidebar activeHref="/recruitment-agency/staffing-requests" />

        <div className="min-w-0 flex-1">
          <header className="w-full px-6 sm:px-10 py-5 bg-cyan-700/10 flex items-center justify-between border-b border-cyan-700/10">
            <div className="flex items-center gap-3">
              <Link
                href="/recruitment-agency/staffing-requests"
                className="p-1.5 rounded-lg text-slate-700 hover:text-cyan-700 hover:bg-white/50"
                aria-label="Back to staffing requests"
              >
                <ChevronLeft className="size-6 stroke-[2.5]" />
              </Link>
              <h1 className="text-black text-2xl sm:text-3xl font-semibold leading-tight">Request Details</h1>
            </div>
            <AgencyHeaderBadge />
          </header>

          <div className="mx-auto container p-4 sm:p-6 lg:p-8 max-w-[1200px]">
            {loading ? (
              <div className="flex min-h-[300px] items-center justify-center">
                <Loader2 className="size-8 animate-spin text-cyan-700" />
              </div>
            ) : error || !request ? (
              <div className="rounded-2xl bg-white p-10 text-center">
                <p className="font-semibold text-slate-700">{error || "Request not found"}</p>
                <Link href="/recruitment-agency/staffing-requests" className="mt-3 inline-block text-sm text-cyan-700 underline">
                  Back to staffing requests
                </Link>
              </div>
            ) : (
              <div className="rounded-2xl border border-zinc-100 bg-white p-6 sm:p-8 space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-800">{request.careCompany}</h2>
                    <p className="text-sm text-zinc-500">Received {request.postDate}</p>
                  </div>
                  {rawStatus === "Accepted" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-500/15 px-4 py-1.5 text-sm font-medium text-green-700">
                      <Check className="size-4" /> Accepted
                    </span>
                  ) : rawStatus === "Rejected" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-4 py-1.5 text-sm font-medium text-red-600">
                      <X className="size-4" /> Rejected
                    </span>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={!!saving}
                        onClick={() => respond("Accepted")}
                        className="inline-flex items-center gap-1 rounded-full bg-cyan-700 px-5 py-2 text-sm font-medium text-white hover:bg-cyan-800 disabled:opacity-60"
                      >
                        {saving === "Accepted" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Accept
                      </button>
                      <button
                        type="button"
                        disabled={!!saving}
                        onClick={() => respond("Rejected")}
                        className="inline-flex items-center gap-1 rounded-full border border-red-300 px-5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                      >
                        {saving === "Rejected" ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />} Reject
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {facts.map((f) => {
                    const Icon = f.icon;
                    return (
                      <div key={f.label} className="rounded-xl bg-cyan-700/5 p-4">
                        <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <Icon className="size-3.5" /> {f.label}
                        </p>
                        <p className="mt-1 font-semibold text-slate-800">{f.value}</p>
                      </div>
                    );
                  })}
                </div>

                <div>
                  <h3 className="mb-2 font-semibold text-slate-800">Message from the company</h3>
                  <p className="whitespace-pre-line leading-7 text-slate-600">
                    {request.description || "No message was included with this request."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
