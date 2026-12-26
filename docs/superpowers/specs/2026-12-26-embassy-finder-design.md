# Embassy finder: design

26 December 2026. Erin approved this design, with the five named embassy warnings, on 26 December 2026. Nothing here has been built on the site. The [build plan](../plans/2026-12-26-embassy-finder.md) says how.

## What it is for

A family can find out which US embassy handles their IR or CR case, and open that embassy's own instructions, in two questions. It extends [the brief for helping people beyond London](2026-12-26-beyond-london-design-brief.md) and sits at the top of the "Not interviewing in London?" page.

- **Goals:** name the right embassy, link to the official page, and stay correct without Erin knowing anything about the country.
- **Not goals:** explaining an embassy's rules, covering other visa types, predicting waits, or deciding whether someone is eligible.
- **It fails if:** it names an embassy that stopped handling a country's cases, and looks current while doing it.

## Ways to build it

| Way | Trade-off |
|---|---|
| **Finder** (Erin chose this, with a pilot) | One official page to keep up with. It can't answer questions about an embassy's rules |
| Link to the official list only | Nothing to maintain. The reader has to know the residence and nationality rule already |
| Full wizard with each embassy's rules | Answers more. Needs 114 pages saved again by hand, and an old rule would look current |

## What the reader sees

1. **Where do they live?** A menu of 233 countries and territories, plus "Not on this list".
2. **What is their nationality?** Optional, same menu.
3. The answer:

| Case | What it shows |
|---|---|
| Normal | "Where they live" with the embassy and a link to its interview instructions |
| Nationality leads somewhere else | A second answer, "Their nationality, if you ask NVC" |
| Nationality leads to the same place | One line saying so |
| London | A link to this guide, not to the State Department |
| The list names more than one embassy (India, Japan, Iran, Brunei) | All of them, and "NVC tells you which is yours" |
| Russia, Syria, Sao Tome | The embassies, with a short note on what the list says |
| Palestinian territories (West Bank and Gaza) | See below |
| Not on this list | A link to the official list, then NVC |

Every answer ends with a link to embassy websites, because interviews stopped worldwide in August 2026 and embassies are restarting unevenly, and a link to the page's section on nationality restrictions. The date of the last comparison is always visible.

The two questions follow the State Department's [July 2026 notice](https://travel.state.gov/en/newsroom/visas/2026/adjudicating-immigrant-visa--iv--applicants-in-their-country-of-.html): NVC schedules people where they live, or in their country of nationality if they ask.

### Palestinian territories

The official list doesn't name the West Bank or Gaza. It mentions Palestinians only once, sending those with Syrian travel documents to Beirut. This is the one entry the finder adds, and it says so.

