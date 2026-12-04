import { render, type CollectionEntry } from "astro:content";
import { getSortedPosts } from "./getSortedPosts";
import { slugifyStr } from "./slugify";

type Post = CollectionEntry<"posts">;

export type Challenge = {
  name: string;
  category?: string;
  anchor: string;
  post: Post;
};

export type CtfEvent = {
  slug: string;
  name: string;
  posts: Post[];
  challenges: Challenge[];
  categories: string[];
  start: Date;
};

// `## Challenge name (web)` -> { name: "Challenge name", category: "web" }
const CHALLENGE_HEADING = /^(.+?)\s*\(([a-z0-9-]+)\)\s*$/i;

export const eventSlug = (name: string) => slugifyStr(name);
export const eventUrl = (name: string) =>
  `/writeups/events/${eventSlug(name)}/`;

/** CTF write-ups grouped by their `event` frontmatter, newest event first. */
export async function getCtfEvents(all: Post[]): Promise<CtfEvent[]> {
  const posts = getSortedPosts(all).filter(
    p => p.data.kind === "writeup" && p.data.platform === "ctf" && p.data.event
  );

  const bySlug = new Map<string, CtfEvent>();
  for (const post of posts) {
    const name = post.data.event!;
    const slug = eventSlug(name);
    const ev = bySlug.get(slug) ?? {
      slug,
      name,
      posts: [],
      challenges: [],
      categories: [],
      start: post.data.pubDatetime,
    };
    ev.posts.push(post);
    if (post.data.pubDatetime < ev.start) ev.start = post.data.pubDatetime;

    // h2 headings shaped like "Name (category)" are challenges; a single-
    // challenge post with no such heading counts as one challenge itself.
    const { headings } = await render(post);
    const found = headings
      .filter(h => h.depth === 2)
      .map(h => ({ h, m: h.text.match(CHALLENGE_HEADING) }))
      .filter(({ m }) => m);
    if (found.length) {
      for (const { h, m } of found)
        ev.challenges.push({
          name: m![1],
          category: m![2].toLowerCase(),
          anchor: h.slug,
          post,
        });
    } else {
      ev.challenges.push({
        name: post.data.title,
        category: post.data.category,
        anchor: "",
        post,
      });
    }
    bySlug.set(slug, ev);
  }

  for (const ev of bySlug.values()) {
    ev.posts.sort((a, b) => +a.data.pubDatetime - +b.data.pubDatetime);
    ev.categories = [
      ...new Set(ev.challenges.map(c => c.category).filter(Boolean)),
    ].sort() as string[];
  }
  return [...bySlug.values()].sort((a, b) => +b.start - +a.start);
}
