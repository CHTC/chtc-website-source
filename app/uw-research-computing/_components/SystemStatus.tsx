'use client';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  Link,
  List,
  ListItem,
  Stack,
  Typography,
} from '@mui/material';
import useSWR from 'swr';

interface StatuspageEvent {
  id: string;
  name: string;
  shortlink: string;
  impact?: string;
}

interface IncidentsResponse {
  incidents: StatuspageEvent[];
}

interface ScheduledMaintenancesResponse {
  scheduled_maintenances: StatuspageEvent[];
}

const STATUS_API_URL = 'https://status.chtc.wisc.edu/api/v2';
const STATUS_PAGE_URL = 'https://status.chtc.wisc.edu/';

const eventImpactDisplay: Record<
  string,
  { label: string; color: 'error' | 'warning' | 'info' }
> = {
  critical: { label: 'Major', color: 'error' },
  major: { label: 'Major', color: 'error' },
  minor: { label: 'Minor', color: 'warning' },
  maintenance: { label: 'Maintenance', color: 'info' },
};

interface SystemStatusProps {
  presentation?: 'accordion' | 'card' | 'menu-item';
}

async function fetchStatuspage<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Statuspage request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

async function fetchIncidents(): Promise<StatuspageEvent[]> {
  const data = await fetchStatuspage<IncidentsResponse>(
    `${STATUS_API_URL}/incidents/unresolved.json`
  );
  if (!Array.isArray(data.incidents)) {
    throw new Error('Statuspage returned an invalid incidents response');
  }
  return data.incidents;
}

async function fetchScheduledMaintenances(): Promise<StatuspageEvent[]> {
  const data = await fetchStatuspage<ScheduledMaintenancesResponse>(
    `${STATUS_API_URL}/scheduled-maintenances/active.json`
  );
  if (!Array.isArray(data.scheduled_maintenances)) {
    throw new Error('Statuspage returned an invalid scheduled maintenances response');
  }
  return data.scheduled_maintenances;
}

export default function SystemStatus({
  presentation = 'accordion',
}: SystemStatusProps) {
  const menuItem = presentation === 'menu-item';
  const card = presentation === 'card';
  const {
    data: incidents,
    error: incidentsError,
    isLoading: areIncidentsLoading,
  } = useSWR(`${STATUS_API_URL}/incidents/unresolved.json`, fetchIncidents);
  const {
    data: maintenances,
    error: maintenancesError,
    isLoading: areMaintenancesLoading,
  } = useSWR(
    `${STATUS_API_URL}/scheduled-maintenances/active.json`,
    fetchScheduledMaintenances
  );

  const events = [...(incidents ?? []), ...(maintenances ?? [])];
  const isLoading = areIncidentsLoading || areMaintenancesLoading;
  const hasError = Boolean(incidentsError || maintenancesError);
  const eventCategorySummary = [
    {
      ...eventImpactDisplay.major,
      count: events.filter((event) => event.impact === 'critical' || event.impact === 'major')
        .length,
    },
    {
      ...eventImpactDisplay.minor,
      count: events.filter((event) => event.impact === 'minor').length,
    },
    {
      ...eventImpactDisplay.maintenance,
      count: events.filter((event) => event.impact === 'maintenance').length,
    },
  ].filter((category) => category.count > 0);

  const eventIndicators = !card && !isLoading && !hasError && eventCategorySummary.length > 0 && (
    <Stack
      direction='row'
      alignItems='center'
      spacing={1.25}
      role='group'
      aria-label='Current event categories'
      sx={{ ml: menuItem ? 'auto' : 0, mr: menuItem ? 1 : 0 }}
    >
      {eventCategorySummary.map((category) => (
        <Stack
          key={category.label}
          direction='row'
          alignItems='center'
          role='img'
          aria-label={`${category.label} events are active`}
        >
          <Box
            component='span'
            aria-hidden='true'
            sx={{
              width: 10,
              height: 10,
              flexShrink: 0,
              borderRadius: '50%',
              bgcolor: (theme) => theme.palette[category.color].main,
            }}
          />
        </Stack>
      ))}
    </Stack>
  );
  const eventContent = isLoading ? (
    <Typography role='status' variant='body2' color='text.secondary'>
      Loading current status-page events…
    </Typography>
  ) : events.length > 0 ? (
    <List dense disablePadding sx={{ width: '100%' }}>
      {events.map((event, index) => (
        <ListItem
          key={event.id}
          disablePadding
          divider={index < events.length - 1}
          sx={{ py: 1, justifyContent: 'space-between', gap: 1 }}
        >
          <Link
            href={event.shortlink}
            target='_blank'
            rel='noopener noreferrer'
            sx={{ color: 'text.primary', flex: 1, minWidth: 0 }}
          >
            {event.name}
          </Link>
          {event.impact && eventImpactDisplay[event.impact] && (
            <Chip
              size='small'
              label={eventImpactDisplay[event.impact].label}
              color={eventImpactDisplay[event.impact].color}
              sx={{ flexShrink: 0 }}
            />
          )}
        </ListItem>
      ))}
    </List>
  ) : !hasError ? (
    <Alert severity='success'>All systems operational.</Alert>
  ) : null;
  const errorContent = hasError && (
    <Alert severity='info'>Some current events could not be loaded.</Alert>
  );
  const statusPageButton = (
    <Button
      href={STATUS_PAGE_URL}
      target='_blank'
      rel='noopener noreferrer'
      variant='outlined'
      endIcon={<OpenInNewIcon />}
      sx={{ alignSelf: 'center' }}
    >
      View full system status
    </Button>
  );

  if (card) {
    return (
      <Stack spacing={1.5} alignItems='stretch'>
        <Box sx={{ ml: -2.5 }}>
          {eventContent}
          {errorContent}
        </Box>
        {statusPageButton}
      </Stack>
    );
  }

  return (
    <Accordion
      variant='outlined'
      disableGutters
      sx={{
        mt: menuItem ? 0 : 4,
        width: menuItem ? '100%' : undefined,
        border: menuItem ? 0 : undefined,
        borderRadius: menuItem ? 0 : 1,
        overflow: 'hidden',
        '&:before': { display: 'none' },
        ...(menuItem && {
          '&:first-of-type, &:last-of-type': { borderRadius: 0 },
        }),
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon />}
        aria-controls='system-status-content'
        id='system-status-header'
        sx={
          menuItem
            ? {
                px: 2,
                minHeight: 0,
                '&.Mui-expanded': { minHeight: 0 },
                '& .MuiAccordionSummary-content': { my: 1.25 },
                '& .MuiAccordionSummary-content.Mui-expanded': { my: 1.25 },
                '&:hover': { bgcolor: 'action.hover', color: 'primary.main' },
              }
            : undefined
        }
      >
        <Stack direction='row' alignItems='center' spacing={1} sx={{ width: '100%' }}>
          <Typography
            component={menuItem ? 'span' : 'h3'}
            variant={menuItem ? 'body1' : 'subtitle1'}
            sx={{ fontWeight: menuItem ? 400 : 700, color: menuItem ? 'inherit' : undefined }}
          >
            System status
          </Typography>
          {eventIndicators}
        </Stack>
      </AccordionSummary>
      <AccordionDetails id='system-status-content'>
        <Stack spacing={1.5} alignItems='flex-start'>
          {eventContent}
          {errorContent}
          {statusPageButton}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
