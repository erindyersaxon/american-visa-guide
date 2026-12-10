# T20: copy pass

Audit of 10 December 2026, from `origin/main` after #388. T20 applies the copy rules in `docs/style-guide.md` (from H8, H10, H11 and H13 in `EDITORIAL_STANDARDS_REVIEW.md`) and the bold rule T19 handed on.

## The rules

- **Paragraphs:** 60 words at most. A sentence that lists three or more items becomes a list (H8).
- **No "below" or "above"** to point at content. Link to the anchor instead (H10). "Above 125% of the guidelines" is a comparison and stays.
- **Start with the answer.** No "This page covers…" openers (H11).
- **"Please" and "Note:"** once per page at most, for something critical and easy to miss (H13).
- **Bold:** one warning per section at most. Other bold first sentences lose their bold; the sentence stays.

## Totals

Measured on 110 pages from the page source, in `<main>`, with scripts and templates left out. Folded sections count.

| Check | Count |
|---|---|
| Paragraphs over 60 words | 319 (56 over 100) |
| "below" or "above" | 135, of which about 60 point at content; the rest compare figures |
| Self-referential openers | 18 |
| "Please" or "Note:" | 21 (7 of them in the NVC email quoted on `/guide/nvc/dq`, which stays word for word) |
| Bold first sentences | 135 on 57 pages |

92 pages fail at least one check. By section: guide 28 pages, tools 19, naturalization 13, data 12, public charge 9, `/life` 8, then `/privacy`, `/about` and `/news`.

## How each batch works

1. I edit one batch of pages. Wording changes only. Facts, figures, dates, sources and links stay as they are. A split paragraph keeps its sentences; a list keeps its items.
2. Any sentence where a shorter version could change the meaning stays as it is, and I list it for you.
3. Each page gets a history line ("Wording: split long paragraphs…").
4. Before each PR, a script compares the old and new text of each page and lists every sentence that changed, so you can review the diff as text.
5. A test then holds each finished page to the rules, the way `NO_REVIEW_DATE_YET` did in T14: a list of pages not yet done that only shrinks.

## Proposed batches

| Batch | Pages | Why first |
|---|---|---|
| 1 | `/guide/delayed-i130`, `/guide/delayed-i130/mandamus`, `/guide/after-interview/221g`, `/guide/after-interview/administrative-processing`, `/guide/interview/reinterview` | The highest scores. Readers reach them under stress, mid-delay. 53 long paragraphs. |
| 2 | `/guide/i130/while-you-wait`, `/guide/i130/rfe`, `/guide/i130/petitioner-interview`, `/guide/i130`, `/guide/i130/evidence`, the other Stage 1 pages | Stage 1. |
| 3 | `/guide/waiting`, `/guide/nvc` and its 3 child pages, `/guide/medical`, `/guide/interview` and its other child pages | Stages 2 to 6. |
| 4 | `/guide/after-interview`, `/guide/before-you-leave`, `/guide/us-entry`, `/guide/domicile`, `/guide/crba`, `/guide` | The rest of the guide. |
| 5 | Public charge, 9 pages | `/public-charge/sources` scores highest in the section. |
| 6 | `/life`, 8 pages | |
| 7 | Tools, 19 pages | `/tools/relationship-evidence` first. |
| 8 | Naturalization, 13 pages | |
| 9 | Data (12), `/privacy`, `/about`, `/news` | |

## Decisions for Erin

1. Work in these nine batches, one PR each, in this order. Recommendation: yes.
2. Bold first sentences: keep at most one bold warning per section, and take the bold off the rest. Recommendation: yes.
3. Long paragraphs in quoted text (the NVC email, member accounts in quotation marks) stay word for word. Recommendation: yes.

## Per-page counts

"Directional" counts uses of "below" or "above" that look like pointers ("see below", "the table above"). I check each one by hand when editing.