- **Living there:** Jerusalem. The [embassy's own page](https://il.usembassy.gov/immigrant-visas/), saved on 26 December 2026, says it processes immigrant visas for residents of Israel, the West Bank and Gaza. The State Department also announced [limited visa services in Jerusalem](https://travel.state.gov/en/newsroom/visas/2026/limited-visa-services-available-at-us-embassy-in-jerusalem-and-branch-office-in-tel-aviv.html) on 27 February 2026. I have seen only the title.
- **Not Amman:** Erin's June 2025 spreadsheet says "often Palestine" for Amman. [Amman's immigrant visa page](https://jo.usembassy.gov/immigrant-visas/), saved on 26 December 2026, names citizens and residents of Jordan, and citizens of Syria. It doesn't mention Palestinians, the West Bank or Gaza.
- **Palestinian nationality, living elsewhere:** the finder gives the embassy where they live, and says to ask NVC about any other. No source I have says which embassy NVC would use.
- **Travel ban:** it covers anyone traveling on Palestinian Authority documents, which the guide already says. The page's restriction section now says it too.
- **Name:** "Palestinian territories (West Bank and Gaza)". The State Department's embassy directory uses "Palestinian Territories", so people will look under P.
- **Monthly check:** the script can't check this entry against the list. Open the Jerusalem page by hand each month.

The list also leaves out Jersey, Guernsey, the Isle of Man and Western Sahara. For now they fall under "Not on this list".

### Travel ban flag

Erin asked for this on 26 December 2026. A warning appears above the embassy when an answer touches Proclamation 10998.

| Answer | What it shows |
|---|---|
| Nationality is one of the 39 countries | "This nationality is affected by the travel ban" (Erin's wording) |
| They live in one, and no nationality is chosen | "They may be affected by the travel ban", and a prompt to choose the nationality |
| They live in one, but have another nationality | One plain line: it goes by nationality, so living there doesn't bring them under it |
| Palestinian territories, either question | "They may be affected by the travel ban", because it depends on the travel document |

Each warning says that spouses, children and parents of US citizens are included, gives the dual-national exception, and links to the [proclamation](https://www.federalregister.gov/documents/2025/12/19/2025-23570/restricting-and-limiting-the-entry-of-foreign-nationals-to-protect-the-security-of-the-united-states) and the State Department's [list of exceptions](https://travel.state.gov/en/newsroom/visas/2026/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-security-of-the-united-states.html). It says people under the ban can still apply and go to an interview, but the visa may be refused. The State Department page says so, and so does the [embassy in Jordan](https://jo.usembassy.gov/visas/) (wording Erin copied on 26 December 2026). It says to talk to an attorney before spending more money.

- **Source for the 39 countries:** the [proclamation's text](https://www.federalregister.gov/documents/full_text/html/2025/12/19/2025-23570.html), sections 2 to 5, published 19 December 2025 (90 FR 59717). Checked on 26 December 2026 against the official PDF Erin saved.
- **Who it applies to:** section 6(a) covers only people who were outside the US and had no valid visa on 1 January 2026. The warning doesn't say this, but the linked State Department page has the exceptions.
- **Don't use the CBP airline bulletin as the source** (29 December 2025). Its last row leaves out "all immigrants" for 15 countries: Angola, Antigua and Barbuda, Benin, Côte d'Ivoire, Dominica, Gabon, The Gambia, Malawi, Mauritania, Nigeria, Senegal, Tanzania, Tonga, Zambia and Zimbabwe. The proclamation suspends immigrants from all of them.
- **Second source:** the State Department page, last updated 2 February 2026, names the same 39 countries. It says IR-1/CR-1, IR-2/CR-2 and IR-5 visas are no longer exempt.
- **Still in effect:** Erin confirmed this on 26 December 2026. A search of official sites that day found no later changes. Check again on the day it goes live.
- **This is a copied list,** which the brief advised against. It is the highest-risk part of the finder, so it gets its own monthly check.
- **Not covered:** the flag is about this proclamation only. The restriction section covers other nationality rules.

### Embassies that have stopped

The official list says which embassy handles a country, not whether it is open. So the finder keeps a short list of embassies that an official notice says have stopped visa services, and shows a line with a link to the notice.

- **Kinshasa,** which the list uses for both Congos. The State Department [paused all visa services](https://travel.state.gov/en/newsroom/visas/2026/temporary-pause-of-visa-operations.html) in Kinshasa, Kampala and Juba on 18 May 2026. The page Erin saved on 26 December 2026 still says so. Kampala and Juba need no line, because the list already sends those cases to Nairobi.
- **Abu Dhabi,** which said on [1 September 2026](https://ae.usembassy.gov/security-alert-u-s-embassy-abu-dhabi-united-arab-emirates-september-1-2026/) that all immigrant visa services remained suspended. Its [22 December 2026 alert](https://ae.usembassy.gov/security-alert-u-s-mission-united-arab-emirates-december-22-2026/) doesn't mention immigrant visas. A banner on the site links to a [notice about visa services resuming](https://ae.usembassy.gov/important-notice-resumption-of-routine-visa-services/). In a search extract it says only that "limited visa processing" is available. Open it before launch, because it could change this line.
- **Baghdad,** whose [visa page](https://iq.usembassy.gov/visas/) said on 26 December 2026 that routine visa processing isn't available in Iraq.
- **Give the date of the notice where there is one,** so the line stays true even if the embassy has since restarted.
- **From the embassy alerts Erin saved on 26 December 2026:**
  - Riyadh, line added: the [16 December 2026 alert](https://sa.usembassy.gov/security-alert-u-s-mission-to-saudi-arabia-december-16-2026/) lists only emergency services for US citizens. Non-emergency US staff were ordered to leave on 23 October 2026. The list also sends Yemen's cases to Riyadh.
  - Muscat, line added: the [11 December 2026 alert](https://om.usembassy.gov/security-alert-u-s-embassy-muscat-december-11-2026/) names nonimmigrant visa appointments only.
  - Doha and Beirut, no line: both said on 11 December 2026 that they were open for visas.
  - Manama, no line: visa services were due to resume on 20 December 2026 after a national holiday.
  - Jerusalem: on 11 December 2026 its consular sections were "open for routine and emergency consular services". The alert doesn't mention immigrant visas, so the finder still says to check.
- **Where to look each month:** each embassy's latest alert has an "Operational Status" section. The address follows one pattern, for example [Doha's alerts](https://qa.usembassy.gov/category/alert/).
- **Kuwait, no line:** its visa page says it has resumed full visa services.
- **Holidays:** every answer says embassies usually close for US holidays and local ones, at Erin's request. Manama's alert is an example: it closed on 16 and 17 December 2026 for Bahrain's national holidays.
- **Not used:** Alma's article on Middle East closures. It says "Last updated: December 7, 2026", but its embassy statuses are from March 2026. It also describes the 75-country pause as active, and a court ended that in August 2026.
- **Never say "routine" or "back to normal".** That was Erin's call on 26 December 2026. The finder tells people to check the embassy's website.
- **The worldwide stop:** a court finding already in the site's news says interviews stopped worldwide within hours of the August 2026 ruling. Amman's own page says only "certain" services have resumed, with "substantial backlogs".
- **Company trackers are leads, not sources.** Boundless (4 December 2026) and Jeelani Law Firm (7 December 2026) list the same countries in the same order with the same Yemen entry, so treat them as one lead. I compared 32 of Boundless's countries with the finder, and 29 match. India, Iran and Yemen differ. The [Jeelani tracker](https://www.jeelani-law.com/articles/us-visa-services-by-country-december-2026) led to the Kinshasa notice. Both send Yemen's cases to Djibouti, but the official list and the [US Mission to Yemen](https://ye.usembassy.gov/visas/) both say Riyadh.
- **To check:** the tracker and the US [Virtual Embassy Iran](https://ir.usembassy.gov/) name Abu Dhabi for Iran as well as Ankara and Yerevan. The official list names only the last two, so the finder does too.
- **Monthly check:** look for new notices, and remove an embassy once it restarts.

## Keeping it correct

- **Source:** apart from the Palestinian territories, only the [official list](https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/list-of-posts.html). Its faults are shown in a note, not corrected.
- **Each month,** Erin opens the list in a browser and saves it. The site blocks scripts, so this step stays by hand.
- **At the same time,** she opens the State Department's travel ban page and confirms the 39 countries haven't changed. She also checks the five embassy notices. All three dates must be recent, or the finder hides.
- **A script compares** the saved page with the site's data and prints what was added, moved or removed. If it finds far fewer embassies than last time, it stops and changes nothing.
- **Changes go on a branch** with a pull request, like other data updates.
- **A reminder** appears in the weekly link check's summary when the last comparison is over 30 days old.
- **After 60 days** without a comparison, the finder hides itself. The eight questions below it still link to the official list.

## Constraints

- No cost, account, database or AI feature.
- Answers are never sent, stored or put in the page address. The page turns Clarity and the Ko-fi button off completely, like the site's other pages that ask for personal details.
- Works with a keyboard and a screen reader, at phone width, and in print (the finder is left off the worksheet).
- Without JavaScript the finder doesn't appear, and the page still works.
- The data file stores the end of each address, not the whole link. Otherwise the weekly link check would add 114 blocked links to the list Erin checks by hand.

## Checks the build needs

- Every country leads to at least one embassy, and every embassy has a name, a country and a link.
- The July 2026 rule: Zambia and Ukraine gives Johannesburg, then Kyiv.
- Each case in the tables above.
- Exactly 39 nationalities show the firm warning, every one matches a country in the menu, and no other nationality does.
- The finder hides at 60 days.
- The comparison script finds a moved, an added and a removed country, and refuses a broken page.

The mockup caught two mistakes these checks would catch: Libreville showed no country, because Gabon no longer has its own entry, and every country appeared twice.

## The pilot

Erin saves five embassy pages. I read them to see whether the finder could safely say more. Nothing from the pilot goes on the site without a new decision.

| Embassy | Why this one |
|---|---|
| [Manila](https://travel.state.gov/content/travel/en/us-visas/Supplements/Supplements_by_Post/MNL-Manila.html) | An extract suggested its own fingerprint appointment |
| [Mumbai](https://travel.state.gov/content/travel/en/us-visas/Supplements/Supplements_by_Post/BMB-Mumbai.html) | Shares a country with New Delhi |
| [Lagos](https://travel.state.gov/content/travel/en/us-visas/Supplements/Supplements_by_Post/LGS-Lagos.html) | An extract suggested a separate document review |
| [Ciudad Juarez](https://travel.state.gov/content/travel/en/us-visas/Supplements/Supplements_by_Post/CDJ-Ciudad-Juarez.html) | The only one for Mexico |
| [Johannesburg](https://travel.state.gov/content/travel/en/us-visas/Supplements/Supplements_by_Post/JHN-Johannesburg.html) | Now takes cases from several African countries |

For each page I record whether it answers questions 2 to 6, whether it uses the same headings as the others, and what date it shows.

- **Go further** only if all five use the same headings and show a date. The next step would be links straight to a section, such as the medical, and still no copied rules.
- **Stop at the finder** if they don't. If a page doesn't answer questions 2 to 6, the wording of those questions changes too.

## My calls, for you to check

- It sits on the "Not interviewing in London?" page, not under Tools.
- 30 days for the reminder and 60 days for hiding it.
- Older or common names appear in brackets, such as "Burma (Myanmar)" and "Türkiye (Turkey)". The official list now says "Naoero", so the menu says "Nauru (Naoero)".
- Johannesburg replaces Montreal in the pilot, because it took over cases from other countries in 2026.
