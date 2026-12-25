/*
   American Visa Guide: Interview question bank
   Single source of truth for the consular interview question bank.

   Almost every question here comes from a real community interview
   report at the US Embassy London (see guide/interview.html#community for the
   full write-ups). The exceptions are attributed to 'Written
   questionnaire': those are taken verbatim from a written public charge
   questionnaire a post issued to an applicant ahead of interview, and
   are included because the same factors drive the questioning at London.
   Questions attributed to 'Interview at another post' or 'Follow-up form,
   another post' come from one interview account, and the personal
   history form issued after it, at a post other than London, shared
   publicly in September 2026. They are included for the same reason,
   and for applicants in technical fields.
   Questions attributed to 'Public report, London' come from one
   applicant's own account of a London interview in October 2026, posted
   publicly. It was a fiancé case, so those questions are reworded for
   spouse, parent and child applicants.
   Questions attributed to 'members at other posts' or 'a member at
   another post' come from interview reports members posted in the Track
   My Visa Discord between July 2025 and August 2026, at posts such as
   Montreal, Frankfurt, Mumbai and Sydney. They are included because
   London asks the same kinds of question, often more briefly.

   Officers are confirming what they already know from your DS-260 and
   petition. They are not testing you. Answer honestly and consistently;
   the point of this bank is rehearsal, not memorization.

   A note on the 'publiccharge' theme: those questions are newer and
   sharper than the rest of the bank. Since the public charge assessment
   changed in November 2025 the financial questioning has become a
   sustained line of enquiry rather than a box-tick, and reports describe
   interviews running 10 to 40 minutes. See public-charge.html.

   HOW TO ADD A QUESTION (this file is the only place to edit):
     {
       q:     'The question, phrased the way officers tend to ask it',
       theme: one of the THEMES keys below,
       cats:  'all'  OR  an array like ['spouse', 'parent'],
       tip:   'Optional one-line prep note shown on the flashcard back',
       from:  'Optional source label, such as "a member" or "Multiple reports". Never a member name or handle'
     }

   cats controls the category filter:
     'all'                → shown for every visa category
     ['spouse', ...]      → shown only when one of those categories is picked

   Both the bank view and the flashcard mode read from this array, so a
   single edit updates the whole tool.
 */
