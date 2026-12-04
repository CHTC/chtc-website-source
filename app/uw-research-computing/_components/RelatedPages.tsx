import { Box, Card, CardActionArea, cardActionAreaClasses, svgIconClasses, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { cardExcerpt } from '../_lib/cardExcerpt';
import type { RelatedPage } from '../_lib/docs';
import { SCROLL_MARGIN } from '../_lib/layout';

/** The section's anchor; the page also lists the section under "On this page". */
export const RELATED_PAGES_ID = 'related-pages';

/** The heading when the guide's `related_pages_heading` does not set one. */
export const DEFAULT_RELATED_PAGES_HEADING = 'Related pages';

/** Space between the cards; the column widths are worked out from it. */
const GAP = '1.5rem';

/**
 * The end of a guide: under a heading such as "Related pages" or "Next
 * steps", a card for each guide its `related_pages` frontmatter names, with
 * that guide's title, its description cut to fit (`cardExcerpt`) and an
 * arrow, up to three to a row. Renders nothing without any.
 */
const RelatedPages = ({
  pages,
  heading = DEFAULT_RELATED_PAGES_HEADING,
  id = RELATED_PAGES_ID,
  headingComponent = 'h2',
}: {
  pages: RelatedPage[];
  /** The guide's `related_pages_heading`. */
  heading?: string;
  /** The heading's id; an example on a page that has the section too needs its own. */
  id?: string;
  /** `p` keeps an example's heading out of the page's outline. */
  headingComponent?: 'h2' | 'p';
}) => {
  if (pages.length === 0) return null;

  return (
    <Box component='section' aria-labelledby={id} data-pagefind-ignore sx={{ mt: 6 }}>
      {/* Looks like a top-level heading in the guide's body. */}
      <Typography
        id={id}
        component={headingComponent}
        variant='h4'
        sx={{ scrollMarginTop: `${SCROLL_MARGIN}px`, mb: 3 }}
      >
        {heading}
      </Typography>
      <Box
        component='ul'
        sx={{
          listStyle: 'none',
          p: 0,
          m: 0,
          display: 'grid',
          gap: GAP,
          // As many cards to a row as are at least 13rem wide, but never more
          // than three: each column is also at least a third of the row.
          gridTemplateColumns: `repeat(auto-fill, minmax(max(13rem, calc((100% - 2 * ${GAP}) / 3)), 1fr))`,
        }}
      >
        {pages.map((page) => (
          <li key={page.href}>
            <Card
              variant='outlined'
              sx={{
                height: '100%',
                border: 2,
                borderColor: 'primary.main',
                borderRadius: 1,
                // The theme hides a card's border on hover; keep the red one.
                '&:hover': { borderColor: 'primary.main' },
              }}
            >
              <CardActionArea
                href={page.href}
                sx={{
                  height: '100%',
                  px: 3,
                  pt: 3.5,
                  pb: 2.5,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  // No darkening on hover; the highlight still marks keyboard focus.
                  [`&:hover:not(.${cardActionAreaClasses.focusVisible}) .${cardActionAreaClasses.focusHighlight}`]: {
                    opacity: 0,
                  },
                  // The arrow nudges toward the page it leads to.
                  [`&:hover .${svgIconClasses.root}, &.${cardActionAreaClasses.focusVisible} .${svgIconClasses.root}`]: {
                    transform: 'translateX(4px)',
                  },
                }}
              >
                <Typography component='h3' variant='h6' sx={{ fontWeight: 700, mb: 1.5 }}>
                  {page.title}
                </Typography>
                <Typography variant='body2' sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
                  {cardExcerpt(page.excerpt)}
                </Typography>
                {/* At the foot of every card, so the arrows in a row line up. */}
                <Box sx={{ mt: 'auto', pt: 2.5, display: 'flex' }}>
                  <ArrowForwardIcon sx={{ color: 'primary.main', transition: 'transform 0.2s ease' }} />
                </Box>
              </CardActionArea>
            </Card>
          </li>
        ))}
      </Box>
    </Box>
  );
};

export default RelatedPages;
