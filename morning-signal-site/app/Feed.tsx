"use client";

import { useEffect, useState } from "react";
import type { Category, Edition, Story } from "@/lib/edition";

const CATS: Category[] = ["AI", "Tech", "Startups", "VC"];
const LABEL: Record<Category, string> = { AI: "AI", Tech: "Tech", Startups: "Startups", VC: "VC & Funding" };
type Filter = "All" | Category;

const TZ = "America/New_York";
function fmtLong(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: TZ, weekday: "long", month: "long", day: "numeric", year: "numeric" });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }) + " ET";
}

function StoryRow({ s, rank }: { s: Story; rank?: number }) {
  return (
    <li className="story">
      {rank !== undefined && <div className="rank" aria-hidden="true">{rank}</div>}
      <div className="body">
        <div className="meta">
          <span className={`cat cat-${s.category}`}>
            <span className="dot" />
            {LABEL[s.category]}
          </span>
          <span>{s.source}</span>
          {s.amount && <span className="amount">{s.amount}</span>}
        </div>
        <a className="headline" href={s.url} target="_blank" rel="noopener noreferrer">
          {s.title}
          <span className="arrow">↗</span>
        </a>
        {s.summary && <p className="summary">{s.summary}</p>}
        {s.also.length > 0 && (
          <div className="also">
            <span>Also covered by</span>
            {s.also.map((a) => (
              <a key={a.url} href={a.url} target="_blank" rel="noopener noreferrer">
                {a.source}
              </a>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

export default function Feed({ edition }: { edition: Edition }) {
  const [filter, setFilter] = useState<Filter>("All");

  useEffect(() => {
    try {
      const f = localStorage.getItem("ms-filter") as Filter | null;
      if (f && (f === "All" || CATS.includes(f as Category))) setFilter(f);
    } catch {}
  }, []);

  function choose(f: Filter) {
    setFilter(f);
    try { localStorage.setItem("ms-filter", f); } catch {}
    window.scrollTo({ top: 0 });
  }

  const stories = edition.stories;
  const counts: Record<Filter, number> = { All: stories.length, AI: 0, Tech: 0, Startups: 0, VC: 0 };
  stories.forEach((s) => counts[s.category]++);

  const visible = filter === "All" ? stories : stories.filter((s) => s.category === filter);
  const top = filter === "All" ? visible.filter((s) => s.top).slice(0, 5) : [];
  const rest = visible.filter((s) => !top.includes(s));

  return (
    <div className="wrap">
      <header className="mast">
        <div className="brand">
          <h1>
            Morning <span>Signal</span>
          </h1>
          <div className="dateline">
            {fmtLong(edition.generatedAt)} · {stories.length} stories from {edition.articlesScanned} articles
          </div>
        </div>
        <div className="updated">Updated {fmtTime(edition.generatedAt)}</div>
      </header>

      {edition.note && <div className="note">{edition.note}</div>}

      <nav className="filters" aria-label="Filter by category">
        {(["All", ...CATS] as Filter[]).map((c) => (
          <button
            key={c}
            type="button"
            className={`chip ${c !== "All" ? "cat-" + c : ""}`}
            aria-pressed={filter === c}
            onClick={() => choose(c)}
          >
            {c !== "All" && <span className="dot" />}
            {c === "All" ? "All stories" : LABEL[c]}
            <span className="n">{counts[c]}</span>
          </button>
        ))}
      </nav>

      <main>
        {visible.length === 0 ? (
          <div className="state">
            <strong>{stories.length ? "Nothing in this category today" : "No stories yet"}</strong>
            <span>{stories.length ? "Pick another filter to see the rest of the edition." : "The next update will try again within the hour."}</span>
          </div>
        ) : (
          <>
            {top.length > 0 && (
              <section className="top">
                <div className="section-head">
                  <h2>Top stories</h2>
                  <span className="count">{top.length}</span>
                </div>
                <ol className="list">
                  {top.map((s, i) => <StoryRow key={s.url} s={s} rank={i + 1} />)}
                </ol>
              </section>
            )}
            {rest.length > 0 && (
              <section className="rest">
                <div className="section-head">
                  <h2>{filter === "All" ? "The rest of the wire" : LABEL[filter]}</h2>
                  <span className="count">{rest.length}</span>
                </div>
                <ul className="list plain">
                  {rest.map((s) => <StoryRow key={s.url} s={s} />)}
                </ul>
              </section>
            )}
          </>
        )}
      </main>

      <footer className="foot">
        Refreshed about once an hour from {edition.sourcesOk} news sources, including TechCrunch, The Verge, the New York Times, CNBC, BBC, Hacker News and Google News.
        {edition.rankedBy === "claude" ? " Ranked and summarized by Claude." : ""} Headlines open the original article.
      </footer>
    </div>
  );
}
