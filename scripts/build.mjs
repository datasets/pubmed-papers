#!/usr/bin/env node
// Papers in PubMed by year of publication since 1950, in all and for ten topics.
//
//   node scripts/build.mjs            ask PubMed again, save the answers in archive/, write data/
//   node scripts/build.mjs --offline  rebuild data/ from the saved answers
//
// Source: https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi (E-utilities, US National Library of Medicine)
// Retrieved: see `retrieved` in archive/manifest.json
// Terms: "Information that is created by or for the US government on this site is within the public domain."
//        https://www.ncbi.nlm.nih.gov/home/about/policies/ (read 2026-12-26)
// Scripts: "Run retrieval scripts on weekends or between 9 pm and 5 am Eastern Time weekdays for any
//        series of more than 100 requests. Send E-utilities requests to https://eutils.ncbi.nlm.nih.gov"
//        (same page). A full run is about 1,000 requests, one at a time, under three a second.
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { createHash } from "node:crypto";

const API = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const UA = { "user-agent": "DataHub (datahub.io)" };
const FIRST_YEAR = 1950;
const GAP_MS = 400; // the API allows three requests a second without a key

// Each search: the subject heading NLM's indexers use (with the narrower headings under it, unless
// noexp), or plain words in the title or abstract. [mh] = subject heading, [tiab] = title, abstract or author keywords.
// Only MEDLINE records have subject headings, so the words have to find the rest. "Tumor" is left out of
// cancer because of "tumor necrosis factor"; "vaccin*" would also catch vaccinia, a virus.
const TOPICS = [
  ["alzheimers", "Alzheimer's disease", `"Alzheimer Disease"[mh] OR alzheimer*[tiab]`],
  ["artificial-intelligence", "Artificial intelligence", `"Artificial Intelligence"[mh:noexp] OR "Machine Learning"[mh] OR "artificial intelligence"[tiab] OR "machine learning"[tiab] OR "deep learning"[tiab] OR "large language model"[tiab] OR "large language models"[tiab] OR chatgpt[tiab]`],
  ["cancer", "Cancer", `"Neoplasms"[mh] OR cancer*[tiab] OR neoplasm*[tiab] OR carcinoma*[tiab] OR leukemia*[tiab] OR leukaemia*[tiab] OR lymphoma*[tiab] OR melanoma*[tiab] OR sarcoma*[tiab] OR glioma*[tiab] OR glioblastoma*[tiab] OR myeloma*[tiab]`],
  ["climate-change", "Climate change", `"Climate Change"[mh] OR "climate change"[tiab] OR "global warming"[tiab]`],
  ["covid-19", "COVID-19", `"COVID-19"[mh] OR "SARS-CoV-2"[mh] OR "covid-19"[tiab] OR "sars-cov-2"[tiab] OR "2019-ncov"[tiab]`],
  ["diabetes", "Diabetes", `"Diabetes Mellitus"[mh] OR diabet*[tiab]`],
  ["heart-disease", "Heart disease", `"Heart Diseases"[mh] OR "heart disease"[tiab] OR "heart diseases"[tiab] OR "heart failure"[tiab] OR "myocardial infarction"[tiab] OR "coronary artery disease"[tiab] OR "acute coronary syndrome"[tiab] OR "atrial fibrillation"[tiab] OR arrhythmia*[tiab] OR cardiomyopath*[tiab] OR "cardiac arrest"[tiab]`],
  ["hiv-aids", "HIV and AIDS", `"HIV"[mh] OR "HIV Infections"[mh] OR hiv[tiab] OR "acquired immunodeficiency syndrome"[tiab] OR "acquired immune deficiency syndrome"[tiab]`],
  ["obesity", "Obesity", `"Obesity"[mh] OR obes*[tiab]`],
  ["vaccines", "Vaccines", `"Vaccines"[mh] OR "Vaccination"[mh] OR vaccine*[tiab] OR vaccinat*[tiab]`],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (msg) => { throw new Error(msg); };

let last = 0;
async function ask(url) {
  for (let attempt = 1; ; attempt++) {
    await sleep(Math.max(0, last + GAP_MS - Date.now()));
    last = Date.now();
    let why, refused = false;
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
      const text = await res.text();
      if (res.ok) {
        // Errors can arrive as HTTP 200: only a well-formed answer counts.
        const j = JSON.parse(text);
        const r = j.esearchresult;
        if (j.einforesult || (r && /^\d+$/.test(r.count ?? "") && !r.ERROR)) return j;
      }
      refused = res.status === 403;
      why = `HTTP ${res.status}: ${text.slice(0, 200)}`;
    } catch (e) { why = e.message; }
    if (refused || attempt >= 6) fail(`${url}\n${why}`);
    console.log(`asking again (${why.slice(0, 80)})`);
    await sleep(3000 * 2 ** (attempt - 1));
  }
}
const search = (term) => ask(`${API}/esearch.fcgi?db=pubmed&retmode=json&retmax=0&term=${encodeURIComponent(term)}`);
// PubMed runs on several servers, each with its own build time; the number of records is what they share.
async function databaseSize() {
  const info = [(await ask(`${API}/einfo.fcgi?db=pubmed&retmode=json`)).einforesult.dbinfo].flat()[0];
  return /^\d+$/.test(info?.count ?? "") ? { records: Number(info.count), day: info.lastupdate.slice(0, 10) } : fail("PubMed did not say how many records it holds");
}

