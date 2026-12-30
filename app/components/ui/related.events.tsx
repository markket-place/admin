import Link from 'next/link';
import { Badge, Box, Group, Paper, Stack, Text } from '@mantine/core';
import { IconArrowRight, IconCalendarEvent } from '@tabler/icons-react';
import type { Event } from '@/markket/event.d';
import RelatedContentSection from '@/app/components/ui/related.content.section';
import { markketColors } from '@/markket/colors.config';
import { richTextToPlainText, stripMarkdown } from '@/markket/richtext.utils';

interface RelatedEventsProps {
  slug: string;
  events: Event[];
  category?: Event['category'];
}

function formatEventDate(value?: string, timezone?: string) {
  if (!value) return 'Date to be announced';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date to be announced';

  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      ...(timezone ? { timeZone: timezone } : {}),
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  }
}

function getEventDescription(event: Event) {
  const description = event.seo?.metaDescription || stripMarkdown(richTextToPlainText(event.description));
  return description.length > 150 ? `${description.slice(0, 149).trim()}…` : description;
}

function getEventImage(event: Event) {
  return event.thumbnail?.formats?.medium?.url
    || event.thumbnail?.formats?.small?.url
    || event.thumbnail?.url
    || event.seo?.socialImage?.formats?.medium?.url
    || event.seo?.socialImage?.url
    || event.slides?.[0]?.formats?.medium?.url
    || event.slides?.[0]?.url;
}

export default function RelatedEvents({ slug, events, category }: RelatedEventsProps) {
  if (!events.length) return null;

  return (
    <RelatedContentSection
      slug={slug}
      eyebrow="On the horizon"
      title="More to put on your calendar"
      description="Related gatherings and happenings from this storefront."
      accent={markketColors.sections.events.main}
      category={category}
      collectionHref={`/${slug}/events`}
      collectionLabel="See all events"
    >
      {events.slice(0, 3).map((event) => {
        const image = getEventImage(event);
        const description = getEventDescription(event);
        const location = event.locations?.[0]?.city || event.locations?.[0]?.name;

        return (
          <Link
            key={event.documentId || event.id}
            href={`/${slug}/events/${event.slug}`}
            style={{ height: '100%', color: 'inherit', textDecoration: 'none' }}
          >
            <Paper
              withBorder
              radius="lg"
              style={{
                height: '100%',
                overflow: 'hidden',
                borderColor: markketColors.neutral.lightGray,
                transition: 'transform 0.18s ease, box-shadow 0.18s ease',
              }}
            >
              <Box
                style={{
                  aspectRatio: '16 / 9',
                  background: image
                    ? `url(${image}) center/cover no-repeat`
                    : `linear-gradient(135deg, ${markketColors.sections.events.light}, ${markketColors.neutral.offWhite})`,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {!image && <IconCalendarEvent size={32} color={markketColors.sections.events.main} />}
              </Box>
              <Stack gap="xs" p="md">
                <Badge
                  variant="light"
                  w="fit-content"
                  style={{
                    background: markketColors.sections.events.light,
                    color: markketColors.sections.events.main,
                  }}
                >
                  {formatEventDate(event.startDate, event.timezone)}
                </Badge>
                <Text fw={700} lineClamp={2} style={{ color: markketColors.neutral.charcoal }}>
                  {event.name}
                </Text>
                {description && <Text size="sm" c="dimmed" lineClamp={2}>{description}</Text>}
                <Group justify="space-between" mt="auto">
                  {location ? (
                    <Text size="xs" c="dimmed" lineClamp={1}>{location}</Text>
                  ) : <span />}
                  <Text
                    size="xs"
                    fw={700}
                    style={{ color: markketColors.sections.events.main, display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    Event details <IconArrowRight size={13} />
                  </Text>
                </Group>
              </Stack>
            </Paper>
          </Link>
        );
      })}
    </RelatedContentSection>
  );
}
