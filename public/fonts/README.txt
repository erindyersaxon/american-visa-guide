Self-hosted fonts, all under the SIL Open Font License 1.1 (OFL-*.txt).
Source: Fontsource packages (@fontsource-variable/rethink-sans 5.3.0,
@fontsource-variable/source-serif-4 5.3.1, @fontsource/atkinson-hyperlegible-mono 5.3.0).

Modified: rethink-sans-latin-wght-normal.woff2 and -italic.woff2.
Their standard ligatures turned "(1)" to "(9)" into circled digits, "->" into
an arrow and "R>" into a logo, which broke citations such as 212(a)(4). The
liga lookup now keeps only fi and fl. Rethink Sans declares no Reserved Font
Name, so the modified files keep the family name. test/fonts.test.js checks it.

nothing-you-could-do-wordmark.woff2: Nothing You Could Do by Kimberly Geswein
(OFL-nothing-you-could-do.txt), from Google Fonts, subset to the letters of
"American Visa" and "Erin's" (curly apostrophe) for the header and the
homepage banner. The license declares no Reserved Font Name.