| Page | Words | Paragraphs over 60 (over 100) | below/above, directional of all | Self-referential openers | Please / Note: | Bold first sentences |
|---|---|---|---|---|---|---|
| `/guide/delayed-i130` | 6,967 | 14 (3) | 2 of 7 | 1 | 0 | 0 |
| `/guide/i130/while-you-wait` | 2,453 | 12 (2) | 2 of 3 | 1 | 0 | 5 |
| `/tools/relationship-evidence` | 4,344 | 13 (2) | 2 of 3 | 0 | 0 | 6 |
| `/guide/after-interview/221g` | 2,478 | 9 (2) | 2 of 4 | 1 | 0 | 6 |
| `/public-charge/sources` | 1,957 | 5 (3) | 2 of 5 | 2 | 0 | 9 |
| `/guide/interview/reinterview` | 3,523 | 11 (3) | 0 of 2 | 1 | 1 | 1 |
| `/life/first-30-days` | 3,549 | 11 (1) | 1 of 1 | 0 | 0 | 6 |
| `/guide/after-interview/administrative-processing` | 3,011 | 10 (3) | 1 of 3 | 1 | 0 | 0 |
| `/privacy` | 1,744 | 9 (3) | 1 of 2 | 0 | 2 | 1 |
| `/guide/waiting` | 2,800 | 8 (2) | 1 of 1 | 0 | 0 | 7 |
| `/guide/i130/rfe` | 4,040 | 9 (0) | 1 of 1 | 1 | 1 | 3 |
| `/life/visiting-the-uk` | 2,917 | 7 (1) | 2 of 2 | 0 | 0 | 7 |
| `/guide/delayed-i130/mandamus` | 2,305 | 9 (2) | 0 of 1 | 1 | 0 | 0 |
| `/guide/us-entry` | 2,335 | 11 (1) | 0 of 1 | 0 | 0 | 1 |
| `/guide/nvc/dq` | 1,125 | 4 (0) | 0 of 3 | 0 | 7 | 2 |
| `/public-charge` | 2,802 | 7 (2) | 0 of 2 | 1 | 0 | 1 |
| `/tools/worksheet-i864` | 1,675 | 8 (2) | 0 of 1 | 0 | 0 | 2 |
| `/public-charge/refused` | 1,542 | 6 (2) | 0 of 0 | 1 | 0 | 2 |
| `/naturalization/good-moral-character` | 2,197 | 5 (1) | 1 of 1 | 2 | 0 | 0 |
| `/guide/i130/petitioner-interview` | 1,009 | 4 (1) | 1 of 1 | 0 | 0 | 7 |
| `/naturalization/paths` | 1,633 | 7 (1) | 1 of 1 | 0 | 0 | 1 |
| `/guide/after-interview` | 2,437 | 3 (0) | 5 of 5 | 0 | 0 | 2 |
| `/guide/nvc/financial` | 2,934 | 7 (0) | 2 of 5 | 0 | 0 | 0 |
| `/data/wait-times` | 1,080 | 6 (1) | 0 of 3 | 0 | 1 | 1 |
| `/guide/nvc/documents` | 1,121 | 5 (1) | 0 of 1 | 0 | 1 | 1 |
| `/life/tax` | 1,254 | 5 (0) | 0 of 0 | 1 | 0 | 2 |
| `/guide/interview/on-the-day` | 1,268 | 5 (1) | 0 of 1 | 0 | 0 | 2 |
| `/public-charge/template` | 3,248 | 1 (0) | 6 of 10 | 0 | 0 | 0 |
| `/tools/checklist-nvc` | 1,006 | 4 (2) | 0 of 0 | 0 | 0 | 2 |
| `/tools/i864-household` | 2,442 | 1 (0) | 4 of 9 | 0 | 2 | 0 |
| `/guide/medical` | 3,176 | 4 (2) | 0 of 0 | 0 | 0 | 1 |
| `/life/first-year` | 1,979 | 5 (1) | 0 of 0 | 0 | 0 | 1 |
| `/naturalization/eligibility` | 1,285 | 3 (2) | 1 of 1 | 0 | 0 | 1 |
| `/public-charge/children-and-parents` | 2,150 | 5 (0) | 0 of 1 | 0 | 0 | 2 |
| `/tools/checklist-i130` | 2,731 | 3 (0) | 0 of 0 | 0 | 1 | 4 |
| `/data/tracker-vs-uscis` | 1,466 | 4 (0) | 1 of 2 | 0 | 0 | 1 |
| `/guide/before-you-leave` | 2,075 | 1 (0) | 0 of 0 | 1 | 0 | 6 |
| `/guide/domicile` | 1,230 | 2 (0) | 3 of 3 | 0 | 0 | 1 |
| `/public-charge/questions` | 1,600 | 3 (0) | 1 of 2 | 0 | 0 | 3 |
| `/data/dashboard` | 1,568 | 3 (1) | 0 of 1 | 0 | 0 | 2 |
| `/data/escalations` | 2,291 | 5 (0) | 0 of 2 | 0 | 0 | 0 |
| `/data/interview-letters` | 693 | 3 (1) | 0 of 0 | 0 | 0 | 2 |
| `/guide/i130` | 1,467 | 4 (0) | 1 of 4 | 0 | 0 | 0 |
| `/guide/nvc` | 1,521 | 4 (1) | 0 of 0 | 0 | 0 | 0 |
| `/guide/interview-letter` | 1,425 | 1 (1) | 1 of 2 | 0 | 0 | 3 |
| `/data/how-long` | 1,182 | 3 (1) | 0 of 2 | 0 | 0 | 0 |
| `/guide/i130/filing` | 1,494 | 0 (0) | 3 of 4 | 0 | 1 | 0 |
| `/naturalization/after-citizenship` | 1,729 | 3 (1) | 0 of 0 | 0 | 0 | 0 |
| `/naturalization/oath` | 1,923 | 3 (0) | 0 of 0 | 0 | 0 | 2 |
| `/public-charge/sponsors` | 1,250 | 2 (1) | 1 of 1 | 0 | 0 | 0 |
| `/tools/case-data-reader` | 892 | 2 (0) | 1 of 1 | 0 | 0 | 2 |
| `/guide/i130/evidence` | 967 | 3 (0) | 0 of 0 | 0 | 0 | 1 |
| `/tools/checklist-medical` | 1,279 | 1 (0) | 0 of 0 | 0 | 0 | 5 |
| `/tools/relationship-evidence/permanent-resident-spouse-example` | 1,216 | 2 (0) | 0 of 0 | 1 | 0 | 0 |
| `/data/i130-us` | 1,762 | 1 (0) | 1 of 2 | 0 | 0 | 2 |
| `/data/uk-born` | 1,160 | 0 (0) | 1 of 1 | 1 | 0 | 1 |
| `/guide/i130/mistakes-and-denials` | 795 | 2 (0) | 0 of 0 | 0 | 0 | 2 |
| `/naturalization/english-test` | 668 | 2 (0) | 1 of 1 | 0 | 0 | 0 |
| `/public-charge/evidence` | 1,956 | 2 (1) | 0 of 0 | 0 | 0 | 0 |
| `/about/editorial-policy` | 491 | 1 (0) | 0 of 0 | 1 | 0 | 0 |
| `/life/keeping-your-green-card` | 1,370 | 1 (0) | 1 of 1 | 0 | 0 | 1 |
| `/naturalization/file-n400` | 2,232 | 2 (0) | 0 of 2 | 0 | 0 | 1 |
| `/naturalization/interview` | 1,811 | 2 (0) | 0 of 0 | 0 | 0 | 1 |
| `/life/citizenship` | 1,312 | 2 (0) | 0 of 0 | 0 | 0 | 0 |
| `/life` | 532 | 1 (1) | 0 of 0 | 0 | 0 | 0 |
| `/naturalization/checklist` | 467 | 2 (0) | 0 of 0 | 0 | 0 | 0 |
| `/naturalization/test` | 1,280 | 2 (0) | 0 of 0 | 0 | 0 | 0 |
| `/tools/checklist-binder` | 743 | 1 (0) | 0 of 0 | 0 | 0 | 2 |
| `/tools/checklist-interview` | 1,086 | 0 (0) | 1 of 1 | 0 | 1 | 0 |
| `/tools/interview-emails` | 649 | 0 (0) | 1 of 1 | 0 | 1 | 0 |
| `/data/family-visas` | 1,153 | 1 (0) | 0 of 0 | 0 | 0 | 1 |
| `/data/methodology` | 1,391 | 1 (0) | 0 of 3 | 0 | 0 | 1 |
| `/data` | 539 | 1 (0) | 0 of 0 | 0 | 0 | 1 |
| `/guide/interview/questions` | 524 | 1 (0) | 0 of 0 | 0 | 0 | 1 |
| `/naturalization/delays-and-denials` | 544 | 1 (0) | 0 of 0 | 0 | 0 | 1 |
| `/naturalization/when-can-i-apply` | 656 | 0 (0) | 1 of 1 | 0 | 0 | 1 |
| `/news` | 186 | 0 (0) | 0 of 0 | 0 | 1 | 1 |
| `/public-charge/statement` | 1,623 | 0 (0) | 1 of 3 | 0 | 0 | 1 |
| `/guide/interview/experiences` | 3,516 | 0 (0) | 0 of 1 | 0 | 1 | 0 |
| `/guide/interview/prepare` | 1,801 | 1 (0) | 0 of 0 | 0 | 0 | 0 |
| `/guide` | 857 | 0 (0) | 1 of 1 | 0 | 0 | 0 |
| `/naturalization` | 1,199 | 1 (0) | 0 of 0 | 0 | 0 | 0 |
| `/tools/green-sheet` | 324 | 0 (0) | 1 of 2 | 0 | 0 | 0 |
| `/tools/relationship-evidence/adopted-child-example` | 1,541 | 1 (0) | 0 of 0 | 0 | 0 | 0 |
| `/tools/relationship-evidence/married-son-daughter-example` | 1,003 | 1 (0) | 0 of 0 | 0 | 0 | 0 |
| `/tools/relationship-evidence/parent-child-example` | 1,405 | 1 (0) | 0 of 0 | 0 | 0 | 0 |
| `/tools/relationship-evidence/sibling-example` | 1,204 | 1 (0) | 0 of 0 | 0 | 0 | 0 |
| `/tools/relationship-evidence/stepchild-example` | 1,058 | 1 (0) | 0 of 0 | 0 | 0 | 0 |
| `/tools/relationship-evidence/unmarried-son-daughter-example` | 959 | 1 (0) | 0 of 0 | 0 | 0 | 0 |
| `/data/interviews` | 362 | 0 (0) | 0 of 0 | 0 | 0 | 1 |
| `/life/community` | 482 | 0 (0) | 0 of 1 | 0 | 0 | 1 |
| `/tools/interview-day-sheet` | 449 | 0 (0) | 0 of 1 | 0 | 0 | 1 |

