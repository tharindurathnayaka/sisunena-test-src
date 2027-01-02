# Product and student experience

## What students should be able to do

> A student with a phone should be able to find the right paper, check its year and medium, and open it without signing in. The same page should lead to answers and relevant lessons when they exist.

### The first useful release
Give students two starting points under Papers. Keep national examinations separate from provincial term tests, even when subject and year match.

| Collection | Browse by | Material languages |
| --- | --- | --- |
| Past papers · National | Grade 5 Scholarship, O/L or A/L, then subject, year and medium. | Sinhala, Tamil, English |
| Provincial papers · O/L · Grades 6–11 | Province, individual grade, subject, medium, Term 1, 2 or 3 and year. | Sinhala, English |
| Provincial papers · A/L · Grades 12–13 | Province, individual grade, subject, medium, Term 1, 2 or 3 and year. | Sinhala, English |

List all nine provinces with true availability counts. Allow a student to start from a grade or province and narrow results in any order. A term filter can show all terms, but each provincial paper must have one specific term. Lessons retain all three media.

| Student task | Proposed path | Measure in the pilot |
| --- | --- | --- |
| Find a paper | Search “O/L maths 2022 Central” or browse O/L, Mathematics, Central and year. | Reach the correct medium and part in under 45 seconds. |
| Check an answer | Open the matching scheme or labelled worked solution from that paper. | No wrong year, medium or syllabus pairings. |
| Revise a topic | Open a related lesson. Read notes first or choose video. | No video data before a deliberate action. |
| Report a failed link | Retry or report a file using its resource ID and asset key. | The admin can fix the link without changing the shared page address. |

### What to deliver first
1. Prove the complete path using one Drive-hosted provincial paper, a separate answer and a linked lesson. Open it from a shared URL on a real phone.
2. Extend the same templates to national papers, Grade 5 parts, all province filters and lesson formats. Publish only what the content editor has checked.
3. Automate the proven process in the desktop dashboard. Keep manual pull requests available for recovery.

### Paid listings and future features
Provide simple, clearly labelled paid listings for tuition and courses through the admin. Teachers submit privately. Reserve full directory features for a later phase. No student or teacher accounts, public submission forms or online checkout.

## Evidence behind the design

> In the 2024 national computer literacy bulletin, smartphones accounted for 82.7% of reported device use for internet or email access among ages 10 to 14. That measures device use, not ownership or this site's audience. [01]

Start with phone layouts and test on constrained connections. Give desktop users more room for comparing years and subjects. Validate both designs in a student pilot.

| Reference | Observation | Design response |
| --- | --- | --- |
| Department of Examinations [02] | Marking schemes, prototypes and syllabus versions have different purposes. | Attribute sources and distinguish official schemes from teacher solutions. Keep syllabus as a separate field. |
| e-Thaksalawa [03] | Term, grade, issuing authority, parts and answers occur together in paper descriptions. | Store each as structured metadata. Put each part and its answers on one detail page. |
| Past Papers Wiki [04] | A provincial paper can be labelled 2022 (2023). Subject pages collect papers across years. | Preserve both exam and sitting years. Give each subject a browsable archive. |
| Panthi.lk [05] | Class search distinguishes individual and group teaching and subject categories. | Use class-specific filters for format, level and subject when the directory opens. |
| MyTutor.lk [06] | Tutor registration and verification have dedicated entry points. | Design an editorial review queue. Only display verification claims backed by a documented process. |

### Scope of the comparison
The supplied reference list guided the comparison. The sites above are a selected sample, supplemented by government sources. Several other names were ambiguous or inaccessible. No competitor content, rankings, traffic figures or permissions are inferred.

### Questions for the pilot
Can students distinguish subject language from the language of instruction? Can a parent find both parts of the Grade 5 paper? Can a teacher share an exact year and medium without sending a raw Drive link? Record task outcomes and confusion points without collecting student identities.

## Page map and navigation

> Give every resource one permanent address. A change of hosting provider should change the file links inside the page and leave the shared address intact.

Paths below are relative to the configured deployment base. Use /si/ and /en/ for Sinhala and English. At / show both language choices and direct level links. Keep language switching available throughout.

| Route | Page responsibility |
| --- | --- |
| / | Search, three level tiles, quick links to subjects, recently added papers and lessons. |
| /papers/ and /papers/{level}/ | Show Past papers and Provincial papers separately. National level archives cover Grade 5, O/L and A/L. |
| /papers/{level}/{subject}/ | National years newest first. Show medium and answer availability on each row. |
| /provinces/ and /provinces/{code}/ | Nine provinces, grade group, grade, subject, medium, term and year. Explain gaps. |
| /papers/year/{year}/ | National papers for one exam year, grouped by Grade 5, O/L and A/L, then subject. |
| /provinces/year/{year}/ | Provincial papers for one year, grouped by province and grade, with subject, term and medium on each row. |
| /lessons/ and /lessons/{level}/{subject}/ | Topics, formats, durations, medium and links to practice papers. |
| /r/{id}/ | Paper or lesson details, host-specific viewing and download options, credit, corrections and related items. |
| /search/ | Query, filters and results. Support a copied URL and browser Back. |
| /about/, /help/, /privacy/, /rights/ | Publisher identity, opening files, corrections, privacy, attribution and removal requests. |
| /404.html | Helpful recovery links and search. Test nested missing URLs on Pages. |
| /classes/ and /courses/ | Main navigation and homepage links from day one. Enable approved banners and their detail pages after migration from GitHub Pages. |

