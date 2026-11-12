import "dotenv/config";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient, type ThematicArea, type ReportingPeriodType, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import ws from "ws";

import { formSections } from "../data/form-sections";
import { programmes as mockProgrammes } from "../data/programmes";
import { formGuidance } from "../data/form-guidance";
import { MECHANISM_DEFS, RISK_PROMPTS } from "../lib/section12-config";
import type { FormField } from "../types/form";

neonConfig.webSocketConstructor = ws;
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }) });

const DEMO_PASSWORD = "ChangeMe!2026";

const THEMATIC_MAP: Record<string, ThematicArea> = {
  "Conservation & Restoration": "CONSERVATION_RESTORATION",
  Livelihoods: "LIVELIHOODS",
  Education: "EDUCATION",
  "Policy & Research": "POLICY_RESEARCH",
  Other: "OTHER",
};

const ORGS = [
  { slug: "wildlife-conservation-trust", name: "Wildlife Conservation Trust", thematicAreas: ["Conservation & Restoration"], states: ["Karnataka", "Tamil Nadu"], districts: ["Kodagu", "Chikkamagaluru", "Nilgiris", "Erode", "Coimbatore"], orgType: "Trust" },
  { slug: "himalayan-biodiversity-network", name: "Himalayan Biodiversity Network", thematicAreas: ["Conservation & Restoration"], states: ["Uttarakhand", "Himachal Pradesh"], districts: ["Nainital", "Chamoli", "Kullu", "Shimla"], orgType: "Section 8 Company" },
  { slug: "coastal-commons-collective", name: "Coastal Commons Collective", thematicAreas: ["Conservation & Restoration"], states: ["Odisha", "Andhra Pradesh"], districts: ["Puri", "Ganjam", "Visakhapatnam"], orgType: "Society" },
  { slug: "grassroot-livelihoods-collective", name: "Grassroot Livelihoods Collective", thematicAreas: ["Livelihoods"], states: ["Odisha", "Jharkhand"], districts: ["Mayurbhanj", "Ranchi", "Gumla"], orgType: "Trust" },
  { slug: "deccan-farmers-alliance", name: "Deccan Farmers' Alliance", thematicAreas: ["Livelihoods"], states: ["Maharashtra"], districts: ["Ahmednagar", "Solapur"], orgType: "Section 8 Company" },
  { slug: "saksham-shiksha-foundation", name: "Saksham Shiksha Foundation", thematicAreas: ["Education"], states: ["Rajasthan", "Madhya Pradesh"], districts: ["Udaipur", "Jhabua", "Dungarpur"], orgType: "Trust" },
  { slug: "vidya-setu-trust", name: "Vidya Setu Trust", thematicAreas: ["Education"], states: ["Bihar"], districts: ["Gaya", "Nalanda"], orgType: "Trust" },
  { slug: "river-basin-research-initiative", name: "River Basin Research Initiative", thematicAreas: ["Policy & Research"], states: ["Assam", "West Bengal"], districts: ["Dibrugarh", "Murshidabad"], orgType: "Society" },
] as const;

const REMARK_HELP = "Describe any issues you faced while completing this section, or add information you could not enter in the fields above.";

