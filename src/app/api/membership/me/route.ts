import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const backendUrl =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_API_URL ||
  "http://localhost:8080/api/v1";

export async function GET() {
  const token = (await cookies()).get("bedders_access_token")?.value;
  if (!token) {
    return NextResponse.json({ message: "Please sign in to continue", data: null }, { status: 401 });
  }
  try {
    const response = await fetch(`${backendUrl}/membership-plans/my-membership`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    return NextResponse.json(body, { status: response.status });
  } catch (error: any) {
    return NextResponse.json({ message: error?.message || "Internal server error" }, { status: 500 });
  }
}
