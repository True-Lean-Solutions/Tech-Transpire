// Insights: card fields come verbatim from the Insights Sheet export; headline and standfirst
// from each article's banner block (D-09). Classification follows 06 §8 and 08 §3.4.
import sheetCsv from '../../../docs/website-architecture/source-archive/insights-index-sheet.csv?raw';
import raw from '../../../docs/website-architecture/data/content-blocks.json';
import { block, blocksOf, lines } from './content';
import { correctSheetField } from './corrections';
import { isVisibleInsight } from './routes';

export type InsightType = 'case-study' | 'perspective' | 'guide';
export const TYPE_LABEL: Record<InsightType, string> = { 'case-study': 'Case study', perspective: 'Perspective', guide: 'Guide' };

type Meta = {
  slug: string;
  type: InsightType;
  industry?: string;
  outcomes: string[];
  expertise: { label: string; href: string };
  related: string[];
  cover: string;
  /** Meta description when the source gives one apart from the card excerpt. */
  description?: string;
  /** Alt text for the article cover when the source supplies one (the cover is otherwise decorative). */
  coverAlt?: string;
  /** Inline links the source sets in body text: exact phrase → the insight it links to. */
  links?: Record<string, string>;
  /** Page title when the source gives one apart from "card title | Tech Transpire". */
  metaTitle?: string;
  /** The article's own film (a /media/ slug), shown after the given block when that film is published. */
  video?: { slug: string; after: string };
};

// Expertise links point at /services anchors until a component has its own page.
const svc = (label: string, anchor = 'components') => ({ label, href: `/services#${anchor}` });
const recovery = { label: 'Transformation Recovery', href: '/services/transformation-recovery' };

