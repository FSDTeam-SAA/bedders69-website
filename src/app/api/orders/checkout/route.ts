import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const backendUrl =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_API_URL ||
  "http://localhost:8080/api/v1";

/** Create orders from the cart and get the Stripe payment link. */
export async function POST(request: Request) {
  const token = (await cookies()).get("bedders_access_token")?.value;
  if (!token) {
    return NextResponse.json({ message: "Please sign in to continue" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  try {
    const response = await fetch(`${backendUrl}/orders/checkout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    return NextResponse.json({ message: error?.message || "Internal server error" }, { status: 500 });
  }
}
