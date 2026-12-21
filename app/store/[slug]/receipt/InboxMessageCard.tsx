'use client';

import { useCallback, useEffect, useState } from 'react';
import { Anchor, Badge, Box, Button, Card, Group, Loader, Paper, Stack, Text, Textarea, Title } from '@mantine/core';
import { IconMessageCircle, IconPaperclip, IconSend } from '@tabler/icons-react';
import { markketplace } from '@/markket/config';
import { markketColors } from '@/markket/colors.config';

interface ReceiptInboxCardProps {
  orderUuid: string;
  storeTitle?: string;
}

type InboxAttachment = {
  id?: string | number;
  name?: string;
  url?: string;
  mime?: string;
  alternativeText?: string | null;
};

type OrderInboxMessage = {
  id?: string;
  documentId?: string;
  subject?: string;
  message?: string;
  direction?: 'incoming' | 'outgoing' | string;
  email?: string;
  fromAddress?: string;
  toAddress?: string;
  message_status?: string;
  attachments?: InboxAttachment[];
  createdAt?: string;
};

function errorMessage(payload: unknown, fallback: string) {
  if (typeof payload === 'string' && payload.trim()) return payload;
  if (payload && typeof payload === 'object') {
    const obj = payload as { error?: unknown; message?: unknown };
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message;
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error;
    if (obj.error && typeof obj.error === 'object') {
      const nested = (obj.error as { message?: unknown }).message;
      if (typeof nested === 'string' && nested.trim()) return nested;
    }
  }
  return fallback;
}

function formatWhen(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Guest can read and send messages about an order — public endpoints, no JWT. */
export default function ReceiptInboxCard({ orderUuid, storeTitle }: ReceiptInboxCardProps) {
  const [messages, setMessages] = useState<OrderInboxMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch(new URL(`/api/orders/${encodeURIComponent(orderUuid)}/inbox`, markketplace.api), {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(errorMessage(payload, `Request failed (${res.status})`));
      }
      const list = Array.isArray(payload?.data?.messages)
        ? (payload.data.messages as OrderInboxMessage[])
        : Array.isArray(payload?.data)
          ? (payload.data as OrderInboxMessage[])
          : [];
      setMessages(list);
    } catch {
      // history is best-effort; the reply form still works
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [orderUuid]);

  useEffect(() => {
    if (!orderUuid) return;
    loadMessages();
  }, [orderUuid, loadMessages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = message.trim();
    if (!text) {
      setError('Write a message first.');
      return;
    }

    setSending(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(new URL(`/api/orders/${encodeURIComponent(orderUuid)}/inbox/reply`, markketplace.api), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(errorMessage(payload, `Request failed (${res.status})`));
      }
      setMessage('');
      setNotice('Message sent.');
      loadMessages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Card withBorder radius="xl" p="lg">
      <Stack gap="md">
        <Group gap="sm">
          <IconMessageCircle size={20} color={markketColors.sections.shop.main} />
          <Title order={3} size="h4">Messages about this order</Title>
        </Group>
        <Text size="sm" c="dimmed">
          Questions about this order? Send a note and {storeTitle || 'the store'} will reply by email.
        </Text>

        {loading ? (
          <Group justify="center" py="sm"><Loader size="sm" /></Group>
        ) : messages.length > 0 ? (
          <Stack gap="xs">
            {messages.map((item, index) => {
              const outgoing = (item.direction || '').toLowerCase() === 'outgoing';
              const attachments = Array.isArray(item.attachments) ? item.attachments : [];
              return (
                <Paper
                  key={item.id || item.documentId || index}
                  withBorder
                  radius="lg"
                  p="sm"
                  style={{
                    borderColor: markketColors.neutral.lightGray,
                    background: outgoing ? markketColors.sections.shop.light : markketColors.neutral.offWhite,
                  }}
                >
                  <Stack gap={4}>
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Badge size="xs" radius="xl" variant="light" color={outgoing ? 'cobalt' : 'gray'}>
                        {outgoing ? (storeTitle || 'Store') : 'You'}
                      </Badge>
                      <Text size="xs" c="dimmed">{formatWhen(item.createdAt)}</Text>
                    </Group>
                    {item.message && (
                      <Text size="sm" style={{ whiteSpace: 'pre-wrap', color: markketColors.neutral.charcoal }}>
                        {item.message}
                      </Text>
                    )}
                    {attachments.length > 0 && (
                      <Stack gap={2} mt={2}>
                        {attachments.map((att, i) => att.url ? (
                          <Anchor
                            key={att.id || i}
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            size="xs"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <IconPaperclip size={12} />
                            {att.name || att.alternativeText || 'Attachment'}
                          </Anchor>
                        ) : null)}
                      </Stack>
                    )}
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        ) : (
          <Box>
            <Text size="sm" c="dimmed">No messages yet.</Text>
          </Box>
        )}

        <form onSubmit={handleSubmit}>
          <Stack gap="sm">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.currentTarget.value)}
              placeholder="Say something about your order…"
              minRows={3}
              autosize
              radius="md"
              aria-label="Message to store"
            />
            {error && <Text c="red" size="sm">{error}</Text>}
            {notice && <Text c="teal" size="sm">{notice}</Text>}
            <Group justify="flex-end">
              <Button
                type="submit"
                loading={sending}
                disabled={!message.trim()}
                leftSection={<IconSend size={16} />}
                radius="xl"
              >
                Send message
              </Button>
            </Group>
          </Stack>
        </form>
      </Stack>
    </Card>
  );
}
