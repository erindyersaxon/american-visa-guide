# Site labels

The rest of the house style (layout, headings, text, callouts, notices, dates and sources) is in [style-guide.md](style-guide.md).

One name per section, used the same way in the top nav (`public/js/nav.js`), breadcrumbs, homepage cards and in-text links. Page `<title>`s and H1s can say more ("Interview questions"), but link text that points at a section uses the label below.

| Section | Label | URL | Not |
|---|---|---|---|
| Stage-by-stage guide | **Guide** (the menu item inside the Guide dropdown is "Visa guide") | `/guide` | The Guide, Visa Guide |
| Stage 6 of the guide | **Embassy interview** | `/guide/interview` | Interview hub, Your interview, Interview: start here |
| Community timelines | **Data** | `/data` | Data Tracker |
| News | **News** | `/news` | Embassy news, Updates |
| Checklists, worksheets, templates | **Tools** | `/tools` | Checklists & Tools, Checklists and tools, Checklists & Templates |
| The spreadsheet for the whole journey | **Master workbook** | `/tools/workbook` | Moving to the USA Workbook (Nikki's original, named only when thanking her) |
| The tax and FBAR spreadsheet | **Tax and FBAR planner** | `/tools/tax-planner` | Tax workbook, tax calculator |
| Household size and joint sponsor tool | **I-864 household calculator** | `/tools/i864-household` | Household decision tree, household tool |
| Document folder page | **Interview binder checklist** | `/tools/checklist-binder` | Binder layout |
| After landing | **Life in the USA** | `/life` | Life in the US |
| Citizenship | **Naturalization** | `/naturalization` | Citizenship guide |
| Call to action | **Submit your timeline** | Fillout form | Submit Timeline |

## Where each section sits

- **Top nav:** Guide ▾ (Visa guide · Life in the USA · Naturalization), Data, News, Tools, and the "Submit your timeline" button. The Interview item and its `/interview` hub closed on 9 December 2026. On 10 December 2026 the Embassy interview entry left the dropdown: the interview is Stage 6 of the guide, so Stages 6 and 7 and `/public-charge` light Visa guide. Every stage on `/guide` lists its tools, and each stage page's "Tools for this stage" box carries the same set.
- **Footer only:** About this site, Glossary, Privacy policy, Cookie settings, Buy me a coffee.
- **Home:** the brand mark. There is no "Home" menu item.

Every page lives under its section's address (`/tools/green-sheet`, `/guide/interview/questions`), and the menu lights up the section from the first part of the address. A new top-level section needs one `ACTIVE_MAP` entry in `nav.js`. Breadcrumbs must follow the address too, and `npm test` (test/breadcrumbs.test.js) fails if they drift.
