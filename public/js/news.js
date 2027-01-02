/*
   American Visa Guide: Embassy and visa news
   Single source of truth for the news on /news, its month pages and the homepage.

   HOW ITEMS GET HERE
     A daily job (scripts/news/collect.mjs) finds candidate items and puts
     them in a review queue (data/news-queue.json). Nothing reaches this
     file until it is approved:

       npm run news:review                         list pending items
       npm run news:review -- approve <id> --note "What it means for you"
       npm run news:review -- reject <id> [<id> ...]
       npm run news:review -- add --type community --source "r/NationalVisaCenter" \
           --title "..." --url "https://..." --date 2026-10-23 --note "..."

     Use `add` for things no feed can reach: Reddit threads, Instagram
     posts, emails members forward.

   HOW THEY REACH THE PAGES
     The list is written into news.html and index.html, so it is there when
     the page opens. Approving or adding an item does that for you, and so
     does every deploy.

   EDITING BY HAND
     Run `npm run build:news` afterwards. A test fails if you forget.
     The ITEMS block below is rewritten by review.mjs, so it must stay
     valid JSON (double quotes, no trailing commas). Fields:
       id      any unique string. Never change it: the feed relies on it
       date    YYYY-MM-DD, the date the source published it
       added   when it went on this site, in UTC: "2026-12-28T15:00:00Z".
               review.mjs fills it in; add it yourself when editing by hand.
               It dates the item in the feed, /news.xml
       updated optional, same format: set it only for a correction or a
               policy change, never for rewording, because some feed
               readers then show the item as new again
       type    'official' | 'press' | 'community' | 'guide' (this site's own
               pages, such as the yearly roundup)
       source  who published it, e.g. "US Embassy London"
       title   headline, as published
       url     link to the original
       tags    optional: other types that also cover the item, e.g. ["press"]
       sources optional: [{ "label": "...", "url": "https://..." }] further reading
       note    optional: one or two plain-English sentences on what it
               means for a family visa applicant at London

   WHERE A STORY SHOWS
     /news            the ten newest (RECENT below): headline and note, with a
                      link to the full story when it has points or sources
     /news/2026-12    every story from that month. This is a story's
                      permanent address: /news/2026-12#<item id>
     /news/earlier    every story from before August 2026 (EARLY below)
     /                the newest two headlines, linking to the full story
   scripts/news/fill.mjs writes them all, and makes the page for a new month
   the first time a story needs it. In notes and points, link to a story as
   /news#<item id>: the list turns it into the permanent address. An old
   /news#<item id> or /news#month-YYYY-MM link opens the right month page.

   Mounts: <div data-news></div> on /news, <div data-news
   data-news-page="2026-12"></div> on a month page, and
   <div data-news data-news-limit="2" data-news-compact></div> on the homepage.
   At 1100px and wider, /news and the month pages have a "News by date" rail
   on the right. Bump ?v= on the script tag in news.html and index.html after
   edits, then run `npm run build:news`; the month pages copy news.html.
 */
