"use client";

import { MapPin, MessageCircle, ArrowUpRight, Building2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface CareCompanyCardProps {
  id?: string;
  name: string;
  location: string;
  tags: string[];
  image?: string;
  email?: string;
  phoneNumber?: string;
  websiteLink?: string;
}

const Card = ({
  id,
  name,
  location,
  tags = [],
  image,
  email,
  phoneNumber,
  websiteLink,
}: CareCompanyCardProps) => {
  const router = useRouter();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // Only real images from the API; no stock/demo fallback.
  const showImage = Boolean(image) && failedSrc !== image;
  const initial = name?.trim().charAt(0).toUpperCase() || "";

  const displayTags = tags && tags.length > 0 ? tags.slice(0, 2) : [];
  const remainingCount = tags && tags.length > 2 ? tags.length - 2 : null;

  // Generate URL-friendly slug for service details page
  const slug = encodeURIComponent(name.toLowerCase().replace(/\s+/g, "-"));
  const detailsUrl = `/services/${id ? encodeURIComponent(id) : slug}`;

  const handleContactClick = (e: React.MouseEvent) => {
    const isLoggedIn =
      typeof document !== "undefined" &&
      (document.cookie.includes("bedders_access_token=") ||
        document.cookie.includes("bedders_role="));

    if (!isLoggedIn) {
      e.preventDefault();
      router.push(
        `/login?redirect=${encodeURIComponent(detailsUrl)}&reason=contact&message=${encodeURIComponent(
          "Please sign in to contact " + name
        )}`
      );
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0px_4px_6px_0px_rgba(43,110,166,0.10)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0px_12px_24px_0px_rgba(43,110,166,0.18)]">
      {/* Clickable Image Section */}
      <Link href={detailsUrl} className="relative aspect-video w-full overflow-hidden rounded-t-2xl bg-slate-100 block cursor-pointer">
        {showImage ? (
          <Image
            src={image as string}
            alt={name}
            width={400}
            height={200}
            unoptimized={image?.startsWith("data:")}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={() => setFailedSrc(image ?? null)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-cyan-50 text-cyan-700/70">
            {initial ? (
              <span className="text-5xl font-bold">{initial}</span>
            ) : (
              <Building2 className="size-10" />
            )}
            <span className="text-xs font-medium text-slate-400">No image available</span>
          </div>
        )}
        <div className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-white/90 text-cyan-700 opacity-0 shadow transition-opacity duration-300 group-hover:opacity-100">
          <ArrowUpRight className="size-4" />
        </div>
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between gap-6 p-5 sm:p-6">
        <div className="flex flex-col gap-4">
          {/* Clickable Title */}
          <Link href={detailsUrl} className="block cursor-pointer">
            <h3 className="text-lg font-bold leading-6 text-cyan-700 transition-colors line-clamp-1 hover:text-cyan-800">
              {name}
            </h3>
          </Link>

          {/* Location */}
          {location && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-zinc-500">
                <MapPin className="size-4 shrink-0" />
                <span className="text-sm font-normal leading-4 line-clamp-1">
                  {location}
                </span>
              </div>
            </div>
          )}

          {/* Tags */}
          {displayTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {displayTags.map((tag, idx) => (
              <span
                key={idx}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold leading-4 text-cyan-700"
              >
                {tag}
              </span>
            ))}

            {remainingCount && (
              <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-semibold leading-4 text-zinc-800">
                +{remainingCount}
              </span>
            )}
          </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={detailsUrl}
            className="flex h-11 w-full items-center justify-center rounded-lg border border-cyan-700 bg-cyan-50/50 px-3 text-sm font-semibold text-cyan-700 transition hover:bg-cyan-100/70"
          >
            View Details
          </Link>

          <a
            href={websiteLink || (email ? `mailto:${email}` : (phoneNumber ? `tel:${phoneNumber}` : "#"))}
            target={websiteLink ? "_blank" : undefined}
            rel={websiteLink ? "noopener noreferrer" : undefined}
            onClick={handleContactClick}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-700 px-3 text-sm font-semibold text-white shadow transition hover:bg-cyan-800 cursor-pointer"
          >
            <MessageCircle className="size-4" />
            Contact
          </a>
        </div>
      </div>
    </div>
  );
};

export default Card;
