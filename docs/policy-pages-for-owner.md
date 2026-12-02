# Policy pages for Erin to write

The redesign plan calls for three pages: a corrections log, an editorial policy and a funding statement. Each sits one click from the footer and from the identity strip. They state facts only you know, so I have not drafted their text. This note lists what each page needs, what already exists that you can reuse, and what I will wire up once you send the words.

## 1. Corrections log (`/corrections`)

**Purpose.** Readers can see what the site got wrong, when, and what changed. The IFCN principles ask for an open corrections policy ([IFCN](https://ifcncodeofprinciples.poynter.org/the-commitments)). GOV.UK change notes say to name the change; "Guidance updated." is too vague ([GOV.UK change notes](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/change-notes/)).

**You decide:**
- What counts as a correction (a wrong fact, date, fee or rule) and what counts as an update (new information, rewording). A typo fix needs no entry.
- How far back the log starts.
- Whether each entry names the page, the wrong statement, the right one and the date.

**Seeds from the site's history.** These commits on `main` describe corrections. Each needs your wording for readers, and you should confirm it was a correction rather than a clarification:

| Date | Commit |
|---|---|
| Dec. 2, 2026 | Correct RFE-denial history and update Ombudsman lawsuit status |
| Nov. 29, 2026 | Correct the public-benefits memo wording against PM-602-0201 |
| Nov. 16, 2026 | Correct health cover wording |
| Oct. 22, 2026 | Correct the 221(g) sheet's advice for a 212(a)(4) refusal |
| Oct. 20, 2026 | Correct what Chris (Jk27) said about account totals |
| Sept. 29, 2026 | Correct Al Karim entry from the D. Colo. docket and order |
| Sept. 27, 2026 | Correct factual errors and misleading framing across the guide |
| Sept. 27, 2026 | Fix spouse citizenship wording in the calculator |
| Sept. 3, 2026 | Correct data page: IL drops have stopped, not continuing |
| Sept. 3, 2026 | Correct DQ notice framing: the interview is not scheduled at DQ |
| July 18, 2026 | Correct March 2026 IL drop date to March 31 |
| June 13, 2026 | Fix misleading wait-time trends: drop future-dated rows, require a sample size |

Eight pages already carry a page-history note (the "What changed" link in their date line). Corrections in those notes belong in the log too.

## 2. Editorial policy (`/editorial-policy`)

**Purpose.** It says how pages get researched, reviewed and corrected. Google's helpful-content guidance asks sites to show "who, how and why" ([Google Search Central](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)).

**Already written on the About page, ready to move or link:** "How I keep this accurate" (official sources linked, news read and approved by hand, email to report errors), "I am not a lawyer", and "How the data works".

**You decide:**
- What "Last reviewed" means. My working definition on the pages: the page was checked against its sources on that date. "Last updated" means the content changed. Confirm or change it.
- How often you review each section, if you have a cadence.
- How you treat community reports: the minimum before something goes on a page, and how you label a single account.
- Whether AI tools help write or check pages, and who reviews what they produce. Readers may ask this.
- Who else, if anyone, reviews pages before they go live.

## 3. Funding statement (`/about/funding`): drafted Dec. 2, 2026

Drafted from Erin's answers below and linked from the footer, the About page and the sitemap. Erin to check the wording, in particular "Giving buys no say in what the site says".

**Purpose.** It says who pays for the site and what that money can and cannot influence. Full Fact states that funders have no say over its conclusions ([Full Fact](https://fullfact.org/about/international-networks/)).

**Confirmed by Erin on Dec. 2, 2026:**
- Ko-fi contributions pay to maintain the site and give Erin a little motivation to keep doing it.
- The site has no ads, no affiliate links and no paid lawyer referrals.

- The site takes no sponsored content and no paid referrals to any service.
- Givers get Erin's appreciation and "a little happy thought" when the money pays for something on the site or a cup of coffee. Nothing else.
- Any costs or in-kind help you want to name (for example, tools donated or volunteer time).

## What I will do once you send the text

- Build the three pages on the article template, with the date line under the heading.
- Add a "Policies" column to the footer in `public/js/nav.js` with the three links, keeping Contact, Glossary and the help links in the same order on every page (WCAG 2.2 SC 3.2.6 Consistent Help).
- Add the editorial policy and corrections links to the identity strip.
- Link the corrections log from each page's "What changed" note.
- Add the pages to the sitemap and add a test that the footer links resolve.
