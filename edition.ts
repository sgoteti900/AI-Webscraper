import { fetchAllItems, type Item } from "./feeds";

export type Category = "AI" | "Tech" | "Startups" | "VC";

export type Story = {
  title: string;
  summary: string;
  category: Category;
  top: boolean;
  amount?: string;
  source: string;
  url: string;
  also: { source: string; url: string }[];
};

export type Edition = {
  generatedAt: string;
  stories: Story[];
  articlesScanned: number;
  sourcesOk: number;
  rankedBy: "claude" | "fallback";
  note?: string;
};

const CATEGORIES: Category[] = ["AI", "Tech", "Startups", "VC"];

// ---------- Claude ranking ----------

const TOOL = {
  name: "publish_edition",
  description: "Publish the ranked news briefing.",
  input_schema: {
    type: "object",
    properties: {
      stories: {
        type: "array",
        description: "18 to 25 stories, most important first.",
        items: {
          type: "object",
          properties: {
            articles: {
              type: "array",
              items: { type: "integer" },
              description: "Indexes of every article about this same event. Put the best original source first.",
            },
            title: { type: "string", description: "Clear, factual headline in your own words, under 110 characters." },
            summary: { type: "string", description: "1-2 plain sentences: what happened and why it matters. Only facts from the articles." },
            category: { type: "string", enum: CATEGORIES },
            top: { type: "boolean", description: "True for the 5 most important stories only." },
            amount: { type: "string", description: "Funding stories only, e.g. '$50M Series B' or '$400M fund'. Omit otherwise." },
          },
          required: ["articles", "title", "summary", "category", "top"],
        },
      },
    },
    required: ["stories"],
  },
};

const SYSTEM = `You are the editor of a daily briefing for a reader who follows AI, tech, startups and venture capital and has 10 minutes to catch up.

From the numbered articles, pick the 18-25 most important real-world events from the last day. Group articles that cover the same event into one story.

Rank by importance: how many outlets covered it, the size of the money or companies involved, and whether it is a concrete event (launch, funding round, acquisition, IPO, earnings, regulation, lawsuit, security incident, major hire or departure). Skip opinion pieces, product reviews, deals and discounts, how-to guides, listicles, and stories unrelated to tech or business.

Categories: AI = AI labs, models, AI products, AI policy and AI safety. VC = venture funds, VC firms, and large late-stage rounds or valuations. Startups = early and mid-stage startup rounds, launches and shutdowns. Tech = everything else in tech (big tech, devices, security, earnings, markets).

Write headlines and summaries in your own words. Never invent facts or numbers that are not in the articles. Mark exactly 5 stories as top.`;

async function rankWithClaude(items: Item[]): Promise<Story[]> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY is not set");
  const model = process.env.CLAUDE_MODEL || "claude-haiku-5-5";

  const list = items
    .map((it, i) => `[${i}] ${it.source} | ${it.title}${it.snippet ? " | " + it.snippet.slice(0, 160) : ""}`)
    .join("\n");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 8000,
      system: SYSTEM,
      tools: [TOOL],
      tool_choice: { type: "tool", name: TOOL.name },
      messages: [{ role: "user", content: `Today's articles:\n\n${list}` }],
    }),
    signal: AbortSignal.timeout(90000),
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Claude API error ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const block = (data.content || []).find((b: { type: string }) => b.type === "tool_use");
  const raw: unknown[] = block?.input?.stories ?? [];

  const used = new Set<number>();
  const stories: Story[] = [];
  for (const r of raw) {
    const s = r as Record<string, unknown>;
    const idx = (Array.isArray(s.articles) ? s.articles : [])
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= 0 && n < items.length && !used.has(n));
    if (!idx.length) continue;
    idx.forEach((n) => used.add(n));
    const [first, ...rest] = idx.map((n) => items[n]);
    const otherSources = rest.filter((it) => it.source !== first.source);
    stories.push({
      title: String(s.title || first.title),
      summary: String(s.summary || ""),
      category: CATEGORIES.includes(s.category as Category) ? (s.category as Category) : "Tech",
      top: Boolean(s.top),
      amount: s.amount ? String(s.amount) : undefined,
      source: first.source,
      url: first.url,
      also: dedupeSources(otherSources).slice(0, 4),
    });
  }
  // Guarantee a sensible "top" section even if the model marks too many or too few.
  let topCount = 0;
  for (const st of stories) {
    if (st.top && topCount < 5) topCount++;
    else st.top = false;
  }
  if (topCount === 0) stories.slice(0, 5).forEach((st) => (st.top = true));
  return stories;
}