## Applied

### Batch 1: delay pages (10 December 2026)

Pages: `/guide/delayed-i130`, `/guide/delayed-i130/mandamus`, `/guide/after-interview/221g`, `/guide/after-interview/administrative-processing`, `/guide/interview/reinterview`.

- Split every paragraph over 60 words at sentence breaks. History lines are left out of the rule.
- Turned the six TRAC factors on `/guide/delayed-i130` into a numbered list.
- Replaced "below" and "above" with links to the section (`#steps`, `#trac`, `#which`, `#outcomes`, `#sheet`, `#history`) or with "this table". "The above I-130 petition" in the demand letter template stays: it is template text.
- Replaced three "This page covers/explains/describes" openers and one "This page lists" sentence with links or a direct statement.
- 221(g), "What happens next": dropped four bold lead-in labels ("Your passport.", "A mailing confirmation." and two others); each paragraph already names its subject. Unbolded "Know what each box asks for." Kept "Have all of it before the interview." (the one warning in its section) and, on `/guide/delayed-i130`, "The petitioner should make the inquiry." and "Pregnancy is not a qualifying reason." (one per section).
- Reinterview: dropped the bold label "Who goes first, and what can slow it.", removed one "please", fixed a stray comma after "31 August 2026".
- Fixed a capital after a semicolon ("; Courts disagree").
- Each page has a history line and "Last updated 10 December 2026". `/guide/delayed-i130` had no history line; it now has one with the "What changed" link.
- Test (h) in `test/style-rules.test.js` holds finished pages to the rules. `COPY_PASS_YET` lists the 81 pages still to do and only shrinks.