// A year is added from 1 March of the next one, when nearly all its papers are in.
function lastYear(isoDate) {
  const [y, m] = isoDate.split("-").map(Number);
  return m >= 3 ? y - 1 : y - 2;
}
function questions(newest) {
  const out = [];
  for (let y = FIRST_YEAR; y <= newest; y++) {
    out.push({ set: "all", year: y, term: `${y}[dp]` });
    out.push({ set: "medline", year: y, term: `medline[sb] AND ${y}[dp]` });
    out.push({ set: "up-to", year: y, term: `${FIRST_YEAR}:${y}[dp]` });
    for (const [topic, , q] of TOPICS) out.push({ set: topic, year: y, term: `(${q}) AND ${y}[dp]` });
  }
  return out;
}

async function fetchAll() {
  const retrieved = new Date().toISOString().slice(0, 10);
  const before = await databaseSize();
  const qs = questions(lastYear(retrieved));
  // Asked already today, of the same database: keep those answers.
  const known = new Map();
  try {
    const m = JSON.parse(await readFile("archive/manifest.json", "utf8"));
    if (m.retrieved === retrieved && m.database_records === before.records)
      for (const l of (await readFile("archive/answers.jsonl", "utf8")).trim().split("\n")) known.set(JSON.parse(l).term, JSON.parse(l).answer);
  } catch {}
  const lines = [];
  for (const [i, q] of qs.entries()) {
    lines.push(JSON.stringify({ ...q, answer: known.get(q.term) ?? (await search(q.term)).esearchresult }));
    if ((i + 1) % 100 === 0) console.log(`${i + 1} of ${qs.length} searches`);
  }
  if ((await databaseSize()).records !== before.records) fail("PubMed was updated during the run, so the counts don't belong together: run it again");
  const body = lines.join("\n") + "\n";
  await mkdir("archive", { recursive: true });
  await writeFile("archive/answers.jsonl.new", body);
  await rename("archive/answers.jsonl.new", "archive/answers.jsonl");
  await writeFile("archive/manifest.json", JSON.stringify({
    source: `${API}/esearch.fcgi`, database: "pubmed", database_records: before.records, database_updated: before.day, retrieved, requests: qs.length,
    file: "answers.jsonl", bytes: Buffer.byteLength(body), sha256: createHash("sha256").update(body).digest("hex"),
  }, null, 2) + "\n");
}

