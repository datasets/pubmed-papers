PubMed lists about 1.9 million papers published in 2025, more than for any earlier year and 22 times as many as for 1950. About one in 20 of them deals with artificial intelligence; in 2019 it was one in 90. PubMed is the free index of medical and life science research kept by the US National Library of Medicine.

## What stands out

- **PubMed has about doubled since 2010.** It lists 942,000 papers from 2010 and 1.88 million from 2025. The biggest yearly rise since 1951 came in 2020: 16%. It dipped in 2022 and 2023, then grew again.
- **Most of the recent growth is outside the core journals.** MEDLINE is the part of PubMed made of journals the library has chosen and indexes by subject. It has stayed between 1.0 and 1.3 million papers a year since 2014, while the total went from 1.2 to 1.9 million. (Its count for 2025 is still being filled in.) So the total says how much PubMed lists, which has also grown because it lists more kinds of journal.
- **Artificial intelligence has risen sixfold since 2019, faster than any of the ten topics but COVID-19.** It went from about 16,000 papers in 2019 to 97,000 in 2025, and passed COVID-19 in 2024.
- **COVID-19 took over one paper in 13 in 2021.** There were 28 papers dated 2019, 92,000 dated 2020 and 139,000 at the peak in 2021. In 2025 there were 41,000.
- **Cancer is the biggest of the ten topics in every year.** It has been in at least one paper in 13 each year since 1950, and in about one in seven in 2025. Papers on HIV and AIDS peaked as a share in 1996, at 2.5%, and were 0.8% in 2025.

## Data

- **papers-by-year**: one row per year since 1950.
  - `papers`: papers PubMed lists for the year. This is what you get by searching PubMed for `2025[dp]`.
  - `papers_counted_once`: papers whose earliest date is in the year. Use this column to add years up.
  - `papers_in_medline`: how many of `papers` are fully indexed in MEDLINE.
- **topics-by-year**: one row per year and topic, with `papers` and `share_of_all_percent` (the topic's share of all PubMed papers that year, in percent).
- **topics-latest-year**: the ten topics in the latest full year, with their share then and ten years before, in percent.
- **topic-searches**: the exact PubMed search behind each topic, ready to paste into [PubMed](https://pubmed.ncbi.nlm.nih.gov/).

The topics are Alzheimer's disease, artificial intelligence, cancer, climate change, COVID-19, diabetes, heart disease, HIV and AIDS, obesity, and vaccines: our choice of subjects people often ask about, not the ten biggest. A paper counts for a topic if the library has filed it under that subject, or if its title, abstract or author's keywords use the topic's main words.

## Caveats

- **Some papers are in two years.** Many appear online in one year and in print in the next, and [PubMed counts them in both](https://pubmed.ncbi.nlm.nih.gov/help/). Before 2000 this hardly matters. Since 2010 it adds 10 to 15% a year, so adding up `papers` gives 42.3 million where there are 39.3 million different papers.
- **Recent years miss more papers on a topic than older ones.** Only papers in MEDLINE have subject headings. They were 82% of PubMed in 2015 and 58% in 2025; the rest are found only if they use one of the words we search for. So a small fall in a topic's share, as for cancer since 2015, may not be real. A paper that says only "tumour" is missed: we left the word out because of "tumor necrosis factor", a protein in many papers that are not about cancer.
- **Topics overlap.** A paper on obesity and diabetes counts under both, and one that mentions a topic in passing counts too. Artificial intelligence means that term, machine learning, deep learning, large language models and ChatGPT. It leaves out robotics, and papers that say only "neural network" or "AI". Its count jumps in 2004 because many more papers were given the subject heading.
- **Early years are thinner.** [Most papers from before 1975 have no abstract](https://pubmed.ncbi.nlm.nih.gov/help/) in PubMed, so topic words are mostly looked for in titles. Records for 1950 to 1965 come from [printed indexes](https://www.nlm.nih.gov/databases/databases_oldmedline.html) added later, and leave out one of the indexes of the time.
- **2026 is left out because it isn't finished.** By 26 December 2026 PubMed already listed about 1.9 million papers from it, slightly more than from 2025.
- **PubMed is not all of science.** It covers medicine, health and related life sciences. "Papers" here means every record, so letters, editorials, news items, corrections, preprints and some book chapters are included.
- **Recent years still rise.** Late records keep arriving: 1.6% of those for 2024 were added after 1 March 2025. MEDLINE indexing also takes time, so its latest year is low: 161,000 papers from 2025 were still waiting in December 2026.
- **A few dates are wrong for the topic.** 75 records dated before 2019 match COVID-19. The ones we looked at are mostly chapters and reports filed under the year their series began. They are kept as PubMed has them.

## Source and licence

The counts come from PubMed, through [E-utilities](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=2025[dp]&retmax=0), the library's data service for programs. Its [policy](https://www.ncbi.nlm.nih.gov/home/about/policies/) says: "Information that is created by or for the US government on this site is within the public domain. Public domain information on the National Library of Medicine (NLM) Web pages may be freely distributed and copied." It asks for acknowledgment. The dataset holds counts only, no abstracts or other text from the papers.

Credit: Courtesy of the U.S. National Library of Medicine. The library does not endorse this dataset. The figures were current on the day of the last update and may not be the most recent in PubMed; the date is in `archive/manifest.json` in this dataset's GitHub repository. The library makes [no warranty](https://pubmed.ncbi.nlm.nih.gov/disclaimer/) that its data is accurate or complete.

## Upkeep

Updated quarterly by a scheduled job, which asks PubMed for every count again, because old years change too. A new year is added each March, when nearly all its papers are in.