Held back for you: "Delay complaints still routinely include it as background" keeps "routinely", because the word carries the frequency claim.

### Batch 2: Stage 1 (10 December 2026)

Pages: `/guide/i130`, `/guide/i130/evidence`, `/guide/i130/filing`, `/guide/i130/while-you-wait`, `/guide/i130/rfe`, `/guide/i130/petitioner-interview`, `/guide/i130/mistakes-and-denials`.

- Split 34 paragraphs over 60 words. On `/guide/i130`, "You may travel with the beneficiary" became "You may travel together" to bring the lapsed-domicile note under 60 words.
- Replaced 11 uses of "below" or "above" with links, step numbers or names. On `/guide/i130/while-you-wait`, "use the other checks below" pointed at checks that sit higher on the page; the sentence now names them (the field office locator and Emma). The image alt text "circled below the submission date" on `/guide/i130/filing` describes the screenshot and stays.
- Replaced the "This page explains" opener on `/guide/i130/rfe` with links to the two sections, and "This section covers British citizens" on `/guide/i130/while-you-wait` with a plain sentence.
- Bold: on `/guide/i130/petitioner-interview`, six lead-in sentences lost their bold and "Do not miss it." keeps it. On `/guide/i130/while-you-wait`, four lost their bold and "Do not work while you visit, even informally." keeps it. On `/guide/i130/rfe`, "If you filed online," and "If you filed on paper," lost their bold.
- Kept: the "Please try again" USCIS error message on `/guide/i130/rfe` and the "PLEASE ATTACH" file label on `/guide/i130/filing`, which are quoted text.
- Each page has a history line and "Last updated 10 December 2026". Four pages had no history line; they now have one with the "What changed" link.

