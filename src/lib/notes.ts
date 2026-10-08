import { getCollection } from 'astro:content';

export type NoteLink = { slug: string; title: string };

/** All non-draft notes, newest first. */
export async function getSortedNotes() {
	const notes = await getCollection('notes', ({ data }) => !data.draft);
	return notes.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/**
 * Build a forward/backlink graph from explicit frontmatter `links` (slugs).
 * Missing or draft slugs are ignored so experiments can't break the build.
 */
export async function getNoteGraph() {
	const notes = await getSortedNotes();
	const bySlug = new Map(notes.map((n) => [n.id, n]));
	const outgoing = new Map<string, NoteLink[]>();
	const backlinks = new Map<string, NoteLink[]>();

	for (const note of notes) {
		const links: NoteLink[] = [];
		for (const slug of note.data.links ?? []) {
			const target = bySlug.get(slug);
			if (target) links.push({ slug: target.id, title: target.data.title });
		}
		outgoing.set(note.id, links);
		if (!backlinks.has(note.id)) backlinks.set(note.id, []);
	}

	for (const note of notes) {
		for (const link of outgoing.get(note.id) ?? []) {
			backlinks.get(link.slug)?.push({ slug: note.id, title: note.data.title });
		}
	}

	return { bySlug, outgoing, backlinks };
}
