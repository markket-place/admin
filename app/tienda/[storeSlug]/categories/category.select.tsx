'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button, Group, Select, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconPlus } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { tiendaClient } from '@/markket/api.tienda';
import type { Category } from '@/markket/category';
import { parseTiendaResponse, readTiendaAuthToken, slugifyTiendaValue } from '@/markket/helpers.tienda';

type CategorySelectProps = {
  storeRef: string;
  value: string | null;
  onChange: (value: string | null) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  error?: ReactNode;
};

const CREATE_OPTION = '__create_category__';

export default function CategorySelect({
  storeRef,
  value,
  onChange,
  label = 'Category',
  description = 'Optional. Used to group related content and power category pages.',
  disabled = false,
  error,
}: CategorySelectProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    const token = readTiendaAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const response = await tiendaClient.listContent(storeRef, 'category', {
          token,
          query: { sort: 'name:asc', pageSize: 200 },
        });
        if (!active) return;
        const items = parseTiendaResponse<Category>(response) || [];
        setCategories(items);
      } catch (error) {
        console.warn('[CategorySelect] Could not load categories', error);
        if (active) setCategories([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [storeRef]);

  const visibleCategories = useMemo(
    () => categories.filter((category) => category.is_active !== false || category.documentId === value),
    [categories, value],
  );

  const query = search.trim().toLowerCase();
  const hasMatches = useMemo(
    () => !query || visibleCategories.some((category) => (category.name || category.slug || '').toLowerCase().includes(query)),
    [query, visibleCategories],
  );

  const canCreate = visibleCategories.length === 0 || (query.length > 0 && !hasMatches);

  const options = useMemo(
    () => [
      ...visibleCategories.map((category) => ({
        value: category.documentId,
        label: category.name || category.slug || category.documentId,
      })),
      ...(canCreate ? [{ value: CREATE_OPTION, label: query ? `+ Create "${search.trim()}"` : '+ Create new category' }] : []),
    ],
    [canCreate, query, search, visibleCategories],
  );

  const handleChange = (next: string | null) => {
    if (next === CREATE_OPTION) {
      setCreating(true);
      setNewName(search.trim());
      setSearch('');
      return;
    }
    onChange(next);
  };

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;

    const token = readTiendaAuthToken();
    if (!token) {
      notifications.show({ title: 'Session expired', message: 'Please sign in again.', color: 'red' });
      return;
    }

    const slug = slugifyTiendaValue(name);
    if (!slug) {
      notifications.show({ title: 'Invalid name', message: 'Use letters or numbers for the category name.', color: 'orange' });
      return;
    }

    const existing = categories.find((category) => (category.slug || '').toLowerCase() === slug);
    if (existing) {
      onChange(existing.documentId);
      setCreating(false);
      setNewName('');
      return;
    }

    setIsSaving(true);
    try {
      const response = await tiendaClient.createContent(storeRef, 'category', { name, slug }, { token });
      if (!response || (response?.status && response.status >= 400)) {
        throw new Error(response?.message || `Server error: ${response?.status || 'unknown'}`);
      }

      const created = response?.data as Category | undefined;
      if (created?.documentId) {
        setCategories((prev) => [...prev, created].sort((a, b) => (a.name || '').localeCompare(b.name || '')));
        onChange(created.documentId);
      }

      setCreating(false);
      setNewName('');
      notifications.show({ title: 'Category created', message: `"${name}" is ready to use.`, color: 'green' });
    } catch (error) {
      notifications.show({
        title: 'Could not create category',
        message: error instanceof Error ? error.message : 'Please try again.',
        color: 'red',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Stack gap="xs">
      <Select
        label={label}
        description={description}
        error={error}
        placeholder={loading ? 'Loading categories...' : 'No category'}
        data={options}
        value={value || null}
        onChange={handleChange}
        onSearchChange={setSearch}
        clearable
        searchable
        disabled={disabled || loading}
        nothingFoundMessage={canCreate ? 'Press Enter to create this category.' : 'No categories match.'}
      />

      {creating && (
        <Group gap="xs" align="flex-end" wrap="nowrap">
          <TextInput
            label="New category name"
            placeholder="Ceramics"
            value={newName}
            onChange={(event) => setNewName(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void handleCreate();
              }
            }}
            disabled={isSaving}
            style={{ flex: 1 }}
            autoFocus
          />
          <Button
            onClick={() => void handleCreate()}
            loading={isSaving}
            disabled={!newName.trim()}
            leftSection={<IconPlus size={14} />}
          >
            Create
          </Button>
          <Button
            variant="subtle"
            onClick={() => {
              setCreating(false);
              setNewName('');
            }}
            disabled={isSaving}
          >
            Cancel
          </Button>
        </Group>
      )}
    </Stack>
  );
}
