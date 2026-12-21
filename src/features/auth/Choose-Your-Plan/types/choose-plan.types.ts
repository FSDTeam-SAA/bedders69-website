/** "free" or a membership plan id from the API. */
export type PlanType = string;

export interface PricingPlan {
  id: PlanType;
  name: string;
  price: string;
  description: string;
}
