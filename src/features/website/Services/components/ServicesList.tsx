"use client";

import React, { useState, useEffect, useMemo } from "react";
import { ORGANIZATION_TYPES, organizationTypeLabel, organizationTypePlural } from "@/lib/cqc";
import { MapPin, ChevronLeft, ChevronRight, Building2, ArrowUpRight, Navigation } from "lucide-react";
import Link from "next/link";
import servicesApi from "../api/servicesApi";
import { CareCompanyItem } from "../types/services.types";
import { formatMiles, looksLikeUkPostcode } from "../utils/postcode";

interface ServicesListProps {
  searchQuery: string;
  selectedLocation: string;
  selectedLookingFor: string;
  selectedServiceTypes: string[];
  selectedRegions: string[];
  selectedRating: string;
}

export const ServicesList = ({
  searchQuery,
  selectedLocation,
  selectedLookingFor,
  selectedServiceTypes,
  selectedRegions,
  selectedRating,
}: ServicesListProps) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [backendCompanies, setBackendCompanies] = useState<CareCompanyItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [nearestTo, setNearestTo] = useState<string | null>(null);
  // "" = all types; otherwise care_company / care_home / nursing_home.
  const [organizationType, setOrganizationType] = useState("");
  const itemsPerPage = 6;

  // A postcode search asks the API for every company, nearest first.
  const postcodeSearch = looksLikeUkPostcode(searchQuery) ? searchQuery.trim() : "";

  // Fetch care companies from backend API
  useEffect(() => {
    let isMounted = true;
    async function fetchCompanies() {
      setIsLoading(true);
      try {
        const response = await servicesApi.getCareCompanies({
          limit: 100,
          page: 1,
          ...(postcodeSearch ? { search: postcodeSearch } : {}),
          ...(organizationType ? { organizationType } : {}),
        });

        if (response && response.data && isMounted) {
          setBackendCompanies(response.data);
          setNearestTo(
            response.meta?.sortedBy === "distance" ? response.meta.postcode || postcodeSearch : null
          );
        }
      } catch (err) {
        console.warn("Could not fetch care companies:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchCompanies();
    return () => {
      isMounted = false;
    };
  }, [postcodeSearch, organizationType]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedLocation, selectedLookingFor, selectedServiceTypes, selectedRegions, selectedRating, organizationType]);

  // Format API companies for the listing.
  const allCompanies = useMemo(() => {
    return backendCompanies.map((c) => {
        const image = c.coverPhoto || c.logo || "";

        const loc =
          [c.address, c.postCode].filter(Boolean).join(", ") ||
          (c.coverageRegions && c.coverageRegions.length > 0
            ? c.coverageRegions.join(", ")
            : "");

        const tags = c.serviceOffered && c.serviceOffered.length > 0 ? c.serviceOffered : [];

        return {
          id: c.id,
          name: c.companyName,
          location: loc,
          tags: tags,
          image: image,
          typeLabel: organizationTypeLabel(c.organizationType),
          cqcNumber: c.cqcRegistrationNumber || "",
          email: c.email,
          phone: c.phoneNumber,
          website: c.websiteLink,
          coverageRegions: c.coverageRegions || [loc],
          distanceMiles: typeof c.distanceMiles === "number" ? c.distanceMiles : null,
        };
      });
  }, [backendCompanies]);

  // Filter based on active search criteria
  const filteredCompanies = useMemo(() => {
    return allCompanies.filter((company) => {
      // 1. Text search (name, location, or tags)
      if (searchQuery && searchQuery.trim() !== "" && !nearestTo) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = company.name.toLowerCase().includes(q);
        const matchesLoc = company.location.toLowerCase().includes(q);
        const matchesTag = company.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesName && !matchesLoc && !matchesTag) return false;
      }

      // 2. Location filter from Hero dropdown
      if (selectedLocation && selectedLocation.trim() !== "") {
        const locQ = selectedLocation.toLowerCase().trim();
        const matchesLocation = company.location.toLowerCase().includes(locQ);
        const matchesRegions = company.coverageRegions?.some((r) =>
          r.toLowerCase().includes(locQ)
        );
        if (!matchesLocation && !matchesRegions) return false;
      }

      // 3. "I'm looking for" filter from the hero. This directory contains
      // care providers and agencies; other home-page categories are not listings here.
      if (selectedLookingFor && !["care", "agency"].includes(selectedLookingFor)) {
        return false;
      }

      // 4. Regions checklist filter from Sidebar
      if (selectedRegions.length > 0) {
        const matchesRegion = selectedRegions.some((reg) =>
          company.location.toLowerCase().includes(reg.toLowerCase()) ||
          company.coverageRegions?.some((r) => r.toLowerCase().includes(reg.toLowerCase()))
        );
        if (!matchesRegion) return false;
      }

      // 5. Service Types checklist filter from Sidebar
      if (selectedServiceTypes.length > 0) {
        const matchesType = selectedServiceTypes.some((selectedType) => {
          const sTypeLower = selectedType.toLowerCase().replace(" care", "");
          return company.tags.some((tag) =>
            tag.toLowerCase().includes(sTypeLower) || sTypeLower.includes(tag.toLowerCase())
          );
        });
        if (!matchesType) return false;
      }

      // Companies have no star ratings in the database, so there is no rating filter.

      return true;
    });
  }, [allCompanies, searchQuery, nearestTo, selectedLocation, selectedLookingFor, selectedRegions, selectedServiceTypes, selectedRating]);

  // Pagination calculation
  const totalItems = filteredCompanies.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedCompanies = filteredCompanies.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      // Scroll to top of listing section smoothly
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 380, behavior: "smooth" });
      }
    }
  };

  // Generate page numbers array dynamically
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  };

  return (
    <div className="flex-1 flex flex-col gap-8 w-full">
      {/* Header Info & Count */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <h2 className="text-lg font-bold text-[#1B2C54]">
          {organizationType ? organizationTypePlural(organizationType) : "CQC Registered Companies"}{" "}
          <span className="text-sm font-normal text-slate-500">
            ({totalItems} found)
          </span>
          {nearestTo && (
            <span className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-cyan-700">
              <Navigation className="size-3.5" />
              Nearest to {nearestTo}
            </span>
          )}
        </h2>
        {totalItems > 0 && (
          <span className="text-xs text-slate-400 font-medium hidden sm:inline-block">
            Page {currentPage} of {totalPages}
          </span>
        )}
      </div>

      {/* Organization type filter */}
      <div className="-mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Organization type">
        {[{ value: "", label: "All" }, ...ORGANIZATION_TYPES.map((t) => ({ value: t.value, label: t.plural }))].map((opt) => {
          const active = organizationType === opt.value;
          return (
            <button
              key={opt.value || "all"}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setOrganizationType(opt.value)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "border-cyan-700 bg-cyan-700 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-cyan-700 hover:text-cyan-700"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="flex flex-col bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm p-4"
            >
              <div className="h-44 w-full animate-pulse rounded-xl bg-slate-200" />
              <div className="mt-4 flex flex-col gap-3">
                <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200" />
                <div className="mt-3 h-10 w-full animate-pulse rounded-lg bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Grid of Listings */}
      {!isLoading && paginatedCompanies.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedCompanies.map((company) => {
            const detailsUrl = `/services/${encodeURIComponent(
              company.id || company.name.toLowerCase().replace(/\s+/g, "-")
            )}`;

            return (
              <div
                key={company.id || company.name}
                className="group flex flex-col bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-[0px_4px_6px_0px_rgba(43,110,166,0.06)] hover:shadow-[0px_10px_20px_0px_rgba(43,110,166,0.12)] transition-all duration-300 hover:-translate-y-1"
              >
                {/* Image */}
                <Link
                  href={detailsUrl}
                  className="h-44 w-full relative overflow-hidden bg-slate-100 block cursor-pointer"
                >
                  {company.image ? (
                    <img
                      src={company.image}
                      alt={company.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-slate-100 to-cyan-50 text-cyan-700/70">
                      <span className="text-4xl font-bold">
                        {company.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <span className="text-[10px] font-medium text-slate-400">No image available</span>
                    </div>
                  )}
                  <div className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-white/90 text-cyan-700 opacity-0 shadow transition-opacity duration-300 group-hover:opacity-100">
                    <ArrowUpRight className="size-4" />
                  </div>
                </Link>

                {/* Details Content */}
                <div className="p-5 flex flex-col justify-between flex-1 gap-5">
                  <div className="flex flex-col gap-3">
                    {/* Care Group Name */}
                    <Link href={detailsUrl} className="block cursor-pointer">
                      <h3 className="text-base font-bold text-[#1B2C54] line-clamp-1 group-hover:text-cyan-700 transition-colors">
                        {company.name}
                      </h3>
                    </Link>

                    {/* Organization type + CQC */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">{company.typeLabel}</span>
                      {company.cqcNumber && (
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700">
                          CQC {company.cqcNumber}
                        </span>
                      )}
                    </div>

                    {/* Location Pin */}
                    {company.location && (
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <MapPin className="size-3.5 shrink-0" />
                        <span className="text-xs font-medium truncate">
                          {company.location}
                        </span>
                      </div>
                    )}

                    {/* Distance from the searched postcode */}
                    {nearestTo && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <Navigation className="size-3.5 shrink-0 text-emerald-600" />
                        {company.distanceMiles !== null ? (
                          <span className="text-emerald-700">{formatMiles(company.distanceMiles)}</span>
                        ) : (
                          <span className="text-slate-400">Distance unavailable</span>
                        )}
                      </div>
                    )}

                    {/* Badges / Tags */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {company.tags.slice(0, 2).map((tag, idx) => (
                        <span
                          key={idx}
                          className="bg-[#E5F2FC] text-[#0A66C2] text-[10px] font-bold px-2.5 py-1 rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                      {company.tags.length > 2 && (
                        <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2.5 py-1 rounded-full">
                          +{company.tags.length - 2}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* View Details Button */}
                  <Link
                    href={detailsUrl}
                    className="w-full py-2.5 bg-[#2D6A9F] hover:bg-[#20527F] text-white text-xs font-bold rounded-xl transition-all shadow-sm text-center block cursor-pointer"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && paginatedCompanies.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 px-6 bg-white rounded-2xl border border-dashed border-slate-200 text-center shadow-sm">
          <div className="size-14 rounded-full bg-cyan-50 flex items-center justify-center text-cyan-700 mb-3">
            <Building2 className="size-7" />
          </div>
          <h3 className="text-base font-bold text-[#1B2C54]">
            No data found
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            No care providers are available for your current search or filters. Try adjusting your search or clearing filters.
          </p>
        </div>
      )}

      {/* Dynamic Pagination */}
      {!isLoading && totalItems > 0 && totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200/80 mt-4">
          <span className="text-xs text-slate-500 font-medium">
            Showing {startIndex + 1} to {endIndex} of {totalItems} results
          </span>

          <div className="flex items-center gap-1.5">
            {/* Previous button */}
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Previous Page"
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-all ${
                currentPage === 1
                  ? "text-slate-300 border-slate-100 cursor-not-allowed bg-slate-50"
                  : "text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300 cursor-pointer active:scale-95 shadow-sm"
              }`}
            >
              <ChevronLeft className="size-4" />
            </button>

            {/* Dynamic Page Numbers */}
            {getPageNumbers().map((pageItem, idx) => {
              if (pageItem === "...") {
                return (
                  <span
                    key={`ellipsis-${idx}`}
                    className="text-slate-400 px-1 text-xs select-none"
                  >
                    ...
                  </span>
                );
              }

              const pageNum = pageItem as number;
              const isActive = currentPage === pageNum;

              return (
                <button
                  key={`page-${pageNum}`}
                  onClick={() => handlePageChange(pageNum)}
                  className={`w-9 h-9 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm ${
                    isActive
                      ? "bg-[#2D6A9F] text-white border border-[#2D6A9F] shadow-cyan-900/10"
                      : "text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            {/* Next button */}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              aria-label="Next Page"
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-all ${
                currentPage === totalPages
                  ? "text-slate-300 border-slate-100 cursor-not-allowed bg-slate-50"
                  : "text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300 cursor-pointer active:scale-95 shadow-sm"
              }`}
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServicesList;