### Browse by year
On both collection pages, show “All years” and links to available years, newest first, with counts of matching papers. A student can start with a year without first selecting a subject or province. Group the default archive list under year headings. Include the year on every paper card, result row and detail page, even after filtering.

| Example using the sample catalog | Available years and paper counts |
| --- | --- |
| National past papers | 2024 (1), 2023 (2) |
| Provincial papers | 2025 (2), 2022 (1) |

Keep the current subject, level, grade, province, term and medium filters where applicable. Recalculate year counts using those filters before applying the selected year. “All years” clears only the year. A year with no matches keeps the selection visible and offers a way to clear it. Preserve the chosen year when sharing, switching language or using Back.

For example, /en/provinces/year/2022/ includes the Central Province Grade 11 Mathematics paper marked “2022 · held in 2023”. It belongs only to the 2022 archive.

### Navigation rules
Use a persistent header with Home via the brand, Papers, Lessons, Search and the Sinhala / English switcher. Put Help and policies in the footer. On a phone keep search visible beside a labelled menu. Show breadcrumbs on inner pages and a clear return to the current results.

Avoid generating every filter permutation. Generate curated subject and province pages with paginated links. Filter URLs are useful for sharing, while clean detail and collection URLs belong in the sitemap.

## Visual direction and interaction

> Use the supplied graduation cap, book and light bulb artwork as the visual reference. The deep blue type and small gold accents fit the requested white, blue and grey theme.

### Home page concept
On desktop, pair a short heading such as “Find your next paper or lesson” with search and a lightweight brand illustration. Follow with three level tiles and a compact “Recently added” list. On mobile put search before the tiles, shorten the heading and omit decorative artwork if it displaces the first result.

### Design tokens
| Use | Proposed values | Application |
| --- | --- | --- |
| Surfaces | #FFFFFF and #F3F6FA | White content, pale grey section backgrounds and restrained borders. |
| Text | #102B50 and #43566F | Dark headings and legible metadata. Keep links underlined in body copy. |
| Actions | #0753B5 and #063C86 | White text on blue. Darken on hover and use a visible two-tone focus outline. |
| Accent | #F6BD36 | Small highlights from the logo. Use dark text and never rely on colour alone. |
| Type and spacing | 16-18 px body, 1.6 line height, 8 px grid | System UI plus tested Sinhala and Tamil fallbacks. Allow extra height for combining marks. |

### Cards and details
Each tile shows a subject or topic, level, exam year or duration, medium, file format, and an explicit link. Show grade, province and term on every provincial card. Avoid nested buttons inside clickable cards. Label answers precisely, including when none are available.

On the detail page identify the paper, then show each file once. Offer Open PDF and Download PDF for website files. For Google Drive show its viewer and offer direct download when Drive supplies an approved link. Otherwise explain how to download inside Drive if permitted. Apply the same controls to lesson documents. For videos show the duration and a deliberate watch action. End with relevant resources, credit and a correction link.

### Responsive behaviour
Start with one column. At about 640 px try two columns. At 1024 px add a filter rail or third column. Cap the content width near 1160 px. Test long translated titles, 200% zoom and 320 px reflow before finalising breakpoints.

## Search that understands exam labels

> A query for “2023” may refer to when the exam was held. Always display the official year first and explain the second date, for example “2022 · held in 2023”.

### Retrieval sequence
1. Keep the original display strings. Create NFC-normalised search fields, case-fold Latin text and collapse punctuation in known abbreviations. Maintain reviewed synonyms for O/L, OL, ordinary level, A/L, Grade 5, scholarship and subject names in the supported scripts.
2. Match exact titles or subject aliases first, then prefixes and token matches. Use exam year ahead of held year for equal text relevance. Break ties by year, update date and stable ID. A chosen year filter means exam year only.
3. Combine different filters with AND. Within multi-select fields use OR. Recalculate relevant counts as choices change. Keep the chosen medium even when switching interface language.
4. Sort explicitly by relevance, newest exam or recently updated. Offer “Clear filters” and a way to remove one filter. Never silently switch a paper to another medium.

| Context | Filter controls |
| --- | --- |
| All resources | Type, level, subject and content medium. Interface language is separate. |
| Papers | National or provincial, year, answer availability, syllabus where relevant. |
| Provincial | All nine provinces, O/L (Grades 6–11) or A/L (Grades 12–13), individual grade, grade-specific subject, English or Sinhala, Term 1–3 and year. |
| Lessons | Topic and format. A lesson with notes and a video matches either format. |

### Example acceptance test
Open /en/search/?series=provincial&grade=11&subject=mathematics&province=central&term=3&year=2022&medium=en. Match sample-ol. Switching to national clears grade, province and term, restores all three media and offers Grade 5. Back restores the full filter state. If a Tamil medium selection conflicts with provincial search, explain the restriction and let the student choose a supported medium.

### Empty and degraded states
Use a labelled filter drawer on phones. Announce result counts politely after changes. When no matches exist show which filters can be relaxed. If search data fails, retain navigable HTML archives, offer retry and avoid an endless loading animation.
