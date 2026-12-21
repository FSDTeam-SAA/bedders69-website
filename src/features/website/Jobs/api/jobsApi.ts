import api from "@/lib/api";
import {
  ApiResponse,
  JobItem,
  JobSearchParams,
} from "../types/jobs.types";

export const jobsApi = {
  /**
   * Search public approved care jobs.
   */
  async getJobs(
    params: JobSearchParams = { limit: 50, page: 1 }
  ): Promise<ApiResponse<JobItem[]>> {
    const response = await api.get<ApiResponse<JobItem[]>>("/jobs/search-jobs", {
      params,
    });
    // The API returns raw documents: expose the Mongo id and the posting company's name.
    const body = response.data;
    if (Array.isArray(body?.data)) {
      body.data = body.data.map((j: any) => ({
        ...j,
        id: String(j.id || j._id || ""),
        organization: j.organization || (j.organizationUserId && typeof j.organizationUserId === "object"
          ? { name: j.organizationUserId.fullName }
          : undefined),
        requiredExperience: j.requiredExperience ?? j.minExperience,
      }));
    }
    return body;
  },

  /**
   * Get care job by ID or slug match
   */
  async getJobByIdOrSlug(idOrSlug: string): Promise<JobItem | null> {
    const res = await this.getJobs({ limit: 50, page: 1 });
    if (res && res.data) {
      const decoded = decodeURIComponent(idOrSlug).toLowerCase().replace(/\s+/g, "-");
      const found = res.data.find(
        (j) =>
          j.id === idOrSlug ||
          j.title.toLowerCase().replace(/\s+/g, "-") === decoded ||
          encodeURIComponent(j.title.toLowerCase().replace(/\s+/g, "-")) === idOrSlug
      );
      return found || null;
    }
    return null;
  },
};

export default jobsApi;
