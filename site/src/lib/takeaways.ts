// "The 30-second read" beside each article (D-62). Every takeaway is a sentence lifted word for word
// from the article itself, in article order: nothing here is new wording. takeawaysFor() fails the
// build if a line is not found in the article's (corrected) blocks, so an edit to the source or a
// correction cannot leave a stale or reworded takeaway behind. A source that writes its own 30-second
// read (a TLDR block in the archive) supplies the list itself.
import { blocksOf, lines } from './content';
import { omittedBlocks } from './claims';
import { isReview } from './site';

const TAKEAWAYS: Record<string, string[]> = {
  'TT-INS-001': [
    'Narrowing to a single process or business area is what makes results measurable.',
    'The most impactful improvements usually originate with the frontline employees who touch the process daily, and they will only surface if the room is genuinely open.',
    'The goal is never to solve one isolated problem. It is to make improvement a normal condition of how the organization operates.',
    'Kaizen events do not fail on methodology. They fail on preparation and follow-through.',
  ],
  'TT-INS-002': [
    'Before committing the wider team, we migrated two client systems completely.',
    'Sixty-five client migrations were actioned in a single day against a prior rate of thirty per quarter.',
    'The organization was returned to CMS compliance.',
    'The constraint was never capacity. It was that the work never reached the right calendars at the same time.',
    'Concentrating the same people, on the same work, for one designed day changed throughput by more than an order of magnitude without adding anyone to the payroll.',
  ],
  'TT-INS-003': [
    'The event would execute a proven process rather than develop one.',
    'Processing engines for 47 hospital system clients, comprising 389 individual hospitals, were migrated within the 19-hour event.',
    'A seven-year-old initiative was closed two years ahead of its projected completion.',
    'Retiring the legacy platform produced $311,000 in annual savings and improved quality by 50%.',
    'The event lasted 19 hours. The reason it succeeded was everything built before those 19 hours began.',
  ],
  'TT-INS-004': [
    'Any team could pull any story, which meant work moved to whoever was free rather than waiting for whoever owned it.',
    'Nine teams and more than 10,000 work items were moved across one weekend.',
    'All 166 people returned to an uninterrupted workflow on Monday, with no development downtime and no loss of history.',
    'The equivalent of twelve additional full-time employees, recovered without a single new hire, on a product where time to market was the binding constraint.',
    'Delivery cadence should match the release model, not the org chart.',
  ],
  'TT-INS-005': [
    'A narrow boundary is what makes findings specific enough to act on.',
    'Three distinct roles meant nobody was grading their own work.',
    'Median customer implementation time fell from 209 days to 78, a reduction of 63%.',
    'The process was not slow. It was waiting.',
    'When ninety-nine percent of a process is queue time, working faster changes nothing measurable, and neither does adding people.',
  ],
  'TT-INS-006': [
    'The problem is that you are executing something that was never correctly defined.',
    'Teams cannot execute well when the plan itself is wrong.',
    'Pressure without clarity produces motion, not progress.',
    'The cost of executing the wrong plan is always greater than the cost of slowing down to define the right one.',
    'Only once the problem is correctly understood do we design an execution path.',
  ],
  'TT-INS-007': [
    'Real speed comes from clarity, preparation, and structured execution.',
    '389 hospitals across 47 hospital system clients migrated.',
    'Rapid execution is a design problem, not a willpower problem.',
    'The pilot runs meant the team was not figuring out the approach during the event.',
    'A seven-year project. Closed in 19 hours.',
  ],
  'TT-INS-008': [
    'In our experience, the most costly problems in any operational system do not live inside the steps.',
    'Steps have defined processes. Handoffs rarely do.',
    'Problems without owners do not get fixed.',
    "Most problems don't exist in steps - they exist between them.",
    'When processes are underperforming and the obvious causes have already been addressed, look at the handoffs.',
  ],
  'TT-INS-009': [
    'Each location negotiating independently means the organization never benefits from its full purchasing scale.',
    'Product recalls become nearly impossible when purchasing records are fragmented across systems.',
    'Centralization done right is not bureaucracy. It is leverage.',
    'The financial case is almost always unambiguous once the data is visible across the full network.',
  ],
  'TT-INS-010': [
    'It is the predictable result of a transformation program that delivered capability but did not build sustainability.',
    'When the reporting stops after the engagement ends, there is no signal that performance is drifting back toward the baseline.',
    'KPIs are agreed before the engagement starts - not defined at the end.',
    'We do not execute for the client - we execute with them.',
    'We build transformations that last beyond the engagement.',
  ],
  'TT-INS-011': [
    "One wrong variable could stop online sales across a state, and a missed rule could bring a regulator's fine.",
    'The impact of a change became something to look up, not guess.',
    'Once the cross-functional committee was in place, rules delivery increased by 50%.',
    'Neither organization needed a new rules engine.',
    'The technology was the smallest part.',
  ],
  'TT-INS-012': [
    'That is why the first move in fixing onboarding is not a new tool, template or team.',
    'The problems only became visible once all eight lanes were on one wall.',
    'A checklist tells you what has to happen. A map tells you who hands what to whom, and where the work sits still.',
    'A map of the future is a proposal; a map of today is evidence.',
    'The drawing matters less than the conversations it forces.',
  ],
  'TT-INS-013': [
    'Each of them can stop it, and few of them want the same thing.',
    'Directors decide; frontline staff use.',
    'For the buyer, it may be the product.',
    'The quietest roles often hold the veto.',
    'Above all, they replace one imagined customer with the real committee, so every conversation is aimed at someone who can move the decision.',
  ],
};

/** The article's takeaways, checked word for word against the text this build publishes. */
export function takeawaysFor(insightId: string): string[] {
  const omitted = omittedBlocks(insightId);
  // Where the source writes its own 30-second read (a TLDR block, D-69), that is the list, word for word.
  const own = blocksOf(insightId).find((b) => b.block_type === 'tldr' && (isReview || !omitted.has(b.block_id)));
  if (own) {
    if (TAKEAWAYS[insightId]) throw new Error(`${insightId}: has a source 30-second read; remove its TAKEAWAYS entry`);
    return lines(own);
  }
  const list = TAKEAWAYS[insightId] ?? [];
  const text = blocksOf(insightId)
    .filter((b) => isReview || !omitted.has(b.block_id))
    .flatMap((b) => b.text)
    .join('\n');
  for (const t of list) {
    if (!text.includes(t)) throw new Error(`${insightId}: takeaway is not verbatim article text: "${t}"`);
  }
  return list;
}
