import ExportedImage from 'next-image-export-optimizer';
import { Box, Container, Grid, Stack } from '@mui/material';
import colleges from '@/public/assets/data/chtc-data-summary-2026-10.json';
import interactions from '@/public/assets/data/interaction-count.json';
import StatCounter from './StatCounter';

type College = (typeof colleges)[number];

/** A column of `chtc-data-summary.json`, summed over the colleges. */
export const sumColleges = (key: 'NumProj' | 'NumUsers' | 'HTCYears' | 'GPUYears' | 'HPCYears' | 'HTCHours' | 'GPUHours' | 'HPCHours') =>
  Math.round(colleges.reduce((total, college: College) => total + college[key], 0));

/**
 * The four headline numbers from the last year, counting up over the
 * circuit-board art: on the home page under "Last Year Serving UW-Madison",
 * and on the Campus Computing page. Read at build time from the same JSON
 * files the legacy pages fetched in the browser.
 */
export default function UsageStatsRow() {
  const headlineStats = [
    { label: 'Facilitator Interactions', value: interactions.InteractionCount },
    { label: 'Groups Supported', value: sumColleges('NumProj') },
    { label: 'Researchers & Students', value: sumColleges('NumUsers') },
  ];
  const coreYearStats = [
    { label: 'HTC Core Years', value: sumColleges('HTCYears') },
    { label: 'GPU Core Years', value: sumColleges('GPUYears') },
    { label: 'HPC Core Years', value: sumColleges('HPCYears') },
  ];

  return (
    // The circuit-board art is decoration behind the numbers.
    <Box sx={{ position: 'relative', overflow: 'hidden', py: { xs: 5, md: 7 } }}>
      <ExportedImage
        src='/images/circuit_board_light.svg'
        alt=''
        fill
        sizes='100vw'
        style={{ objectFit: 'cover', objectPosition: 'center', zIndex: 0, opacity: 0.9 }}
      />
      <Container maxWidth='lg' sx={{ position: 'relative', zIndex: 1 }}>
        <Stack spacing={{ xs: 4, md: 2 }}>
          {[headlineStats, coreYearStats].map((row) => (
            <Grid key={row[0].label} container spacing={{ xs: 4, md: 2 }} justifyContent='center'>
              {row.map((stat) => (
                <Grid key={stat.label} size={{ xs: 6, md: 4 }}>
                  <StatCounter value={stat.value} label={stat.label} format='full' />
                </Grid>
              ))}
            </Grid>
          ))}
        </Stack>
      </Container>
    </Box>
  );
}
