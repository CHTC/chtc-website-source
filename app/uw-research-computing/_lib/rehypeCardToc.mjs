/**
 * @typedef {{
 *   type: string,
 *   name?: string | null,
 *   tagName?: string,
 *   attributes?: { type: string, name?: string, value?: unknown }[],
 *   properties?: { id?: unknown },
 *   position?: { start?: { offset?: number } },
 *   children?: Node[],
 *   depth?: number,
 *   value?: string,
 *   id?: string,
 * }} Node
 * @typedef {{ depth: number, value: string, id?: string, children?: TocEntry[] }} TocEntry
 */

/** Match the rendered Card title (`h3`) to a second-level document heading. */
const CARD_DEPTH = 2;

/** @param {TocEntry[]} entries @param {TocEntry[]} [flattened] */
function flattenToc(entries, flattened = []) {
  for (const { depth, value, id, children } of entries) {
    flattened.push({ depth, value, id });
    if (children) flattenToc(children, flattened);
  }
  return flattened;
}

/** @param {TocEntry[]} entries */
function buildToc(entries) {
  const root = { depth: 0, children: [] };
  const parents = [root];

  for (const { depth, value, id } of entries) {
    while (parents.length > 1 && parents.at(-1).depth >= depth) parents.pop();
    const entry = { depth, value, ...(id ? { id } : {}), children: [] };
    parents.at(-1).children.push(entry);
    parents.push(entry);
  }

  /** @param {TocEntry[]} entries */
  const removeEmptyChildren = (entries) => {
    for (const entry of entries) {
      if (entry.children.length === 0) delete entry.children;
      else removeEmptyChildren(entry.children);
    }
  };
  removeEmptyChildren(root.children);
  return root.children;
}

export default function rehypeCardToc() {
  return (
    /** @type {Node} */ tree,
    /** @type {{ data: { toc?: TocEntry[] } }} */ file
  ) => {
    const toc = file.data.toc;
    if (!Array.isArray(toc)) return;

    const headingOffsets = [];
    const cards = [];
    const visit = (/** @type {Node} */ node) => {
      if (node.type === 'element' && /^h[1-6]$/.test(node.tagName ?? '')) {
        headingOffsets.push(node.position?.start?.offset ?? Number.MAX_SAFE_INTEGER);
      }

      if (
        (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
        node.name === 'Card'
      ) {
        const id = node.attributes?.find((attribute) => attribute.name === 'id')?.value;
        const title = node.attributes?.find((attribute) => attribute.name === 'title')?.value;
        const offset = node.position?.start?.offset;
        if (typeof id === 'string' && id.length > 0 && typeof title === 'string' && typeof offset === 'number') {
          cards.push({ depth: CARD_DEPTH, value: title, id, offset });
        }
      }

      node.children?.forEach(visit);
    };
    visit(tree);

    if (cards.length === 0) return;

    const headings = flattenToc(toc).map((entry, index) => ({
      ...entry,
      offset: headingOffsets[index] ?? Number.MAX_SAFE_INTEGER,
    }));

    file.data.toc = buildToc(
      [...headings, ...cards]
        .map((entry, index) => ({ ...entry, index }))
        .sort((a, b) => a.offset - b.offset || a.index - b.index)
        .map(({ depth, value, id }) => ({ depth, value, id }))
    );
  };
}
