import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const backendUrl =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_API_URL ||
  "http://localhost:8080/api/v1";

async function forward(method: "GET" | "POST", body?: FormData) {
  const token = (await cookies()).get("bedders_access_token")?.value;
  if (!token) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }
  try {
    const res = await fetch(`${backendUrl}/profiles/verification-documents`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      body,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Could not reach the server. Please try again." }, { status: 502 });
  }
}

export async function GET() {
  return forward("GET");
}

/** Multipart field "documents" (up to 10 files). */
export async function POST(request: Request) {
  return forward("POST", await request.formData());
}
