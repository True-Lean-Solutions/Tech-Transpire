# Privacy Policy: analytics changes (D-60)

**Status:** approved by Hemang Dwivedi and applied 2026-12-09 (P-01 date: December 9, 2026). Kept as the record of the change.

Changes to [privacy-policy.md](../privacy-policy.md) needed before Google Tag Manager goes live. When approved: apply every row below, set `approvals.analytics = true` in `site/src/lib/site.ts`, and record the approval in D-60. Code and wording ship in the same deploy.

The draft assumes the container loads **Google Analytics 4 only**, with Google signals and ads personalization off. If the container loads anything else (Google Ads, LinkedIn Insight Tag, Meta Pixel, Hotjar, etc.), each needs its own provider row and cookie line, and the "cross-context behavioral advertising" sentence in section 2 must be re-checked.

Settings the wording depends on (set in Google Analytics before approval):
- Data retention: Admin → Data collection and modification → Data retention → **14 months**.
- Google signals: **off**. Ads personalization: **off** for all regions.

## Changes

| # | Where | Before (exact) | After (exact) |
|---|---|---|---|
| P-01 | Top | `**Last updated:** November 2, 2026` | `**Last updated:** {date of deploy}` |
| P-02 | §1, "Information collected automatically" | `We do not use analytics, advertising or tracking cookies.` | `**Analytics.** We use Google Tag Manager to load Google Analytics, a service of Google LLC. When you visit the Site, Google Analytics uses cookies to collect information about your visit, such as the pages you view, how long you stay, how you reached the Site, your device and browser type, and your approximate location (city level, derived from your IP address). Google Analytics does not give us your IP address, and we do not use it to identify you. We do not use advertising cookies.` |
| P-03 | §2, table, new row after "Understanding how people find us" | (none) | `\| Measuring how the Site is used, so we can improve it \| Analytics information (section 1) \|` |
| P-04 | §4, table, Google row | `\| Google LLC (Google Apps Script and Google Sheets) \| Receives contact form submissions and stores them \|` | `\| Google LLC (Google Apps Script and Google Sheets) \| Receives contact form submissions and stores them \|`<br>`\| Google LLC (Google Tag Manager and Google Analytics) \| Measures how the Site is used \|` |
| P-05 | §5, Cookies | `The Site does not set cookies. Services we link to, such as Microsoft Bookings and LinkedIn, may set their own cookies when you visit them, under their own policies.` | `The Site uses Google Analytics cookies (named "_ga" and "_ga_" followed by an ID) to tell visits apart and to measure how the Site is used. They last up to two years. You can block or delete cookies in your browser settings, or stop Google Analytics from collecting your visits with Google's opt-out browser add-on at tools.google.com/dlpage/gaoptout. The Site works without these cookies. Services we link to, such as Microsoft Bookings and LinkedIn, may set their own cookies when you visit them, under their own policies.` |
| P-06 | §7, table, new row before "Hosting records" | (none) | `\| Analytics information \| Kept in Google Analytics for 14 months, then deleted automatically \|` |
| P-07 | §11, Links to other sites | `The Site links to other services, such as LinkedIn and Microsoft Bookings. Their own privacy policies govern how they handle your information.` | `The Site links to other services, such as LinkedIn and Microsoft Bookings. Their own privacy policies govern how they handle your information. Google's use of Google Analytics information is described at policies.google.com/technologies/partner-sites.` |

## Not covered here

- The field-guide card and Home playbook section (D-56, D-59) collect a name and work email; D-56 lists a Privacy Policy clause for that collection as a switch-on prerequisite, and §1 has none yet. Separate draft.
- Visitors in the EEA or UK: GA cookies need prior consent there (ePrivacy rules). The Site is US-focused; if EEA/UK traffic matters, add a consent banner with Google Consent Mode before go-live rather than relying on this text.
