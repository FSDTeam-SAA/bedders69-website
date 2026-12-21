import { NextResponse } from "next/server";

const backendUrl =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_API_URL ||
  "http://localhost:8080/api/v1";

const ROLE_MAP: Record<string, string> = {
  user: "family",
  family: "family",
  care_company: "care_company",
  agency: "agency",
  recruitment_agency: "agency",
  carer: "carer",
  supplier: "supplier",
  product_supplier: "supplier",
  service_provider: "service_provider",
  service: "service_provider",
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      fullName,
      firstName,
      lastName,
      email,
      password,
      role,
      phoneNumber,
      address,
      city,
      postCode,
      registrationNumber,
      registerNumber,
      website,
      websiteLink,
    } = body;

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required" },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(email).trim())) {
      return NextResponse.json(
        { message: "Please provide a valid email address (e.g. name@example.com)" },
        { status: 400 }
      );
    }

    const normalizedRole = ROLE_MAP[role] || "family";

    const payload: Record<string, any> = {
      fullName: fullName || email.split("@")[0] || "User",
      email: email.trim().toLowerCase(),
      password,
      role: normalizedRole,
    };

    if (firstName) payload.firstName = firstName;
    if (lastName) payload.lastName = lastName;
    if (phoneNumber) payload.phoneNumber = phoneNumber;
    if (address) payload.address = address;
    if (city) payload.city = city;
    if (postCode) payload.postCode = postCode;
    if (body.cqcRegistrationNumber) {
      payload.cqcRegistrationNumber = String(body.cqcRegistrationNumber).replace(/\s+/g, "");
    }
    if (body.organizationType) payload.organizationType = body.organizationType;

    const finalRegNum = registerNumber || registrationNumber;
    if (finalRegNum) {
      payload.registerNumber = finalRegNum;
      payload.registrationNumber = finalRegNum;
    }

    const finalWebsite = website || websiteLink;
    if (finalWebsite) {
      payload.website = finalWebsite;
      payload.websiteLink = finalWebsite;
    }

    const finalLogo = body.logoUrl || body.logo;
    if (finalLogo) {
      payload.logoUrl = finalLogo;
      payload.logo = finalLogo;
    }

    const finalBanner = body.bannerUrl || body.coverPhoto;
    if (finalBanner) {
      payload.bannerUrl = finalBanner;
      payload.coverPhoto = finalBanner;
    }

    const response = await fetch(`${backendUrl}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const resData = await response.json();

    if (!response.ok) {
      const errorMessage =
        (Array.isArray(resData?.errorSources) && resData.errorSources.length > 0
          ? resData.errorSources
              .map((e: any) => e.message)
              .filter(Boolean)
              .join(", ")
          : null) ||
        resData?.message ||
        "Registration failed";

      return NextResponse.json(
        { message: errorMessage, errorSources: resData?.errorSources },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: "User registered successfully",
      data: resData?.data || resData,
      role: normalizedRole,
    });
  } catch (error: any) {
    return NextResponse.json(
      { message: error?.message || "Failed to connect to backend server" },
      { status: 500 }
    );
  }
}