### Batch 3: Stages 2 to 6 (10 December 2026)

Pages: `/guide/waiting`, `/guide/nvc`, `/guide/nvc/documents`, `/guide/nvc/dq`, `/guide/nvc/financial`, `/guide/medical`, `/guide/interview-letter`, `/guide/interview/on-the-day`, `/guide/interview/prepare`, `/guide/interview/questions`. `/guide/interview` and `/guide/interview/experiences` already met the rules.

- Split 39 paragraphs over 60 words.
- Turned two runs of items into lists: the six public charge links on `/guide/waiting` and the common vaccines on `/guide/medical`.
- Replaced seven uses of "below" or "above" with links or plain words. "Above all" (meaning "most of all") and "well above Item 7" (a comparison) stay.
- Bold: on `/guide/waiting`, removed the labels "Before you arrive." and "After you arrive."; each paragraph already says when it applies.
- Rule change in test (h): a bold label that ends in a question mark counts as a label, like one that ends in a colon. The "Common questions" box on `/guide/waiting` keeps its bold questions. Quoted emails in `.email-mock` boxes are left out, so the NVC email on `/guide/nvc/dq` stays word for word with its "Please" and "NOTE" lines.
- Each page has a history line and "Last updated 10 December 2026". `/guide/nvc/documents`, `/guide/nvc/dq` and `/guide/interview/prepare` had none; they now have one with the "What changed" link.

Held back for you: on `/guide/waiting`, the red warning under "How IL drops work" still says "No batch has been reported since 14 July 2026", while the card it links to reports letters on 7 December. That is a factual update, outside a wording pass.

### Batch 4: the rest of the guide (10 December 2026)

