import { CarerItem } from "../types/findCare.types";

// Helpers that only ever return data saved on the carer's profile.
// Missing fields come back empty so the UI can hide them — never invented.

/** "Layston House\r\nThe Causeway" -> "Layston House, The Causeway" */
const cleanAddress = (address?: string): string =>
  (address || "")
    .split(/\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");

export const carerLocation = (carer: CarerItem): string =>
  [cleanAddress(carer.address), carer.postCode?.trim()].filter(Boolean).join(", ");

export const carerSkills = (carer: CarerItem): string[] => [
  ...new Set([...(carer.skills || []), ...(carer.specialisms || [])].filter(Boolean)),
];

export const carerExperienceYears = (carer: CarerItem): number =>
  typeof carer.yearsOfExperience === "number" && carer.yearsOfExperience > 0
    ? carer.yearsOfExperience
    : 0;

export const carerInitial = (name?: string): string =>
  name?.trim().charAt(0).toUpperCase() || "?";
