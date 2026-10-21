import { buildEdition } from "@/lib/edition";
import Feed from "./Feed";

// Rebuild the briefing at most once an hour. Visitors always get the saved
// copy instantly; a fresh one is prepared in the background when it's stale.
export const revalidate = 3600;
export const maxDuration = 60;

export default async function Home() {
  const edition = await buildEdition();
  return <Feed edition={edition} />;
}
