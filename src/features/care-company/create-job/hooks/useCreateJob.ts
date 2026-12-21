"use client";

import { useState } from "react";
import createJobApi from "../api/createJobApi";
import { CreateJobFormPayload, JobItem } from "../types/createJob.types";

export function useCreateJob() {
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitJob = async (
    formData: CreateJobFormPayload
  ): Promise<{ success: boolean; data?: JobItem; message?: string }> => {
    setIsPublishing(true);
    setError(null);
    try {
      // 1. Save the job on the server (no local/demo fallback).
      const createRes = await createJobApi.createJob(formData);
      const createdJob: JobItem | undefined = createRes.data || (createRes as any);

      // 2. Submit it for approval if it's a real backend job.
      // This can be refused by the membership job-post limit.
      let publishError = "";
      if (createdJob?._id || createdJob?.id) {
        const jobId = createdJob._id || createdJob.id;
        try {
          await createJobApi.publishJob(jobId!);
        } catch (publishErr: any) {
          publishError = publishErr?.message || "The job could not be submitted.";
        }
      }

      if (publishError) {
        setError(`Saved as a draft. ${publishError}`);
        return {
          success: false,
          data: createdJob,
          message: `Saved as a draft. ${publishError}`,
        };
      }

      return {
        success: true,
        data: createdJob,
        message: "Job listing submitted for approval.",
      };
    } catch (err: any) {
      console.error("Error creating job:", err);
      const errorMsg = err?.message || "Failed to create job posting";
      setError(errorMsg);
      return {
        success: false,
        message: errorMsg,
      };
    } finally {
      setIsPublishing(false);
    }
  };

  return {
    isPublishing,
    error,
    submitJob,
  };
}

export default useCreateJob;