(function () {
  'use strict';

  // Broad visa categories the community has reported on. Spouse (CR-1/IR-1)
  // is where almost all London reports come from today; parent and child are
  // seeded from the questions that apply to any immigrant-visa applicant.
  const CATEGORIES = [
    { id: 'all',    label: 'All questions',        short: 'All' },
    { id: 'spouse', label: 'Spouse (CR-1 / IR-1)', short: 'Spouse' },
    { id: 'parent', label: 'Parent (IR-5)',        short: 'Parent' },
    { id: 'child',  label: 'Child (IR-2 / CR-2)',  short: 'Child' },
  ];

  // Ordered themes. `key` is referenced by each question's `theme`.
  const THEMES = [
    { key: 'relationship', label: 'How you met & your relationship' },
    { key: 'wedding',      label: 'The wedding & ceremony' },
    { key: 'petitioner',   label: 'Your petitioner / sponsor' },
    { key: 'living',       label: 'Where you’ll live & US plans' },
    { key: 'work',         label: 'Work & employment' },
    { key: 'finances',     label: 'Finances, sponsorship & benefits' },
    { key: 'publiccharge', label: 'Public charge: the deep financial dive' },
    { key: 'medical',      label: 'Medical, insurance & conditions' },
    { key: 'background',   label: 'Background & technical review' },
    { key: 'family',       label: 'Family & prior relationships' },
    { key: 'logistics',    label: 'Travel & logistics' },
  ];

  const QUESTIONS = [
    // How you met & your relationship
    { q: 'Who is petitioning you today, and what is your relationship?', theme: 'relationship', cats: 'all', tip: 'Know their full legal name and how you’re related.', from: 'a member' },
    { q: 'What is your petitioner’s full name?', theme: 'relationship', cats: 'all', from: 'a member' },
    { q: 'How and when did you meet?', theme: 'relationship', cats: ['spouse'], tip: 'A short, honest story is better than a rehearsed speech.', from: 'Multiple reports' },
    { q: 'Where was your first meeting in person?', theme: 'relationship', cats: ['spouse'], from: 'a member' },
    { q: 'When did you first meet in person?', theme: 'relationship', cats: ['spouse'], from: 'Multiple reports' },
    { q: 'Did you meet in person alone, or was someone with you?', theme: 'relationship', cats: ['spouse'], from: 'a member' },
    { q: 'When did you first fly out to America, and for how long?', theme: 'relationship', cats: ['spouse'], from: 'a member' },
    { q: 'Tell me the full story of how your relationship progressed.', theme: 'relationship', cats: ['spouse'], tip: 'Have a natural timeline in your head: meeting → dating → engagement → marriage.', from: 'a member' },
    { q: 'How long have you been together?', theme: 'relationship', cats: ['spouse'], from: 'Multiple reports' },
    { q: 'Has your petitioner visited the UK, and when?', theme: 'relationship', cats: ['spouse'], from: 'a member' },
    { q: 'How many times have you seen each other in person? When did you last see each other?', theme: 'relationship', cats: ['spouse'], tip: 'Have the visits and dates straight. They should match your petition and your travel history.', from: 'Public report, London' },
    { q: 'When did your relationship become serious?', theme: 'relationship', cats: ['spouse'], tip: 'Have the month and year. It should fit the timeline in your petition.', from: 'members at other posts' },
    { q: 'If you met online, which app, site or game was it?', theme: 'relationship', cats: ['spouse'], tip: 'Officers treat meeting online as normal. Name the platform plainly, and be ready to explain it if the officer has not heard of it.', from: 'Multiple reports' },
    { q: 'How do you keep in touch when you are apart? What language do you speak together?', theme: 'relationship', cats: ['spouse'], from: 'members at other posts' },
    { q: 'What is your date of birth? When did you get married?', theme: 'relationship', cats: ['spouse'], tip: 'Some officers ask the same basic fact two or three times in one interview. It is a consistency check, not a sign of a problem.', from: 'members at other posts' },

    // The wedding & ceremony
    { q: 'Where did you get married?', theme: 'wedding', cats: ['spouse'], from: 'a member' },
    { q: 'When and where did you get married?', theme: 'wedding', cats: ['spouse'], from: 'Multiple reports' },
    { q: 'Who was there for the wedding?', theme: 'wedding', cats: ['spouse'], from: 'a member' },
    { q: 'Did you have any other ceremonies (religious, cultural, or a second celebration)?', theme: 'wedding', cats: ['spouse'], from: 'a member' },

    // Your petitioner / sponsor
    { q: 'What does your petitioner do for work?', theme: 'petitioner', cats: 'all', tip: 'Officers often review the sponsor’s income documents right after this: know their job and roughly what they earn.', from: 'Multiple reports' },
    { q: 'Where does your petitioner currently live?', theme: 'petitioner', cats: 'all', from: 'Multiple reports' },
    { q: 'What do your petitioner’s parents do for work?', theme: 'petitioner', cats: ['spouse'], tip: 'Comes up especially if you’ll be living with them at first.', from: 'a member' },
    { q: 'Does your petitioner have a mortgage?', theme: 'petitioner', cats: 'all', tip: 'The officer weighs debts as well as income. Know whether there is one and roughly what is outstanding.', from: 'a member' },
    { q: 'Is your petitioner in a union?', theme: 'petitioner', cats: 'all', tip: 'Asked of a petitioner working somewhere unionized. Union membership speaks to job security and health coverage, so it helps you: know the answer.', from: 'a member' },
    { q: 'Is your petitioner working full-time?', theme: 'petitioner', cats: 'all', tip: 'Know their hours, and whether the job is permanent or a contract.', from: 'Public report, London' },
    { q: 'Who else lives at the address?', theme: 'petitioner', cats: 'all', tip: 'Everyone, not just the people on the petition. Family status is a statutory public charge factor.', from: 'a member' },
    { q: 'When did your petitioner buy the house in the US, and what is the address?', theme: 'petitioner', cats: 'all', tip: 'Asked of a petitioner who had moved abroad and kept a US home. It tests the domicile tie, so bring the deed or mortgage statement.', from: 'a member' },
    { q: 'What was your petitioner’s job in the US, where was it, and what did it pay? What do they do and earn now?', theme: 'petitioner', cats: 'all', tip: 'Asked when the petitioner works abroad. Know both jobs and both salaries.', from: 'a member' },
    { q: 'How did your petitioner become a US citizen?', theme: 'petitioner', cats: 'all', tip: 'By birth, through a parent, or by naturalization. If they naturalized, know the year.', from: 'Multiple reports' },
    { q: 'Has your petitioner changed jobs since you filed the I-130?', theme: 'petitioner', cats: 'all', tip: 'If so, bring a letter from the new employer and recent payslips.', from: 'a member at another post' },
    { q: 'How often do you speak with your son or daughter? When did you last see them in person?', theme: 'petitioner', cats: ['parent'], from: 'members at other posts' },
    { q: 'What does your son or daughter’s spouse do for work?', theme: 'petitioner', cats: ['parent'], from: 'members at other posts' },

    // Where you'll live & US plans
    { q: 'Where will you live in the US?', theme: 'living', cats: 'all', tip: 'If you or your petitioner are in temporary housing after a move, say so and give the plan. One applicant pointed the officer to the housing section of their public charge statement.', from: 'Multiple reports' },
    { q: 'Who will you be living with when you first arrive?', theme: 'living', cats: 'all', from: 'a member' },
    { q: 'How many people will live in the house, and how many rooms does it have?', theme: 'living', cats: 'all', tip: 'Count everyone who will live there, including you.', from: 'a member' },
    { q: 'Will you live at your petitioner’s address? Is that where your green card should be sent?', theme: 'living', cats: 'all', tip: 'Know the full address. Some officers confirm it is where your green card will be mailed.', from: 'members at other posts' },
    { q: 'Is your petitioner already in the US? If not, when will they move, and will you travel together?', theme: 'living', cats: ['spouse'], tip: 'Asked when the petitioner lives abroad with you. Have the move date, and say whether they are keeping or transferring their job.', from: 'Multiple reports' },

    // Work & employment
    { q: 'Are you currently employed? What do you do?', theme: 'work', cats: 'all', tip: 'If you freelance or are self-employed, practice a short account of the work and bring a document that backs it up, ready to hand over as you answer.', from: 'Multiple reports' },
    { q: 'What do you plan to do for work once you get to America?', theme: 'work', cats: 'all', tip: 'You don’t need a signed job offer, but the officer’s worksheet asks for your employment plans. Know the kind of work, where you would look and roughly what it pays.', from: 'a member' },
    { q: 'Do you plan to keep your current job in the US, or look for something new?', theme: 'work', cats: 'all', tip: 'Asked of a beneficiary already working in the US. Know whether your job continues after your status changes.', from: 'a member' },
    { q: 'Who do you work for, and what does the company do?', theme: 'work', cats: 'all', tip: 'Expect the full background. One officer searched the applicant’s employer online during the interview and read the results back to them.', from: 'a member' },
    { q: 'When did you join your current company?', theme: 'work', cats: 'all', from: 'a member' },
    { q: 'Who was your previous employer?', theme: 'work', cats: 'all', tip: 'Have your whole work history ready, not just the latest job.', from: 'a member' },
    { q: 'Is your work remote?', theme: 'work', cats: 'all', tip: 'A gateway question. The two that follow it matter more.', from: 'a member' },
    { q: 'Will your company allow you to work from the US? If not, what is your plan?', theme: 'work', cats: 'all', tip: 'Do not assume a remote job survives the move: many employers will not permit it, for tax and payroll reasons. Get written confirmation if you are relying on it, and have a fallback if you are not.', from: 'a member' },
    { q: 'What did you study, and where? Do you have any other certifications?', theme: 'work', cats: 'all', tip: 'Have the full list, not just the highest qualification. Posts ask for education history as a list with subject, institution and year.', from: 'a member' },
    { q: 'Can I see your degree certificate and transcript?', theme: 'work', cats: 'all', tip: 'Bring originals for every qualification you name, plus evidence of awards or records you list. If you have just finished a course and have no certificate yet, bring a letter from the university. One officer kept the applicant’s undergraduate transcript.', from: 'a member' },
    { q: 'Are you qualified to do that work in the US?', theme: 'work', cats: 'all', tip: 'Regulated jobs such as teaching, nursing and law need a US license or credential evaluation before you can work. Know which applies to you.', from: 'Public report, London' },
    { q: 'How long does getting your qualification recognized take? What will you do in the meantime?', theme: 'work', cats: 'all', tip: 'Have a rough timescale and a plan for the gap. The second half is the part the officer cares about.', from: 'Public report, London' },
    { q: 'Where do you plan to work? Who hires in your field near where you will live?', theme: 'work', cats: 'all', tip: 'A UK teacher was asked about school districts near their future US address. Look up two or three real employers before the interview.', from: 'Public report, London' },

    // Finances, sponsorship & benefits
    { q: 'Have you, or your petitioner, ever received financial aid or benefits from the government?', theme: 'finances', cats: 'all', tip: 'Any government, not just the US. One officer gave Universal Credit as an example.', from: 'Multiple reports' },
    { q: 'Do you have any debt? Does your petitioner?', theme: 'finances', cats: 'all', from: 'Multiple reports' },
    { q: 'Do you have savings you’re bringing with you? Roughly how much? Does your petitioner have savings?', theme: 'finances', cats: 'all', tip: 'Know the balance of each account in US dollars. The officer’s worksheet asks which cash accounts you hold and how much is in them. Bring printed statements.', from: 'Multiple reports' },
    { q: 'Do you have a joint sponsor? Who are they, and what do they do?', theme: 'finances', cats: 'all', tip: 'Know their name, relationship to you, job and income. One member was told they “probably” needed one and was still approved.', from: 'Multiple reports' },
    { q: 'How long has your joint sponsor been in their current job?', theme: 'finances', cats: 'all', tip: 'Stability counts as well as salary. Know their start date, and bring their employment letter.', from: 'Public report, London' },
    { q: 'How do you know your joint sponsor?', theme: 'finances', cats: 'all', tip: 'Know how they are related to you and your petitioner, what they do and roughly how old they are.', from: 'Multiple reports' },
    { q: 'Is your joint sponsor married? Do they have children under 18?', theme: 'finances', cats: 'all', tip: 'Their spouse and children count in their household size on the I-864. Know who lives with them.', from: 'members at other posts' },
    { q: 'Why did you add a joint sponsor if your petitioner’s income was enough?', theme: 'finances', cats: 'all', tip: 'Have the real reason in one sentence. “We weren’t sure” invites the next question. A short US tax history is not a reason: the I-864 requires only the most recent tax year, though the last three are strongly recommended.', from: 'Interview at another post' },
    { q: 'Has your joint sponsor sponsored anyone else before, or ever received public assistance?', theme: 'finances', cats: 'all', tip: 'You answer this, not the sponsor. An earlier I-864 that has not ended adds to their household size, so check it before you file.', from: 'Interview at another post' },

    // Public charge: the deep financial dive
    { q: 'Why was your petitioner’s income below the minimum in a given tax year?', theme: 'publiccharge', cats: 'all', tip: 'The officer reads the Tax Return Transcript in front of you and asks the beneficiary to explain it. Know the reason and know what changed. One petitioner’s 2025 income was low because they had just opened a business.', from: 'a member' },
    { q: 'What is your petitioner’s business? If it fails, what will they do?', theme: 'publiccharge', cats: 'all', tip: 'Asked of any self-employed sponsor, and the contingency half is asked directly. Have an answer that does not depend on the business surviving.', from: 'a member' },
    { q: 'How much do you earn a month?', theme: 'publiccharge', cats: 'all', tip: 'Have the figure ready in US dollars. Converting under pressure is an avoidable stumble.', from: 'a member' },
    { q: 'Can I see your savings balance?', theme: 'publiccharge', cats: 'all', tip: 'Not a question, a request. Bring printed bank and investment statements: officers ask to see the balance, not just hear it.', from: 'a member' },
    { q: 'Can you show proof of the property you own?', theme: 'publiccharge', cats: 'all', tip: 'Bring documentary proof for every property you claim, co-owned ones included. One applicant named two and could evidence only one.', from: 'a member' },
    { q: 'Do you own your home or rent? Can I see proof of ownership?', theme: 'publiccharge', cats: 'all', tip: 'Bring the deed and the most recent mortgage statement. Together they show ownership and what is still owed.', from: 'a member' },
    { q: 'Do you have any other investments or assets?', theme: 'publiccharge', cats: 'all', tip: 'Retirement accounts count. One applicant showed a printout of their 401(k) accounts.', from: 'a member' },
    { q: 'Tell me about your side business. Do you get paid a salary for it?', theme: 'publiccharge', cats: 'all', tip: 'Cash or informal income draws detailed questioning because it cannot be evidenced like a payslip. Describe it accurately, do not inflate it, and lead on income you can document.', from: 'a member' },
    { q: 'How many people does your petitioner support financially?', theme: 'publiccharge', cats: 'all', tip: 'Wider than the I-864 definition: it includes extended family or friends being supported, who appear nowhere on the affidavit. Work out both numbers.', from: 'Written questionnaire' },
    { q: 'Has either of you ever been institutionalized at government expense?', theme: 'publiccharge', cats: 'all', tip: 'A long-term stay in a mental health or nursing facility funded by the state. Ordinary NHS treatment is not this. Asked about the petitioner as well as you.', from: 'Written questionnaire' },
    { q: 'Have you ever used public benefits here in the UK?', theme: 'publiccharge', cats: 'all', tip: 'Asked about the beneficiary’s own country of residence, separately from the US question about the petitioner’s family.', from: 'a member' },
    { q: 'What is your petitioner’s salary after taxes?', theme: 'publiccharge', cats: 'all', tip: 'Written questionnaires ask for net, while the I-864 works in gross. Have both figures and say which one you are quoting.', from: 'Written questionnaire' },

    // Medical, insurance & conditions
    { q: 'Do you have any medical conditions?', theme: 'medical', cats: 'all', from: 'a member' },
    { q: 'Does your health condition affect your ability to work?', theme: 'medical', cats: 'all', tip: 'Asked after a condition came up. Health is weighed for what it means for work and cost. Give a short, honest answer, and bring a doctor’s letter if the condition is well managed.', from: 'Public report, London' },
    { q: 'Do you have a plan for medication or treatment once you’re in the US?', theme: 'medical', cats: 'all', from: 'a member' },
    { q: 'How will you get health insurance in the US?', theme: 'medical', cats: 'all', tip: 'Members at London, Frankfurt, Dublin and Singapore have been asked this since March 2026. Two were refused under 221(g) until they sent an insurance quote or a written plan. Bring one.', from: 'Multiple reports' },
    { q: 'Are you on your petitioner’s insurance plan?', theme: 'medical', cats: 'all', tip: 'If not yet, say when you will be and what covers you until then.', from: 'a member' },
    { q: 'Can I see proof of your health insurance?', theme: 'medical', cats: 'all', tip: 'Not a question, a request. A US insurance card was enough for one applicant who already had coverage. Without US coverage, bring proof of the plan you will join.', from: 'a member' },
    { q: 'Do you know what your medication costs in the US? Have you looked into it?', theme: 'medical', cats: 'all', tip: 'The health factor is about cost, not just coverage. One applicant with a long-term condition was asked what their medication costs in the US. Price your own treatment in dollars before you go.', from: 'a member' },

    // Background & technical review
    { q: 'Explain your field in detail. What exactly does your work involve?', theme: 'background', cats: 'all', tip: 'In technical fields officers may go deep: one cybersecurity graduate was asked about specific attacks and how vulnerability testing is done, while the officer looked things up. Answer accurately, and neither overstate nor play down what you do.', from: 'Interview at another post' },
    { q: 'What was your thesis or dissertation about?', theme: 'background', cats: 'all', tip: 'Have a two-sentence summary a non-specialist can follow. It should match what your CV says.', from: 'Interview at another post' },
    { q: 'Can you list every country you have traveled to in the last 15 years, with dates?', theme: 'background', cats: 'all', tip: 'Some posts send a follow-up form asking for 15 years of travel, addresses, employers and education, plus prior passports. Build the list before the interview and check it against your DS-260.', from: 'Follow-up form, another post' },
    { q: 'What happened on your entry to the US in a given year? Were you sent to secondary inspection at the airport?', theme: 'background', cats: 'all', tip: 'The officer sees your US entry record. Go through the stamps in your passport before the interview and have a one-line account of any unusual entry. One applicant was asked about an entry four years earlier, and needed a moment to place it.', from: 'a member' },
    { q: 'Where have you lived, and who have you worked for, over the last 15 years?', theme: 'background', cats: 'all', tip: 'Addresses and employers, with a one-line description of each job. It must be consistent with your DS-260 and your CV.', from: 'Follow-up form, another post' },
    { q: 'Have you ever been refused a US visa or an ESTA?', theme: 'background', cats: 'all', tip: 'Officers can see your past applications. Mention any refusal, even an old one.', from: 'members at other posts' },
    { q: 'Have you ever overstayed a visa?', theme: 'background', cats: 'all', tip: 'Keep your answer consistent with your DS-260 and your US entry record.', from: 'members at other posts' },
    { q: 'Have you ever had trouble at the US border, been refused entry, or withdrawn an application for admission?', theme: 'background', cats: 'all', tip: 'Montreal officers ask this in almost every interview. A London applicant was asked to explain a past withdrawal at the border. Have a short, factual account.', from: 'Multiple reports' },
    { q: 'Have you traveled to, or do you plan to visit, a particular country or region?', theme: 'background', cats: 'all', tip: 'Members at other posts were asked about Gaza, Iran, Syria and travel to Africa. Answer plainly.', from: 'members at other posts' },
    { q: 'Have you served in the military? Branch, dates, rank and specialty?', theme: 'background', cats: 'all', tip: 'Asked on the same follow-up form. If you have not served, say so.', from: 'Follow-up form, another post' },
    { q: 'Can you send us your CV and a list of your publications?', theme: 'background', cats: 'all', tip: 'Not a question, a request, and it usually comes with administrative processing. It is commonly linked to technical review. Keep a current CV ready, and a publications list if you have published.', from: 'Follow-up form, another post' },

    // Family & prior relationships
    { q: 'Have you been married before? Has your petitioner?', theme: 'family', cats: 'all', from: 'Multiple reports' },
    { q: 'Do you have any children?', theme: 'family', cats: 'all', from: 'Multiple reports' },
    { q: 'Do you have any children or stepchildren?', theme: 'family', cats: 'all', from: 'Multiple reports' },
    { q: 'How does your family feel about you leaving? Have they met your partner?', theme: 'family', cats: ['spouse'], from: 'a member' },
    { q: 'Why did your spouse’s previous marriage end?', theme: 'family', cats: ['spouse'], tip: 'Asked of an applicant whose spouse was divorced. Know the date, and bring the divorce decree.', from: 'a member' },
    { q: 'Do you have custody documents for your child?', theme: 'family', cats: 'all', tip: 'Asked when a child from an earlier relationship is moving with you. Bring the court order or other custody papers.', from: 'a member' },
    { q: 'Do you know your stepparent? When did you first meet, and when did you last see them?', theme: 'family', cats: ['child'], tip: 'Stepchildren are asked this directly. Let your child answer in their own words.', from: 'Multiple reports' },
    { q: 'Do you want to move to the US?', theme: 'family', cats: ['child'], from: 'Multiple reports' },
    { q: 'Have you ever lived anywhere else (another country)? Has your petitioner?', theme: 'family', cats: 'all', from: 'Multiple reports' },
    { q: 'Have you ever been arrested, in any country? Where have you lived?', theme: 'family', cats: 'all', tip: 'London asks for a police certificate from any country where you were arrested. Keep your answer consistent with your DS-260 and your certificates.', from: 'Multiple reports' },

    // Travel & logistics
    { q: 'When are you planning to fly out?', theme: 'logistics', cats: 'all', from: 'Multiple reports' },
    { q: 'Are you flying out alone?', theme: 'logistics', cats: 'all', from: 'Multiple reports' },
    { q: 'Have you traveled to the US before? (Prior visits, or any prior petition?)', theme: 'logistics', cats: 'all', from: 'a member' },
    { q: 'When did you first live in the US?', theme: 'logistics', cats: 'all', tip: 'Asked of a beneficiary already living in the US on another visa. Know the date and the visa you held, and keep it consistent with the DS-260.', from: 'a member' },
  ];

  window.AVG_INTERVIEW_QB = { CATEGORIES: CATEGORIES, THEMES: THEMES, QUESTIONS: QUESTIONS };
})();
