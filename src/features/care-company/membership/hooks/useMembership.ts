"use client";

import { useState, useEffect, useCallback } from "react";
import membershipApi from "../api/membershipApi";
import { CurrentMembership, JobAllowance, MembershipPlan } from "../types/membership.types";

const toFeatures = (item: any): string[] => {
  if (Array.isArray(item.features) && item.features.length > 0) return item.features;
  if (typeof item.content === "string" && item.content.trim()) {
    return item.content
      .split(/\r?\n|\.\s+|,/)
      .map((f: string) => f.trim().replace(/\.$/, ""))
      .filter(Boolean);
  }
  return [];
};

/** Care company plans + the company's current membership (all from the API). */
export function useMembership() {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [current, setCurrent] = useState<CurrentMembership | null>(null);
  const [allowance, setAllowance] = useState<JobAllowance | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [plansRes, me, jobs] = await Promise.all([
        membershipApi.getMembershipPackages(),
        membershipApi.getCurrentMembership().catch(() => null),
        membershipApi.getJobAllowance().catch(() => null),
      ]);
      const raw = plansRes?.data;
      const items: any[] = Array.isArray(raw) ? raw : Array.isArray((raw as any)?.data) ? (raw as any).data : [];

      setPlans(
        items.map((item, index) => ({
          id: item._id || String(index),
          _id: item._id,
          name: item.title || item.name || "Membership Plan",
          subtext: "",
          price: `£${Number(item.price).toFixed(2).replace(/\.00$/, "")}`,
          rawPrice: Number(item.price) || 0,
          period: item.duration === "yearly" ? "/year" : "/month",
          duration: item.duration === "yearly" ? "yearly" : "monthly",
          features: toFeatures(item),
          isPopular: Boolean(item.isPopular),
          jobPostLimit: typeof item.jobPostLimit === "number" ? item.jobPostLimit : null,
          buttonText: "Choose plan",
        }))
      );
      setCurrent(me);
      setAllowance(jobs);
    } catch (err: any) {
      setError(err?.message || "Failed to load membership plans");
      setPlans([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { plans, current, allowance, isLoading, error, refetch: fetchAll };
}

export default useMembership;
