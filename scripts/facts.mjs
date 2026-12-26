#!/usr/bin/env node
// The numbers quoted in datapackage.json and README.md, worked out from data/. Run: node scripts/facts.mjs
import { readFileSync } from "node:fs";
const read = (f) => { const [h, ...rows] = readFileSync(`data/${f}.csv`, "utf8").trim().split("\n").map((l) => l.split(",")); return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, /^[\d.]+$/.test(r[i]) ? Number(r[i]) : r[i]]))); };
const all = read("papers-by-year"), topics = read("topics-by-year");
const Y = all.at(-1).year, tot = (y) => all.find((r) => r.year === y), t = (topic, y) => topics.find((r) => r.topic === topic && r.year === y);
const max = (rows, k) => rows.reduce((a, b) => (b[k] > a[k] ? b : a));
const say = (k, v) => console.log(`${k}: ${v}`);
say(`papers ${Y}`, tot(Y).papers); say("record year", max(all, "papers").year); say("record year, counted once", max(all, "papers_counted_once").year);
for (const y of [1950, 2010, 2014]) say(`${Y} over ${y}`, `${(tot(Y).papers / tot(y).papers).toFixed(3)} (${tot(y).papers})`);
for (const r of all.filter((r) => r.year >= 1990)) say(`change ${r.year}`, `${((r.papers / tot(r.year - 1).papers - 1) * 100).toFixed(1)}%  medline ${r.papers_in_medline}  in two years ${((r.papers / r.papers_counted_once - 1) * 100).toFixed(1)}%`);
say(`growth 2014 to ${Y}, all / medline`, `${tot(Y).papers - tot(2014).papers} / ${tot(Y).papers_in_medline - tot(2014).papers_in_medline}`);
const sum = (k) => all.reduce((n, r) => n + r[k], 0); say("sum of papers / counted once", `${sum("papers")} / ${sum("papers_counted_once")}`);
for (const name of [...new Set(topics.map((r) => r.topic))]) {
  const rows = topics.filter((r) => r.topic === name), a = t(name, Y), p = max(rows, "papers"), s = max(rows, "share_of_all_percent");
  say(name, `${Y} ${a.papers} (${a.share_of_all_percent}%, 1 in ${(100 / a.share_of_all_percent).toFixed(1)}); 2015 ${t(name, 2015).share_of_all_percent}%; 2019 ${t(name, 2019).papers} (1 in ${(100 / t(name, 2019).share_of_all_percent).toFixed(1)}), x${(a.papers / t(name, 2019).papers).toFixed(2)} since; most papers ${p.year} ${p.papers}; top share ${s.year} ${s.share_of_all_percent}% (1 in ${(100 / s.share_of_all_percent).toFixed(1)}); lowest share ${Math.min(...rows.map((r) => r.share_of_all_percent))}%`);
}
for (const y of [2019, 2020, 2021, 2022, 2023, 2024, Y]) say(`AI / COVID ${y}`, `${t("artificial-intelligence", y).papers} / ${t("covid-19", y).papers}`);
say("COVID before 2019", topics.filter((r) => r.topic === "covid-19" && r.year < 2019).reduce((n, r) => n + r.papers, 0));
say("years cancer is not first", all.filter(({ year }) => max(topics.filter((r) => r.year === year), "papers").topic !== "cancer").map((r) => r.year).join(" ") || "none");
