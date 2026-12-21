export interface ApplyToJobInput {
  cv?: File | null;
  coverLetter?: string;
  expectedSalary?: string;
  availableFrom?: string;
}

/** Sends a real job application (carer accounts only). */
export async function applyToJob(
  jobId: string,
  input: ApplyToJobInput
): Promise<{ ok: true } | { ok: false; status: number; message: string }> {
  const form = new FormData();
  if (input.cv) form.append("cv", input.cv);
  if (input.coverLetter?.trim()) form.append("coverLetter", input.coverLetter.trim());
  if (input.expectedSalary?.trim()) form.append("expectedSalary", input.expectedSalary.trim());
  if (input.availableFrom) form.append("availableFrom", input.availableFrom);

  try {
    const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}/apply`, { method: "POST", body: form });
    if (res.ok) return { ok: true };
    const data = await res.json().catch(() => ({}));
    let message: string = Array.isArray(data?.message) ? data.message.join(", ") : data?.message || "";
    if (res.status === 403 && (!message || message === "Forbidden")) {
      message = "Only carer accounts can apply for jobs. Please log in with a carer account.";
    }
    return { ok: false, status: res.status, message: message || "Your application could not be sent. Please try again." };
  } catch {
    return { ok: false, status: 0, message: "Could not reach the server. Please try again." };
  }
}
