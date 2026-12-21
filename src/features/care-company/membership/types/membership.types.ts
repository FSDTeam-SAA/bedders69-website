export interface MembershipPlan {
  id: string;
  _id?: string;
  name: string;
  subtext: string;
  price: string;
  rawPrice: number;
  period: string;
  features: string[];
  isCurrent?: boolean;
  isPopular?: boolean;
  buttonText: string;
  description?: string;
  durationDays?: number;
  usageLimit?: number;
  duration?: "monthly" | "yearly";
  jobPostLimit?: number | null;
}

export interface CurrentMembership {
  planId: string;
  title: string;
  price: number;
  duration: "monthly" | "yearly" | string;
  features: string[];
  jobPostLimit: number | null;
  renewsAt: string;
  cancelAtPeriodEnd: boolean;
  isRecurring: boolean;
}

export interface JobAllowance {
  canPost: boolean;
  limit: number | null;
  used: number;
  remaining: number | null;
  planTitle: string | null;
  reason: string;
}

export interface MembershipPlanApiItem {
  _id: string;
  title: string;
  price: number;
  date?: string;
  content?: string;
  duration?: string;
  createdAt?: string;
  updatedAt?: string;
  // Legacy / fallback fields
  name?: string;
  description?: string;
  features?: string[];
}

export interface PackagesApiResponse {
  statusCode?: number;
  success?: boolean;
  message: string;
  data: MembershipPlanApiItem[] | {
    meta?: {
      page: number;
      limit: number;
      total: number;
    };
    data: MembershipPlanApiItem[];
  };
}
