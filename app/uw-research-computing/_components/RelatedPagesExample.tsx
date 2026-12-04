import { Box } from '@mui/material';
import { resolveRelatedPages } from '../_lib/docs';
import RelatedPages from './RelatedPages';

/**
 * The cards a `related_pages` list produces, drawn in the body of a guide so
 * the staff documentation can show them beside its example. Guides list their
 * own related pages in the frontmatter, not with this.
 */
const RelatedPagesExample = ({ pages, heading }: { pages: string[]; heading?: string }) => (
  <Box sx={{ '& > section': { mt: 3, mb: 4 } }}>
    <RelatedPages
      pages={resolveRelatedPages(pages, 'a <RelatedPagesExample> list')}
      heading={heading}
      id='related-pages-example'
      headingComponent='p'
    />
  </Box>
);

export default RelatedPagesExample;
