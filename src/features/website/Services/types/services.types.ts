export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  /** Set when the API sorted results by distance from a postcode. */
  sortedBy?: "distance";
  postcode?: string;
}

export interface ApiResponse<T> {
  statusCode?: number;
  success?: boolean;
  message: string;
  meta?: ApiMeta;
  data: T;
}

export interface CareCompanyItem {
  id: string;
  userId?: string;
  companyName: string;
  email: string;
  phoneNumber?: string;
  address?: string;
  postCode?: string;
  websiteLink?: string;
  logo?: string;
  coverPhoto?: string;
  coverageRegions?: string[];
  serviceOffered?: string[];
  organizationType?: string;
  cqcRegistrationNumber?: string;
  about?: string;
  serviceHours?: string;
  founded?: string;
  staffCount?: string;
  cqcRating?: string;
  status?: string;
  profileCompletionStatus?: string;
  createdAt?: string;
  /** Miles from the searched postcode; null when the company has no usable postcode. */
  distanceMiles?: number | null;
}

export interface CareCompanySearchParams {
  search?: string;
  postCode?: string;
  organizationType?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