const META: Record<string, Meta> = {
  'TT-INS-001': { slug: 'mastering-kaizen-events', type: 'guide', industry: 'Healthcare', outcomes: ['Efficient Operations', 'Sustainable Transformation'], expertise: svc('Clarity & Discovery'), related: ['TT-INS-002', 'TT-INS-005', 'TT-INS-010'], cover: 'TT-AS-008' },
  'TT-INS-002': { slug: 'two-quarters-of-migration-work-cleared-in-a-single-day', type: 'case-study', industry: 'Healthcare', outcomes: ['Improved Performance'], expertise: recovery, related: ['TT-INS-003', 'TT-INS-008', 'TT-INS-001'], cover: 'TT-AS-009' },
  'TT-INS-003': { slug: 'seven-year-migration-closed-in-19-hours', type: 'case-study', industry: 'Healthcare', outcomes: ['Improved Performance'], expertise: recovery, related: ['TT-INS-007', 'TT-INS-002', 'TT-INS-001'], cover: 'TT-AS-010' },
  'TT-INS-004': { slug: 'weekend-scrum-to-kanban-migration-across-nine-teams', type: 'case-study', industry: 'Consumer technology', outcomes: ['Efficient Operations'], expertise: svc('Execution & Delivery'), related: ['TT-INS-008', 'TT-INS-009', 'TT-INS-002'], cover: 'TT-AS-011' },
  'TT-INS-005': { slug: 'value-stream-mapping-9-5-hours-of-work-in-208-days', type: 'case-study', industry: 'Healthcare', outcomes: ['Improved Performance', 'Efficient Operations'], expertise: svc('Clarity & Discovery'), related: ['TT-INS-010', 'TT-INS-008', 'TT-INS-001'], cover: 'TT-AS-012' },
  'TT-INS-006': { slug: 'executing-the-wrong-plan', type: 'perspective', outcomes: ['Better Decisions'], expertise: svc('Clarity & Discovery'), related: ['TT-INS-008', 'TT-INS-005', 'TT-INS-009'], cover: 'TT-AS-013' },
  'TT-INS-007': { slug: 'the-19-hour-project-rapid-execution', type: 'perspective', industry: 'Healthcare', outcomes: ['Improved Performance'], expertise: recovery, related: ['TT-INS-003', 'TT-INS-002', 'TT-INS-001'], cover: 'TT-AS-014' },
  'TT-INS-008': { slug: 'look-at-the-handoffs-not-the-steps', type: 'perspective', industry: 'Healthcare', outcomes: ['Efficient Operations'], expertise: svc('Clarity & Discovery'), related: ['TT-INS-002', 'TT-INS-005', 'TT-INS-006'], cover: 'TT-AS-015' },
  'TT-INS-009': { slug: 'decentralized-purchasing-destroys-margins', type: 'perspective', industry: 'Healthcare', outcomes: ['Efficient Operations'], expertise: svc('Execution & Delivery'), related: ['TT-INS-008', 'TT-INS-004', 'TT-INS-010'], cover: 'TT-AS-016' },
  'TT-INS-010': { slug: 'why-transformation-programs-fail-after-a-strong-start', type: 'perspective', industry: 'Healthcare', outcomes: ['Sustainable Transformation'], expertise: svc('Adoption & Outcomes'), related: ['TT-INS-005', 'TT-INS-001', 'TT-INS-009'], cover: 'TT-AS-017' },
  // D-61: Case Study Pack, Business Rules Governance (Drive 1sIsudA4aMeDubpASok0TC2K80pkLVuNr). The doc's third related
  // card, a perspective that "publishes with this page", does not exist yet; add it to `related` when it does.
  'TT-INS-011': {
    slug: 'business-rules-governance-rules-delivery-up-50', type: 'case-study', industry: 'Insurance and healthcare technology', outcomes: ['Improved Performance'],
    expertise: { label: 'Implementation Clarity & Execution Blueprint', href: '/services' }, related: ['TT-INS-005', 'TT-INS-002'], cover: 'TT-AS-035',
    description: 'How a cross-functional rules committee, twelve review gates and a weekly forum raised business rules delivery by 50% at a healthcare technology company.',
    coverAlt: 'A blueprint of a business rule moving through four governance stages, Define, Build, Verify and Release, with an owner at each',
    // D-67: the pack's film, after "What We Did" (the doc lists the case study page as a use but gives no position).
    video: { slug: 'who-owns-the-rules', after: 'TT-INS-011-B05' },
  },
  // D-65: eSurvey Case Study Pack (Drive 1hYfxgzt399VvRpdmdh5esP7Yuwa_C2zH). The doc types it as an insight article, not a
  // case study: one current-state map, no results. Its video sits under "What to do with the map", as the doc asks.
  'TT-INS-012': {
    slug: 'map-client-onboarding-before-you-fix-it', type: 'perspective', industry: 'Healthcare', outcomes: ['Efficient Operations'],
    expertise: svc('Clarity & Discovery'), related: ['TT-INS-005', 'TT-INS-003', 'TT-INS-002'], cover: 'TT-AS-037',
    coverAlt: 'Illustrative swimlane map of a client onboarding process across eight teams',
    links: {
      'value stream mapping found 9.5 hours of actual work inside a 208-day process': 'TT-INS-005',
      'a seven-year migration in 19 hours': 'TT-INS-003',
      'two quarters of migration work in a single day': 'TT-INS-002',
    },
    video: { slug: 'who-touches-onboarding', after: 'TT-INS-012-B13' },
  },
  // D-66: Insight Pack, Healthcare Training Buying Committee (Drive 14b_MHl1VdMHYWLPI0VJSRBtyzPMTkFEv). Original thought
  // leadership on general patterns: no client, employer or result, so no claims and no attribution line.
  'TT-INS-013': {
    slug: 'who-actually-buys-healthcare-training', type: 'perspective', industry: 'Healthcare', outcomes: ['Better Decisions'],
    expertise: svc('Clarity & Discovery'), related: ['TT-INS-006', 'TT-INS-008', 'TT-INS-010'], cover: 'TT-AS-038',
    coverAlt: 'Illustrative diagram of six roles in a healthcare training buying committee',
    // D-68: the pack's film, after "How to build personas", as the doc asks.
    video: { slug: 'who-actually-buys', after: 'TT-INS-013-B07' },
  },
  // D-69: Case Study Pack, Centralized Clinical Procurement (Drive 1i6clXmRsviRFSbZxueIfAF1SDs3dXfjG), approved by Mack.
  // Its film (TT-V-PRC) goes after "What We Did" once it is on YouTube: `video: { slug: …, after: 'TT-INS-014-B06' }`.
  'TT-INS-014': {
    slug: 'centralized-clinical-procurement-90-locations', type: 'case-study', industry: 'Healthcare operations', outcomes: ['Efficient Operations', 'Improved Performance'],
    expertise: svc('Execution & Delivery'), related: ['TT-INS-011', 'TT-INS-003', 'TT-INS-012'], cover: 'TT-AS-039',
    metaTitle: 'Control, Consolidate, Then Save: Centralizing Clinical Procurement | Tech Transpire',
    description: 'How one platform, a contract-price check before every order and a pilot-first rollout brought purchasing for 80 clinics and 10 surgery centers under control.',
    coverAlt: 'Illustrative diagram: many locations ordering separately, then one platform with a price check before every order',
  },
  // D-70: Four Walls P&L Case Study Pack (Drive 1PqeWxg-ztaIzDCiMuj5GBvnRWFOdo36t), approved by Mack.
  // Its film (TT-V-4W) goes after "What We Did" once it is on YouTube: `video: { slug: …, after: 'TT-INS-015-B06' }`.
  'TT-INS-015': {
    slug: 'four-walls-one-pl', type: 'case-study', industry: 'Healthcare finance', outcomes: ['Better Decisions', 'Improved Performance'],
    expertise: svc('Clarity & Discovery'), related: ['TT-INS-014', 'TT-INS-011', 'TT-INS-003'], cover: 'TT-AS-040',
    metaTitle: 'Four Walls, One P&L: Making Every Clinic Accountable | Tech Transpire',
    description: 'An eye-care group could see its regions losing money but not which clinic. Here\'s how a written "four walls" definition, rent matched to space and a Facility dimension gave every location its own P&L.',
    coverAlt: 'Illustrative diagram: one building split into clinic, optical and surgery-center spaces, each with its own P&L',
  },
};

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows;
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