/** The two sections missing from the ported template, per the PRD gap review. */
const NEW_SECTIONS: typeof formSections = [
  {
    id: "a15",
    order: 15,
    code: "15",
    title: "MCA/CSR Compliance Summary",
    legalBasis: "Feeds CSR-2 (Rule 12(1B)) and Board CSR reporting. Schedule VII Head(s), Mode of Implementation, Local-Area status, and Unspent-Fund treatment are captured once already, in Sections 1–3 — not repeated here.",
    description: "A consolidated compliance snapshot. Only fields not already captured elsewhere in this form are asked here.",
    fields: [
      { id: "impactAssessmentStatus", label: "Impact Assessment Status", type: "dropdown", options: ["Not Required", "Pending", "Completed"] },
      { id: "impactAssessmentAgency", label: "Impact Assessment Agency Name (if applicable)", type: "text", conditionalOn: { fieldId: "impactAssessmentStatus", equals: "Completed" } },
      { id: "csrExpenditureFY", label: "CSR Expenditure for FY 2025–26 (₹)", type: "currency", mcaMandatory: true },
      { id: "directBeneficiariesCSR", label: "Direct Beneficiaries (as counted under CSR Rules)", type: "number", mcaMandatory: true },
      { id: "indirectBeneficiariesCSR", label: "Indirect Beneficiaries (as counted under CSR Rules)", type: "number", mcaMandatory: true },
      { id: "cumulativeProjectExpenditure", label: "Cumulative Project Expenditure (all years, ₹)", type: "currency" },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a16",
    order: 16,
    code: "16",
    title: "Annual Grove Post",
    description: "A 400–500 word narrative year-in-review.",
    fields: [
      {
        id: "yearInReview",
        label: "Annual Grove Post",
        type: "longtext",
        wordLimit: 500,
        helpText: "Cover: what you set out to do, what you actually did, what changed, what you learned, and what comes next.",
      },
    ],
  },
];

const ALL_SECTIONS = [...formSections, ...NEW_SECTIONS];

const NEW_GUIDANCE: typeof formGuidance = [
  {
    sectionId: "a15",
    whatToInclude: [
      "This section is a compliance-reporting snapshot, not a second data-entry pass — most inputs reference what you already filled in earlier sections.",
      "Impact Assessment Status should reflect where you actually are this year, not the MCA threshold requirement.",
    ],
  },
  {
    sectionId: "a16",
    whatToInclude: [
      "Write this as a narrative, not bullet points — it is read on its own, outside the rest of the form.",
      "400–500 words. Keep it to the five prompts in the help text; save granular numbers for the sections above.",
    ],
  },
];
const ALL_GUIDANCE = [...formGuidance, ...NEW_GUIDANCE];

function fieldKeyFor(sectionId: string, fieldId: string) {
  return fieldId; // field ids are already unique within a section
}

async function createSchemaVersion(version: string, authoredById: string) {
  const schemaVersion = await prisma.formSchemaVersion.create({
    data: { version, status: "PUBLISHED", publishedAt: new Date(), authoredById },
  });

  for (const section of ALL_SECTIONS) {
    const guidance = ALL_GUIDANCE.find((g) => g.sectionId === section.id);
    const sectionDef = await prisma.formSectionDef.create({
      data: {
        schemaVersionId: schemaVersion.id,
        order: section.order,
        code: section.code,
        title: section.title,
        description: section.description,
        legalBasis: section.legalBasis,
        core: Boolean(section.core),
        mcaMandatory: Boolean(section.mcaMandatory),
        whatToInclude: guidance?.whatToInclude ?? [],
        whatNotToInclude: guidance?.whatNotToInclude ?? [],
        definitions: guidance?.definitions ?? undefined,
        requiredEvidence: guidance?.requiredEvidence ?? [],
      },
    });

    await prisma.formQuestionDef.createMany({
      data: section.fields.map((field: FormField, i: number) => ({
        sectionId: sectionDef.id,
        order: i,
        fieldKey: fieldKeyFor(section.id, field.id),
        label: field.label,
        helpText: field.helpText,
        type: field.type,
        options: field.options ?? undefined,
        wordLimit: field.wordLimit,
        required: Boolean(field.required),
        mcaMandatory: Boolean(field.mcaMandatory),
        conditionalOn: field.conditionalOn ?? undefined,
        columns: (field.columns as unknown as Prisma.InputJsonValue) ?? undefined,
      })),
    });
  }

  return schemaVersion;
}

async function main() {
  console.log("Seeding...");
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // --- Super Admin (needed to author the form schema versions) ---
  const superAdmin = await prisma.user.upsert({
    where: { email: "vyshak@rainmatter.com" },
    update: {},
    create: { email: "vyshak@rainmatter.com", name: "Vyshak", role: "SUPER_ADMIN", passwordHash },
  });

  // --- Organisations ---
  const orgRecords = [];
  for (const o of ORGS) {
    const org = await prisma.organisation.upsert({
      where: { slug: o.slug },
      update: {},
      create: {
        slug: o.slug,
        name: o.name,
        orgType: o.orgType,
        contactEmail: `contact@${o.slug.replace(/-/g, "")}.org`,
        thematicAreas: o.thematicAreas.map((t) => THEMATIC_MAP[t]),
        states: [...o.states],
        districts: [...o.districts],
        verificationStatus: "VERIFIED",
        verifiedAt: new Date(),
        verifiedById: superAdmin.id,
      },
    });
    orgRecords.push(org);
  }
  const wct = orgRecords[0];

  // --- Programmes (PRD §16 data model — Organisation -> Programme/Project) ---
  const STATUS_MAP: Record<string, "ONGOING" | "COMPLETED" | "EXTENDED"> = { Ongoing: "ONGOING", Completed: "COMPLETED", Extended: "EXTENDED" };
  await prisma.programme.deleteMany({});
  for (const p of mockProgrammes) {
    const orgIndex = parseInt(p.organisationId.replace("org-", ""), 10) - 1;
    const org = orgRecords[orgIndex];
    if (!org) continue;
    await prisma.programme.create({
      data: { organisationId: org.id, name: p.name, thematicArea: THEMATIC_MAP[p.thematicArea], status: STATUS_MAP[p.status] },
    });
  }

  // --- VIC Admins (PRD §4.2 example allocation) ---
  // Client-confirmed real addresses (round 3 feedback) — were the seed placeholders
  // @vic.org (no .in) before this.
  await prisma.user.upsert({
    where: { email: "nasrulla@vic.org.in" },
    update: {},
    create: { email: "nasrulla@vic.org.in", name: "Nasrulla", role: "VIC_ADMIN", passwordHash, thematicAreas: ["LIVELIHOODS"] },
  });
  await prisma.user.upsert({
    // Client wrote "Chaitra.Rao@vic.org.in" — lowercased to match how every other email is
    // stored and looked up (auth.ts lowercases the login input before querying).
    where: { email: "chaitra.rao@vic.org.in" },
    update: {},
    create: { email: "chaitra.rao@vic.org.in", name: "Chaitra", role: "VIC_ADMIN", passwordHash, thematicAreas: ["EDUCATION"] },
  });
  await prisma.user.upsert({
    where: { email: "aravind@vic.org.in" },
    update: {},
    create: { email: "aravind@vic.org.in", name: "Aravind", role: "VIC_ADMIN", passwordHash, thematicAreas: ["CONSERVATION_RESTORATION"] },
  });

  // --- ZBL / RMF (view-only across their scope) ---
  await prisma.user.upsert({ where: { email: "viewer@zbl.org" }, update: {}, create: { email: "viewer@zbl.org", name: "ZBL Reviewer", role: "ZBL", passwordHash } });
  await prisma.user.upsert({ where: { email: "viewer@rmf.org" }, update: {}, create: { email: "viewer@rmf.org", name: "RMF Reviewer", role: "RMF", passwordHash } });

  // --- One Partner Org user per organisation ---
  for (const org of orgRecords) {
    await prisma.user.upsert({
      where: { email: `admin@${org.slug.replace(/-/g, "")}.org` },
      update: {},
      create: {
        email: `admin@${org.slug.replace(/-/g, "")}.org`,
        name: `${org.name} Admin`,
        role: "PARTNER_ORG",
        passwordHash,
        organisationId: org.id,
      },
    });
  }

  // --- Reporting periods (PRD §17 — quarterly / half-yearly / annual) ---
  const fy = "FY 2025–26";
  const periodDefs: { type: ReportingPeriodType; label: string; startsOn: Date; endsOn: Date }[] = [
    { type: "ANNUAL", label: fy, startsOn: new Date("2025-04-01"), endsOn: new Date("2026-03-31") },
    { type: "HALF_YEARLY", label: `H1 ${fy}`, startsOn: new Date("2025-04-01"), endsOn: new Date("2025-09-30") },
    { type: "HALF_YEARLY", label: `H2 ${fy}`, startsOn: new Date("2025-10-01"), endsOn: new Date("2026-03-31") },
    { type: "QUARTERLY", label: `Q1 ${fy}`, startsOn: new Date("2025-04-01"), endsOn: new Date("2025-06-30") },
    { type: "QUARTERLY", label: `Q2 ${fy}`, startsOn: new Date("2025-07-01"), endsOn: new Date("2025-09-30") },
    { type: "QUARTERLY", label: `Q3 ${fy}`, startsOn: new Date("2025-10-01"), endsOn: new Date("2025-12-31") },
    { type: "QUARTERLY", label: `Q4 ${fy}`, startsOn: new Date("2026-01-01"), endsOn: new Date("2026-03-31") },
  ];
  const periods = [];
  for (const p of periodDefs) {
    const period = await prisma.reportingPeriod.upsert({
      where: { type_label: { type: p.type, label: p.label } },
      update: {},
      create: p,
    });
    periods.push(period);
  }
  const annualPeriod = periods[0];

  // --- Form schema: v1.0 (ported as-is), then v1.1 (adds the 2 missing sections, published) ---
  // Demonstrates real version control (PRD §6.2): a submission against 1.0
  // keeps rendering against 1.0 even after 1.1 is published.
  await prisma.submission.deleteMany({}); // submissions reference schema versions — clear first for a clean idempotent reseed
  await prisma.formSchemaVersion.deleteMany({});
  const v1 = await prisma.formSchemaVersion.create({ data: { version: "1.0", status: "ARCHIVED", publishedAt: new Date("2025-09-01"), authoredById: superAdmin.id } });
  for (const section of formSections) {
    const guidance = formGuidance.find((g) => g.sectionId === section.id);
    const sectionDef = await prisma.formSectionDef.create({
      data: {
        schemaVersionId: v1.id,
        order: section.order,
        code: section.code,
        title: section.title,
        description: section.description,
        legalBasis: section.legalBasis,
        whatToInclude: guidance?.whatToInclude ?? [],
        definitions: guidance?.definitions ?? undefined,
      },
    });
    await prisma.formQuestionDef.createMany({
      data: section.fields.map((field, i) => ({
        sectionId: sectionDef.id,
        order: i,
        fieldKey: field.id,
        label: field.label,
        helpText: field.helpText,
        type: field.type,
        options: field.options ?? undefined,
        wordLimit: field.wordLimit,
        conditionalOn: field.conditionalOn ?? undefined,
        columns: (field.columns as unknown as Prisma.InputJsonValue) ?? undefined,
      })),
    });
  }

  const v1_1 = await createSchemaVersion("1.1", superAdmin.id);
  console.log(`Form schema: v1.0 (archived, ${formSections.length} sections) -> v1.1 (published, ${ALL_SECTIONS.length} sections)`);

  // --- One representative, fully submitted Annual Report (Wildlife Conservation Trust) ---
  // so the new dashboards have real data to render on first login, not an empty state.
  const mech = (name: string) => MECHANISM_DEFS.findIndex((m) => m.name === name);
  const demoAnswers = {
    a1: {
      orgName: "Wildlife Conservation Trust",
      orgType: "Trust",
      csrRegNumber: "CSR00012345",
      typeOfFunding: "Project-Based",
      scheduleViiHead: ["(iv) Ensuring environmental sustainability, ecological balance, animal welfare, agroforestry, conservation of natural resources"],
      modeOfImplementation: "Direct",
      grantYear: "FY April 2025–March 2026",
      cumulativeGrantReceived: "18000000",
      cumulativeExpenditure: "15000000",
      projectStatus: "Ongoing",
      iaByInternalTeam: true,
      remarks: "",
    },
    a2: {
      expenditure: [
        { category: "Personnel / Salaries", budgeted: "6000000", actual: "5800000" },
        { category: "Community Engagement & Events", budgeted: "3000000", actual: "2900000" },
        { category: "Monitoring & Evaluation", budgeted: "1500000", actual: "1400000" },
      ],
      totalExpenditure: "15000000",
    },
    a4: {
      outputs: [
        { programme: "River Basin Restoration Programme", indicator: "Hectares of riverbank restored", stakeholderType: "Local community", stakeholderCount: "4200", annualTarget: "120", annualActual: "98" },
      ],
      totalDirectBeneficiaries: "8320",
      totalIndirectBeneficiaries: "4130",
    },
    a5: {
      outcomes: [
        { programme: "River Basin Restoration Programme", outcomesObserved: "Increased community-led maintenance of restored riverbanks", stakeholderType: "Local community", stakeholderCount: "4200", annualTarget: "80", annualActual: "72" },
      ],
    },
    a6: {
      impactCommunity: [
        { programme: "River Basin Restoration Programme", impactObserved: "Visible reduction in seasonal flooding damage to nearby farmland", stakeholderType: "Farmers", stakeholderCount: "1800" },
      ],
    },
    a12: {
      sustainabilityProjects: [
        {
          name: "River Basin Restoration Programme",
          mechanisms: Array.from({ length: MECHANISM_DEFS.length }, (_, i) => ({
            checked: i === mech("Exit Strategy Timeline"),
            fields: {},
            why: "",
            remark: i === mech("Exit Strategy Timeline") ? "Community committee trained to take over maintenance by FY27." : "",
          })),
          remark: "",
        },
      ],
      riskProjects: [
        {
          project: "River Basin Restoration Programme",
          rows: RISK_PROMPTS.map((_, i) => ({
            faced: i === 1 ? "Unseasonal flooding damaged the riverside nursery beds in July." : "",
            mitigation: i === 1 ? "Rebuilt raised beds and added a drainage channel before the next monsoon." : "",
            effect: "",
            status: i === 1 ? "Active" : "",
            remark: "",
          })),
          remark: "",
        },
      ],
    },
  };

  await prisma.submission.upsert({
    where: { organisationId_reportingPeriodId: { organisationId: wct.id, reportingPeriodId: annualPeriod.id } },
    update: {},
    create: {
      organisationId: wct.id,
      reportingPeriodId: annualPeriod.id,
      schemaVersionId: v1_1.id,
      status: "SUBMITTED",
      answers: demoAnswers,
      sectionCompletion: { a1: "Completed", a2: "Completed", a4: "Completed", a5: "Completed", a6: "Completed", a12: "Completed" },
      submittedById: superAdmin.id,
      submittedAt: new Date(),
    },
  });

  console.log(`Seeded ${orgRecords.length} organisations, ${periods.length} reporting periods, 1 demo submission.`);
  console.log(`All demo users share the password: ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
