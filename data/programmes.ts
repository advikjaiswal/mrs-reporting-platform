import type { Programme } from "@/types";

export const programmes: Programme[] = [
  // Wildlife Conservation Trust — matches the Partner Portal reference screenshot exactly
  {
    id: "prog-1",
    organisationId: "org-1",
    name: "Community-led Habitat Restoration",
    thematicArea: "Conservation & Restoration",
    location: [{ state: "Karnataka", district: "Kodagu" }],
    startYear: 2024,
    endYear: 2027,
    status: "Ongoing",
  },
  {
    id: "prog-2",
    organisationId: "org-1",
    name: "Human-Wildlife Conflict Mitigation",
    thematicArea: "Conservation & Restoration",
    location: [{ state: "Tamil Nadu", district: "Nilgiris" }],
    startYear: 2024,
    endYear: 2026,
    status: "Completed",
  },

  // Himalayan Biodiversity Network — 5 programmes, 4 ongoing / 1 completed
  { id: "prog-3", organisationId: "org-2", name: "Alpine Meadow Conservation", thematicArea: "Conservation & Restoration", location: [{ state: "Uttarakhand", district: "Nainital" }], startYear: 2023, endYear: 2027, status: "Ongoing" },
  { id: "prog-4", organisationId: "org-2", name: "Snow Leopard Corridor Monitoring", thematicArea: "Conservation & Restoration", location: [{ state: "Himachal Pradesh", district: "Kullu" }], startYear: 2024, endYear: 2027, status: "Ongoing" },
  { id: "prog-5", organisationId: "org-2", name: "Glacial Watershed Protection", thematicArea: "Conservation & Restoration", location: [{ state: "Uttarakhand", district: "Chamoli" }], startYear: 2024, endYear: 2028, status: "Ongoing" },
  { id: "prog-6", organisationId: "org-2", name: "Community Forest Patrol Network", thematicArea: "Conservation & Restoration", location: [{ state: "Himachal Pradesh", district: "Shimla" }], startYear: 2024, status: "Ongoing" },
  { id: "prog-7", organisationId: "org-2", name: "Native Species Nursery Programme", thematicArea: "Conservation & Restoration", location: [{ state: "Uttarakhand", district: "Nainital" }], startYear: 2022, endYear: 2025, status: "Completed" },

  // Coastal Commons Collective — 3 programmes, 2 ongoing / 1 completed
  { id: "prog-8", organisationId: "org-3", name: "Mangrove Belt Restoration", thematicArea: "Conservation & Restoration", location: [{ state: "Odisha", district: "Puri" }], startYear: 2023, endYear: 2026, status: "Ongoing" },
  { id: "prog-9", organisationId: "org-3", name: "Turtle Nesting Site Protection", thematicArea: "Conservation & Restoration", location: [{ state: "Odisha", district: "Ganjam" }], startYear: 2024, endYear: 2027, status: "Ongoing" },
  { id: "prog-10", organisationId: "org-3", name: "Fisher Community Co-management", thematicArea: "Conservation & Restoration", location: [{ state: "Andhra Pradesh", district: "Visakhapatnam" }], startYear: 2022, endYear: 2025, status: "Completed" },

  // Grassroot Livelihoods Collective — 4 programmes, 3 ongoing / 1 completed
  { id: "prog-11", organisationId: "org-4", name: "Women's Livelihood Collectives", thematicArea: "Livelihoods", location: [{ state: "Odisha", district: "Mayurbhanj" }], startYear: 2023, endYear: 2026, status: "Ongoing" },
  { id: "prog-12", organisationId: "org-4", name: "Non-Timber Forest Produce Value Chains", thematicArea: "Livelihoods", location: [{ state: "Jharkhand", district: "Ranchi" }], startYear: 2024, endYear: 2027, status: "Ongoing" },
  { id: "prog-13", organisationId: "org-4", name: "Rural Artisan Market Access", thematicArea: "Livelihoods", location: [{ state: "Jharkhand", district: "Gumla" }], startYear: 2024, status: "Ongoing" },
  { id: "prog-14", organisationId: "org-4", name: "Skill Training for Youth Employment", thematicArea: "Livelihoods", location: [{ state: "Odisha", district: "Mayurbhanj" }], startYear: 2022, endYear: 2025, status: "Completed" },

  // Deccan Farmers' Alliance — 2 programmes, both ongoing
  { id: "prog-15", organisationId: "org-5", name: "Drought-Resilient Cropping Systems", thematicArea: "Livelihoods", location: [{ state: "Maharashtra", district: "Ahmednagar" }], startYear: 2024, endYear: 2027, status: "Ongoing" },
  { id: "prog-16", organisationId: "org-5", name: "Farmer Producer Organisation Strengthening", thematicArea: "Livelihoods", location: [{ state: "Maharashtra", district: "Solapur" }], startYear: 2024, status: "Ongoing" },

  // Saksham Shiksha Foundation — 3 programmes, all ongoing
  { id: "prog-17", organisationId: "org-6", name: "Foundational Literacy Bridge Programme", thematicArea: "Education", location: [{ state: "Rajasthan", district: "Udaipur" }], startYear: 2024, endYear: 2026, status: "Ongoing" },
  { id: "prog-18", organisationId: "org-6", name: "Girls' Secondary Retention Initiative", thematicArea: "Education", location: [{ state: "Madhya Pradesh", district: "Jhabua" }], startYear: 2023, endYear: 2026, status: "Ongoing" },
  { id: "prog-19", organisationId: "org-6", name: "Teacher Capacity Building Network", thematicArea: "Education", location: [{ state: "Rajasthan", district: "Dungarpur" }], startYear: 2024, status: "Ongoing" },

  // Vidya Setu Trust — 2 programmes, both ongoing
  { id: "prog-20", organisationId: "org-7", name: "Digital Learning Access Programme", thematicArea: "Education", location: [{ state: "Bihar", district: "Gaya" }], startYear: 2024, endYear: 2026, status: "Ongoing" },
  { id: "prog-21", organisationId: "org-7", name: "School Infrastructure Revival", thematicArea: "Education", location: [{ state: "Bihar", district: "Nalanda" }], startYear: 2024, status: "Ongoing" },

  // River Basin Research Initiative — 3 programmes, 1 ongoing / 2 completed
  { id: "prog-22", organisationId: "org-8", name: "Brahmaputra Flow Monitoring Study", thematicArea: "Policy & Research", location: [{ state: "Assam", district: "Dibrugarh" }], startYear: 2024, endYear: 2027, status: "Ongoing" },
  { id: "prog-23", organisationId: "org-8", name: "River Basin Policy Research Brief Series", thematicArea: "Policy & Research", location: [{ state: "West Bengal", district: "Murshidabad" }], startYear: 2022, endYear: 2025, status: "Completed" },
  { id: "prog-24", organisationId: "org-8", name: "Community Water Quality Monitoring", thematicArea: "Policy & Research", location: [{ state: "Assam", district: "Dibrugarh" }], startYear: 2022, endYear: 2025, status: "Completed" },
];

export function getProgrammesByOrg(organisationId: string): Programme[] {
  return programmes.filter((p) => p.organisationId === organisationId);
}