(function () {
  'use strict';

  // BEGIN NEWS ITEMS
  const ITEMS = [
    {
      "id": "3120ab3334",
      "date": "2027-01-01",
      "added": "2027-01-02T01:28:11Z",
      "type": "community",
      "source": "Reddit: r/NationalVisaCenter, r/K1VisaInfo",
      "title": "London this week: 28 December – 1 January. A quiet holiday week with no new letters reported",
      "url": "",
      "note": "Still waiting for a London interview? Nobody in the Reddit threads I read reported a new letter, date or visa over the holiday. Use the quiet to [get your interview file ready](/guide/interview/prepare). These are member reports, not an embassy announcement. The court news comes from official filings.",
      "period": {
        "from": "2026-12-28",
        "to": "2027-01-01"
      },
      "points": [
        {
          "label": "Interview letters",
          "text": "Nobody reported a new letter, booking, reschedule or cancellation. The last letters I saw reported came on 22 December 2026 for [a K-1 case](/news#2b5558c6f6) and 7 December 2026 for [an IR-1 case](/news#9d49d76786)."
        },
        {
          "label": "Visas",
          "text": "Nobody reported an immigrant or K-1 visa approved, issued or newly refused at London this week."
        },
        {
          "label": "From the week before: a K-1 refused on public charge",
          "text": "A K-1 applicant interviewed at London on 18 December 2026 says they were refused on public charge (212(a)(4)). They say they were asked about their partner's health insurance plan and their own work plans, and had prepared neither. This is one applicant's report. Have both ready in writing: see [the evidence to bring](/public-charge/evidence)."
        },
        {
          "label": "Photocopies",
          "text": "One CR-1 applicant, posting in a thread about London, said the officer did not look at their photocopies. They did not say where or when they were interviewed. Bring yours anyway: see [the interview list](/guide/interview/on-the-day)."
        },
        {
          "label": "In court: the public charge rules",
          "text": "Families suing the State Department want a judge to pause its new public charge instructions to officers. Their last scheduled brief went in on 30 December 2026 (ECF 171). The judge had not ruled by 1 January 2027, so officers still use the worksheet. Read more: [what the families want paused](/news#8065982780)."
        },
        {
          "label": "In court: cleared once, then refused",
          "text": "Nine people in those families have been refused visas on public charge, after officers had already cleared them on it. That is what the families' lawyers told the court in the same brief. The government says new information came up at follow-up interviews (ECF 165-13). Read more: [what officers now ask](/public-charge#worksheet) and [the government's side](/news#clinic-ecf165-worksheet-viu)."
        },
        {
          "label": "In court: refused only because of the pause",
          "text": "The State Department is under a court order to take all reasonable steps to decide these cases again by 19 March 2027. The government has asked an appeals court to block that order. The next progress count, for all embassies together, is due on 4 January 2027. Read more: [the 19 March deadline](/news#clinic-dec9-deadline) and [the last count](/news#05bc569d6c)."
        }
      ],
      "sources": [
        {
          "label": "IR1 Interview – Petitioner’s Birth Certificate (London Embassy)",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1yt73nv/ir1_interview_petitioners_birth_certificate/"
        },
        {
          "label": "Public Charge Questions",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1yt97wc/public_charge_questions/"
        },
        {
          "label": "Official: plaintiffs' reply (S.D.N.Y. ECF 171, 30 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.171.0.pdf"
        },
        {
          "label": "Official: State Department declaration (S.D.N.Y. ECF 165-13, 17 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.165.13.pdf"
        }
      ]
    },
    {
      "id": "guide-2026-roundup",
      "date": "2026-12-31",
      "added": "2026-12-31T13:21:10Z",
      "type": "guide",
      "source": "American Visa Guide",
      "title": "2026 roundup: the year that consular processing for families came to a near halt",
      "url": "/data/2026-review",
      "note": "If you file now, plan for 28–42 months to a London interview. That is my estimate, not a measurement. The roundup covers the year's delays in charts, what they mean for you and what to do in January 2027.",
      "points": [
        {
          "label": "USCIS",
          "text": "From July to September 2026, it approved 74,626 I-130s for immediate relatives, 68% fewer than a year before."
        },
        {
          "label": "Visa pause",
          "text": "A court struck the pause down on 21 August 2026. About 36,775 of roughly 44,274 refusals were still waiting for a new decision on 20 December 2026."
        },
        {
          "label": "London",
          "text": "I know of no interview letter drop between 14 July and 7 December 2026, a gap of 146 days. This comes from members' reports."
        },
        {
          "label": "Some good news",
          "text": "Among 50 members who entered from April to November 2026 and reported a green card, half had it within 18 days of landing. Most people post once the card arrives, so the figure may run low."
        },
        {
          "label": "Share the charts",
          "text": "You can download and share them. Keep the credit to American Visa Guide."
        }
      ]
    },
    {
      "id": "2b5558c6f6",
      "date": "2026-12-24",
      "added": "2026-12-25T03:35:48Z",
      "type": "community",
      "source": "Reddit: r/NationalVisaCenter, r/K1VisaInfo and others",
      "title": "London this week: 14–24 December. K-1 appointment letter reported, but most still see no slots",
      "url": "",
      "note": "One K-1 applicant got an appointment letter and one expedited case has a January 2027 date. I found no reports of new letters for standard IR-1 or CR-1 cases, and most people who book their own slot still see none. These are member reports, not an embassy announcement.",
      "period": {
        "from": "2026-12-14",
        "to": "2026-12-24"
      },
      "points": [
        {
          "label": "A K-1 appointment letter",
          "text": "New: a K-1 applicant whose case had been Ready since early November 2026 got an appointment letter on 22 December 2026."
        },
        {
          "label": "An expedited case",
          "text": "New: an applicant with an expedited case (CR-1 or IR-1) was given 6 January 2027, but at 9pm, and is trying to correct the time."
        },
        {
          "label": "An IR-1 interview in January 2027",
          "text": "Continuing: the IR-1 applicant DQ'd in late May 2026, reported in [an earlier roundup](/news#9d49d76786), posted again about their interview in the last week of January 2027. Their letter came on 7 December 2026, the same day as another member's, so I count that as an IL drop day."
        },
        {
          "label": "Still waiting for a letter",
          "text": "EB-3 applicants DQ'd in July and October 2026 are still waiting."
        },
        {
          "label": "Booking and reschedules",
          "text": "Continuing: K-1, CR-1 and EB-3 follow-to-join applicants say the booking site shows no appointments, some after two or three months of checking. An IR-1 applicant DQ’d in April 2026 whose interview was canceled still has no new date."
        },
        {
          "label": "Visas issued",
          "text": "No visas were reported issued this week."
        },
        {
          "label": "221(g) after sending documents",
          "text": "New: an IR-5 applicant interviewed on 6 November 2026 sent the one document requested the same day, and the case still shows Refused. An IR-1 family say they sent everything over a month ago and have heard nothing since the embassy confirmed receipt."
        },
        {
          "label": "Almost six months in 221(g)",
          "text": "Continuing: the applicant interviewed on 29 June 2026, who sent proof of plans to live in the US on 14 July 2026, has no decision after almost six months. They say the embassy now answers emails with a standard reply about public charge refusals, although theirs was a 221(g)."
        }
      ],
      "sources": [
        {
          "label": "London IR1 Visa Interviews",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1ypbf9f/london_ir1_visa_interviews/"
        },
        {
          "label": "No IV Appointments in London",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1ylg207/no_iv_appointments_in_london/"
        },
        {
          "label": "London K-1 Visa: CEAC Ready for 7 Weeks, Still No Interview Instructions",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1yqclrm/london_k1_visa_ceac_ready_for_7_weeks_still_no/"
        },
        {
          "label": "K1 fiancé Visa: London embassy booking",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1yrbiyf/k1_fiancé_visa_london_embassy_booking/"
        },
        {
          "label": "London embassy: 221(g) Administrative processing",
          "url": "https://www.reddit.com/r/USCIS/comments/1ynybff/london_embassy_221g_administrative_processing/"
        },
        {
          "label": "London EB3",
          "url": "https://www.reddit.com/r/EB3VisaJourney/comments/1ym57ff/london_eb3/"
        }
      ]
    },
    {
      "id": "irs-prwora-tax-credits-2026-12-21",
      "date": "2026-12-21",
      "added": "2026-12-23T14:03:45Z",
      "type": "official",
      "source": "IRS",
      "title": "New rule limits four tax credit refunds by immigration status; green card holders still qualify",
      "url": "https://www.irs.gov/newsroom/treasury-irs-issue-final-rules-to-protect-refundable-tax-credits-from-abuse-by-illegal-aliens",
      "note": "If you hold a green card on the day you file and meet each credit's own rules, this rule does not take away your refund from the four credits it limits. It applies from tax year 2026. For more on filing, see [tax after you move](/life/tax).",
      "points": [
        {
          "label": "Who can get the refund",
          "text": "You can receive the refunded portion only if you are a US citizen, a US national or a \"qualified alien\". Green card holders are on the qualified list."
        },
        {
          "label": "The four credits",
          "text": "The child tax credit, the earned income tax credit, the American opportunity tax credit and the adoption credit."
        },
        {
          "label": "If you file jointly",
          "text": "Only one spouse needs to be a US citizen, US national or qualified alien. The rule then treats the other spouse as qualified too. If you file separately, a spouse who is none of these cannot receive the refunded portion of the child tax credit."
        },
        {
          "label": "The date that counts",
          "text": "The IRS looks at your status on the day you file the return that first claims the credit. If you claim it before you become a permanent resident, amending the return later does not bring the refunded portion back. If you first claim it on an amended return after you become one, you can receive it."
        },
        {
          "label": "A new declaration",
          "text": "You declare your status under penalty of perjury. The IRS has posted a draft of the new form for this, Schedule 3-A, which you attach to Form 1040 if you claim the refundable part of any of the four credits. Do not file the draft; wait for the final version."
        },
        {
          "label": "What the rule leaves alone",
          "text": "It limits only the part of a credit paid out beyond the income tax you owe. A filer who is not qualified can still use the credits to reduce that tax."
        },
        {
          "label": "The five-year wait",
          "text": "A separate law, 8 U.S.C. 1613, makes many new permanent residents wait five years for \"means-tested\" federal benefits. I found no mention of that law or of a five-year wait in the rule."
        },
        {
          "label": "What the draft instructions say",
          "text": "The IRS's draft 2026 Form 1040 instructions (24 November 2026, page 122) list permanent residents as generally eligible and give no waiting period. The draft can change, so check the final instructions before you file."
        }
      ],
      "sources": [
        {
          "label": "Final rule (Federal Register document 2026-26208)",
          "url": "https://www.federalregister.gov/public-inspection/2026-26208/application-of-the-personal-responsibility-and-work-opportunity-reconciliation-act-to-the-refunded"
        },
        {
          "label": "IRS: refundable tax credits, with the rules for each credit",
          "url": "https://www.irs.gov/credits-deductions/individuals/refundable-tax-credits"
        },
        {
          "label": "Draft Schedule 3-A for 2026 (IRS, PDF)",
          "url": "https://www.irs.gov/pub/irs-dft/f1040s3a--dft.pdf"
        },
        {
          "label": "Draft 2026 Form 1040 instructions, pages 122 to 124 (IRS, PDF)",
          "url": "https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf"
        },
        {
          "label": "8 U.S.C. 1641: who is a \"qualified alien\"",
          "url": "https://www.law.cornell.edu/uscode/text/8/1641"
        },
        {
          "label": "8 U.S.C. 1613: the five-year wait for means-tested benefits",
          "url": "https://www.law.cornell.edu/uscode/text/8/1613"
        }
      ]
    },
    {
      "id": "05bc569d6c",
      "date": "2026-12-21",
      "added": "2026-12-22T16:07:56Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "First weekly report: 7,499 pause refusals decided again by 20 December",
      "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.168.0.pdf",
      "note": "If the pause was your only refusal reason, keep your medical and police certificate in date and answer any embassy request fast. Officers had decided 7,499 pause refusals again by 20 December 2026. See [a pause-only 221(g)](/guide/interview/reinterview#pause-progress).",
      "points": [
        {
          "label": "The decisions",
          "text": "The State Department told the court that 4,821 were approved for issuance and 2,678 refused."
        },
        {
          "label": "The deadline",
          "text": "The court ordered it to take all reasonable steps to decide the rest by 19 March 2027."
        },
        {
          "label": "What changed since 3 December",
          "text": "Officers decided 1,393 more cases in 17 days. The approved total rose by 889 and the refused total by 504. A case refused earlier and approved later moves from one total to the other."
        },
        {
          "label": "Pace against the deadline",
          "text": "About 36,775 of roughly 44,274 pause refusals were still waiting on 20 December. Officers decided about 570 a week after 3 December; finishing by 19 March 2027 would take about 2,900 a week. This is my arithmetic from the government's figures, not the court's."
        },
        {
          "label": "The date may not hold",
          "text": "On 18 December 2026 the government asked the appeals court to block the order that set the 19 March 2027 date, along with the weekly reports. The plaintiffs opposed it on 28 December 2026 (2d Cir. ECF 74). The court's docket showed no ruling on 31 December 2026."
        },
        {
          "label": "What the counts leave out",
          "text": "\"Approved for issuance\" does not mean the visa has printed. \"Refused\" includes 221(g) refusals for missing documents, updated medicals or extra vetting. The report gives worldwide totals only, with no London figure."
        },
        {
          "label": "The next report",
          "text": "The Department says holiday schedules at embassies may lower the next counts. On 19 December 2026 both sides asked the judge for more time (ECF 167). The judge granted it on 22 December 2026, so the next report is due on 4 January 2027 (ECF 169)."
        }
      ],
      "sources": [
        {
          "label": "First weekly status report (ECF 168, 21 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.168.0.pdf"
        },
        {
          "label": "Joint request to move the reporting date (ECF 167, 19 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.167.0.pdf"
        },
        {
          "label": "Order moving the next report to 4 January 2027 (ECF 169, 22 December 2026)",
          "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/?order_by=desc#entry-169"
        },
        {
          "label": "Government's motion to the Second Circuit (ECF 62, 18 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.ca2.93d1e40b-94d9-4448-bc70-558b6c8fb06b/gov.uscourts.ca2.93d1e40b-94d9-4448-bc70-558b6c8fb06b.62.0.pdf"
        },
        {
          "label": "Declaration with the 3 December counts (ECF 147-1)",
          "url": "https://www.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.147.1.pdf"
        }
      ]
    },
    {
      "id": "press-2026-12-18-trump-s-top-aide-set-up-special-units-in",
      "date": "2026-12-18",
      "added": "2026-12-18T11:59:00Z",
      "type": "press",
      "source": "Politico",
      "title": "Trump's top aide set up special units in Europe to deny visa applications",
      "url": "https://www.politico.com/news/2026/12/18/trumps-top-aide-set-up-special-units-in-europe-to-deny-visa-applications",
      "note": "Before the interview, prepare a file that makes your case without you. Politico reports that USCIS agents in Europe review cases consular officers have already approved, and the reviewer never meets you. See [write the file for a reviewer who never meets you](/public-charge#paper-file).",
      "points": [
        {
          "label": "Who reviews",
          "text": "Politico reports up to 60 USCIS agents, based in London, Paris and Rome. They review immigrant visa cases from posts worldwide."
        },
        {
          "label": "What they check",
          "text": "That applicants will not become a public charge."
        },
        {
          "label": "What can happen",
          "text": "A lawyer quoted in the story says some approved applicants were then refused."
        }
      ]
    },
    {
      "id": "official-2026-12-18-u-s-embassy-london-united-kingdom-holida",
      "date": "2026-12-18",
      "added": "2026-12-21T13:03:12Z",
      "type": "official",
      "source": "US Embassy London",
      "title": "U.S. Embassy London, United Kingdom: Holiday Hours",
      "url": "https://uk.usembassy.gov/routine-message-u-s-embassy-london-united-kingdom-holiday-hours/",
      "note": "If you have a routine appointment on a closed day, the embassy says it will contact you to rebook. Between Christmas and New Year, routine services open only on 29 December 2026.",
      "sources": [
        {
          "label": "White House: Executive Order 14444 (11 December 2026)",
          "url": "https://whitehouse.gov/presidential-actions/2026/12/providing-for-the-closing-of-executive-departments-and-agencies-of-the-federal-government-on-december-24-2026"
        }
      ],
      "points": [
        {
          "label": "Closed days",
          "text": "There are no routine consular services from 23 to 28 December 2026 and from 30 December 2026 to 1 January 2027. This covers the embassy in London and the consulates in Edinburgh, Belfast and Hamilton."
        },
        {
          "label": "US offices",
          "text": "Executive Order 14444 closes federal executive departments and agencies, which include USCIS and the State Department, on Thursday 24 December 2026. Agency heads can keep some offices open."
        }
      ]
    },
    {
      "id": "clinic-ecf165-worksheet-viu",
      "date": "2026-12-17",
      "added": "2026-12-18T14:27:14Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "The State Department makes its public charge worksheet public, and says a sufficient I-864 is only a threshold",
      "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.165.0.pdf",
      "note": "Wherever you interview, an I-864 that meets 125% of the poverty guidelines is not enough on its own. You must also satisfy the officer on all five public charge factors. See [what the worksheet asks the officer](/public-charge#worksheet) and [approved, but the visa has not printed](/guide/after-interview#not-issued).",
      "points": [
        {
          "label": "Where this comes from",
          "text": "On 17 December 2026 the government answered the CLINIC plaintiffs' request to pause the public charge cables (ECF 165). The plaintiffs replied on 30 December 2026 (ECF 171). The court had not ruled on that request by 31 December 2026, so this standard applies to every interview now."
        },
        {
          "label": "What is new",
          "text": "The exhibits publish, for the first time, the officer's public charge worksheet. They also publish the State Department's instructions for the Visa Integrity Unit review that follows an approval."
        },
        {
          "label": "One standard for every embassy",
          "text": "A sworn declaration from the Principal Deputy Assistant Secretary for Consular Affairs says an I-864 that meets the poverty guideline is \"a threshold determination, not the sole factor\". The Department sets this standard for every post, and officers worldwide fill in the same worksheet."
        },
        {
          "label": "Meeting 125%",
          "text": "It is required, and it is not enough on its own at London, Lagos, Mumbai or anywhere else."
        },
        {
          "label": "Where the State manual differs",
          "text": "The manual still calls a sufficient I-864 \"normally sufficient\". The Department says officers follow its cables where the two differ, until the manual is updated."
        },
        {
          "label": "The worksheet",
          "text": "It is dated 31 July 2026 and went to posts on 15 August 2026. It ends in one of three results: a 221(g) for more evidence, approval, or a 212(a)(4) refusal."
        },
        {
          "label": "What it asks about you",
          "text": "The officer lists every condition in the panel physician's report, your English, and past use of charity including food banks."
        },
        {
          "label": "What it asks about money",
          "text": "The officer lists each cash account balance, and whether you can sell co-owned assets alone."
        },
        {
          "label": "What it asks about a joint sponsor",
          "text": "The officer lists how many immigrants they have sponsored before."
        },
        {
          "label": "What happens after approval",
          "text": "The officer print-authorizes the case and a manager reviews it. The manager then submits it to a Visa Integrity Unit through a tool called IVAR."
        },
        {
          "label": "The unit's report",
          "text": "The post files it as \"USCIS recommendations\" and must read it within a week."
        },
        {
          "label": "The visa may print first",
          "text": "The Department says the review \"is not a barrier to issuance\". If the report puts eligibility in question, an unprinted visa is refused and an issued one revoked."
        },
        {
          "label": "Posts will not tell you",
          "text": "Posts must not mention the unit or the review to applicants, attorneys, members of Congress or the press. Politico reports refusals after the review; the Department's filing gives no count."
        },
        {
          "label": "An approval called back",
          "text": "The declaration describes one case print-authorized on 21 August 2026 before the officer had completed the worksheet. The post asked the applicant to come back for a new interview."
        },
        {
          "label": "What to do",
          "text": "Build a file that makes your case without you in the room. Put every explanation in writing, give the same figures on the DS-260, the I-864 and your statement, and put proof behind each asset."
        }
      ],
      "sources": [
        {
          "label": "Government's opposition (ECF 165, 17 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.165.0.pdf"
        },
        {
          "label": "Public charge worksheet (ECF 165-2)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.165.2.pdf"
        },
        {
          "label": "Plaintiffs' reply (ECF 171, 30 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.171.0.pdf"
        },
        {
          "label": "State Department declaration (ECF 165-13)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.165.13.pdf"
        },
        {
          "label": "CLINIC v. Rubio docket (exhibits 165-9 and 165-12 not yet posted)",
          "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/"
        }
      ]
    },
    {
      "id": "uscis-n400-edition-2026-12-17",
      "date": "2026-12-17",
      "added": "2026-12-18T19:08:47Z",
      "type": "official",
      "source": "USCIS",
      "title": "New Form N-400 edition required from 19 January 2027",
      "url": "https://www.uscis.gov/newsroom/alerts/uscis-updates-naturalization-application-to-collect-additional-vetting-information",
      "note": "Use the new Form N-400 from 19 January 2027. USCIS will reject older editions filed online or postmarked on or after that date. Check the edition date at the bottom of each page before you file. See [Step 3: Fill in and file Form N-400](/naturalization/file-n400).",
      "points": [
        {
          "label": "The new edition",
          "text": "It is dated 01/30/26, and USCIS published it on 17 December 2026."
        },
        {
          "label": "The older edition",
          "text": "It is dated 01/20/25. You can still file it before 19 January 2027."
        },
        {
          "label": "What the new form asks",
          "text": "It asks for the social media usernames you have used in the past five years, on platforms such as Facebook, X and Instagram."
        },
        {
          "label": "If you leave that blank",
          "text": "USCIS says officers see only public content, and it won't deny an application only because those answers are blank. Blank answers may delay your case."
        }
      ]
    },
    {
      "id": "uscis-fy26-q4-2026-12-16",
      "date": "2026-12-16",
      "added": "2026-12-17T15:29:23Z",
      "type": "official",
      "source": "USCIS",
      "title": "USCIS's July to September figures are out, and the news isn't great",
      "url": "https://www.uscis.gov/tools/reports-and-studies/immigration-and-citizenship-data",
      "sources": [
        {
          "label": "USCIS all-forms report, July to September 2026 (spreadsheet)",
          "url": "https://www.uscis.gov/sites/default/files/document/data/quarterly_all_forms_fy2026_q4_v1.xlsx"
        },
        {
          "label": "USCIS I-130 data by office, July to September 2026 (spreadsheet)",
          "url": "https://www.uscis.gov/sites/default/files/document/data/i130_performance_data_fy2026_q4_v1.xlsx"
        }
      ],
      "note": "USCIS has published its figures for July to September 2026, and the news isn't great: I-130 approvals fell and the queue grew. Every chart and table is on [I-130s across the US](/data/i130-us).",
      "points": [
        {
          "label": "How this fits with the tracker",
          "text": "The figures put official numbers on what members have been posting in the [Track My Visa](https://trackmyvisa.com/) [Discord](https://discord.com/servers/i-130-consular-visa-server-1132065004380762122) and what the tracker has shown since February 2026."
        },
        {
          "label": "What is not in them yet",
          "text": "The figures end on 30 September 2026, before the movement [Track My Visa](https://trackmyvisa.com/) reported in November 2026."
        },
        {
          "label": "I-130 approvals",
          "text": "USCIS approved 74,626 I-130s for spouses, children and parents of US citizens, the fewest of any quarter on the chart and 68% fewer than a year earlier. It denied 17% of the petitions it decided."
        },
        {
          "label": "The queue",
          "text": "USCIS received 42,722 more of these petitions than it decided, so the queue kept growing: 838,447 were waiting on 30 September."
        },
        {
          "label": "Where they are decided",
          "text": "USCIS now sends almost every new I-130 to a field office. Its service centers received 9 all quarter."
        },
        {
          "label": "K-1 and K-3",
          "text": "USCIS denied a third of the fiancé(e) petitions (I-129F) it decided, up from about a quarter in each of the three quarters before."
        },
        {
          "label": "After the visa",
          "text": "The typical wait for citizenship (N-400) reached 12.1 months, up from 6.2 months in October to December 2025. 370,539 petitions to remove conditions (I-751) were waiting."
        }
      ]
    },
    {
      "id": "uscis-k3-page-2026-12-10",
      "date": "2026-12-10",
      "added": "2026-12-13T02:45:29Z",
      "type": "official",
      "source": "USCIS",
      "title": "K-3/K-4 Nonimmigrant Visas (page updated)",
      "url": "https://www.uscis.gov/family/family-of-us-citizens/k-3k-4-nonimmigrant-visas",
      "sources": [
        {
          "label": "The page before the change (Internet Archive, 17 September 2026)",
          "url": "https://web.archive.org/web/20260917211457/https://www.uscis.gov/family/family-of-us-citizens/k-3k-4-nonimmigrant-visas"
        }
      ],
      "note": "On 10 December USCIS rewrote its K-3 page. It removed the lines saying the I-130 is approved first in the vast majority of cases, and that a K-3 I-129F has no fee. USCIS gave no reason and has not said its handling of K-3 petitions changed. Check the fee schedule before you file. See [the K-3 spouse visa](/guide/i130/while-you-wait#k3-visa).",
      "points": [
        {
          "label": "Removed",
          "text": "The page no longer says that the I-129F often takes about as long as the I-130, that the State Department rarely issues K-3 visas because an approved I-130 ends eligibility, that a K-4 child needs their own approved I-130 to travel with the parent, or that a K-3 I-129F has no fee."
        },
        {
          "label": "Unchanged",
          "text": "Who qualifies, the two-year admission, extensions, work and travel, applying for the green card in the US, and when K-3 status ends."
        }
      ]
    },
    {
      "id": "uscis-pa-2026-19-address",
      "date": "2026-12-09",
      "added": "2026-12-09T18:44:26Z",
      "type": "official",
      "source": "USCIS Policy Alert PA-2026-19",
      "title": "USCIS restates the 10-day change of address rule and drops the blanket ESTA exemption",
      "url": "https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261209-ChangeOfAddress.pdf",
      "note": "On 9 December USCIS rewrote the Policy Manual chapter on changes of address, effective 8 January 2027. The 10-day rule has not changed for green card holders: report every move, online or on Form AR-11. USCIS now spells out the penalties and says it ignores addresses that reach it through USPS mail forwarding. See [report every move to USCIS](/life/first-30-days#life-address).",
      "points": [
        {
          "label": "Penalties",
          "text": "Missing the 10-day deadline is a misdemeanour: a fine of up to $5,000, up to 30 days in jail, or both. It also makes you deportable unless you prove the failure was reasonably excusable or not willful (INA 237(a)(3)(A))."
        },
        {
          "label": "USPS forwarding does not count",
          "text": "If USPS returns mail to USCIS with a forwarding address, USCIS will not resend it there or update your record. A new address on a case inquiry does not change your record either. Only a change of address filed online or on Form AR-11 counts."
        },
        {
          "label": "ESTA visitors who stay 30 days or more",
          "text": "Until now USCIS exempted every Visa Waiver Program visitor. From 8 January 2027 only noncitizens in the US for less than 30 days, and diplomats and international organization staff in A or G status, are exempt. A beneficiary who visits on ESTA for a month or more and moves address must report it within 10 days."
        },
        {
          "label": "Sponsors",
          "text": "A US citizen who signed an I-864 cannot use the online change of address tool. They report a move on Form I-865 within 30 days while the I-864 obligation lasts. See [keep your address up to date](/guide/us-entry#two-year-card)."
        }
      ],
      "sources": [
        {
          "label": "USCIS Policy Alert PA-2026-19 (9 December 2026)",
          "url": "https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261209-ChangeOfAddress.pdf"
        },
        {
          "label": "USCIS: How to change your address",
          "url": "https://www.uscis.gov/addresschange"
        }
      ]
    },
    {
      "id": "clinic-dec9-deadline",
      "date": "2026-12-09",
      "added": "2026-12-09T18:39:22Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Court orders the State Department to decide pause refusals by 19 March 2027",
      "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.150.0.pdf",
      "note": "If the pause was your only refusal reason, the State Department has been ordered to take all reasonable steps to decide your case again by 19 March 2027. That date may not hold: the government has asked the appeals court to block it. See [a pause-only 221(g)](/guide/interview/reinterview#pause-progress).",
      "points": [
        {
          "label": "The order",
          "text": "On 9 December 2026 Judge Vargas set the date for every immigrant visa application refused only because of the 75-country pause (ECF 150)."
        },
        {
          "label": "Weekly reports",
          "text": "Starting 21 December 2026, the Department must report the cases reconsidered, approved and refused since the last report."
        },
        {
          "label": "What it does not promise",
          "text": "The court did not order any outcome. The officer will still assess public charge with the new worksheet."
        },
        {
          "label": "Why the judge set a deadline",
          "text": "The judge found that the government's delays \"indicate an intent to frustrate this Court's judgment.\" She listed four."
        },
        {
          "label": "Slow guidance and stopped interviews",
          "text": "Posts got written guidance only on 10 September 2026, and interviews worldwide stopped within hours of the August 2026 ruling."
        },
        {
          "label": "Few decisions and a reversal",
          "text": "Few cases were decided in the first month. The government also told the court on 31 August 2026 it would not redo the public charge analysis, then reversed course on 8 September 2026."
        },
        {
          "label": "The pace so far",
          "text": "As of 3 December 2026 the Department had decided 6,106 of 44,274 pause refusals. The court puts that at fewer than 2,000 a month, a pace that would take close to two years."
        },
        {
          "label": "How this fits with the appeal",
          "text": "In October 2026 the Second Circuit [paused the part of the judgment](/news#ca2-stay) that set aside individual refusals, but left the vacatur of the policy in force. A three-judge Second Circuit panel had not ruled on the government's stay motion by 31 December 2026."
        },
        {
          "label": "Why these cases are still open",
          "text": "The judge held that pause refusals were 221(g) refusals for administrative processing, which are not final decisions. The cables told officers to tag them \"#4AIVPause\" and tell applicants more processing was needed."
        },
        {
          "label": "What the Department must do",
          "text": "With the policy gone, it has to finish those pending cases. The judge called this a deadline for pending applications, not a review of consular decisions."
        },
        {
          "label": "The date may not hold",
          "text": "On 18 December 2026 the government asked the appeals court to block the order that set the 19 March 2027 date, along with the weekly reports. The plaintiffs opposed it on 28 December 2026 (2d Cir. ECF 74). The court's docket showed no ruling on 31 December 2026."
        },
        {
          "label": "What the appeal asks for",
          "text": "The government's opening brief, refiled on 30 December 2026, asks the appeals court to reverse the ruling against the pause. It also asks it to hold that striking down the pause gives no basis for ordering new decisions on past refusals."
        },
        {
          "label": "What the court refused",
          "text": "The plaintiffs asked the court to make officers decide these cases under the procedures in place before the public charge overhaul. The judge said no: that would intrude on consular decisions and go beyond the August judgment while the appeal is pending. Officers can use the public charge worksheet and new training on these cases."
        },
        {
          "label": "What the deadline means in numbers",
          "text": "About 38,000 pause refusals were still waiting for a new decision on 3 December. Clearing them by 19 March means roughly 2,500 a week across all posts. This is my arithmetic from the government's figures, not the court's. The weekly reports should show whether posts keep pace."
        },
        {
          "label": "What to do",
          "text": "Renew an expired medical or police certificate now, and answer any embassy request fast. Of the 6,106 cases decided by 3 December, 2,174 were refused again, including 221(g) refusals for missing documents and out-of-date medicals."
        }
      ],
      "sources": [
        {
          "label": "Opinion and Order (ECF 150, 9 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.150.0.pdf"
        },
        {
          "label": "Government's motion to the Second Circuit (ECF 62, 18 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.ca2.93d1e40b-94d9-4448-bc70-558b6c8fb06b/gov.uscourts.ca2.93d1e40b-94d9-4448-bc70-558b6c8fb06b.62.0.pdf"
        },
        {
          "label": "Government's opening brief to the Second Circuit (ECF 76, 30 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.ca2.93d1e40b-94d9-4448-bc70-558b6c8fb06b/gov.uscourts.ca2.93d1e40b-94d9-4448-bc70-558b6c8fb06b.76.0.pdf"
        },
        {
          "label": "CLINIC v. Rubio docket",
          "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/"
        }
      ]
    },
    {
      "id": "9d49d76786",
      "date": "2026-12-07",
      "added": "2026-12-07T17:58:50Z",
      "type": "community",
      "source": "Reddit: r/NationalVisaCenter, r/K1VisaInfo and others",
      "title": "London this week: 30 November – 7 December. First interview letters reported since July",
      "url": "",
      "note": "Two applicants reported interview letters sent on 7 December, the first reported since July: an IR-1 applicant on Reddit, and a member in the [Track My Visa](https://trackmyvisa.com/) Discord whose case moved to London (member-reported, 1 case). Booking is otherwise still very hard. These are applicant reports, not an embassy announcement. Re-interview dates applicants reported now run to March 2027.",
      "period": {
        "from": "2026-11-30",
        "to": "2026-12-07"
      },
      "points": [
        {
          "label": "Interview letters",
          "text": "An IR-1 case DQ'd at the end of May 2026 was sent a first interview for late January 2027. A member whose case was DQ'd in February 2026 and transferred to London got a letter the same day, for 13 January 2027."
        },
        {
          "label": "Which cases they reach",
          "text": "The letters appear to reach cases DQ'd around May 2026. No members were DQ'd in May 2026, and June 2026 DQs have nothing yet, so the site's scheduling dates are unchanged."
        },
        {
          "label": "Booking",
          "text": "K-1 applicants still find no portal slots. Two 23 December 2026 slots booked on 30 November 2026 were canceled the next day without a reason."
        },
        {
          "label": "Reschedules",
          "text": "Rebooking continues; one commenter says some new dates now run to March 2027."
        },
        {
          "label": "Second interviews",
          "text": "An applicant approved verbally in August 2026 got a re-interview for February 2027, and told me by email. On Reddit, an applicant refused under 221(g) for a joint sponsor at a 12 August 2026 interview reported a second interview on 4 March 2027."
        },
        {
          "label": "Outcomes",
          "text": "An EB-3 applicant rebooked from 25 November was interviewed on 1 December and had the visa back by 4 December."
        }
      ],
      "sources": [
        {
          "label": "London Interview movement - IR1 first interview date",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1yf6a32/london_interview_movement_ir1_first_interview_date/"
        },
        {
          "label": "US Embassy London – IR1/CR1 interview appointment availability issues",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1yaihf3/us_embassy_london_ir1cr1_interview_appointment/"
        },
        {
          "label": "Appointment Rescheduled (London)",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1yck5ec/appointment_rescheduled_london/"
        },
        {
          "label": "K-1 Visa London – Document Review with Missing Documents",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1ydvf9p/k1_visa_london_document_review_with_missing/"
        }
      ]
    },
    {
      "id": "af094891fb",
      "date": "2026-12-04",
      "added": "2026-12-05T22:11:58Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Government tells the court how far reconsideration of pause refusals has got",
      "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/?order_by=desc#entry-147",
      "note": "By 3 December 2026 officers had made a new decision on 6,106 of about 44,274 pause refusals. For newer figures, see [the first weekly report](/news#05bc569d6c). If the pause was your only refusal reason, see [a pause-only 221(g)](/guide/interview/reinterview#pause-only).",
      "points": [
        {
          "label": "The decisions",
          "text": "3,932 were approved. 2,174 were refused again, including 221(g) refusals for documents, medicals or extra vetting."
        },
        {
          "label": "The total",
          "text": "About 44,274 is up from the government's earlier estimate of 43,000."
        },
        {
          "label": "When posts were told",
          "text": "Verbally on 22–23 August 2026, and in writing only on 10 September 2026 (cable [26 STATE 88862](/news#pause-rescinded))."
        },
        {
          "label": "What it could not say",
          "text": "It could not give reliable interview figures, and could not say what individual applicants were told."
        },
        {
          "label": "Where to read it",
          "text": "The government was answering [the judge's six questions](/news#fae42f7d2f). The answers are in ECF 147, a sworn declaration of John Armstrong of the Bureau of Consular Affairs."
        }
      ]
    },
    {
      "id": "nvc-slowdown-2026-12",
      "date": "2026-12-01",
      "added": "2026-12-01T15:40:58Z",
      "type": "official",
      "source": "US Department of State",
      "title": "Why NVC's document review is slowing down",
      "url": "https://travel.state.gov/content/travel/en/us-visas/immigrate/nvc-timeframes.html",
      "note": "On 28 December 2026 NVC's document review wait was 79 days. The most likely cause is volume: many more families became eligible to submit documents at once. This is my reading of the timing, not an NVC statement. See also the [glossary](/glossary) and [NVC step by step](/guide/nvc).",
      "points": [
        {
          "label": "How the wait grew",
          "text": "It went from 69 days on 26 October 2026 to 74 days on 30 November 2026, held at 74 days on 7, 14 and 21 December 2026, and rose to 79 days on 28 December 2026."
        },
        {
          "label": "Who became eligible",
          "text": "Between the July and December 2026 visa bulletins, the State Department moved F4 forward almost four years, F1, F2B and F3 about three years each, and F2A to effectively current."
        },
        {
          "label": "Why spouse cases wait too",
          "text": "Those submissions join the same NVC review queue as spouse (CR1/IR1) cases. NVC doesn't publish its queue by category."
        },
        {
          "label": "The F categories",
          "text": "US citizens and green card holders can sponsor some relatives through five family preference categories: F1, F2A, F2B, F3 and F4."
        },
        {
          "label": "Sponsored by a US citizen",
          "text": "F1 is for unmarried sons and daughters (21 or over), F3 for married sons and daughters, and F4 for brothers and sisters of adult citizens."
        },
        {
          "label": "Sponsored by a green card holder",
          "text": "F2A is for spouses and children under 21, and F2B for unmarried sons and daughters (21 or over)."
        },
        {
          "label": "Why there is a line",
          "text": "Congress limits family preference visas to 226,000 a year, and no single country can use more than 7% of the total. When more families apply than the limit allows, they wait in line."
        },
        {
          "label": "Countries with their own column",
          "text": "China (mainland born), India, Mexico and the Philippines have so many applicants that each gets its own column with longer waits. Everyone else shares the worldwide column."
        },
        {
          "label": "Who has no line",
          "text": "Spouses, parents and unmarried children under 21 of US citizens are immediate relatives (IR1/CR1, IR5, IR2/CR2). They have no annual limit and no wait in the visa bulletin."
        },
        {
          "label": "Priority date",
          "text": "Your place in line is your priority date, the date USCIS received your I-130."
        },
        {
          "label": "The two cut-off dates",
          "text": "Each month the visa bulletin gives a cut-off date for each category and country, in two charts. Once your priority date is earlier than the Dates for Filing cut-off, NVC invites you to pay fees and submit documents. Once it is earlier than the Final Action Date, a visa can be issued and the embassy can schedule your interview."
        },
        {
          "label": "What \"current\" means",
          "text": "\"Current\" (shown as \"C\") means that chart has no line this month: any priority date qualifies."
        },
        {
          "label": "Why dates move",
          "text": "The State Department moves dates forward when it expects spare visas and backwards (\"retrogression\") when demand outruns the limit."
        },
        {
          "label": "What moved, July to December 2026",
          "text": "Final action dates in the worldwide column, which China matches: F1 1 February 2018 to 22 January 2021; F2A 1 January 2025 to 22 November 2026; F2B 22 November 2017 to 22 August 2020; F3 15 April 2012 to 22 October 2015; F4 1 January 2009 to 22 October 2012."
        },
        {
          "label": "India",
          "text": "It matched the worldwide column for F1 to F3. Its F4 moved about three months, from 1 November 2006 to 15 February 2007."
        },
        {
          "label": "Mexico",
          "text": "Its F2A moved to 22 May 2026. Its F1, F2B and F3 moved about 10 to 15 months each, and its F4 moved two weeks, to 22 April 2001."
        },
        {
          "label": "The Philippines",
          "text": "It matched the worldwide F2A date. Its F4 moved almost two years, to 15 May 2009, and its F1, F2B and F3 moved four to six months each."
        },
        {
          "label": "F2A filing dates",
          "text": "F2A Dates for Filing has been current for every country since April 2026, so any approved F2A case can start at NVC straight away."
        },
        {
          "label": "When it moved",
          "text": "The August bulletin took worldwide F2A from 1 January 2025 to 22 July 2026. The September bulletin, published in mid-August, moved F1 to F4 forward by one to two and a half years. The November bulletin added another year to each."
        },
        {
          "label": "Why the State Department moved them",
          "text": "Every bulletin from July to December gives the same reason: \"Immigrant visa issuance rates… have decreased in light of various actions… including Presidential Proclamation 10949 and Presidential Proclamation 10998.\" Applicants from paused countries can't use their share of the annual limit, so the State Department moved dates forward to let families from other countries use it."
        },
        {
          "label": "What NVC's numbers show",
          "text": "On 26 October 2026, NVC was reviewing documents submitted on 18 August 2026, just after the September 2026 bulletin came out. NVC has just reached the first weeks of submissions from newly eligible applicants."
        },
        {
          "label": "How far the review has moved",
          "text": "By 30 November it had reached 17 September, by 7 December, 24 September, by 14 December, 1 October, by 21 December, 8 October, and by 28 December, 10 October (all 2026)."
        },
        {
          "label": "USCIS is still sending cases",
          "text": "On 30 November 2026 and again on 7 December 2026, NVC was creating cases USCIS sent on 2 November 2026."
        },
        {
          "label": "The case creation lag",
          "text": "It grew from 9 days to 35 days by 7 December 2026. Case creation did not move in the week to 7 December 2026, so the lag grew from 28 to 35 days."
        },
        {
          "label": "Case creation sped up, then slipped",
          "text": "By 14 December 2026, NVC had reached cases USCIS sent on 1 December 2026, and the lag fell to 13 days. By 21 December 2026 it had reached cases sent on 14 December 2026, 7 days behind. On 28 December 2026 it was still on cases sent on 14 December 2026, so the lag was back to 14 days."
        },
        {
          "label": "What to watch",
          "text": "If the review wait keeps growing through December and January, the surge explains it. If it holds near 74 days, something else is behind the slowdown. It held at 74 days on 7, 14 and 21 December, then rose to 79 days on 28 December. I will keep reading each weekly update before drawing a conclusion. NVC updates its [timeframes page](https://travel.state.gov/content/travel/en/us-visas/immigrate/nvc-timeframes.html) every week."
        },
        {
          "label": "What it means for you",
          "text": "Plan on about 11 weeks from Submit Documents to DQ. Send complete documents the first time, because an RFE puts your case back in the queue. If your priority date just became current, submit promptly. The December bulletin warns that \"retrogression may be necessary in the upcoming months.\""
        }
      ],
      "sources": [
        {
          "label": "NVC Timeframes (US Department of State)",
          "url": "https://travel.state.gov/content/travel/en/us-visas/immigrate/nvc-timeframes.html"
        },
        {
          "label": "Visa Bulletin (US Department of State)",
          "url": "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin.html"
        }
      ]
    },
    {
      "id": "75ba5ddaea",
      "date": "2026-12-01",
      "added": "2026-12-04T20:05:46Z",
      "type": "official",
      "source": "Cordahi v. Rowlands (D.D.C.)",
      "title": "Court dismisses a family's lawsuit over 18 months in administrative processing",
      "url": "https://www.courtlistener.com/opinion/11184348/cordahi-v-rowlands/",
      "note": "Eighteen months was not long enough to win this case. A federal judge in Washington, DC dismissed a lawsuit asking the court to force a decision on an immediate relative visa application. The judge called the wait \"well within the range of reasonableness\".",
      "points": [
        {
          "label": "This case",
          "text": "The application had been in administrative processing since June 2025, about 18 months."
        },
        {
          "label": "What the judge rejected",
          "text": "The government argued that a consular officer has no duty to decide a case in administrative processing, and that courts can't review consular decisions. The judge disagreed with both."
        },
        {
          "label": "How courts judge a delay",
          "text": "Judges weigh six factors from a 1984 case known as TRAC. Two matter most in visa cases: how long the wait has been, and whether ordering the government to act would just move one family ahead of others waiting in the same line."
        },
        {
          "label": "When the clock starts",
          "text": "Courts count the wait from the government's last action on the case (an interview, a 221(g) refusal, a request for documents), not from when the I-130 was filed."
        },
        {
          "label": "Waits courts called reasonable",
          "text": "In the rulings I read, every recent family visa delay suit in Washington, DC was dismissed."
        },
        {
          "label": "Waiting for an interview",
          "text": "Just over 5 months after medicals ([Al Ibrahim v. Rubio](/news#665b4b62b8), November 2026), and 18 months with no interview scheduled (Niyomwungere v. Blinken, December 2024)."
        },
        {
          "label": "Waiting after a refusal or an interview",
          "text": "9 months after a 221(g) refusal (Sharov v. Rubio, March 2026), 17 months after an interview (Motevali v. Blinken, March 2025), and 26 months after an interview (Ghaffari Ajrabadi v. Rubio, June 2026)."
        },
        {
          "label": "In administrative processing",
          "text": "18 months (this case), 29 months (Shaheen v. Rubio, August 2026), and about 3 years after a 2018 interview (Dastagir v. Pompeo, July 2021)."
        },
        {
          "label": "The rule of thumb judges quote",
          "text": "Courts in Washington, DC repeat that waits of three to five years are often not unreasonable, and waits over five years usually are. The DC appeals court held in 2023 that four and a half years was not unreasonable (Da Costa, an investor visa case that judges now cite in family cases)."
        },
        {
          "label": "When families got further",
          "text": "The cases that survived the government's motion to dismiss did so on something other than length. Surviving dismissal means the case continues, not that the family won."
        },
        {
          "label": "A dispute over priority order",
          "text": "In Ramirez v. Blinken (March 2022) the families alleged the Manila embassy was not following the State Department's own priority order. The oldest case was only 25 months old."
        },
        {
          "label": "A wait for a waiver decision",
          "text": "In Moghaddam v. Pompeo (January 2020) the applicant had waited 14 months after her interview for a decision on a travel ban waiver."
        },
        {
          "label": "What this means for London families",
          "text": "A lawsuit over a wait of less than about three years is very unlikely to succeed in Washington, DC, where most of these suits are filed. This is my reading of published rulings, not legal advice: talk to an immigration attorney about your own case."
        }
      ]
    },
    {
      "id": "fae42f7d2f",
      "date": "2026-11-30",
      "added": "2026-11-30T23:45:01Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Court orders the government to report under oath on reconsidered pause refusals",
      "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.146.0.pdf",
      "note": "A judge ordered the government to explain, under oath, how it is handling refusals caused only by the 75-country pause. It has since answered: see [its figures](/news#af094891fb). The court later [set a deadline](/news#clinic-dec9-deadline). For your own case, see [a pause-only 221(g)](/guide/interview/reinterview#pause-only).",
      "points": [
        {
          "label": "The order",
          "text": "On 30 November 2026 Judge Vargas gave the government until 4 December 2026 to answer six questions in a sworn declaration (ECF 146). She would then decide whether to issue a further order enforcing the August 2026 judgment."
        },
        {
          "label": "The ruling",
          "text": "She asked when consular officers first received it in writing, when posts got written guidance on it and what that said, and whether any post never got it."
        },
        {
          "label": "The counts",
          "text": "For applications refused only because of the pause between 14 January and 21 August 2026, she asked how many posts have reconsidered, approved or refused since the ruling. She also asked how many interviews they have scheduled and held."
        },
        {
          "label": "What applicants were told",
          "text": "She asked whether officers told those applicants, or recorded, that the refusal would get further administrative processing once the pause ended."
        },
        {
          "label": "The government's position",
          "text": "Its 23 October 2026 letter (ECF 132) said it was still reassessing these refusals and asked the court to hold off."
        }
      ]
    },
    {
      "id": "cis-ombudsman-settlement-2026-11",
      "date": "2026-11-30",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "Kennedy Human Rights Center v. DHS (D.D.C.)",
      "title": "CIS Ombudsman lawsuit: settlement talks continue",
      "url": "https://storage.courtlistener.com/recap/gov.uscourts.dcd.279883/gov.uscourts.dcd.279883.90.0_1.pdf",
      "note": "No public notice says the CIS Ombudsman has resumed full case assistance, so use a congressional inquiry instead: see [escalating a delayed I-130](/guide/delayed-i130). The lawsuit over its shutdown is still in settlement talks.",
      "sources": [
        {
          "label": "Joint status report (ECF 92, 30 December 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.dcd.279883/gov.uscourts.dcd.279883.92.0.pdf"
        },
        {
          "label": "Joint status report (ECF 87, 31 July 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.dcd.279883/gov.uscourts.dcd.279883.87.0.pdf"
        },
        {
          "label": "Docket",
          "url": "https://www.courtlistener.com/docket/69938653/kennedy-human-rights-center-v-us-department-of-homeland-security/"
        }
      ],
      "points": [
        {
          "label": "Where the case stands",
          "text": "The judge heard both sides' summary judgment motions on 1 July 2026, sent them to settlement talks and paused the case on 31 July 2026. The court has not ruled on the shutdown."
        },
        {
          "label": "The latest report",
          "text": "On 30 December 2026 the parties again called the talks \"productive\" and proposed to report again by 29 January 2027 (ECF 92)."
        }
      ]
    },
    {
      "id": "d5acbd1c6c",
      "date": "2026-11-30",
      "added": "2026-12-03T02:51:55Z",
      "type": "community",
      "source": "Reddit: r/K1VisaInfo, r/NationalVisaCenter and others",
      "title": "London: 23–30 November. Expedited case reaches London but gets no interview date",
      "url": "",
      "note": "No one reported a first interview letter from NVC this week. Rebooked interviews are still ending in visas, while some applicants are being asked for more financial evidence. These are member reports, not an embassy announcement.",
      "period": {
        "from": "2026-11-23",
        "to": "2026-11-30"
      },
      "points": [
        {
          "label": "Expedites",
          "text": "An approved medical expedite did not bring an interview date straight away."
        },
        {
          "label": "Overlap with last time",
          "text": "This overlaps with the 16–26 November 2026 roundup, so the points say what is new."
        },
        {
          "label": "The expedited case",
          "text": "New: an IR-1 applicant whose medical expedite was approved on 25 November 2026 had the case sent to London that day. On 30 November 2026 the embassy confirmed receipt and sent interview instructions, but gave no date and the appointment portal showed none available."
        },
        {
          "label": "Direct consular filing",
          "text": "An applicant with an approved I-130 says the portal has shown the same message every day for over a month."
        },
        {
          "label": "K-1 slots",
          "text": "Mixed for K-1s, who book their own. Most still see none, but one commenter says they found one by checking on a Wednesday at 1pm. Another in a UK thread has a December 2026 interview after the case went in transit in October 2026 (embassy not stated)."
        },
        {
          "label": "Still waiting for a letter",
          "text": "Continuing: an applicant DQ'd in July 2026 is still waiting."
        },
        {
          "label": "Why cases are waiting",
          "text": "The embassy has not said why. The only official reason on record comes from the State Department's court filings: each post must finish [in-person public charge training](/news#training-cable) before it processes new cases."
        },
        {
          "label": "Reschedules",
          "text": "New: one commenter says some November and December 2026 interviews have been moved to February 2027; that is secondhand and unconfirmed. Continuing: a K-1 applicant at London confirmed an October 2026 interview moved to December 2026."
        },
        {
          "label": "A new date after an email",
          "text": "New: an F2A applicant whose 27 August 2026 interview was canceled heard nothing from the Visa Information Unit for over a month. They emailed the address that had sent the first appointment and had a new date within two days. That is one person's experience."
        },
        {
          "label": "An F2A approval",
          "text": "New: that F2A applicant (DQ 20 February 2026) was interviewed on 5 November 2026 and told they were approved. The applicant said the officer hit a technical problem submitting the approval, as happened with others."
        },
        {
          "label": "What CEAC showed",
          "text": "It stayed on Ready, showed Administrative Processing on 20 November 2026 and Issued on 21 November 2026. The passport arrived on 27 November 2026."
        },
        {
          "label": "K-1 visas",
          "text": "Continuing: K-1 applicants with November 2026 interviews report visas issued, including one interviewed on 13 November 2026."
        },
        {
          "label": "A second K-1 refused under 221(g)",
          "text": "New: this London applicant was refused around 23 November 2026, for more on assets, savings and a US employment plan. London kept the passport and said emailed evidence would take 1–2 days to process. No result had been reported by 29 November 2026."
        },
        {
          "label": "The first K-1",
          "text": "The K-1 refused under 221(g) and reported last week got the passport back instead. Both said the instructions were vague about what to bring."
        },
        {
          "label": "Over 140 days in 221(g)",
          "text": "One case has now waited that long, and a lawyer is trying to find the right embassy address for an inquiry."
        }
      ],
      "sources": [
        {
          "label": "IR-1 London: medical expedite approved but no interview appointments",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1y968ul/"
        },
        {
          "label": "F2A London: visa in hand",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1y8ghps/"
        },
        {
          "label": "K-1 interview: embassy needs more documentation",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1y4aoxr/"
        },
        {
          "label": "K-1 fiancé visa: London embassy appointment",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1y3sp7j/"
        },
        {
          "label": "K-1 visa UK to US timeline",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1y6c9ui/"
        },
        {
          "label": "London embassy lawyer (221(g) over 140 days)",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1y7mp9i/"
        }
      ]
    },
    {
      "id": "c21373f918",
      "date": "2026-11-26",
      "added": "2026-11-26T15:36:40Z",
      "type": "community",
      "source": "Reddit: r/K1VisaInfo, r/NationalVisaCenter",
      "title": "London: 16–26 November. Rebooked interviews keep getting approved; no first interview letters yet",
      "url": "",
      "note": "London is still working through the interviews it canceled in the autumn, and most that went ahead this fortnight ended in approval. No one has reported a first interview letter for a case waiting at NVC. These are member reports, not an embassy announcement.",
      "period": {
        "from": "2026-11-16",
        "to": "2026-11-26"
      },
      "points": [
        {
          "label": "First interview letters",
          "text": "Still no reports of one. Applicants DQ'd in June and July 2026 posted on 20 and 25 November 2026 that they are still waiting."
        },
        {
          "label": "K-1 slots",
          "text": "K-1 cases newly sent to London (shown as Ready in CEAC from 13 November 2026) have no dates. One commenter passed on a report that there are no new appointment slots through February 2027; that is unconfirmed."
        },
        {
          "label": "NVC review",
          "text": "One applicant said NVC is taking about 70 days to DQ."
        },
        {
          "label": "Why cases are waiting",
          "text": "The embassy has not said why. The only official reason on record comes from the State Department's court filings: each post must finish [in-person public charge training](/news#training-cable) before it processes new cases."
        },
        {
          "label": "Reschedules",
          "text": "Interviews first set for September and rebooked for 13 November mostly went ahead, though some were moved again to January, as reported last week. One applicant whose 13 October interview was rebooked for 10 December is still waiting to see if it holds."
        },
        {
          "label": "Outcomes",
          "text": "Approvals continue for rebooked interviews, including a spouse visa on 17 November 2026 (collected from the courier three days later) and K-1 visas issued around 24 and 25 November 2026."
        },
        {
          "label": "What CEAC shows after approval",
          "text": "It often flips between Administrative Processing and Approved for several days before Issued. One 13 November 2026 interview showed Issued about a week later."
        },
        {
          "label": "After a 221(g)",
          "text": "One applicant who resent their passport on 10 November 2026 after a 221(g) was still in administrative processing nine days later."
        },
        {
          "label": "What officers ask",
          "text": "Officers are asking about job, education, work history, debts, savings and assets, and US health insurance plans, and asking for proof of each answer."
        },
        {
          "label": "Refusals",
          "text": "A K-1 was refused under 221(g) around 24 November 2026 for more detail on the sponsor's assets and a budgeted plan for the beneficiary's education. Commenters report UK applicants previously on Universal Credit and out of work receiving 212(a)(4) refusals."
        },
        {
          "label": "Still in 221(g)",
          "text": "Cases held since June 2026 still have no decision, and some expect a second interview under the new rules."
        }
      ],
      "sources": [
        {
          "label": "Visa interview questions: London Embassy",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1y18egy/"
        },
        {
          "label": "K-1 interview: embassy needs more documentation",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1y4aoxr/"
        },
        {
          "label": "K-1 fiancé visa: London embassy appointment",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1y3sp7j/"
        },
        {
          "label": "London 221(g) passport return timeline",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1y0hcap/"
        },
        {
          "label": "Second interview: London Embassy",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1xzse3v/"
        },
        {
          "label": "Concerns about being denied: US petitioner, UK beneficiary",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1y597ee/"
        }
      ]
    },
    {
      "id": "8065982780",
      "date": "2026-11-23",
      "added": "2026-11-26T15:36:40Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "CLINIC plaintiffs ask the court to pause the public charge cables while the case goes on",
      "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.140.0.pdf",
      "note": "Nothing changes for applicants until the court rules. It had not ruled by 31 December 2026. The plaintiffs want the public charge cables paused until the case is decided. See [public charge](/public-charge) and [why new interviews are waiting](/news#34a0db3234).",
      "points": [
        {
          "label": "The request",
          "text": "On 23 November 2026 the plaintiffs asked the court for a preliminary injunction and a stay (ECF 140–142)."
        },
        {
          "label": "What they want paused",
          "text": "The November 2025 public charge cable, the extra manager review of approvals, and the 2026 cables requiring the public charge worksheet and training ([26 STATE 80666](/news#pc-worksheet), [86164](/news#training-cable), [88862](/news#pause-rescinded) and [89798](/news#pause-queue))."
        },
        {
          "label": "What else the order would do",
          "text": "It would stop officers discounting an I-864 because a sponsor has received benefits. It would also bar repeat interviews and delays based only on those cables, and require affected refusals to be reconsidered."
        },
        {
          "label": "Where it stands",
          "text": "The government answered on 17 December 2026: see [what it said](/news#clinic-ecf165-worksheet-viu). The plaintiffs replied on 30 December 2026 (ECF 171)."
        }
      ]
    },
    {
      "id": "i130-signs-of-recovery",
      "date": "2026-11-16",
      "added": "2026-11-16T20:09:34Z",
      "type": "community",
      "source": "Track My Visa",
      "title": "I-130 Immediate Relative Consular Processing shows signs of recovery",
      "url": "https://trackmyvisa.com/blog/i130-ir-consular-processing-shows-signs-of-recovery",
      "note": "If your IR consular I-130 is pending, keep planning around a long wait: estimates stay broad for now. [Track My Visa](https://trackmyvisa.com/) sees steady USCIS activity on these cases again, but still well below normal. See [the I-130 stage](/guide/i130#i130-status).",
      "points": [
        {
          "label": "Front of the line",
          "text": "It was stuck for about nine months at priority dates around 25 February 2025. By 19 November 2026 [Track My Visa](https://trackmyvisa.com/) reported USCIS approving priority dates around 6 March 2025."
        },
        {
          "label": "Weekly moves",
          "text": "Among cases filed 1 January to 15 March 2025, weekly moves out of Received went from 0–6 in September 2026 to 22 and 19 in the first two weeks of November 2026."
        },
        {
          "label": "Not confirmed by USCIS",
          "text": "Unofficial reports say USCIS field offices have started deciding these petitions. Recent approvals came from members near 16 field offices."
        },
        {
          "label": "How you can help",
          "text": "Add your field office to your [Track My Visa](https://trackmyvisa.com/) dashboard. Find it with the [USCIS field office locator](https://www.uscis.gov/about-us/find-a-uscis-office/field-offices)."
        }
      ]
    },
    {
      "id": "8d5f5a83f1",
      "date": "2026-11-15",
      "added": "2026-11-15T19:36:47Z",
      "type": "community",
      "source": "Reddit: r/NationalVisaCenter, r/K1VisaInfo and others",
      "title": "London this week: 8–15 November. Some rebooked interviews pushed again to January",
      "url": "",
      "note": "London is still working through interviews it canceled in September. This week some of those rebooked November dates were moved again, to early January. Interviews that went ahead mostly ended in approval, with public charge now a regular topic. These are member reports, not an embassy announcement.",
      "period": {
        "from": "2026-11-08",
        "to": "2026-11-15"
      },
      "points": [
        {
          "label": "Interview letters",
          "text": "London has not sent new interview letters since 14 July 2026, and no one reported one this week for a case waiting at NVC. Applicants DQ'd in June 2026 say they are still waiting, even though the scheduling tool lists June 2026 DQs for immediate relatives."
        },
        {
          "label": "Why cases are waiting",
          "text": "The embassy has not said why. The only official reason on record comes from the State Department's court filings: each post must finish [in-person public charge training](/news#training-cable) before it processes new cases."
        },
        {
          "label": "Direct consular filing",
          "text": "Some petitioners guess London will clear its rebooking backlog before it takes new filings; that is their guess, not an embassy statement."
        },
        {
          "label": "Interviews moved again",
          "text": "Several K-1 and spousal applicants whose September 2026 interviews had been rebooked for 12 or 13 November 2026 were emailed, a day or two before, that the date had moved again to early January 2027."
        },
        {
          "label": "Interviews that went ahead",
          "text": "Others with 13 November 2026 dates still had their interviews and said only one window was open."
        },
        {
          "label": "Leave time for your medical results",
          "text": "Two applicants were turned away or rescheduled because their medical results had not reached the embassy. The panel physician allows 5 working days for results to arrive, so leave at least that between the medical and the interview."
        },
        {
          "label": "Outcomes",
          "text": "Applicants with rebooked September interviews reported approvals this week, including an IR-1 on 9 November. Approved cases typically spend 2 to 5 working days in administrative processing before CEAC shows Issued. One applicant interviewed on 6 November had their passport posted on 12 November."
        },
        {
          "label": "What officers ask",
          "text": "Officers are asking about housing plans, health insurance, savings and work plans. One IR-1 applicant was approved with only a savings statement."
        },
        {
          "label": "Refusals",
          "text": "At least two applicants were refused on public charge grounds (212(a)(4)), including an IR-1 family of five relying on a joint sponsor near the minimum. One K-1 was given a 221(g) for insurance and job-search evidence."
        },
        {
          "label": "Still in 221(g)",
          "text": "Cases put in 221(g) in June to August 2026 report little movement after 4 to 5 months, though one August 2026 K-1 was automatically scheduled for a re-interview in late November 2026."
        }
      ],
      "sources": [
        {
          "label": "It was moved.... again",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1xsn3lj/it_was_moved_again/"
        },
        {
          "label": "London new interviews",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1xv9p6m/london_new_interviews/"
        },
        {
          "label": "London IR1 interview complete",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1xrrpwy/london_ir1_interview_complete/"
        },
        {
          "label": "Husband's IR-1 refused due to public charge",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1xssq6h/husbands_ir1_refused_due_to_public_charge/"
        },
        {
          "label": "Fiancé went to London K-1 interview, turned away",
          "url": "https://www.reddit.com/r/K1VisaInfo/comments/1xro25n/fiance_went_to_london_k1_interview_turned_away/"
        },
        {
          "label": "London IR1/CR1: latest DQ dates receiving interview letters",
          "url": "https://www.reddit.com/r/NationalVisaCenter/comments/1xwa498/london_ir1cr1_latest_dq_dates_receiving_interview/"
        }
      ]
    },
    {
      "id": "visa-bulletin-2026-12",
      "date": "2026-11-13",
      "added": "2026-11-27T23:56:13Z",
      "type": "official",
      "source": "US Department of State",
      "title": "Visa Bulletin for December 2026",
      "url": "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin.html",
      "note": "If you hold a green card and are sponsoring your spouse or child (F2A), filing dates are current, so they can start at NVC once the I-130 is approved. The points explain the words you will see on forums. See also the [glossary](/glossary) and [what changes when you become a citizen](/naturalization/after-citizenship#f2b).",
      "points": [
        {
          "label": "F2A this month",
          "text": "The final action date is 22 November 2026 for every country except Mexico (22 May 2026). F2A covers spouses and children of green card holders."
        },
        {
          "label": "Dates may move back",
          "text": "The State Department warns that dates may move backwards in the coming months to keep visa numbers within the annual limits."
        },
        {
          "label": "Priority date (PD)",
          "text": "Your place in the queue. It is the date USCIS received the I-130, printed on the receipt notice (NOA1). Each month the bulletin gives a cut-off date for every category and country. When forum posts say \"my PD is current\", they mean their priority date is earlier than the cut-off date in their row."
        },
        {
          "label": "Final Action Date (FAD)",
          "text": "The chart that decides when a visa can actually be issued. Your case can only be scheduled for an interview once your priority date is earlier than this date. December: F2A 22 November 2026 (Mexico 22 May 2026); F2B 22 August 2020 (Mexico 15 May 2010, Philippines 1 October 2013)."
        },
        {
          "label": "Dates for Filing (DFF)",
          "text": "The earlier chart. Once your priority date is earlier than this date, NVC invites you to pay the fees and submit the DS-260 and documents, so the case is ready when the final action date reaches you."
        },
        {
          "label": "Filing dates in December 2026",
          "text": "F2A is \"C\" for every country. F2B is 1 September 2020 (Mexico 22 March 2011, Philippines 1 October 2014)."
        },
        {
          "label": "Relatives already in the US",
          "text": "If they are applying to adjust status, check [uscis.gov/visabulletininfo](https://www.uscis.gov/visabulletininfo), where USCIS says each month which of the two charts it accepts."
        },
        {
          "label": "Current (\"C\")",
          "text": "\"C\" means there is no waiting line in that chart this month: any priority date qualifies. Because F2A filing dates are current, every F2A case can start its NVC paperwork as soon as the I-130 is approved."
        },
        {
          "label": "Chargeability",
          "text": "Which column you use is set by the beneficiary's country of birth, not their nationality or where they live. This is called chargeability."
        },
        {
          "label": "ROW (rest of world)",
          "text": "Only China (mainland born), India, Mexico and the Philippines have their own columns. Everyone else uses the column headed \"All Chargeability Areas Except Those Listed\", which forums call ROW. Someone born in the UK uses ROW."
        },
        {
          "label": "Exempt from and subject to the per-country limit",
          "text": "This applies only to F2A. Three quarters of F2A visa numbers ignore the cap on how many visas one country can use (exempt); the rest count toward it (subject)."
        },
        {
          "label": "Why Mexico's F2A date is earlier",
          "text": "In December 2026, applicants from every country can use the exempt numbers if their priority date is before 22 May 2026. Applicants from every country except Mexico can also use the remaining numbers up to 22 November 2026."
        },
        {
          "label": "Retrogression",
          "text": "When a date moves backwards. A case that is current one month can fall behind the next, so being current is not a promise of a visa. If your date is current, finish your NVC documents promptly."
        },
        {
          "label": "Why it may happen",
          "text": "The bulletin says dates were moved forward in recent months because fewer immigrant visas are being issued under Proclamations 10949 and [10998](/news#proclamation-10998-2026-01). It says retrogression may be needed in the coming months."
        },
        {
          "label": "If you become a US citizen",
          "text": "When a green card holder naturalizes, the petition converts automatically. An F2A spouse or child under 21 becomes an immediate relative, with no bulletin wait."
        },
        {
          "label": "Children on a spouse's petition",
          "text": "Children listed only as derivatives on a spouse's F2A petition need their own I-130."
        },
        {
          "label": "F2B sons and daughters",
          "text": "They move to F1, unmarried son or daughter of a citizen, and can ask to stay in F2B if that line is faster. In December 2026, F1 (22 January 2021) is ahead of F2B (22 August 2020) for ROW."
        }
      ],
      "sources": [
        {
          "label": "Visa Bulletin (US Department of State)",
          "url": "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin.html"
        },
        {
          "label": "Adjustment of status filing charts (USCIS)",
          "url": "https://www.uscis.gov/visabulletininfo"
        }
      ]
    },
    {
      "id": "665b4b62b8",
      "date": "2026-11-12",
      "added": "2026-12-04T20:05:46Z",
      "type": "official",
      "source": "Al Ibrahim v. Rubio (D.D.C.)",
      "title": "Court dismisses a family's lawsuit over a five-month wait for an interview",
      "url": "https://www.courtlistener.com/opinion/11060344/al-ibrahim-v-rubio/",
      "note": "Suing over a five-month wait for an interview did not work for this family. A federal judge in Washington, DC dismissed the case and called the wait \"simply not long enough\". See [what other courts have decided](/news#75ba5ddaea).",
      "points": [
        {
          "label": "The case",
          "text": "The family was waiting for an immigrant visa interview at the US Embassy in Riyadh."
        },
        {
          "label": "How the court counted",
          "text": "It started from the government's last action, an email telling them to schedule once their medical results were uploaded. That made the wait just over five months."
        },
        {
          "label": "Earlier rulings",
          "text": "The judge cited cases where 9 and 17 months also failed."
        },
        {
          "label": "The judge's other reasons",
          "text": "The judge accepted the US conflict with Iran as a reason for the Riyadh embassy's pace. Ordering an interview would also only move this family ahead of others waiting in the same position."
        }
      ]
    },
    {
      "id": "i130-renewed-activity",
      "date": "2026-11-11",
      "added": "2026-11-15T19:48:35Z",
      "type": "community",
      "source": "Track My Visa",
      "title": "Early signs of renewed I-130 activity at the front of the line",
      "url": "https://trackmyvisa.com/i130",
      "note": "Plan around the stall: many of these cases still have no decision. [Track My Visa](https://trackmyvisa.com/) reports more activity on IR consular I-130s, but has not moved its front-of-line estimate. For newer figures, see [the 16 November 2026 item](/news#i130-signs-of-recovery). See also [the I-130 stage](/guide/i130#i130-status).",
      "points": [
        {
          "label": "Where the activity is",
          "text": "At the old front of the line, priority dates around 25 February 2025."
        },
        {
          "label": "Not confirmed by USCIS",
          "text": "[Track My Visa](https://trackmyvisa.com/) has heard unofficially that some USCIS field offices have started processing these cases."
        },
        {
          "label": "How you can help",
          "text": "If you have an IR consular I-130 pending, add your USCIS field office to your [Track My Visa](https://trackmyvisa.com/) dashboard."
        }
      ]
    },
    {
      "id": "34a0db3234",
      "date": "2026-11-06",
      "added": "2026-11-15T20:00:19Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "CLINIC lawsuit now challenges the public charge cables behind interview delays",
      "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.134.0.pdf",
      "note": "Nothing changes for applicants yet: the court has not ruled on the new claims. The lawsuit now challenges the public charge cables as well as the 75-country pause. See [public charge](/public-charge).",
      "points": [
        {
          "label": "The filing",
          "text": "On 6 November 2026 the plaintiffs filed an amended complaint (ECF 134), which the court allowed on 21 October 2026. Eleven plaintiffs joined and three withdrew."
        },
        {
          "label": "The first cable it challenges",
          "text": "The November 2025 cable set the State Department's public charge standards."
        },
        {
          "label": "The 2026 cables it challenges",
          "text": "The August and September 2026 cables require the public charge worksheet and the in-person training ([26 STATE 80666](/news#pc-worksheet), [86164](/news#training-cable), [88862](/news#pause-rescinded) and [89798](/news#pause-queue))."
        },
        {
          "label": "What else it challenges",
          "text": "The extra manager review of approvals."
        },
        {
          "label": "What it asks for",
          "text": "It asks the court to set these aside and order posts to resume case-by-case decisions."
        }
      ]
    },
    {
      "id": "reddit-2026-10-23-reschedules",
      "date": "2026-10-23",
      "added": "2026-10-23T19:06:51Z",
      "type": "community",
      "source": "r/NationalVisaCenter",
      "title": "London emails new dates for interviews canceled in September and October",
      "url": "https://www.reddit.com/r/NationalVisaCenter/",
      "note": "Applicants report September interviews moved to November and October interviews moved to December. These are member reports, not an embassy announcement."
    },
    {
      "id": "clinic-defer",
      "date": "2026-10-23",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Department asks the court to hold off on deadlines",
      "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/",
      "note": "The Department told the court its review instructions have not changed and asked it not to set deadlines during the stay (ECF 132). The court has not ruled."
    },
    {
      "id": "london-pc-refusal",
      "date": "2026-10-22",
      "added": "2026-11-15T19:48:35Z",
      "type": "community",
      "source": "Applicant report",
      "title": "London issues a public charge refusal under 212(a)(4)",
      "url": "/public-charge/refused#refused",
      "note": "A London applicant received a 212(a)(4) refusal form, so London has refused at least one applicant as likely to become a public charge. The form gives no reason. These are member reports, not an embassy announcement."
    },
    {
      "id": "ca2-stay",
      "date": "2026-10-19",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (2d Cir.)",
      "title": "Second Circuit temporarily stays the order on individual refusals",
      "url": "https://www.courtlistener.com/docket/74793181/catholic-legal-immigration-network-inc-v-rubio/",
      "note": "The Second Circuit temporarily stayed the part of the judgment that set aside individual refusals, while it decides the government's stay motion (ECF 126). The policy itself stays vacated: no post may apply the pause."
    },
    {
      "id": "clinic-deadline-hearing",
      "date": "2026-10-14",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Court hears argument on a deadline for pause cases",
      "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/",
      "note": "The court heard argument on whether to set a deadline for deciding pause cases."
    },
    {
      "id": "pause-resumed",
      "date": "2026-10-05",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "All posts have resumed pause cases, which skip in-person training",
      "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/",
      "note": "The Department told the court that every immigrant visa post has resumed pause cases, and that pause cases are exempt from the in-person part of the public charge training. Between 21 August and 30 September officers decided about 706 pause cases again: roughly 318 approved, 388 refused (status report, ECF 96)."
    },
    {
      "id": "london-pause-approval",
      "date": "2026-10-02",
      "added": "2026-11-15T19:48:35Z",
      "type": "community",
      "source": "Member report",
      "title": "London approves a pause case refused in May",
      "url": "",
      "note": "A member refused under the pause in May 2026 was called back to London and approved (member-reported, 1 case). This is not an embassy announcement."
    },
    {
      "id": "ca2-stay-motion",
      "date": "2026-09-28",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (2d Cir.)",
      "title": "Government asks the Second Circuit for a stay",
      "url": "https://www.courtlistener.com/docket/74793181/catholic-legal-immigration-network-inc-v-rubio/",
      "note": "The government asked the Second Circuit to stay the CLINIC judgment while it appeals."
    },
    {
      "id": "clinic-no-pause",
      "date": "2026-09-25",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Court refuses to pause its judgment and asks about deadlines",
      "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/",
      "note": "On 24 September the court ordered the government to explain why it should not set a deadline for deciding pause cases (ECF 108). On 25 September it refused to pause its judgment (ECF 109)."
    },
    {
      "id": "london-first-pause-callback",
      "date": "2026-09-23",
      "added": "2026-11-15T19:48:35Z",
      "type": "community",
      "source": "Applicant reports",
      "title": "London emails the first reported pause case an interview date",
      "url": "",
      "note": "The first reported London pause case was emailed a new interview date. These are member reports, not an embassy announcement."
    },
    {
      "id": "pause-queue",
      "date": "2026-09-21",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "Visa Office",
      "title": "Queue order set for pause cases",
      "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/",
      "note": "Cable 26 STATE 89798 (14 September) expanded daily manager review, and a Visa Office message of 21 September set the order: named plaintiffs and Chief of Mission exception cases first, then everyone else by refusal date. Approved cases get a further review (IVAR) before the visa prints. Both were filed in CLINIC (ECF 114-2, 114-3). See [who goes first](/guide/interview/reinterview#pause-only)."
    },
    {
      "id": "uscis-processing-times-gap-2026-09",
      "date": "2026-09-17",
      "added": "2026-12-02T15:58:27Z",
      "type": "press",
      "source": "mandamus.live",
      "title": "USCIS republishes processing times after about 60 days without updates",
      "url": "https://mandamus.live/",
      "note": "Independent trackers recorded USCIS resuming updates to its processing-times page on 17 September after a gap of about 60 days. I found no USCIS notice explaining the gap. USCIS posts no wait time for a standalone I-130 at a field office, where most consular cases now sit.",
      "sources": [
        {
          "label": "Integra Strategic Advisors, November 2026",
          "url": "https://integrastrategicadvisors.substack.com/p/uscis-processing-times-november-2026"
        },
        {
          "label": "USCIS case processing times",
          "url": "https://egov.uscis.gov/processing-times/"
        }
      ]
    },
    {
      "id": "pause-rescinded",
      "date": "2026-09-10",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "Cable 26 STATE 88862",
      "title": "State Department rescinds the pause; government appeals",
      "url": "https://www.courtlistener.com/docket/73529774/medani-v-trump/",
      "note": "No one may be refused under 221(g) because of the pause anymore. Cable 26 STATE 88862 rescinds it in full. The same day, the government appealed CLINIC to the Second Circuit. See [a pause-only 221(g)](/guide/interview/reinterview#pause-only).",
      "points": [
        {
          "label": "What posts must do",
          "text": "Work pause refusals oldest first, and complete the public charge worksheet in every case."
        },
        {
          "label": "What you should receive",
          "text": "Posts must write to applicants for anything missing, including new medicals. They must give the specific reason for any fresh 221(g)."
        },
        {
          "label": "Where to read it",
          "text": "The cable was filed in Medani v. Trump (ECF 95-1)."
        }
      ]
    },
    {
      "id": "pause-43000",
      "date": "2026-09-08",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Department reports more than 43,000 pause refusals",
      "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/",
      "note": "The Department told the court that more than 43,000 applications were refused under the pause. It has given no date for finishing them. (Later corrected to about 44,274: see the 4 December 2026 item.)"
    },
    {
      "id": "training-cable",
      "date": "2026-09-01",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "Cable 26 STATE 86164",
      "title": "Every consular section must finish in-person public charge training",
      "url": "https://www.courtlistener.com/docket/73529774/medani-v-trump/",
      "note": "Cable 26 STATE 86164 sets four public charge training requirements, and each consular section must finish in-person training before it processes immigrant visas. This is why new interviews are waiting. The cable was filed in Medani v. Trump (ECF 115-2). See [why pause cases move and new interviews do not](/guide/interview/reinterview#pause-only)."
    },
    {
      "id": "clinic-aug31",
      "date": "2026-08-31",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Status conference: remanded cases should not face new public charge requirements",
      "url": "https://www.courtlistener.com/docket/72218277/catholic-legal-immigration-network-inc-v-rubio/",
      "note": "Judge Vargas said remanded cases should not face new public charge requirements. Government counsel agreed, but said some cases need re-evaluation and many will need new interviews, medicals and police certificates. This account paraphrases notes of the public call, checked against the filings."
    },
    {
      "id": "official-2026-08-27-house-members-press-uscis-over-inaccurat",
      "date": "2026-08-27",
      "added": "2026-12-01T03:34:47Z",
      "type": "official",
      "source": "Rep. Bill Foster and 71 House members",
      "title": "House members press USCIS over inaccurate and generic replies to congressional inquiries",
      "url": "https://foster.house.gov/sites/evo-subsites/foster-evo.house.gov/files/evo-media-document/letter-to-uscis-raising-concerns-about-its-congressional-inquiry-process-1.pdf",
      "note": "72 members say USCIS replies often name the wrong person or repeat boilerplate. Replies now come signed only 'Congressional Liaison' from a no-reply address, so the office must file a new inquiry to ask a follow-up. Your office can still file for you, but the answer may only confirm your case is pending."
    },
    {
      "id": "clinic-enforce",
      "date": "2026-08-26",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Plaintiffs ask the court to enforce the judgment",
      "url": "https://democracyforward.org/wp-content/uploads/2026/08/ECF-86-Mem.-iso-Motion-to-Enforce-1.pdf",
      "note": "The CLINIC plaintiffs filed an emergency motion to enforce the judgment (ECF 86)."
    },
    {
      "id": "clinic-vacated",
      "date": "2026-08-21",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "CLINIC v. Rubio (S.D.N.Y.)",
      "title": "Court strikes down the 75-country immigrant visa pause",
      "url": "https://storage.courtlistener.com/recap/gov.uscourts.nysd.657161/gov.uscourts.nysd.657161.83.0.pdf",
      "note": "The 75-country pause was struck down for everyone, not only the people who sued. That includes refusals made only because of it, though an appeals court later [put that part on hold](/news#ca2-stay). Full explanation: [a pause-only 221(g)](/guide/interview/reinterview#pause-only).",
      "points": [
        {
          "label": "The ruling",
          "text": "In CLINIC v. Rubio the Southern District of New York vacated the pause. Final judgment followed on 24 August 2026."
        },
        {
          "label": "Diversity visas",
          "text": "A separate pause on diversity visas was also struck down. It does not affect family immigrant visas."
        }
      ]
    },
    {
      "id": "pc-worksheet",
      "date": "2026-08-15",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "Cable 26 STATE 80666",
      "title": "Public charge worksheet made mandatory; interviews canceled for training",
      "url": "https://www.courtlistener.com/docket/73529774/medani-v-trump/",
      "note": "Cable 26 STATE 80666 makes a public charge worksheet mandatory in every immigrant visa case. In early August the Department also launched global public charge training and began canceling and rescheduling interviews. The cable was filed in Medani v. Trump (ECF 115-3).",
      "sources": [
        {
          "label": "Fragomen: State Department temporarily pauses immigrant visa interviews worldwide",
          "url": "https://www.fragomen.com/insights/united-states-state-department-temporarily-pauses-immigrant-visa-interviews-worldwide.html"
        },
        {
          "label": "Greenberg Traurig: interviews paused for public charge training",
          "url": "https://www.gtlaw-insidebusinessimmigration.com/public-charge-rule/state-department-pauses-immigrant-visa-interviews-worldwide-as-consular-officers-undergo-new-public-charge-training/"
        },
        {
          "label": "Law and Border: interviews canceled worldwide",
          "url": "https://lawandborder.com/immigrant-visa-interviews-canceled-worldwide-as-officers-trained-on-updated-public-charge-rules/"
        }
      ],
      "tags": [
        "press"
      ]
    },
    {
      "id": "uscis-rfe-policy-2026-08",
      "date": "2026-08-05",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "USCIS",
      "title": "USCIS lets officers deny for missing evidence without asking first",
      "url": "https://www.uscis.gov/newsroom/alerts/uscis-to-reduce-frivolous-immigration-benefits-requests-by-reinforcing-evidence-standards",
      "note": "File a complete I-130 package: officers can deny for missing evidence without asking you for it first. See [how to answer an RFE](/guide/i130/rfe).",
      "sources": [
        {
          "label": "8 CFR 103.2(b)(8)(ii)",
          "url": "https://www.ecfr.gov/current/title-8/section-103.2"
        },
        {
          "label": "The 2007 rule, 72 FR 19100",
          "url": "https://www.govinfo.gov/content/pkg/FR-2007-04-17/html/E7-7228.htm"
        }
      ],
      "points": [
        {
          "label": "What changed",
          "text": "Policy Alert PA-2026-05 ends the 2021 policy that told officers to send a Request for Evidence first."
        },
        {
          "label": "What did not",
          "text": "The power itself is old: the regulation has allowed it since 18 June 2007."
        },
        {
          "label": "Less time to answer",
          "text": "Officers may set RFE deadlines shorter than 12 weeks, and notices mailed abroad no longer get 14 extra days."
        }
      ]
    },
    {
      "id": "i130-field-office-move-2026-06",
      "date": "2026-06-30",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "USCIS",
      "title": "USCIS moves most spouse petitions to field offices without notice",
      "url": "https://www.uscis.gov/tools/reports-and-studies/immigration-and-citizenship-data",
      "note": "USCIS's quarterly data show service centers held 63% of waiting immediate-relative I-130s at the end of March 2026 and 8% at the end of June. Field offices received 97% of new ones from April to June. USCIS has not announced or explained the move, and most families got no notice. See [which office has your petition](/guide/i130).",
      "sources": [
        {
          "label": "Law and Border",
          "url": "https://lawandborder.com/uscis-delays-standalone-i-130-petitions-for-immediate-relatives-by-transferring-them-to-local-field-offices/"
        },
        {
          "label": "VisaVerge",
          "url": "https://www.visaverge.com/uscis/uscis-delays-half-a-million-i-130-petitions-by-routing-them-to-local-field-offices/"
        }
      ],
      "tags": [
        "press"
      ]
    },
    {
      "id": "cis-ombudsman-funding-2026-05",
      "date": "2026-05-12",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "Kennedy Human Rights Center v. DHS (D.D.C.)",
      "title": "DHS tells the court the CIS Ombudsman runs on a reduced budget",
      "url": "https://storage.courtlistener.com/recap/gov.uscourts.dcd.279883/gov.uscourts.dcd.279883.83.0.pdf",
      "note": "DHS says the CIS Ombudsman is \"staffed and functioning in line with the current budget\", after \"significant cuts\". If your I-130 has stalled, see [escalating a delayed I-130](/guide/delayed-i130).",
      "sources": [
        {
          "label": "Plaintiffs' response (ECF 84)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.dcd.279883/gov.uscourts.dcd.279883.84.0.pdf"
        },
        {
          "label": "Plaintiffs' notice on the 2027 budget (ECF 79)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.dcd.279883/gov.uscourts.dcd.279883.79.0.pdf"
        }
      ],
      "points": [
        {
          "label": "The cuts",
          "text": "DHS told the court they came from the 2026 funding law, signed 30 April 2026 (ECF 83). The plaintiffs replied that the cut matches what DHS asked Congress for (ECF 84)."
        },
        {
          "label": "What could come next",
          "text": "The President's 2027 budget proposes eliminating the office (ECF 79)."
        }
      ]
    },
    {
      "id": "official-2026-05-06-representative-tran-raises-alarm-on-cong",
      "date": "2026-05-06",
      "added": "2026-12-01T03:34:47Z",
      "type": "official",
      "source": "Rep. Derek Tran (CA-45)",
      "title": "Representative Tran raises alarm on congressional immigration casework delays",
      "url": "https://tran.house.gov/media/press-releases/representative-tran-raises-alarm-congressional-immigration-casework-delays",
      "note": "Rep. Tran's office says USCIS has not answered its congressional inquiries since January, despite USCIS guidance that they get a reply within 30 days. Expect a congressional inquiry to take longer than it used to."
    },
    {
      "id": "i130-stall-2026-02",
      "date": "2026-02-15",
      "added": "2026-12-02T15:58:27Z",
      "type": "community",
      "source": "Track My Visa; USCIS",
      "title": "USCIS nearly stops deciding I-130s for couples abroad",
      "url": "https://trackmyvisa.com/i130",
      "note": "[Track My Visa](https://trackmyvisa.com/) saw almost no decisions on IR consular I-130s from mid-February to late October 2026, whatever the nationality. USCIS announced no pause. See [USCIS I-130 data](/data/i130-us) and [if your I-130 is delayed](/guide/delayed-i130).",
      "sources": [
        {
          "label": "USCIS immigration and citizenship data (quarterly I-130 reports)",
          "url": "https://www.uscis.gov/tools/reports-and-studies/immigration-and-citizenship-data"
        }
      ],
      "points": [
        {
          "label": "Front of the line",
          "text": "It stayed near priority dates of 25 February 2025."
        },
        {
          "label": "What USCIS's figures show",
          "text": "They confirm the drop: 82,636 immediate-relative approvals from April to June 2026, against 211,975 a year earlier."
        }
      ]
    },
    {
      "id": "uscis-staff-to-ice-2026-01",
      "date": "2026-01-23",
      "added": "2026-12-02T15:58:27Z",
      "type": "press",
      "source": "Valley News",
      "title": "USCIS moves staff to support ICE enforcement",
      "url": "https://vnews.com/2026/01/23/uscis-employees-reassigned-minnesota/",
      "note": "A USCIS spokesperson confirmed the agency was adding staff in some areas to support ICE. The paper reported Vermont USCIS employees sent to Minnesota. USCIS has not said how many staff it moved. This is a single report; I have not seen it confirmed elsewhere."
    },
    {
      "id": "pause-announced",
      "date": "2026-01-14",
      "added": "2026-11-15T19:48:35Z",
      "type": "official",
      "source": "Department of State",
      "title": "State Department announces a 75-country immigrant visa pause",
      "url": "/guide/interview/reinterview#pause-only",
      "note": "From 21 January 2026, officers were told to refuse under 221(g) every immigrant visa applicant from 75 countries the Department rated high risk for public charge. Nationality triggered it, not the embassy, so a non-UK passport holder interviewing in London could be caught."
    },
    {
      "id": "proclamation-10998-2026-01",
      "date": "2026-01-01",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "The White House",
      "title": "Travel ban grows to 39 countries and drops the spouse exception",
      "url": "https://www.govinfo.gov/content/pkg/FR-2025-12-19/html/2025-23570.htm",
      "note": "The travel ban now covers nationals of 39 countries, and a spouse of a US citizen is no longer exempt. The court ruling against the 75-country pause did not touch this ban. See [the nationality visa pause](/guide/interview/reinterview#pause-only).",
      "sources": [
        {
          "label": "State Department notice on Proclamation 10998",
          "url": "https://travel.state.gov/en/newsroom/adoptions/2025/presidential-proclamation-10998-on-restricting-and-limiting-the-.html"
        }
      ],
      "points": [
        {
          "label": "What changed",
          "text": "Proclamation 10998, signed 16 December 2025, took effect on 1 January 2026. It ends the blanket exception for IR-1, CR-1, IR-2, CR-2 and IR-5 visas."
        },
        {
          "label": "Who is still exempt",
          "text": "Limited exceptions remain, including dual nationals traveling on an unaffected passport."
        }
      ]
    },
    {
      "id": "uscis-hold-expanded-2026-01",
      "date": "2026-01-01",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "USCIS",
      "title": "USCIS extends its case hold to the added travel-ban countries",
      "url": "https://uscis.gov/sites/default/files/document/policy-alerts/PM-602-0194-PendingApplicationsAdditionalHighRiskCountries-20260101.pdf",
      "note": "Memo PM-602-0194 applied the December 2025 hold to nationals of the countries Proclamation 10998 added. A few forms, such as the I-90 green card renewal, are excepted.",
      "sources": [
        {
          "label": "Greenberg Traurig analysis of PM-602-0194",
          "url": "https://www.gtlaw-insidebusinessimmigration.com/uscis/uscis-high-risk-country-policy-explained/"
        }
      ],
      "tags": [
        "press"
      ]
    },
    {
      "id": "uscis-hold-19-countries-2025-12",
      "date": "2025-12-02",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "USCIS",
      "title": "USCIS holds pending cases for nationals of 19 travel-ban countries",
      "url": "https://uscis.gov/sites/default/files/document/policy-alerts/PM-602-0192-PendingApplicationsHighRiskCountries-20251202.pdf",
      "note": "Memo PM-602-0192 put pending benefit requests from nationals of the Proclamation 10949 countries on hold for re-review. The hold lasts until the USCIS Director lifts or changes it. British nationals are not affected.",
      "sources": [
        {
          "label": "Fredrikson alert",
          "url": "https://www.fredlaw.com/alert-alert-uscis-announces-immediate-hold-on-asylum-applications-and-immigration-benefits-for-foreign-nationals-of-19-high-risk-countries"
        }
      ],
      "tags": [
        "press"
      ]
    },
    {
      "id": "uscis-family-interviews-2025-08",
      "date": "2025-08-01",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "USCIS",
      "title": "USCIS sets when family petitions need an interview",
      "url": "https://www.uscis.gov/policy-manual/volume-6-part-b-chapter-5",
      "note": "Policy Alert PA-2025-12 added interview rules to the USCIS Policy Manual, effective at once for pending and new petitions. Some standalone spouse I-130s now require an interview at a USCIS office in the United States. A petitioner living in the UK has to fly back for it; USCIS offers no video or embassy interview. See [the I-130 stage](/guide/i130).",
      "sources": [
        {
          "label": "USCIS bulletin: Updates Guidance for Family-Based Immigrant Visas",
          "url": "https://content.govdelivery.com/accounts/USDHSCIS/bulletins/39e0edb"
        },
        {
          "label": "AILA: Policy Alert PA-2025-12",
          "url": "https://www.aila.org/library/uscis-policy-alert-2025-12-on-family-based-immigrants"
        }
      ],
      "tags": [
        "press"
      ]
    },
    {
      "id": "state-rif-2025-07",
      "date": "2025-07-11",
      "added": "2026-12-02T15:58:27Z",
      "type": "press",
      "source": "Associated Press",
      "title": "State Department lays off about 1,350 staff, including more than 100 in Consular Affairs",
      "url": "https://www.wsls.com/news/politics/2025/07/17/state-department-layoffs-affect-key-trump-priorities-like-intelligence-energy-and-china/",
      "note": "Notices went to 1,107 civil servants and 246 foreign service officers. AP reported that more than 100 of them worked in the Bureau of Consular Affairs, which runs visa processing. The Department had told Congress the reorganization would not affect passport or visa operations.",
      "sources": [
        {
          "label": "Bloomberg, 10 July 2025",
          "url": "https://www.bloomberg.com/news/articles/2025-07-10/state-department-begins-layoffs-following-supreme-court-ruling"
        },
        {
          "label": "Defense One",
          "url": "https://www.defenseone.com/policy/2025/07/state-department-lays-1350-employees/406681/"
        }
      ]
    },
    {
      "id": "proclamation-10949-2025-06",
      "date": "2025-06-04",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "The White House",
      "title": "Travel ban on 19 countries (Proclamation 10949)",
      "url": "https://www.federalregister.gov/documents/full_text/html/2025/06/10/2025-10669.html",
      "note": "From 9 June 2025, the proclamation fully or partly suspended visas for nationals of 19 countries. It applies by passport, not by embassy, so a non-UK national interviewing in London could be covered. This first version kept an exception for spouses, children and parents of US citizens. Proclamation 10998 removed that exception from 1 January 2026.",
      "sources": [
        {
          "label": "Proclamation 10949, 90 FR 24497 (10 June 2025)",
          "url": "https://www.govinfo.gov/content/pkg/FR-2025-06-10/html/2025-10669.htm"
        },
        {
          "label": "AILA summary",
          "url": "https://www.aila.org/library/presidential-proclamation-restricting-entry-of-foreign-nationals-from-certain-countries"
        }
      ],
      "tags": [
        "press"
      ]
    },
    {
      "id": "cis-ombudsman-stoppage-2025-03",
      "date": "2025-03-21",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "Kennedy Human Rights Center v. DHS (D.D.C.)",
      "title": "DHS stops the work of the CIS Ombudsman",
      "url": "https://www.courtlistener.com/docket/69938653/kennedy-human-rights-center-v-us-department-of-homeland-security/",
      "note": "You can no longer count on the CIS Ombudsman when a USCIS case stalls. Use a congressional inquiry instead: see [escalating a delayed I-130](/guide/delayed-i130).",
      "sources": [
        {
          "label": "Docket, including the complaint (ECF 1, 24 April 2025)",
          "url": "https://www.courtlistener.com/docket/69938653/kennedy-human-rights-center-v-us-department-of-homeland-security/"
        },
        {
          "label": "Order denying reconsideration (ECF 78, 27 March 2026)",
          "url": "https://storage.courtlistener.com/recap/gov.uscourts.dcd.279883/gov.uscourts.dcd.279883.78.0.pdf"
        }
      ],
      "points": [
        {
          "label": "What DHS did",
          "text": "It ordered a work stoppage at three oversight offices, including the CIS Ombudsman, the office you could ask for help. It then cut their staff through a reduction in force."
        },
        {
          "label": "The lawsuit",
          "text": "Three groups sued on 24 April 2025, in case No. 1:25-cv-01270, filed as Robert F. Kennedy Human Rights v. DHS."
        }
      ]
    },
    {
      "id": "uscis-probationary-firings-2025-02",
      "date": "2025-02-14",
      "added": "2026-12-02T15:58:27Z",
      "type": "press",
      "source": "Bailey Immigration",
      "title": "DHS fires about 50 USCIS probationary employees",
      "url": "https://baileyimmigration.com/dhs-fires-uscis-employees-how-does-it-affect-your-case/",
      "note": "DHS called the dismissed staff \"non-mission critical personnel in probationary status.\" In April 2025 DHS offered other USCIS employees deferred resignation, early retirement or a separation payment.",
      "sources": [
        {
          "label": "DHS and USCIS facing staffing cuts (ILBS, 15 April 2025)",
          "url": "https://bizlegalservices.com/2025/04/15/dhs-and-uscis-facing-staffing-cuts/"
        },
        {
          "label": "Federal firings and immigration processing (American Immigration Council)",
          "url": "https://www.americanimmigrationcouncil.org/blog/federal-firings-immigration-processing-enforcement-expands/"
        }
      ]
    },
    {
      "id": "hiring-freeze-2025-01",
      "date": "2025-01-20",
      "added": "2026-12-02T15:58:27Z",
      "type": "official",
      "source": "The White House",
      "title": "President freezes federal civilian hiring",
      "url": "https://www.whitehouse.gov/presidential-actions/2025/01/hiring-freeze/",
      "note": "The memorandum barred executive agencies, USCIS and the State Department among them, from filling vacant civilian posts or creating new ones. The President extended it to 15 July 2025 and then to 15 October 2025. Agencies could not replace staff who left during that time.",
      "sources": [
        {
          "label": "Memorandum, 90 FR 8247 (28 January 2025)",
          "url": "https://www.federalregister.gov/documents/full_text/html/2025/01/28/2025-01905.html"
        },
        {
          "label": "Fact sheet: extension to 15 July 2025 (The White House)",
          "url": "https://www.whitehouse.gov/fact-sheets/2025/04/fact-sheet-president-donald-j-trump-extends-the-hiring-freeze"
        },
        {
          "label": "Summary of all extensions (Wikipedia)",
          "url": "https://en.wikipedia.org/wiki/2025_United_States_federal_hiring_freeze"
        }
      ]
    }
  ];
  // END NEWS ITEMS

  const TYPES = {
    official: { label: 'Official', hint: 'From a US government source' },
    press: { label: 'Press', hint: 'From a news outlet or legal analysis' },
    community: { label: 'Community', hint: 'Reported by applicants; not confirmed by the embassy' },
    guide: { label: 'The Guide', hint: 'Written by American Visa Guide, from official and member-reported sources' },
  };

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  function formatDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
  }

  const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // "7 Dec", or "30 Nov – 7 Dec" for a weekly roundup. The rail's month
  // label carries the year.
  function shortDate(item) {
    const one = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${d} ${SHORT[m - 1]}`; };
    return item.period ? `${one(item.period.from)} – ${one(item.period.to)}` : one(item.date);
  }

  function monthLabel(key) {
    const [y, m] = key.split('-').map(Number);
    return `${MONTHS[m - 1]} ${y}`;
  }

  // Weekly roundups cover a period: "8–15 November 2026".
  function formatRange({ from, to }) {
    const [fy, fm, fd] = from.split('-').map(Number);
    const [ty, tm, td] = to.split('-').map(Number);
    if (fy === ty && fm === tm) return `${fd}–${td} ${MONTHS[tm - 1]} ${ty}`;
    if (fy === ty) return `${fd} ${MONTHS[fm - 1]} – ${td} ${MONTHS[tm - 1]} ${ty}`;
    return `${formatDate(from)} – ${formatDate(to)}`;
  }

  function el(tagName, attrs, text) {
    const node = document.createElement(tagName);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
    if (text != null) node.textContent = text;
    return node;
  }

  // Notes and points are plain text plus [label](/path or https://...) links.
  function appendText(p, text) {
    const rx = /\[([^\]]+)\]\((\/[^)\s]*|https?:\/\/[^)\s]+)\)/g;
    let last = 0, m;
    while ((m = rx.exec(text))) {
      p.append(document.createTextNode(text.slice(last, m.index)));
      const ext = /^https?:/.test(m[2]);
      p.append(el('a', ext ? { href: m[2], target: '_blank', rel: 'noopener noreferrer' } : { href: permanent(m[2]) }, m[1]));
      last = rx.lastIndex;
    }
    p.append(document.createTextNode(text.slice(last)));
    return p;
  }

  // The source's name. Every mention of Track My Visa links to its site.
  function sourceNode(source) {
    const span = el('span');
    source.split(/(Track My Visa)/).filter(Boolean).forEach((part) => {
      span.append(part === 'Track My Visa'
        ? el('a', { href: 'https://trackmyvisa.com/', target: '_blank', rel: 'noopener noreferrer' }, part)
        : document.createTextNode(part));
    });
    return span;
  }

  const RECENT = 10; // how many stories /news shows
  const EARLY = '2026-08'; // stories from before this month share one page

  const newestFirst = () => ITEMS.slice().sort((a, b) => b.date.localeCompare(a.date));
  const pageOf = (item) => (item.date < EARLY ? 'earlier' : item.date.slice(0, 7));

  // The month pages, newest first: { slug, label, items }.
  function pages() {
    const out = [];
    newestFirst().forEach((i) => {
      const slug = pageOf(i);
      if (!out.length || out[out.length - 1].slug !== slug) out.push({ slug, items: [] });
      out[out.length - 1].items.push(i);
    });
    out.forEach((pg) => {
      const last = monthLabel(pg.items[0].date.slice(0, 7));
      const first = monthLabel(pg.items[pg.items.length - 1].date.slice(0, 7));
      pg.label = first === last ? last : `${first} to ${last}`;
    });
    return out;
  }

  // A story's permanent address, from a /news#<id> link. Others pass through.
  function permanent(href) {
    const item = href.startsWith('/news#') && ITEMS.find((i) => i.id === href.slice(6));
    return item ? `/news/${pageOf(item)}#${item.id}` : href;
  }

  // compact: headline only. brief: headline and note, then a link to the rest.
  function itemNode(item, compact, brief) {
    const type = TYPES[item.type] || TYPES.press;
    // The id lets other pages link to one item: /news#<id>.
    // tags: other source types that also cover this item, e.g. ["press"]
    // on an official item with news or law-firm coverage in its sources.
    const extra = (item.tags || []).filter(t => TYPES[t] && t !== item.type);
    const li = el('li', { class: 'news-item', 'data-type': item.type, 'data-tags': extra.join(' '), id: item.id });

    const meta = el('p', { class: 'news-meta' });
    meta.append(
      el('span', { class: `news-tag news-tag--${item.type}`, title: type.hint }, type.label),
      ...extra.map(t => el('span', { class: `news-tag news-tag--${t}`, title: `Also covered: ${TYPES[t].hint.toLowerCase()}` }, TYPES[t].label)),
      el('time', { datetime: item.date }, item.period ? formatRange(item.period) : formatDate(item.date)),
      document.createTextNode('·'),
      sourceNode(item.source)
    );

    const title = el('p', { class: 'news-title' });
    if (compact) {
      // Headline only: link to the full entry on its month page, where the
      // note, points and source threads are.
      title.append(el('a', { href: permanent('/news#' + item.id) }, item.title));
      li.append(meta, title);
      return li;
    }
    if (/^https?:\/\//.test(item.url)) {
      title.append(el('a', { href: item.url, target: '_blank', rel: 'noopener noreferrer' }, item.title));
    } else if (/^\/[^/]/.test(item.url || '')) {
      title.append(el('a', { href: item.url }, item.title)); // a page on this site
    } else {
      title.textContent = item.title;
    }

    li.append(meta, title);
    if (item.note) li.append(appendText(el('p', { class: 'news-note' }), item.note));

    if (brief) {
      if ((item.points || []).length || (item.sources || []).length) {
        const p = el('p', { class: 'news-full' });
        // The name starts with the visible words, so a voice command finds it
        p.append(el('a', { href: permanent('/news#' + item.id), 'aria-label': `Read the full story: ${item.title}` }, 'Read the full story'));
        li.append(p);
      }
      return li;
    }

    // Weekly roundup: one point per topic, then the threads it draws on.
    if (Array.isArray(item.points) && item.points.length) {
      const ul = el('ul', { class: 'news-points' });
      item.points.forEach((pt) => {
        const row = el('li');
        if (pt.label) row.append(el('strong', null, `${pt.label}: `));
        appendText(row, pt.text);
        ul.append(row);
      });
      li.append(ul);
    }
    if (Array.isArray(item.sources) && item.sources.length) {
      const p = el('p', { class: 'news-sources' }, item.type === 'community' ? 'From these threads: ' : 'Further reading: ');
      item.sources.filter((s) => /^https?:\/\//.test(s.url)).forEach((s, i) => {
        if (i) p.append(document.createTextNode(' · '));
        p.append(el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.label));
      });
      li.append(p);
    }
    return li;
  }

  // The list as nodes, with no behaviour. scripts/news/fill.mjs runs this too,
  // to write the list into the pages, so it may only create elements: no
  // reading of the page here.
  function build(limit, compact, slug) {
    // limit: that many of the newest, without filters, plus a link to /news
    // (the homepage). slug: one month page. Neither: the newest, for /news.
    // compact shows headlines only.
    const all = newestFirst();
    const items = slug ? all.filter((i) => pageOf(i) === slug) : all.slice(0, limit || RECENT);

    if (!items.length) return { list: [el('p', { class: 'news-empty' }, 'No news yet.')], rail: null };

    const list = el('ul', { class: 'news-list' });
    items.forEach(i => list.append(itemNode(i, compact)));

    if (limit) {
      const more = el('p', { class: 'news-more' });
      more.append(el('a', { href: '/news' }, 'More news →'));
      return { list: [list, more], rail: null };
    }

    // One section per month, newest first, matching the rail.
    const months = [];
    items.forEach((i) => {
      const key = i.date.slice(0, 7);
      if (!months.length || months[months.length - 1].key !== key) months.push({ key, items: [] });
      months[months.length - 1].items.push(i);
    });
    const body = el('div', { class: 'news-months' });
    months.forEach((m) => {
      const sec = el('section', { class: 'news-month', id: 'month-' + m.key, 'aria-labelledby': 'month-' + m.key + '-hd' });
      sec.append(el('h2', { class: 'news-month-hd', id: 'month-' + m.key + '-hd' }, monthLabel(m.key)));
      const ul = el('ul', { class: 'news-list' });
      m.items.forEach(i => ul.append(itemNode(i, false, !slug)));
      sec.append(ul);
      body.append(sec);
    });

    const present = Object.keys(TYPES).filter(t => items.some(i => i.type === t || (i.tags || []).includes(t)));
    const out = [];
    if (present.length > 1) {
      const bar = el('div', { class: 'news-filters', role: 'group', 'aria-label': 'Filter by source' });
      ['all', ...present].forEach(t => {
        const btn = el('button', { type: 'button', 'data-filter': t, 'aria-pressed': String(t === 'all') },
          t === 'all' ? 'All' : TYPES[t].label);
        bar.append(btn);
      });
      out.push(bar);
    }
    out.push(body, monthLinks(slug));
    return { list: out, rail: buildRail(months) };
  }

  // Links to every month page, after the list.
  function monthLinks(current) {
    const nav = el('nav', { class: 'news-by-month', id: 'news-by-month', 'aria-labelledby': 'news-by-month-hd', 'data-pagefind-ignore': '' });
    nav.append(el('h2', { id: 'news-by-month-hd' }, 'News by month'));
    const ul = el('ul', { role: 'list' });
    pages().forEach((pg) => {
      const a = el('a', { href: `/news/${pg.slug}` }, pg.label);
      if (pg.slug === current) a.setAttribute('aria-current', 'page');
      const li = el('li');
      li.append(a, el('span', null, pg.items.length === 1 ? '1 story' : `${pg.items.length} stories`));
      ul.append(li);
    });
    nav.append(ul);
    return nav;
  }

  /* The date index, article-rail style. Wide screens only: a fixed rail on the
     right, "News by date", one entry per item under its month, with the item
     in view marked. */
  function buildRail(months) {
    const aside = el('aside', { class: 'news-rail', 'aria-labelledby': 'news-rail-hd', 'data-pagefind-ignore': '' });
    aside.append(el('h2', { class: 'news-rail-hd', id: 'news-rail-hd' }, 'News by date'));
    months.forEach((m) => {
      const label = el('h3', { class: 'news-rail-month', 'data-month': m.key }, monthLabel(m.key));
      const ol = el('ol', { role: 'list', 'data-month': m.key });
      m.items.forEach((i) => {
        const a = el('a', { href: '#' + i.id });
        a.append(el('time', { datetime: i.date }, shortDate(i)), el('span', null, i.title));
        const li = el('li', { 'data-for': i.id });
        li.append(a);
        ol.append(li);
      });
      aside.append(label, ol);
    });
    return aside;
  }

  // The full list's behaviour: the filters, and the rail following the page.
  function wire(mount) {
    const body = mount.querySelector('.news-months');
    const aside = document.querySelector('.news-rail');
    if (!body || !aside) return; // the homepage's short list

    let pairs = [];

    // Show only what the filter leaves on the page.
    function sync() {
      aside.querySelectorAll('li[data-for]').forEach((li) => {
        const item = document.getElementById(li.dataset.for);
        li.hidden = !item || item.hidden;
      });
      aside.querySelectorAll('ol[data-month]').forEach((ol) => {
        const empty = !ol.querySelector('li:not([hidden])');
        ol.hidden = empty;
        aside.querySelector(`.news-rail-month[data-month="${ol.dataset.month}"]`).hidden = empty;
      });
      pairs = Array.from(aside.querySelectorAll('li[data-for]:not([hidden]) a')).map((a) =>
        [a, document.getElementById(a.getAttribute('href').slice(1))]);
      onScroll();
    }

    const sticky = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sticky-offset')) || 64;

    // The rail starts level with the breadcrumb, then stays under the sticky header.
    function place() {
      const start = document.querySelector('main .avg-crumbs') || body;
      const top = Math.max(sticky() + 32, start.getBoundingClientRect().top);
      aside.style.top = Math.round(top) + 'px';
    }

    // Mark the item being read: the last one whose top has passed the line.
    // Keep it in view inside the rail, which scrolls on its own.
    function spy() {
      const line = Math.max(sticky() + 48, window.innerHeight * 0.3);
      let current = null;
      pairs.forEach(([a, item]) => { if (item && item.getBoundingClientRect().top < line) current = a; });
      if (!current && pairs.length) current = pairs[0][0];
      pairs.forEach(([a]) => {
        if (a === current) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      if (current && getComputedStyle(aside).position === 'fixed') {
        const r = current.getBoundingClientRect();
        const box = aside.getBoundingClientRect();
        if (r.top < box.top + 40) aside.scrollTop -= box.top + 40 - r.top;
        else if (r.bottom > box.bottom - 40) aside.scrollTop += r.bottom - (box.bottom - 40);
      }
    }

    // Step aside when the footer scrolls up to it.
    function clearFooter() {
      const footer = document.querySelector('.avg-footer');
      if (!footer) return;
      const railTop = aside.getBoundingClientRect().top;
      const room = footer.getBoundingClientRect().top - railTop - 24;
      const cssMax = window.innerHeight - railTop - 24;
      aside.style.maxHeight = room < cssMax ? Math.max(room, 0) + 'px' : '';
      aside.classList.toggle('news-rail--hidden', room < 160);
    }

    let queued = false;
    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; place(); spy(); clearFooter(); });
    }

    const buttons = mount.querySelectorAll('.news-filters button');
    const applyFilter = (t) => {
      body.querySelectorAll('.news-item').forEach(li => {
        li.hidden = t !== 'all' && li.dataset.type !== t && !li.dataset.tags.split(' ').includes(t);
      });
      body.querySelectorAll('.news-month').forEach(sec => {
        sec.hidden = !sec.querySelector('.news-item:not([hidden])');
      });
      sync();
    };
    buttons.forEach((btn) => btn.addEventListener('click', () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      applyFilter(btn.dataset.filter);
    }));

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    sync();
  }

  // Move the highlight to the item a rail link (or any /news#<id> link) opens.
  function markTarget() {
    document.querySelectorAll('.news-item--target').forEach(n => n.classList.remove('news-item--target'));
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target && target.classList.contains('news-item')) {
      target.classList.add('news-item--target');
      return target;
    }
    return null;
  }

  // /news holds only the newest stories. A link to an older one, or to a month,
  // goes on to the page that has it.
  function forward() {
    if (!/^\/news(\.html)?$/.test(location.pathname)) return;
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id || document.getElementById(id)) return;
    const month = id.match(/^month-(\d{4}-\d{2})$/);
    const to = month ? `/news/${pageOf({ date: month[1] })}#${id}` : permanent('/news#' + id);
    if (month ? pages().some((pg) => to.startsWith(`/news/${pg.slug}#`)) : !to.startsWith('/news#')) location.replace(to);
  }

  function init() {
    const mounts = document.querySelectorAll('[data-news]');
    if (!mounts.length) return;
    // The list is already in the page (scripts/news/fill.mjs), so the browser's
    // own jump to /news#<id> works; this only marks the item.
    forward();
    mounts.forEach(wire);
    markTarget();
    window.addEventListener('hashchange', () => { forward(); markTarget(); });
  }

  window.AVG_NEWS = { items: ITEMS, build, itemNode, pages, pageOf };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
