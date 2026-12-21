"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ServicesHero } from "@/features/website/Services/components/ServicesHero";
import { ServicesFilterSidebar } from "@/features/website/Services/components/ServicesFilterSidebar";
import { ServicesList } from "@/features/website/Services/components/ServicesList";
import { CommitmentSection } from "@/features/website/Services/components/CommitmentSection";

// Categories that have their own directory page; /services lists care companies only.
const CATEGORY_PAGES: Record<string, string> = {
  agency: "/agencies",
  carers: "/find-care",
  jobs: "/jobs",
  products: "/marketplace",
};

const ServicesContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get("search") || searchParams.get("q") || "";
  const urlLocation = searchParams.get("location") || "";
  const urlLookingFor = searchParams.get("lookingFor") || "";

  // Search state
  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [selectedLocation, setSelectedLocation] = useState(urlLocation);
  const [selectedLookingFor, setSelectedLookingFor] = useState(urlLookingFor);
  const [searchTriggeredQuery, setSearchTriggeredQuery] = useState(urlSearch);
  const [searchTriggeredLocation, setSearchTriggeredLocation] = useState(urlLocation);
  const [searchTriggeredLookingFor, setSearchTriggeredLookingFor] = useState(urlLookingFor);

  // Synchronize when URL searchParams change
  useEffect(() => {
    if (urlSearch !== searchQuery) {
      setSearchQuery(urlSearch);
      setSearchTriggeredQuery(urlSearch);
    }
    if (urlLocation !== selectedLocation) {
      setSelectedLocation(urlLocation);
      setSearchTriggeredLocation(urlLocation);
    }
    if (urlLookingFor !== selectedLookingFor) {
      setSelectedLookingFor(urlLookingFor);
      setSearchTriggeredLookingFor(urlLookingFor);
    }
  }, [urlSearch, urlLocation, urlLookingFor]);

  // Sidebar filters state
  const [selectedServiceTypes, setSelectedServiceTypes] = useState<string[]>([]);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedRating, setSelectedRating] = useState("");

  // Toggle handlers
  const toggleServiceType = (type: string) => {
    setSelectedServiceTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const toggleRegion = (region: string) => {
    setSelectedRegions((prev) =>
      prev.includes(region) ? prev.filter((r) => r !== region) : [...prev, region]
    );
  };

  const clearAllFilters = () => {
    setSelectedServiceTypes([]);
    setSelectedRegions([]);
    setSelectedRating("");
    setSearchQuery("");
    setSelectedLocation("");
    setSelectedLookingFor("");
    setSearchTriggeredQuery("");
    setSearchTriggeredLocation("");
    setSearchTriggeredLookingFor("");
  };

  const goToCategoryPage = (lookingFor: string, query: string) => {
    const page = CATEGORY_PAGES[lookingFor];
    if (!page) return false;
    const q = query.trim();
    router.push(q ? `${page}?search=${encodeURIComponent(q)}` : page);
    return true;
  };

  // A link like /services?lookingFor=agency belongs to another directory.
  useEffect(() => {
    goToCategoryPage(urlLookingFor, urlSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlLookingFor, urlSearch]);

  const handleSearch = () => {
    if (goToCategoryPage(selectedLookingFor, searchQuery)) return;
    setSearchTriggeredQuery(searchQuery);
    setSearchTriggeredLocation(selectedLocation);
    setSearchTriggeredLookingFor(selectedLookingFor);
  };

  return (
    <main className="min-h-screen bg-[#F4F7FC] text-slate-800">

      {/* 1. Hero Search Section */}
      <ServicesHero
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedLocation={selectedLocation}
        setSelectedLocation={setSelectedLocation}
        selectedLookingFor={selectedLookingFor}
        setSelectedLookingFor={setSelectedLookingFor}
        onSearch={handleSearch}
      />

      {/* 2. Main Filters & Listings Section */}
      <section className="mx-auto container py-12 px-4 md:px-12 lg:px-24">
        <div className="flex flex-col lg:flex-row gap-8 items-start">

          {/* Filters Sidebar */}
          <ServicesFilterSidebar
            selectedServiceTypes={selectedServiceTypes}
            toggleServiceType={toggleServiceType}
            selectedRegions={selectedRegions}
            toggleRegion={toggleRegion}
            selectedRating={selectedRating}
            setSelectedRating={setSelectedRating}
            clearAllFilters={clearAllFilters}
          />

          {/* Directory Listings */}
          <ServicesList
            searchQuery={searchTriggeredQuery}
            selectedLocation={searchTriggeredLocation}
            selectedLookingFor={searchTriggeredLookingFor}
            selectedServiceTypes={selectedServiceTypes}
            selectedRegions={selectedRegions}
            selectedRating={selectedRating}
          />
        </div>
      </section>

      {/* 3. Commitment credibility section */}
      <CommitmentSection />

    </main>
  );
};

const ServicesPage = () => {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F7FC]" />}>
      <ServicesContent />
    </Suspense>
  );
};

export default ServicesPage;
