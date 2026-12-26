# Checks

2026-12-26. Checked before publishing by an independent agent (a fresh subagent that had not built the dataset), in two rounds.

- **Round 1: FAIL, one must-fix.** All 1,748 count and share cells compared with the archived answers and 10 asked again live: no differences. 116 numbers in the text recomputed: none wrong. Must-fix: cancer's share looked as if it was falling because the search missed more papers in recent years, when fewer records have subject headings.
- **Changed:** more words in the cancer and heart disease searches; vaccinia, a virus, no longer caught by the vaccines search; counts fetched again; the ten-year comparisons for cancer and heart disease taken off the chart text; a caveat on missing subject headings; chart labels moved; preprints and author keywords mentioned.
- **Round 2: FAIL on one sentence, everything else right.** All cells compared again, six asked again live. The caveat said the fall for heart disease might not be real; inside MEDLINE it fell as much. The words "or heart disease" were removed, which the checker said would make it a PASS with no further check.

The numbers quoted on the page come from `node scripts/facts.mjs`. These come from PubMed searches on 2026-12-26 instead: 1.6% of 2024 papers added after 1 March 2025 (`2024[dp] AND 2025/03/01:3000[crdt]`), 161,000 papers from 2025 not yet indexed (`inprocess[sb] AND 2025[dp]`).
