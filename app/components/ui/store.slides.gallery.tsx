"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionIcon, Box, Button, Group, Modal, Paper, Stack, Text, Title, UnstyledButton } from '@mantine/core';
import { IconChevronLeft, IconChevronRight, IconZoomIn } from '@tabler/icons-react';
import { markketColors } from '@/markket/colors.config';

type StoreSlideItem = {
  src: string;
  alt: string;
  key: string | number;
};

type StoreSlidesGalleryProps = {
  slides: StoreSlideItem[];
  title?: string;
};

export default function StoreSlidesGallery({ slides, title }: StoreSlidesGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const selected = useMemo(() => slides[selectedIndex] || slides[0], [slides, selectedIndex]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [slides]);

  const goPrevious = () => {
    setSelectedIndex((current) => (current <= 0 ? slides.length - 1 : current - 1));
  };
  const goNext = () => {
    setSelectedIndex((current) => (current >= slides.length - 1 ? 0 : current + 1));
  };
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };
  const onTouchEnd = () => {
    if (touchStartX.current !== null && touchEndX.current !== null) {
      const delta = touchEndX.current - touchStartX.current;
      if (Math.abs(delta) > 40) {
        if (delta > 0) {
          goPrevious();
        } else {
          goNext();
        }
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  if (!selected) {
    return null;
  }

  const selectedAlt = /^(add|create)\s+(a\s+)?(new\s+)?slide(?:\s+\d+)?[.!]?$/i.test(selected.alt.trim())
    ? `Image ${selectedIndex + 1}`
    : selected.alt;

  return (
    <Stack
      gap="md"
      id="store-gallery"
      style={{
        border: `1px solid ${markketColors.neutral.gray}`,
        borderTop: `4px solid ${markketColors.sections.about.main}`,
        borderRadius: 8,
        padding: 'clamp(14px, 3vw, 24px)',
        background: markketColors.neutral.offWhite,
      }}
    >
      <Group justify="space-between" align="center">
        <Stack gap={2}>
          <Text size="xs" tt="uppercase" fw={800} style={{ letterSpacing: '0.1em', color: markketColors.sections.about.main }}>
            Images
          </Text>
          <Title order={2} fw={700} size="lg">{title || 'A closer look'}</Title>
        </Stack>
        <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.08em' }}>
          {String(selectedIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
        </Text>
      </Group>

      <Paper
        withBorder
        radius="sm"
        p="sm"
        style={{
          borderColor: markketColors.neutral.gray,
          background: markketColors.neutral.white,
          overflow: 'hidden',
        }}
      >
        <UnstyledButton
          component="button"
          onClick={() => {
            setLightboxOpen(true);
          }}
          aria-label={`Open full image: ${selectedAlt}`}
          style={{ display: 'block', width: '100%', pointerEvents: 'auto', background: 'transparent' }}
        >
          <Box
            style={{
              height: 'clamp(220px, 38vw, 520px)',
              overflow: 'hidden',
              touchAction: 'pan-y',
              pointerEvents: 'auto',
              backgroundColor: markketColors.warm.sand,
            }}
            onTouchStart={e => {
              onTouchStart(e);
            }}
            onTouchMove={e => {
              onTouchMove(e);
            }}
            onTouchEnd={e => {
              onTouchEnd();
            }}
          >
            <img
              src={selected.src}
              alt={selectedAlt}
              decoding="async"
              style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </Box>
        </UnstyledButton>

        <Group justify="space-between" align="center" mt="sm" gap="xs">
          <Text size="sm" c="dimmed" lineClamp={2} style={{ flex: 1 }}>
            {selectedAlt}
          </Text>
          <Button
            size="md"
            variant="light"
            leftSection={<IconZoomIn size={16} />}
            onClick={() => setLightboxOpen(true)}
            radius="sm"
            style={{ minWidth: 44, minHeight: 36 }}
          >
            Full image
          </Button>
        </Group>
      </Paper>

      <Group justify="space-between" align="center" gap="xs">
        <ActionIcon
          variant="outline"
          radius="sm"
          size="xl"
          onClick={goPrevious}
          aria-label="Previous slide"
          disabled={slides.length <= 1}
          style={{ minWidth: 48, minHeight: 48, touchAction: 'manipulation', background: '#fff' }}
        >
          <IconChevronLeft size={24} />
        </ActionIcon>
        <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.08em' }}>
          {slides.length > 1 ? 'Choose an image' : 'Store image'}
        </Text>
        <ActionIcon
          variant="outline"
          radius="sm"
          size="xl"
          onClick={goNext}
          aria-label="Next slide"
          disabled={slides.length <= 1}
          style={{ minWidth: 48, minHeight: 48, touchAction: 'manipulation', background: '#fff' }}
        >
          <IconChevronRight size={24} />
        </ActionIcon>
      </Group>

      <Group gap="sm" wrap="nowrap" style={{ overflowX: 'auto', paddingBottom: 4 }}>
        {slides.map((slide, index) => {
          const isActive = index === selectedIndex;

          return (
            <UnstyledButton
              key={`${slide.key}-${index}`}
              onClick={() => setSelectedIndex(index)}
              style={{ flex: '0 0 auto' }}
              aria-label={`Show image ${index + 1}: ${slide.alt}`}
            >
              <Paper
                withBorder
                radius="sm"
                p={2}
                style={{
                  borderColor: isActive ? markketColors.sections.about.main : markketColors.neutral.gray,
                  boxShadow: isActive ? '0 0 0 2px rgba(94, 151, 196,0.16)' : 'none',
                  transition: 'border-color 140ms ease, box-shadow 140ms ease',
                }}
              >
                <Box
                  style={{
                    width: 104,
                    height: 74,
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={slide.src}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </Box>
              </Paper>
            </UnstyledButton>
          );
        })}
      </Group>

      <Modal
        opened={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        centered
        withCloseButton
        size="90vw"
        title={title || 'A closer look'}
        styles={{
          content: { background: '#05080f' },
          header: { background: '#05080f' },
          title: { color: '#ffffff' },
          close: { color: '#ffffff' },
        }}
      >
        <Stack gap="md">
          <Box
            style={{
              position: 'relative',
              width: '100%',
              height: 'min(78vh, 860px)',
              overflow: 'hidden',
              background: '#1e2126',
            }}
          >
            <img
              src={selected.src}
              alt={selectedAlt}
              style={{
                display: 'block',
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
            {slides.length > 1 && (
              <>
                <ActionIcon
                  variant="filled"
                  radius="sm"
                  size="xl"
                  onClick={goPrevious}
                  aria-label="Previous slide"
                  style={{
                    position: 'absolute',
                    left: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(5, 8, 15, 0.64)',
                    border: '1px solid rgba(255, 255, 255, 0.24)',
                  }}
                >
                  <IconChevronLeft size={20} color="#fff" />
                </ActionIcon>
                <ActionIcon
                  variant="filled"
                  radius="sm"
                  size="xl"
                  onClick={goNext}
                  aria-label="Next slide"
                  style={{
                    position: 'absolute',
                    right: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(5, 8, 15, 0.64)',
                    border: '1px solid rgba(255, 255, 255, 0.24)',
                  }}
                >
                  <IconChevronRight size={20} color="#fff" />
                </ActionIcon>
              </>
            )}
          </Box>
          <Group justify="space-between" align="center">
            <ActionIcon
              variant="light"
              radius="xl"
              size="lg"
              onClick={goPrevious}
              aria-label="Previous slide"
              disabled={slides.length <= 1}
            >
              <IconChevronLeft size={18} />
            </ActionIcon>
            <Text c="white" size="sm" fw={600} ta="center" lineClamp={2} style={{ flex: 1, opacity: 0.95 }}>
              {selectedAlt}
            </Text>
            <ActionIcon
              variant="light"
              radius="sm"
              size="lg"
              onClick={goNext}
              aria-label="Next slide"
              disabled={slides.length <= 1}
            >
              <IconChevronRight size={18} />
            </ActionIcon>
          </Group>

          {slides.length > 1 && (
            <Group gap="sm" wrap="nowrap" style={{ overflowX: 'auto', paddingBottom: 4 }}>
              {slides.map((slide, index) => {
                const isActive = index === selectedIndex;

                return (
                  <UnstyledButton
                    key={`modal-${slide.key}-${index}`}
                    onClick={() => setSelectedIndex(index)}
                    style={{ flex: '0 0 auto' }}
                    aria-label={`Show large slide ${index + 1}`}
                  >
                    <Paper
                      withBorder
                      radius="sm"
                      p={2}
                      style={{
                        borderColor: isActive ? markketColors.sections.about.main : 'rgba(255,255,255,0.24)',
                        boxShadow: isActive ? '0 0 0 2px rgba(94, 151, 196,0.2)' : 'none',
                        background: 'rgba(255,255,255,0.04)',
                      }}
                    >
                      <Box
                        style={{ width: 96, height: 64, overflow: 'hidden' }}
                      >
                        <img
                          src={slide.src}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </Box>
                    </Paper>
                  </UnstyledButton>
                );
              })}
            </Group>
          )}
        </Stack>
      </Modal>
    </Stack>
  );
}
