'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, Link, Paper, Tab, Tabs } from '@mui/material';
import { SCROLL_MARGIN } from '../_lib/layout';

export interface ExcerptTab {
  id: string;
  label: string;
  icon?: string;
  /** "More information" target, when the tab summarises another page. */
  href?: string;
}

/**
 * The software / language picker from the legacy software overview and
 * basic-scripting guides (`assets/js/pages/software-overview.js`): one tab per
 * document, showing that document's excerpt. The panels are rendered on the
 * server and passed in; every panel stays in the HTML (hidden when not
 * selected) so the content is there without JavaScript.
 *
 * A link can open a tab: `#<tab id>` (the document's file name, such as
 * `#form-3-external-collab`) selects that tab, and an anchor inside a hidden
 * panel (`#external-collaborators`) selects the tab holding it. Choosing a
 * tab puts its id in the address bar, so the URL can be copied as a link.
 */
const ExcerptTabs = ({ tabs, panels }: { tabs: ExcerptTab[]; panels: ReactNode[] }) => {
  const [selected, setSelected] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const hashTarget = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const openHashTab = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash) return;
      const tabIndex = tabs.findIndex((tab) => tab.id === hash);
      if (tabIndex >= 0) {
        hashTarget.current = root.current;
        setSelected(tabIndex);
        return;
      }
      const target = document.getElementById(hash);
      const panel = target?.closest('[role=tabpanel][hidden]');
      const index = tabs.findIndex((tab) => panel?.id === `excerpt-panel-${tab.id}`);
      if (index < 0) return;
      hashTarget.current = target;
      setSelected(index);
    };
    openHashTab();
    window.addEventListener('hashchange', openHashTab);
    return () => window.removeEventListener('hashchange', openHashTab);
  }, [tabs]);

  useEffect(() => {
    if (!hashTarget.current || hashTarget.current.closest('[hidden]')) return;
    hashTarget.current.scrollIntoView();
    hashTarget.current = null;
  }, [selected]);

  return (
    <Paper ref={root} variant='outlined' sx={{ my: 3, overflow: 'hidden', scrollMarginTop: `${SCROLL_MARGIN}px` }}>
      <Tabs
        value={selected}
        onChange={(_, value: number) => {
          setSelected(value);
          // replaceState: no history entry per tab, and no hashchange or scroll.
          window.history.replaceState(window.history.state, '', `#${tabs[value].id}`);
        }}
        variant='scrollable'
        scrollButtons='auto'
        allowScrollButtonsMobile
        aria-label='Choose a language or program'
        sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.default' }}
      >
        {tabs.map((tab, index) => (
          <Tab
            key={tab.id}
            id={`excerpt-tab-${tab.id}`}
            aria-controls={`excerpt-panel-${tab.id}`}
            value={index}
            label={tab.label}
            iconPosition='top'
            icon={
              tab.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={tab.icon} alt='' style={{ height: 36, width: 'auto' }} />
              ) : undefined
            }
            sx={{ textTransform: 'none', fontWeight: 600, minWidth: 96 }}
          />
        ))}
      </Tabs>
      {tabs.map((tab, index) => (
        <Box
          key={tab.id}
          role='tabpanel'
          id={`excerpt-panel-${tab.id}`}
          aria-labelledby={`excerpt-tab-${tab.id}`}
          hidden={selected !== index}
          sx={{ p: { xs: 2, md: 3 } }}
        >
          {panels[index]}
          {tab.href && (
            <Link href={tab.href} sx={{ fontWeight: 700 }}>
              More information
            </Link>
          )}
        </Box>
      ))}
    </Paper>
  );
};

export default ExcerptTabs;
