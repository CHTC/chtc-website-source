// Compiles every research-computing document the way the site does, so a
// bad frontmatter field, `related_pages` entry that names no guide, MDX
// syntax error or unknown component (neither a standard one nor imported) is
// reported for all documents at once instead of stopping `next build` at the
// first one.
//
//   npx tsx scripts/check-docs.mts
import fs from 'fs';
import path from 'path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile, createProcessor, type CompileOptions } from '@mdx-js/mdx';
import { VFile } from 'vfile';
import { mdxOptions } from '../mdx-options.mjs';
import { docHeadings, getDocs, relatedPages } from '../app/uw-research-computing/_lib/docs';
import { docComponents } from '../app/uw-research-computing/_components/docComponents';
import { Tip } from '../app/uw-research-computing/_components/DocBlocks';

type PluginSpec = string | [string, unknown];
type Pluggable = NonNullable<CompileOptions['remarkPlugins']>[number];

/** The config names plugins by module (for Turbopack); load them as `@next/mdx` does. */
const load = (specs: PluginSpec[]): Promise<Pluggable[]> =>
  Promise.all(
    specs.map(async (spec) => {
      const [name, options] = Array.isArray(spec) ? spec : [spec];
      const { default: plugin } = await import(name);
      return (options === undefined ? plugin : [plugin, options]) as Pluggable;
    })
  );

const remarkPlugins = await load(mdxOptions.remarkPlugins as PluginSpec[]);
const rehypePlugins = await load(mdxOptions.rehypePlugins as PluginSpec[]);

const cardTocFixture = new VFile({
  path: path.join(process.cwd(), 'content', 'uw-research-computing', 'docs', 'card-toc-check.mdx'),
  value: `# Overview

## Before

<Card id="anchored-card" title="Anchored card">

Card content.

</Card>

<Card title="Unanchored card">

Card content.

</Card>

## After`,
});
await compile(cardTocFixture, { remarkPlugins, rehypePlugins });
const fixtureItems = docHeadings(cardTocFixture.data.toc).map(({ id, text }) => [id, text]);
const expectedFixtureItems = [
  ['overview', 'Overview'],
  ['before', 'Before'],
  ['anchored-card', 'Anchored card'],
  ['after', 'After'],
];
if (JSON.stringify(fixtureItems) !== JSON.stringify(expectedFixtureItems)) {
  throw new Error(`Anchored Card TOC regression: expected ${JSON.stringify(expectedFixtureItems)}, got ${JSON.stringify(fixtureItems)}`);
}

const terminalFixture = new VFile({
  path: path.join(process.cwd(), 'content', 'uw-research-computing', 'docs', 'terminal-check.mdx'),
  value: `<Terminal>

\`\`\`
[netid@ap2002]$ condor_watch_q
4839429    -      -    1     -      1   4839429.0
4839838    1      6    -     3     10   4839838.1 ... 4839838.9 [-->>>>>>>>>>>>######]
Total Progress: [----->>>>>=====######]
Updated at 2026-04-06 16:13:39
\`\`\`

\`\`\`python
print("python")
\`\`\`

</Terminal>

\`\`\`
plain text
\`\`\``,
});
const terminalOutput = String(await compile(terminalFixture, { remarkPlugins, rehypePlugins }));
const shellLanguageCount = terminalOutput.match(/language-shell/g)?.length ?? 0;
if (shellLanguageCount !== 0) {
  throw new Error(`Terminal syntax regression: unlabeled fences should remain unlabeled, got ${shellLanguageCount} shell blocks`);
}
const idleColorCount = terminalOutput.match(/condor-watch-q-idle/g)?.length ?? 0;
if (idleColorCount !== 2) {
  throw new Error(`Terminal syntax regression: expected only two yellow progress-bar runs, got ${idleColorCount}`);
}
for (const expected of [
  'language-python',
  'condor-watch-q-active',
  'condor-watch-q-done',
]) {
  if (!terminalOutput.includes(expected)) {
    throw new Error(`Terminal syntax/highlighting regression: compiled output is missing ${expected}`);
  }
}

const tipHeader = renderToStaticMarkup(createElement(Tip, { header: 'Use `Insert code` and `condor_q`' }));
for (const expected of ['<code>Insert code</code>', '<code>condor_q</code>']) {
  if (!tipHeader.includes(expected)) {
    throw new Error(`Tip header regression: expected inline code ${expected} in the rendered header`);
  }
}

type Node = { type: string; name?: string | null; value?: string; children?: Node[] };

/** Available without an import; `DocBody` adds `ExcerptTabs`. */
const STANDARD = [...Object.keys(docComponents()), 'ExcerptTabs'];

/**
 * Components the document uses as tags that are neither standard nor
 * imported. MDX only notices when the page renders, as "Expected component
 * `Tipp` to be defined".
 */
const parser = createProcessor({ remarkPlugins });
function unknownComponents(value: string): string[] {
  const used = new Set<string>();
  const bound = new Set<string>(STANDARD);
  const visit = (node: Node) => {
    if ((node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') && node.name && /^[A-Z]/.test(node.name)) {
      used.add(node.name.split('.')[0]);
    }
    if (node.type === 'mdxjsEsm' && node.value) {
      for (const match of node.value.matchAll(/\b[A-Za-z_$][\w$]*\b/g)) bound.add(match[0]);
    }
    node.children?.forEach(visit);
  };
  visit(parser.parse(value) as Node);
  return [...used].filter((name) => !bound.has(name)).sort();
}

const docs = getDocs(); // throws on invalid frontmatter
const docsDir = path.join(process.cwd(), 'content', 'uw-research-computing', 'docs');
let failures = 0;
for (const doc of docs) {
  const file = path.join(docsDir, `${doc.file}.mdx`);
  const value = fs.readFileSync(file, 'utf8');
  try {
    relatedPages(doc); // throws on an entry that names no guide
    const unknown = unknownComponents(value);
    if (unknown.length) {
      failures += 1;
      console.log(`${doc.file}.mdx: unknown component (not standard, not imported): ${unknown.join(', ')}`);
      continue;
    }
    // The path matters: the repository's own plugins only rewrite documents.
    await compile(new VFile({ path: file, value }), { remarkPlugins, rehypePlugins });
  } catch (error) {
    failures += 1;
    const message = error instanceof Error ? error.message : String(error);
    console.log(`${doc.file}.mdx: ${message.split('\n')[0]}`);
  }
}
console.log(`${docs.length} documents, ${failures} failed to compile`);
process.exit(failures ? 1 : 0);