function dedupeSources(items: Item[]) {
  const seen = new Set<string>();
  const out: { source: string; url: string }[] = [];
  for (const it of items) {
    if (seen.has(it.source)) continue;
    seen.add(it.source);
    out.push({ source: it.source, url: it.url });
  }
  return out;
}

// ---------- Fallback when Claude is unavailable ----------

const STOP = new Set("the a an and or of to in on for with at by from as is are was be its it this that after over new says said will".split(" "));

function tokens(title: string): Set<string> {
  return new Set(title.toLowerCase().replace(/[^a-z0-9$ ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
}

function similar(a: Set<string>, b: Set<string>): boolean {
  let inter = 0;
  a.forEach((w) => { if (b.has(w)) inter++; });
  return inter >= 3 && inter / Math.min(a.size, b.size) >= 0.5;
}

function guessCategory(text: string): Category {
  const t = text.toLowerCase();
  if (/\b(fund (i|ii|iii|iv|v|vi)|venture capital|vc firm|general partner|limited partners|closes .* fund|valuation)\b/.test(t)) return "VC";
  if (/\b(raises|raised|seed round|series [a-d]|pre-seed|funding round|startup)\b/.test(t)) return "Startups";
  if (/\b(ai|artificial intelligence|openai|anthropic|claude|chatgpt|gemini|llm|model|deepseek|nvidia|agent)\b/.test(t)) return "AI";
  return "Tech";
}

const RELEVANT = /\b(ai|tech|startup|raises|funding|venture|vc|ipo|acqui|openai|anthropic|google|apple|microsoft|meta|amazon|nvidia|tesla|chip|software|app|cyber|hack|data|cloud|robot|crypto|valuation|series [a-d]|seed)\b/i;

function fallbackRank(items: Item[]): Story[] {
  const clusters: { items: Item[]; toks: Set<string> }[] = [];
  for (const it of items) {
    if (it.source === "Hacker News" && !RELEVANT.test(it.title)) continue;
    const toks = tokens(it.title);
    const c = clusters.find((cl) => similar(cl.toks, toks));
    if (c) c.items.push(it);
    else clusters.push({ items: [it], toks });
  }
  const now = Date.now();
  clusters.sort((a, b) => {
    const score = (cl: typeof a) => {
      const outlets = new Set(cl.items.map((i) => i.source)).size;
      const newest = Math.max(...cl.items.map((i) => i.published || 0));
      return outlets * 10 - (now - newest) / 3_600_000;
    };
    return score(b) - score(a);
  });
  return clusters.slice(0, 25).map((cl, i) => {
    const [first, ...rest] = cl.items;
    return {
      title: first.title,
      summary: first.snippet,
      category: guessCategory(first.title + " " + first.snippet),
      top: i < 5,
      source: first.source,
      url: first.url,
      also: dedupeSources(rest.filter((r) => r.source !== first.source)).slice(0, 4),
    };
  });
}

// ---------- Build the edition ----------

export async function buildEdition(): Promise<Edition> {
  const { items, sourcesOk } = await fetchAllItems();
  const base = { generatedAt: new Date().toISOString(), articlesScanned: items.length, sourcesOk };

  if (!items.length) {
    return { ...base, stories: [], rankedBy: "fallback", note: "No news feeds could be reached. The site will try again within the hour." };
  }

  try {
    const stories = await rankWithClaude(items);
    if (stories.length >= 3) return { ...base, stories, rankedBy: "claude" };
    throw new Error("Claude returned too few stories");
  } catch (err) {
    console.error("[morning-signal] ranking fell back:", err);
    const missingKey = !process.env.ANTHROPIC_API_KEY;
    return {
      ...base,
      stories: fallbackRank(items),
      rankedBy: "fallback",
      note: missingKey
        ? "Add your ANTHROPIC_API_KEY in Vercel to get AI-ranked stories with summaries. Until then, headlines are sorted by how many outlets covered them."
        : "AI ranking was unavailable for this update, so headlines are sorted by how many outlets covered them.",
    };
  }
}
