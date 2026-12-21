import { CurrentMembership, JobAllowance, PackagesApiResponse } from "../types/membership.types";

export const membershipApi = {
  /**
   * Fetch active membership packages
   */
  async getMembershipPackages(): Promise<PackagesApiResponse> {
    const response = await fetch("/api/care-company/membership", {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data?.message || "Failed to fetch membership packages");
    }

    return data;
  },

  /** The company's active membership, or null. */
  async getCurrentMembership(): Promise<CurrentMembership | null> {
    const res = await fetch("/api/membership/me", { cache: "no-store" });
    if (!res.ok) return null;
    const body = await res.json().catch(() => ({}));
    return body?.data ?? null;
  },

  /** Jobs the company can still post on its plan. */
  async getJobAllowance(): Promise<JobAllowance | null> {
    const res = await fetch("/api/membership/job-allowance", { cache: "no-store" });
    if (!res.ok) return null;
    const body = await res.json().catch(() => ({}));
    return body?.data ?? null;
  },

  /** Start Stripe checkout for a plan; returns the Stripe URL. */
  async startCheckout(planId: string, couponCode?: string): Promise<string> {
    const res = await fetch(`/api/membership/checkout/${encodeURIComponent(planId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ couponCode: couponCode || undefined }),
    });
    const body = await res.json().catch(() => ({}));
    const url = body?.data?.checkoutUrl;
    if (!res.ok || !url) throw new Error(body?.message || "Could not start checkout");
    return url;
  },

  /** Stop auto-renew; access continues to the end of the paid period. */
  async cancelMembership(): Promise<CurrentMembership> {
    const res = await fetch("/api/membership/cancel", { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body?.message || "Could not cancel membership");
    return body?.data;
  },
};

export default membershipApi;
