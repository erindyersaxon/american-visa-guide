/*
   American Visa Guide: N-400 checklist (/naturalization/checklist).
   Ticks are saved in localStorage only (key avg-natz-prep).
 */
(function () {
  'use strict';

  const root = document.getElementById('prep');
  if (!root) return;

  function link(href, text) {
    return '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + text + '</a>';
  }

  const PREP = [
    { key: 'before', title: 'Before you file: start 3 to 6 months ahead', items: [
      ['b1', 'Confirm your earliest filing date', 'Use the <a href="/naturalization/when-can-i-apply">filing date calculator</a>, then check it against the ' + link('https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-6', 'USCIS Policy Manual, Vol. 12, Part D, Ch. 6') + '.'],
      ['b2', 'List every trip outside the US since you became a resident', 'Dates out and back, and where you went, from your passports, boarding passes and bookings. CBP\'s online travel history does not cover permanent residents; you can ask CBP for its record under ' + link('https://www.cbp.gov/FOIA', 'FOIA') + '. Add up the days abroad to check physical presence.'],
      ['b3', 'Check that no single trip lasted more than 6 months', 'USCIS counts more than 180 days. If one did, gather evidence that you kept your US home, job and tax residence.'],
      ['b4', 'Confirm you have lived 3 months in your current state or USCIS district', 'You file with the office covering where you live now.'],
      ['b5', 'Write out your address history for the past 5 years', 'With dates, and no gaps.'],
      ['b6', 'Write out your employment and school history for the past 5 years', 'Include gaps, unemployment, self-employment and retirement.'],
      ['b20', 'List every email address, phone number and social media account you have used', 'The new N-400 (edition 01/30/26) asks for email addresses from the past 10 years, and phone numbers and social media usernames from the past 5 years, with dates. Include old and deleted accounts. USCIS says it will not deny a case only because a new question is blank, but missing answers may delay it ' + link('https://www.uscis.gov/newsroom/alerts/uscis-updates-naturalization-application-to-collect-additional-vetting-information', '[USCIS, 17 December 2026]') + '.'],
      ['b21', 'Gather your parents\' and siblings\' details', 'The new N-400 asks for names, dates and places of birth, addresses, any US Social Security numbers, and phone numbers from the past 5 years. List all siblings, including half-siblings and step-siblings, and family members who have died.'],
      ['b22', 'Find your two most recent passports and choose a point of contact', 'The new N-400 asks for issue and expiration dates. If you hold more than one nationality, include the passports for each. Your contact can be anyone who knows you and can confirm who you are: give their name, phone number and email.'],
      ['b7', 'Gather your marital history, documents and your spouse\'s details', 'Dates of every marriage and divorce for you and your spouse. Copy your current marriage certificate, and the divorce, annulment or death certificates that ended earlier marriages. For the 3-year rule, add proof that your spouse has been a US citizen for at least 3 years, such as a birth or naturalization certificate ' + link('https://www.uscis.gov/n-400', '[USCIS N-400 checklist]') + '.'],
      ['b8', 'List all your children', 'Including adult, stepchildren and deceased children, with dates of birth and where they live.'],
      ['b9', 'Order IRS tax return transcripts and tax account transcripts for every year of the statutory period', 'Free from ' + link('https://www.irs.gov/individuals/get-transcript', 'IRS Get Transcript') + '. USCIS does not require them in every case, but asks you to send them if any tax is overdue, and to bring them to the interview ' + link('https://www.uscis.gov/sites/default/files/document/forms/n-400instr.pdf', '[N-400 instructions]') + '. Return transcripts show you filed as a resident, and only go back to the third year before the current one: use the account transcript for any older year. Account transcripts show payments, penalties (transaction code 176 or 170), interest and any balance. If any federal, state or local tax is overdue, add a signed agreement from the tax office showing you filed a return and arranged to pay, and its documents showing the current status of your plan. Decide when to file with an immigration attorney. If you have paid the balance, add proof of full payment. See <a href="/naturalization/good-moral-character">Taxes</a>.'],
      ['b17', 'Check that each year of the statutory period meets estimated-tax safe harbor', 'If you are employed (W-2), raise your W-4 withholding. If you are self-employed, run an LLC or have high income, make quarterly estimated payments. To avoid a penalty, prepay 90% of this year\'s tax or 100% of last year\'s, whichever is smaller. The 100% becomes 110% if last year\'s adjusted gross income was over $150,000, or $75,000 if you are married filing separately ' + link('https://www.irs.gov/publications/p505', '[IRS Publication 505]') + '. See <a href="/naturalization/good-moral-character">Taxes</a>.'],
      ['b18', 'Get copies of your earlier immigration forms and check your N-400 against them', 'Your I-130, DS-260 or DS-230, and I-485. Children, marriages, addresses and trips must match. If you lack copies, file a ' + link('https://www.uscis.gov/records/request-records-through-the-freedom-of-information-act-or-privacy-act', 'FOIA request') + ' with USCIS. See <a href="/naturalization/delays-and-denials#old-forms">Savane</a>.'],
      ['b19', 'Gather evidence of good character', 'Employment records, community involvement and family responsibilities. Officers weigh positive evidence as well as misconduct.'],
      ['b10', 'Men: check your Selective Service status', 'The Selective Service System registers almost all men born on or after 18 December 2000 automatically. Men born earlier had to register themselves if they lived in the US as a permanent resident at any time between ages 18 and 25. Check at ' + link('https://www.sss.gov/verify/', 'sss.gov/verify') + '.'],
      ['b11', 'Gather required police and court records', 'Report arrests, citations and charges, including sealed or expunged cases. Submit traffic records only if the incident involved alcohol or drugs, led to an arrest, or seriously injured another person. See ' + link('https://www.uscis.gov/sites/default/files/document/forms/n-400instr.pdf#page=23', 'the N-400 instructions') + '.'],
      ['b12', 'Copy your green card, front and back', 'Required with every N-400.'],
      ['b13', 'Decide between online and paper filing', 'Online costs <span data-fact="fee.n400.online">$710</span> and gives you live case updates. The <span data-fact="fee.n400.reduced">$380</span> reduced fee and the I-912 fee waiver need a paper filing. A proposed rule would raise the fee and end both: see <a href="/naturalization/file-n400#fee">fee changes</a>.'],
      ['b15', 'Arrange English translations of any document not in English', 'Each needs a full translation. The translator must certify that it is complete and accurate and that they are competent to translate, then sign and give their printed name, the date and contact details.'],
      ['b16', 'If you pay child support, or have children who do not live with you, gather proof of support', 'The support order and records of payment: canceled checks, receipts, court or agency payment records, or wage garnishment. Failing to support dependents can count against good moral character.'],
      ['b14', 'Create a USCIS online account', 'At ' + link('https://my.uscis.gov/', 'my.uscis.gov') + '. You also need it for address changes and notices.'],
    ]},
    { key: 'filing', title: 'Filing the N-400', items: [
      ['f9', 'Use the current edition of the form', 'From 19 January 2027, USCIS rejects any N-400 older than the 01/30/26 edition, whether you file online or by mail. The edition date is at the bottom of each page ' + link('https://www.uscis.gov/n-400', '[USCIS N-400]') + '.'],
      ['f1', 'Answer every question, using "None" or "N/A" where nothing applies', 'Your answers must match your tax, travel and court records.'],
      ['f10', 'Ask for your Social Security record to be updated', 'Answer Yes to items 15.a and 15.c in Part 2 of the N-400. The Social Security Administration then updates your record after your oath.'],
      ['f2', 'Attach all required initial evidence', 'USCIS can deny an incomplete filing without asking for missing documents first.'],
      ['f8', 'If you need the disability exception, attach Form N-648 now', 'It must be filed with the N-400, certified by a US-licensed MD, DO or clinical psychologist, and explain how the condition stops you from meeting the English or civics requirement. Send one form only. See <a href="/naturalization/test#n648">the N-648 rules</a>.'],
      ['f7', 'Consider sending at least two character reference letters', 'They are optional, and I recommend them. Ask US citizens who know you well and are not relatives. USCIS says sending at least two can help it decide whether to skip a neighborhood investigation ' + link('https://www.uscis.gov/policy-manual/volume-12-part-b-chapter-2', '[USCIS Policy Manual Vol. 12 Part B Ch. 2]') + '. See the <a href="/naturalization/file-n400#character-letters">letter guide and template</a>.'],
      ['f3', 'Pay the fee, or attach Form I-912', 'Do not send a fee with a waiver request: USCIS will take the payment and ignore the waiver.'],
      ['f5', 'If you file online, submit within 30 days of your last edit', 'USCIS saves an online draft for 30 days from the last time you worked on it. A draft is not filed until you submit and pay. ' + link('https://www.uscis.gov/policy-manual/volume-1-part-b-chapter-6', '[USCIS Policy Manual Vol. 1 Part B Ch. 6]')],
      ['f6', 'Name and combine your uploads so the officer can follow them', 'One PDF per document type, numbered and named for what it is, for example 01_GreenCard.pdf, 02_Tax_Transcripts.pdf, 03_Marriage_Certificate.pdf. Criminal and court records must be complete, official copies.'],
      ['f4', 'Save a PDF of the submitted N-400 and your receipt notice (I-797C)', 'Reread it before your interview. The officer will go through it with you line by line. The receipt notice also extends your green card for 24 months from the "Card Expires" date on it, so keep it with your card.'],
    ]},
    { key: 'after', title: 'While your case is pending', items: [
      ['a1', 'Attend your biometrics appointment', 'If USCIS schedules you, go even if you gave biometrics before. Bring the appointment notice and a valid, unexpired photo ID. If you cannot go, ask to reschedule before the appointment time: USCIS can deny your application as abandoned if you miss a required appointment. See <a href="/naturalization/biometrics">step 4: biometrics</a>. ' + link('https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20251212-PhotographReuse.pdf', '[USCIS policy alert, 12 December 2025]')],
      ['a2', 'Report any change of address within 10 days', 'Through your USCIS account or Form AR-11.'],
      ['a3', 'Keep trips abroad short', 'Continuous residence must continue until your oath.'],
      ['a4', 'Study for the civics test', 'Use the <a href="/naturalization/test#flashcards">civics flashcards</a>, and practice saying your N-400 answers aloud. English practice sheets are on <a href="/tools#naturalization">Tools</a>.'],
      ['a5', 'Keep filing taxes on time, and prepay enough during the year', 'File by the deadline every year, even if you owed or paid late before. If you earn wages (W-2), raise your W-4 withholding. If you are self-employed, run an LLC or have high income, make quarterly estimated payments large enough to avoid the underpayment penalty. Pay by April even if you file an extension. Avoid any new arrest or citation: good moral character runs until the oath.'],
      ['a6', 'Reply to any request for evidence before the deadline', 'Send everything asked for in one response. Check the deadline on the notice: it can be shorter than 12 weeks, and a mailed notice gets only 3 extra days, even abroad.'],
    ]},
    { key: 'interview', title: 'Interview day', items: [
      ['i1', 'Bring your interview notice, green card, state ID, and every passport and travel document', 'Include expired passports used since you became a resident, your trip list with boarding passes or bookings, and CBP\'s travel record if you got one through FOIA.'],
      ['i2', 'Bring the originals of everything you submitted', 'Plus marriage evidence for the 3-year rule or a pending I-751, IRS return and account transcripts, and proof of tax payments.'],
      ['i3', 'Arrive early and expect to go through security', 'The officer places you under oath before asking about your application.'],
      ['i5', 'If you cannot go, tell USCIS in writing', 'Ask for a new date before the interview. If you miss it, write within 30 days to explain and ask for another. Otherwise USCIS can close your case ' + link('https://www.ecfr.gov/current/title-8/chapter-I/subchapter-C/part-335/section-335.6', '[8 CFR 335.6]') + '.'],
      ['i4', 'Get your Form N-652 before you leave', 'It shows whether your case was granted, continued (usually a retest or more documents), or denied.'],
    ]},
    { key: 'oath', title: 'Oath ceremony and after', items: [
      ['o1', 'Complete the questionnaire on your oath notice (Form N-445) on the day, before you arrive', 'It asks about anything that has happened since your interview.'],
      ['o2', 'Hand in your green card at the ceremony', 'You receive your Certificate of Naturalization. Check it for errors before you leave.'],
      ['o3', 'Apply for a US passport', 'In person with Form DS-11 and your original naturalization certificate. You may be able to apply online instead: go to America.gov and enter "Get a passport" to see if you qualify. See ' + link('https://travel.state.gov/en/passports/apply/adults.html', 'travel.state.gov') + '.'],
      ['o4', 'Update your Social Security record, if you did not ask on your N-400', 'Wait at least 10 days after your ceremony. Employers use this record to verify your citizenship. See ' + link('https://www.ssa.gov/', 'ssa.gov') + '.'],
      ['o5', 'Register to vote', 'At ' + link('https://vote.gov/', 'vote.gov') + '.'],
      ['o6', 'Check your children\'s status', 'Your biological or adopted children under 18 who are permanent residents living with you may become citizens automatically. Stepchildren do not. See <a href="/life/citizenship#life-cca">Child Citizenship Act</a>.'],
      ['o7', 'Check whether your other country allows dual nationality', 'The UK does. ' + link('https://www.gov.uk/dual-citizenship', '[GOV.UK: Dual citizenship]')],
    ]},
  ];
  const PREP_KEY = 'avg-natz-prep';
  function loadPrep() { try { return JSON.parse(localStorage.getItem(PREP_KEY)) || {}; } catch (e) { return {}; } }
  function savePrep(m) { try { localStorage.setItem(PREP_KEY, JSON.stringify(m)); } catch (e) { /* storage unavailable */ } }

  function renderPrep() {
    const box = document.getElementById('prep');
    if (!box) return;
    const done = loadPrep();
    // The same ids section-nav.js makes, so the page's contents box can link here.
    function headingId(title) {
      return 'sec-' + title.toLowerCase().replace(/&[#\w]+;/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
    }
    box.innerHTML = PREP.map(function (g) {
      const n = g.items.filter(function (i) { return done[i[0]]; }).length;
      return '<div class="prep-group"><div class="prep-head"><h3 id="' + headingId(g.title) + '">' + g.title + '</h3><span class="prep-count" data-count="' + g.key + '">' + n + ' of ' + g.items.length + ' done</span></div>' +
        '<ul class="prep-list">' + g.items.map(function (i) {
          const id = 'prep-' + i[0];
          return '<li><input type="checkbox" id="' + id + '" data-prep="' + i[0] + '"' + (done[i[0]] ? ' checked' : '') + '>' +
            '<label for="' + id + '">' + i[1] + '<small>' + i[2] + '</small></label></li>';
        }).join('') + '</ul></div>';
    }).join('');
  }
  document.addEventListener('change', function (e) {
    const k = e.target && e.target.getAttribute && e.target.getAttribute('data-prep');
    if (!k) return;
    const m = loadPrep();
    if (e.target.checked) m[k] = true; else delete m[k];
    savePrep(m);
    PREP.forEach(function (g) {
      const n = g.items.filter(function (i) { return m[i[0]]; }).length;
      const c = document.querySelector('[data-count="' + g.key + '"]');
      if (c) c.textContent = n + ' of ' + g.items.length + ' done';
    });
  });
  const prepReset = document.getElementById('prep-reset');
  if (prepReset) prepReset.addEventListener('click', function () {
    // Nothing ticked means nothing to lose, so only ask when there is.
    if (Object.keys(loadPrep()).length && !confirm('Reset this checklist? This action cannot be undone.')) return;
    savePrep({});
    renderPrep();
  });
  renderPrep();

})();