const docToInsight = new Map(
  (raw as { source_id: string; source_document: string }[])
    .filter((b) => b.source_id.startsWith('TT-INS'))
    .map((b) => [b.source_document.replace('Google Doc ', ''), b.source_id]),
);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type Insight = Meta & {
  id: string;
  cardTitle: string;
  h1: string;
  standfirst: string;
  excerpt: string;
  author: string;
  category: string;
  readTime: string;
  dateIso: string;
  dateLabel: string;
  hasAttribution: boolean;
};

export const insights: Insight[] = parseCsv(sheetCsv)
  .filter((r) => r.published === 'TRUE')
  .map((r) => {
    const id = docToInsight.get(r.doc_id);
    if (!id || !META[id]) throw new Error(`Insights Sheet row without an archived article: ${r.Title}`);
    const [m, d, y] = r.Date.split('/').map(Number);
    const [h1, standfirst] = lines(block(`${id}-B01`));
    return {
      id,
      ...META[id],
      cardTitle: correctSheetField(id, 'Title', r.Title),
      h1,
      standfirst,
      excerpt: correctSheetField(id, 'Excerpt', r.Excerpt),
      author: r.Author,
      category: r.Category,
      readTime: r['Read Time'],
      dateIso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      dateLabel: `${MONTHS[m - 1]} ${d}, ${y}`,
      hasAttribution: blocksOf(id).some((b) => b.text.some((t) => /prior to founding Tech Transpire|before he founded Tech Transpire/.test(t))),
    };
  })
  .sort((a, b) => b.dateIso.localeCompare(a.dateIso) || a.id.localeCompare(b.id));

/** Insights published in this build: all in review; only fully verified ones in public. */
export const visibleInsights = insights.filter((i) => isVisibleInsight(i.id));
export const visibleById = (ids: string[]) => ids.filter(isVisibleInsight).map(insightById);

export const insightById = (id: string) => {
  const i = insights.find((x) => x.id === id);
  if (!i) throw new Error(`Unknown insight ${id}`);
  return i;
};
export const insightHref = (i: Insight) => `/insights/${i.slug}`;
