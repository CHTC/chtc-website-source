import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { listingMetadata } from '@/utils/metadata';
import DocBody from '../_components/DocBody';
import DocLayout from '../_components/DocLayout';
import RelatedPages, { DEFAULT_RELATED_PAGES_HEADING, RELATED_PAGES_ID } from '../_components/RelatedPages';
import { docHeadings, getDoc, getDocs, importDoc, relatedPages, sidebarMenus } from '../_lib/docs';

type Params = Promise<{ slug: string[] }>;

/** One static page per converted document in content/uw-research-computing/docs. */
export function generateStaticParams() {
  return getDocs().map((doc) => ({ slug: doc.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const doc = getDoc((await params).slug);
  if (!doc) return {};
  const metadata = listingMetadata(doc.data.title, doc.data.description, doc.path);
  return doc.data.noindex ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

export default async function Page({ params }: { params: Params }) {
  const doc = getDoc((await params).slug);
  if (!doc) notFound();
  const { default: Content, tableOfContents } = await importDoc(doc);
  const related = relatedPages(doc);
  const relatedHeading = doc.data.related_pages_heading ?? DEFAULT_RELATED_PAGES_HEADING;
  const headings = docHeadings(tableOfContents);
  if (related.length > 0) {
    // Listed with the guide's top-level headings.
    const depth = headings.length > 0 ? Math.min(...headings.map((h) => h.depth)) : 1;
    headings.push({ depth, id: RELATED_PAGES_ID, text: relatedHeading });
  }

  return (
    <DocLayout
      title={doc.data.title}
      width={doc.data.width}
      menus={sidebarMenus(doc)}
      headings={headings}
      searchable={!doc.data.noindex}
    >
      <DocBody doc={doc} Content={Content} />
      <RelatedPages pages={related} heading={relatedHeading} />
    </DocLayout>
  );
}