Pages: `/guide/us-entry`, `/guide/before-you-leave`, `/guide/domicile`. `/guide`, `/guide/after-interview` and its pages, and `/guide/crba` already met the rules.

- Split 13 paragraphs over 60 words.
- Replaced "This page lists them with the costliest first" on `/guide/before-you-leave` with "The costliest come first."
- On `/guide/domicile`, replaced three "below" or "above" pointers with links. The "Check this before you assume you have a problem" box gains the id `qualifying-employment` so the table can link to it.
- Bold: on `/guide/before-you-leave`, the shipping box keeps "Make the inventory specific." and the "Used household goods" sentence loses its bold; "Dogs" and "Cats" lose theirs.
- Rule change in test (h): a callout box counts as its own section. Each warning box on `/guide/before-you-leave` (ISAs, student loans) keeps its one bold sentence.
- Each page has a history line and "Last updated 10 December 2026".

### Batch 5: public charge (10 December 2026)

Pages: `/public-charge` and its eight pages: children and parents, evidence pack, questions, refused, sources, sponsors, statement builder, template.

- Split 26 paragraphs over 60 words. The "Sources:" paragraph on children and parents and the documents paragraph on the sources page became bulleted lists.
- Replaced nine "below" or "above" pointers with links or names. On the sources page, "(reproduced above)" pointed at other pages; the links now say "on the questions page" and "on the refusal page".
- Replaced six "this page" openers and self-references, for example "This page covers immigrant visa interviews" became "These rules cover immigrant visa interviews".
- Bold: on the sources page, noun-phrase labels ("From other posts", "From London", "Not published", "The 22-state lawsuit", "Community experience") now end in a colon, and three full sentences lost their bold. "18 September 2026, is a USCIS date" lost its stray comma. On the refused page, "Theories you will hear" and "What you can do" became colon labels. On children and parents, "Use the builder." and "Change the evidence pack." lost their bold. The two labels test (g) allows on the sources page stay.
- Rule change in test (h): folds with the ids `page-history`, `overview-history` and `template-*` are left out, like history lines.
- The child pages keep their history on the overview, as before; the overview has one new entry for the batch.
- Held back: the template text inside the `template-*` folds stays as written, because applicants copy it.

### Batch 6: Life in the USA (10 December 2026)

Pages: `/life/citizenship`, `/life/first-30-days`, `/life/first-year`, `/life/keeping-your-green-card`, `/life/tax`, `/life/visiting-the-uk`. `/life` and `/life/community` already met the rules.

- Split 28 paragraphs over 60 words. The passport sources on `/life/visiting-the-uk` are now a list. Where a split paragraph sat in a box, both parts keep the box's spacing class.
- Replaced four "below" or "above" pointers with links. New ids: `life-abandonment` on the abandonment box (keeping your green card), and `uk-passport-summary` and `uk-passport-photo` on the passport boxes (visiting the UK).
- The tax disclaimer no longer opens with "This section explains".
- Bold: "Real ID" and "Standard ID" are now colon labels. In the emergency travel document boxes, "Applying online" and "After you apply" are colon labels, and "Children under 16" and "Use the 1 week fast track service" lost their bold. "You need a UK delivery address" keeps its bold as the box's warning.
- Each page has a history entry dated 10 December 2026.
- Held back: the 19 states that issue licenses without proof of lawful presence stay in one sentence, now a paragraph of its own. A 19-item bullet list would fill the box.

### Batch 7: tools (10 December 2026)

Pages: 18 tool pages with changes (case data reader, binder, I-130, interview, medical and NVC checklists, green sheet, history worksheet, I-864 household calculator, I-864 worksheet, relationship evidence template and its seven examples). `/tools/interview-emails` needed no change once the rule skipped its email templates.

Also `/guide` and `/guide/after-interview`. The Batch 4 notes said these two already met the rules. They did not: neither had changed since, and both were still on the test's pending list. That note was wrong.

