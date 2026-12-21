import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const backendUrl =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_API_URL ||
  "http://localhost:8080/api/v1";

/** Forwards a carer's job application (multipart: cv, coverLetter, expectedSalary, availableFrom). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = (await cookies()).get("bedders_access_token")?.value;
  if (!token) {
    return NextResponse.json({ message: "Please log in to apply." }, { status: 401 });
  }
  try {
    const form = await request.formData();
    const res = await fetch(`${backendUrl}/job-applications/apply-to-job/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Could not reach the server. Please try again." }, { status: 502 });
  }
}
