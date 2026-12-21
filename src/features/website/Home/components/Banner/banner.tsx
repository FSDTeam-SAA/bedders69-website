"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BriefcaseBusiness,
  Building2,
  Lock,
  SearchCheck,
  ShoppingBag,
  Search,
  X,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";
import homeApi from "../../api/homeApi";

interface MemberAvatar {
  name: string;
  image?: string;
  role?: string;
}

const Banner = () => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  // Dynamic community members & stats
  const [communityStats, setCommunityStats] = useState<{
    avatars: MemberAvatar[];
  }>({
    avatars: [],
  });

  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch carer avatars for the hero community section.
  useEffect(() => {
    let isMounted = true;

    const fetchCommunityData = async () => {
      try {
        const carersRes = await homeApi.getCarers({ limit: 50, page: 1 });
        if (isMounted && carersRes?.data) {
          const apiAvatars: MemberAvatar[] = carersRes.data.map((carer) => ({
              name: carer.careName || "Carer",
              image: carer.profilePicture?.trim() || undefined,
              role: carer.specialisms?.[0] || "Carer",
            }));

          setCommunityStats({
            avatars: apiAvatars,
          });
        }
      } catch {
        // Carer images and count are displayed only from the carers API.
      }
    };

    fetchCommunityData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const queryParam = searchQuery.trim()
      ? `?search=${encodeURIComponent(searchQuery.trim())}`
      : "";

    switch (selectedCategory) {
      case "care":
        router.push(`/services${queryParam}${queryParam ? "&" : "?"}lookingFor=care`);
        break;
      case "agency":
        router.push(`/agencies${queryParam}`);
        break;
      case "products":
        router.push(`/marketplace${queryParam}`);
        break;
      case "jobs":
        router.push(`/jobs${queryParam}`);
        break;
      case "carers":
        router.push(`/find-care${queryParam}`);
        break;
      default:
        // Overall search across everything -> defaults to primary care directory
        router.push(`/services${queryParam}`);
        break;
    }
  };

  return (
    <section className="relative overflow-hidden bg-white">
      <Image
        src="/images/home-hero.png"
        alt="Care Industry"
        width={1920}
        height={1080}
        priority
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] px-4 pb-16 pt-12 sm:px-6 md:px-8 lg:min-h-[780px] lg:items-center lg:px-12 xl:px-20 2xl:px-24">
        <div className="flex w-full max-w-[760px] flex-col items-start gap-6 lg:gap-8">
          <div className="flex w-full flex-col items-start gap-4">
            <h3 className="text-lg font-bold leading-7 text-green-700 sm:text-xl lg:text-2xl">
              Your Trusted Care Directory
            </h3>

            <h1 className="w-full text-4xl font-bold leading-tight text-cyan-700 sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              Find. Connect. Care. <br />
              <span className="font-semibold text-slate-800">
                All in One Place
              </span>
            </h1>

            <p className="max-w-[700px] text-base leading-7 text-gray-500 sm:text-lg lg:text-2xl">
A Centralised Hub for the UK care industry connecting care companies, agencies, carers and families with everything they need.
            </p>
          </div>

          {/* Search Card Container */}
          <div
            className="relative w-full rounded-2xl bg-[#1e3a5f]/85 px-4 py-5 shadow-[0_24px_48px_rgba(14,35,66,0.22)] outline outline-1 outline-blue-900/40 backdrop-blur-md sm:px-6 sm:py-6 lg:px-8 lg:py-8 font-['Wix_Madefor_Text']"
          >
            <form
              onSubmit={handleSearchSubmit}
              className="grid gap-4 xl:grid-cols-[1fr_1fr_180px] xl:items-end"
            >
              {/* Input 1: Postcode or Name */}
              <div className="flex flex-col gap-2.5">
                <label className="text-base font-bold leading-5 text-white">
                  Search by postcode or name
                </label>
                <div className="relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Enter postcode or name"
                    autoComplete="off"
                    className="h-14 w-full rounded-lg bg-white pl-5 pr-10 text-base text-neutral-800 outline-none placeholder:text-neutral-400 focus:ring-2 focus:ring-cyan-400 transition-all shadow-inner"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        inputRef.current?.focus();
                      }}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                      title="Clear"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Input 2: I'm looking for (Category) */}
              <div className="flex flex-col gap-2.5">
                <label className="text-base font-bold leading-5 text-white">
                  I&apos;m looking for
                </label>
                <div className="relative">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="h-14 w-full appearance-none rounded-lg bg-white pl-5 pr-10 text-base font-medium text-neutral-700 outline-none focus:ring-2 focus:ring-cyan-400 transition-all cursor-pointer shadow-inner"
                  >
                    <option value="">Select what you need</option>
                    <option value="care">Care Companies</option>
                    <option value="agency">Care Agencies</option>
                    <option value="products">Products</option>
                    <option value="jobs">Jobs</option>
                    <option value="carers">Carers</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 size-5 text-slate-400" />
                </div>
              </div>

              {/* Search Button */}
              <button
                type="submit"
                className="h-14 w-full rounded-lg bg-green-700 px-6 text-base font-semibold text-white shadow-md transition-all hover:bg-green-800 active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Search className="size-5" />
                <span>Search Now</span>
              </button>
            </form>

            {/* Info Badge */}
            <div className="mt-4 flex items-center gap-2 text-white/90">
              <Lock className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <p className="text-xs font-medium leading-5 sm:text-sm">
                Carers can only be searched by someone registered
              </p>
            </div>
          </div>

          {/* Quicklinks */}
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <QuickLink
              icon={SearchCheck}
              title="Care Providers"
              description={
                <>
                  Find trusted
                  <br />
                  care companies
                </>
              }
              iconBg="bg-cyan-700"
              href="/services"
            />
            <QuickLink
              icon={Building2}
              title="Care Agencies"
              description={
                <>
                  Connect with local
                  <br />
                  care agencies
                </>
              }
              iconBg="bg-green-700"
              href="/agencies"
            />
            <QuickLink
              icon={ShoppingBag}
              title="Products"
              description={
                <>
                  Discover care
                  <br />
                  products
                </>
              }
              iconBg="bg-purple-700"
              href="/marketplace"
            />
            <QuickLink
              icon={BriefcaseBusiness}
              title="Jobs"
              description={
                <>
                  Find care jobs
                  <br />
                  near you
                </>
              }
              iconBg="bg-amber-500"
              href="/jobs"
            />
          </div>

          <Link
            href="/signup"
            className="group flex flex-wrap items-center gap-3.5 transition-all hover:opacity-95 cursor-pointer"
            title="Join the UK care community"
          >
            <div className="flex -space-x-2.5 overflow-visible py-1">
              {communityStats.avatars.map((avatar, idx) => (
                <div
                  key={idx}
                  className="relative h-10 w-10 rounded-full border-2 border-white shadow-sm overflow-hidden bg-slate-100 transition-all duration-200 group-hover:scale-105 group-hover:shadow-md"
                  style={{ zIndex: 10 - idx }}
                  title={avatar.name}
                >
                  {avatar.image ? (
                    <img
                      src={avatar.image}
                      alt={avatar.name}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-cyan-100 text-sm font-bold text-cyan-800">
                      {avatar.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <p className="text-base font-bold tracking-tight text-cyan-700 group-hover:text-cyan-800 transition-colors">
                Join {communityStats.avatars.length.toLocaleString()}+
              </p>
              <ArrowUpRight className="size-4 text-cyan-600 opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all duration-200" />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
};

const QuickLink = ({
  icon: Icon,
  title,
  description,
  iconBg,
  href,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  description: React.ReactNode;
  iconBg: string;
  href: string;
}) => {
  return (
    <Link
      href={href}
      className="group flex w-full items-center gap-2 rounded-lg bg-white p-3 shadow-[4px_4px_7px_0px_rgba(0,0,0,0.15)] hover:shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
    >
      <div
        className={`flex h-14 w-12 shrink-0 items-center justify-center rounded-lg ${iconBg} group-hover:scale-105 transition-transform`}
      >
        <Icon className="h-6 w-6 text-white" strokeWidth={1.8} />
      </div>

      <div className="flex flex-col gap-1">
        <h4 className="text-sm font-semibold leading-4 text-neutral-700 group-hover:text-cyan-700 transition-colors">
          {title}
        </h4>
        <p className="text-xs font-normal leading-4 text-neutral-500">
          {description}
        </p>
      </div>
    </Link>
  );
};

export default Banner;