async function build() {
  const manifest = JSON.parse(await readFile("archive/manifest.json", "utf8"));
  const body = await readFile("archive/answers.jsonl", "utf8");
  if (createHash("sha256").update(body).digest("hex") !== manifest.sha256) fail("archive/answers.jsonl does not match its manifest");
  const newest = lastYear(manifest.retrieved);
  const expected = questions(newest);
  const answers = new Map();
  for (const line of body.trim().split("\n")) {
    const { set, year, term, answer } = JSON.parse(line);
    if (!/^\d+$/.test(answer.count)) fail(`${term}: no count`);
    // PubMed must have read the year as a publication date, not as a word.
    if (!answer.querytranslation?.includes(`${year}/12/31[Date - Publication]`)) fail(`${term}: PubMed read it as ${answer.querytranslation}`);
    const missing = [...(answer.errorlist?.phrasesnotfound ?? []), ...(answer.errorlist?.fieldsnotfound ?? [])];
    if (missing.length) fail(`${term}: PubMed no longer knows ${missing.join(", ")}`);
    if (answers.has(`${set} ${year}`)) fail(`two answers for ${set} ${year}`);
    answers.set(`${set} ${year}`, { term, n: Number(answer.count) });
  }
  if (answers.size !== expected.length) fail(`${answers.size} answers, expected ${expected.length}`);
  const get = (set, year, term) => {
    const a = answers.get(`${set} ${year}`) ?? fail(`no answer for ${set} ${year}`);
    return a.term === term ? a.n : fail(`${set} ${year}: the saved search is not the one in this script`);
  };
  const terms = new Map(expected.map((q) => [`${q.set} ${q.year}`, q.term]));
  const count = (set, year) => get(set, year, terms.get(`${set} ${year}`));

  const all = [], byTopic = [];
  for (let y = FIRST_YEAR; y <= newest; y++) {
    const papers = count("all", y);
    const once = count("up-to", y) - (y > FIRST_YEAR ? count("up-to", y - 1) : 0);
    if (papers < 50000 || papers > 5e6) fail(`${y}: ${papers} papers is not believable`);
    if (once > papers || once < papers * 0.7) fail(`${y}: ${once} counted once against ${papers}`);
    const before = all.at(-1)?.[1];
    if (before && (papers < before * 0.75 || papers > before * 1.35)) fail(`${y}: ${papers} papers after ${before} the year before`);
    const medline = count("medline", y);
    if (medline > papers || medline < papers * 0.3) fail(`${y}: ${medline} papers in MEDLINE of ${papers}`);
    all.push([y, papers, once, medline]);
    for (const [topic] of TOPICS) {
      const n = count(topic, y);
      if (n > papers * 0.3) fail(`${topic} ${y}: ${n} of ${papers} papers is not believable`);
      byTopic.push([y, topic, n, ((n / papers) * 100).toFixed(3)]);
    }
  }
  // A published count moves a little as records are added and indexed. A big move means the
  // database or a subject heading changed, and a person should look before it goes out.
  for (const [file, rows, keys, col] of [["data/papers-by-year.csv", all, 1, 1], ["data/topics-by-year.csv", byTopic, 2, 2]]) {
    let old; try { old = await readFile(file, "utf8"); } catch { continue; }
    const was = new Map(old.trim().split("\n").slice(1).map((l) => l.split(",")).map((c) => [c.slice(0, keys).join(" "), Number(c[col])]));
    for (const r of rows) {
      const k = r.slice(0, keys).join(" "), a = was.get(k), b = r[col];
      if (a >= 1000 && Math.abs(b / a - 1) > 0.25) fail(`${file} ${k}: ${a} before, ${b} now`);
    }
  }
  const quote = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
  const csv = (header, rows) => [header, ...rows].map((r) => r.map(quote).join(",")).join("\n") + "\n";
  await mkdir("data", { recursive: true });
  await writeFile("data/papers-by-year.csv", csv(["year", "papers", "papers_counted_once", "papers_in_medline"], all));
  await writeFile("data/topics-by-year.csv", csv(["year", "topic", "papers", "share_of_all_percent"], byTopic));
  // The newest year on its own, to one decimal place, beside the year ten years before it.
  const share = (y, topic) => ((count(topic, y) / count("all", y)) * 100).toFixed(1);
  const latest = TOPICS.map(([topic, name]) => [topic, name, newest, count(topic, newest), share(newest, topic), share(newest - 10, topic)]).sort((a, b) => b[3] - a[3]);
  await writeFile("data/topics-latest-year.csv", csv(["topic", "topic_name", "year", "papers", "share_of_all_percent", "share_ten_years_before_percent"], latest));
  await writeFile("data/topic-searches.csv", csv(["topic", "topic_name", "pubmed_search"], TOPICS));
  console.log(`${FIRST_YEAR} to ${newest}: ${all.length} years, ${byTopic.length} topic counts, from ${manifest.database_records} records`);
}

if (!process.argv.includes("--offline")) await fetchAll();
await build();
