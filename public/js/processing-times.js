/*
   USCIS processing times used across the site. ONE place to update.

   USCIS's processing-times tool blocks scripts (Cloudflare), so these are
   copied by hand from https://egov.uscis.gov/processing-times during the
   monthly review. Update `checked` whenever you look, even if nothing moved.

   posted   What USCIS's tool shows today: "80% of cases are completed within
            X months", over the past six months. This is the figure government
            lawyers quote in motions to dismiss.
   historic USCIS's historic national MEDIAN (half of cases done within X
            months), by fiscal year (1 October to 30 September). USCIS's
            footnote: the I-130 row excludes preference-based I-130s, so it is
            immediate relatives only. Source, updated monthly:
            https://egov.uscis.gov/processing-times/historic-pt
            USCIS warns the two are not directly comparable (80% versus
            median, different methods), so always label which is which.
   inquiry  USCIS's case inquiry date uses a third measure: the time to
            complete 93% of cases. So it falls later than the date a case
            passes the posted (80%) time, and only USCIS's tool gives it.

   Pages read this through window.AVG_PT. Any element with
   data-pt="<path>" (for example data-pt="i130ir.posted.months") gets its
   text replaced with the value; the text inside the element in the HTML is
   the no-JavaScript fallback, so keep it roughly current too.
*/
window.AVG_PT = {
  checked: '2026-12-22',

  i130ir: {
    label: 'I-130, U.S. citizen filing for a spouse, parent, or child under 21',

    posted: {
      months: 27.5, // 15 Dec 2026, unchanged on 17 and 22 Dec; was 29.5 on 10 Dec.
      // For this category the tool offers only All Field Offices and the
      // National Benefits Center (no service centers), checked 17 Dec 2026.
      // The tool says to choose "the office that is processing your case".
      // Receipt notices still name a service center, which has no option,
      // so All Field Offices is the default; a petition whose notice names
      // the NBC uses the NBC figure (i130ir.nbc).
      office: 'All Field Offices',
      measure: '80% of cases completed within',
    },

    // The tool's other office for this category. Until 17 Dec 2026 the site
    // called this figure adoption-only; no USCIS source said so, and the
    // tool shows NBC times for every I-130 category (see corrections log).
    nbc: {
      months: 50.5, // 17 Dec 2026, unchanged on 22 Dec; was 51.5 on 4 Dec.
      office: 'National Benefits Center',
      measure: '80% of cases completed within',
    },

    // Median months, immediate relatives only. null = not yet copied in.
    // FY2026 = 1 October 2025 to 30 September 2026 (USCIS queried its
    // systems in October 2026). Adoption-based I-130s have their own row
    // (45.6 months in FY2026).
    historicMedian: {
      FY2021: 10.2,
      FY2022: 10.3,
      FY2023: 11.8,
      FY2024: 11.7,
      FY2025: 14.4,
      FY2026: 12.7,
    },

    // Older medians from the historic page's "Previous Page" (queried
    // October 2023). NOT the same series: before FY2021 USCIS reported one
    // I-130 row for immediate AND preference relatives together, so these
    // cannot be set beside historicMedian as a trend. Kept for reference;
    // the calculator does not read them. USCIS shows no FY2020 column.
    historicMedianAllRelatives: {
      FY2014: 6.4,
      FY2015: 5.4,
      FY2016: 4.9,
      FY2017: 6.5,
      FY2018: 7.6,
      FY2019: 8.6,
    },
  },
};