- Split 39 paragraphs over 60 words. Four passages became bulleted lists: qualifying US employers (NVC checklist), the six kinds of marriage evidence USCIS lists (relationship evidence), and the joint sponsor documents and income evidence by scenario (I-864 worksheet).
- On the I-864 worksheet, a split note stays one grey box: each box is now a `div.ws-note` holding its paragraphs.
- On the relationship evidence template, split paragraphs keep their `data-kind` and `no-print` attributes, so they still show and hide with the relationship setting. A browser check confirmed it for all three settings.
- Replaced 19 "below" or "above" pointers with links or names, and reworded three calculator prompts ("Set options above to calculate"). New ids: `courier-id` (after the interview) and `self-employment` (household calculator).
- "This page covers" on the permanent resident spouse example now reads "This example covers".
- Bold: "DNA", "What officers rejected in 2026", "Who can write one" and "Get it notarized" are colon labels. On the medical checklist, "Cost range", "Total time" and "Results" stay bold and the figures do not. On the NVC checklist, the domicile question is a question label. The household calculator drops one bold "Note:" so the page has one.
- Rule change in test (h): email templates (`pre[data-template]`) are left out, like quoted emails.
- History: 15 pages gained an entry; five pages with no history line (`/guide`, case data reader, interview checklist, green sheet, history worksheet) gained one, with a "What changed" link in the date line. `/guide`'s "Last updated" moved to 10 December 2026. The id fixtures list the new ids.

### Batch 8: naturalization (10 December 2026)

Pages: `/naturalization` and 12 of its pages. `/naturalization/biometrics` already met the rules.

- Split 32 paragraphs over 60 words. On `/naturalization/paths`, the green card routes on the 5-year path are now a list.
- Replaced five "below" or "above" pointers with links or names: the vocabulary lists (English test), the "Find your path" table (paths), the penalty tests (good moral character), and two "on this page" rewordings (eligibility, filing date calculator).
- On `/naturalization/good-moral-character`, the opening box no longer says "This page covers" and the tax disclaimer no longer says "This page explains". A stray comma after "4 November 2026" is gone.
- History: six pages gained an entry. Seven pages with no history line (delays and denials, eligibility, good moral character, interview, oath, paths, test) gained one, with a "What changed" link and "Last updated 10 December 2026". Their "Last reviewed" dates stay as they were, since this pass did not re-check sources.

### Batch 9: data, privacy and editorial policy (10 December 2026)

Pages: `/about/editorial-policy`, `/privacy` and ten data pages (dashboard, escalations, family visas, how long, I-130s across the US, interview letters, methodology, tracker vs USCIS, UK-born, wait times).

- Split 34 paragraphs over 60 words. The official sources on `/about/editorial-policy` are now a bulleted list.
- The note on the 7 December interview letters appears on three pages (dashboard, interview letters, wait times). It splits at the same points on all three.
- On `/data/wait-times`, each stage summary sits in one grid cell. A split summary is now a `div.pipeline-row__summary` holding its paragraphs, with the id kept on the div; separate `p` elements would overlap in the same cell. The "Historical data, not a forecast" box is a `div.trend-note` holding two paragraphs. Checked in a browser.
- Replaced five "below" or "above" pointers with links or names: the USCIS chart (I-130s across the US), the other 12 states in the table (UK-born), the NVC row and the median waits (wait times), and Contact us (privacy). On tracker vs USCIS, "above and below the teal line" describes the chart and now reads "on either side of".
- `/about/editorial-policy` no longer opens with "This page explains"; `/data/uk-born` says "the route The Guide covers".
- `/privacy` drops "Please" from the request about the notes field, so the page keeps one.
- Each page has a history entry dated 10 December 2026. `/about/editorial-policy` gains a "What changed" link.
- The dashboard's figures come from `/api/dashboard`, which a local static server does not serve, so its cells stay empty in a local check on main as well as on this branch.

## Result

All nine batches are merged or ready. Test (h) has no pending list: it now holds on every content page, so a new page or edit that breaks a copy rule fails `npm test`.
