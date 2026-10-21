// The news sources the site reads. Add or remove lines freely —
// any RSS or Atom feed URL works. A feed that fails to load is skipped.

export type Source = { name: string; url: string };

export const SOURCES: Source[] = [
  // Tech and AI outlets
  { name: "TechCrunch", url: "https://techcrunch.com/feed/" },
  { name: "TechCrunch", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "TechCrunch", url: "https://techcrunch.com/category/startups/feed/" },
  { name: "TechCrunch", url: "https://techcrunch.com/category/venture/feed/" },
  { name: "The Verge", url: "https://www.theverge.com/rss/index.xml" },
  { name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/index" },
  { name: "Wired", url: "https://www.wired.com/feed/rss" },
  { name: "VentureBeat", url: "https://venturebeat.com/category/ai/feed/" },
  { name: "MIT Technology Review", url: "https://www.technologyreview.com/feed/" },
  { name: "Engadget", url: "https://www.engadget.com/rss.xml" },
  { name: "The Next Web", url: "https://thenextweb.com/feed" },
  { name: "Crunchbase News", url: "https://news.crunchbase.com/feed/" },

  // Major newspapers and TV
  { name: "New York Times", url: "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml" },
  { name: "CNBC", url: "https://www.cnbc.com/id/19854910/device/rss/rss.html" },
  { name: "BBC", url: "https://feeds.bbci.co.uk/news/technology/rss.xml" },
  { name: "CNN", url: "http://rss.cnn.com/rss/cnn_tech.rss" },

  // Google News searches (covers Reuters, Bloomberg, WSJ, CNN, and many more)
  { name: "Google News", url: "https://news.google.com/rss/search?q=artificial+intelligence+when:1d&hl=en-US&gl=US&ceid=US:en" },
  { name: "Google News", url: "https://news.google.com/rss/search?q=OpenAI+OR+Anthropic+OR+Nvidia+OR+%22Google+Gemini%22+when:1d&hl=en-US&gl=US&ceid=US:en" },
  { name: "Google News", url: "https://news.google.com/rss/search?q=startup+raises+funding+round+when:1d&hl=en-US&gl=US&ceid=US:en" },
  { name: "Google News", url: "https://news.google.com/rss/search?q=%22venture+capital%22+fund+when:1d&hl=en-US&gl=US&ceid=US:en" },
  { name: "Google News", url: "https://news.google.com/rss/search?q=tech+IPO+OR+acquisition+when:1d&hl=en-US&gl=US&ceid=US:en" },

  // What builders are talking about
  { name: "Hacker News", url: "https://hnrss.org/frontpage?points=150" },
];
