'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Autocomplete, Button, CloseButton, Group, Stack, Switch, Text, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useRouter } from 'next/navigation';
import { tiendaClient } from '@/markket/api.tienda';
import { useStore } from '../store.provider';
import type { Category } from '@/markket/category';
import {
  applyTiendaValidationIssues,
  createTiendaRequestError,
  isValidTiendaSlug,
  parseTiendaResponse,
  readTiendaAuthToken,
  slugifyTiendaValue,
  TiendaRequestError,
} from '@/markket/helpers.tienda';

type CategoryEditorFormProps = {
  storeSlug: string;
  mode: 'new' | 'edit';
  itemDocumentId?: string;
  initial?: {
    name?: string;
    slug?: string;
    description?: string | null;
    isActive?: boolean;
    seoTitle?: string;
    seoDescription?: string;
    initialSEO?: Record<string, unknown>;
  };
};

type CategoryFormValues = {
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  seoTitle: string;
  seoDescription: string;
};

const CATEGORY_VALIDATION_FIELDS: Record<string, string> = {
  name: 'name',
  slug: 'slug',
  description: 'description',
  isactive: 'isActive',
  active: 'isActive',
  'seo.metatitle': 'seoTitle',
  metatitle: 'seoTitle',
  'seo.metadescription': 'seoDescription',
  metadescription: 'seoDescription',
};

export default function CategoryEditorForm({ storeSlug, mode, itemDocumentId, initial }: CategoryEditorFormProps) {
  const router = useRouter();
  const store = useStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));
  const [existingCategories, setExistingCategories] = useState<Category[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const savedSnapshotRef = useRef<CategoryFormValues | null>(null);

  const storeRef = useMemo(
    () => store.documentId || store.slug || storeSlug,
    [store.documentId, store.slug, storeSlug],
  );

  const form = useForm<CategoryFormValues>({
    validateInputOnBlur: true,
    initialValues: {
      name: initial?.name || '',
      slug: initial?.slug || '',
      description: initial?.description || '',
      isActive: initial?.isActive !== false,
      seoTitle: initial?.seoTitle || '',
      seoDescription: initial?.seoDescription || '',
    },
    validate: {
      name: (value) => (value.trim() ? null : 'Name is required.'),
      slug: (value) => {
        const normalized = slugifyTiendaValue(value);
        if (!normalized) return 'Slug is required.';
        if (!isValidTiendaSlug(normalized)) {
          return 'Slug can only contain lowercase letters, numbers, and dashes.';
        }
        return null;
      },
      seoTitle: (value) => (value.trim().length > 60 ? 'SEO title should be 60 characters or less.' : null),
      seoDescription: (value) => (value.trim().length > 160 ? 'SEO description should be 160 characters or less.' : null),
    },
  });

  useEffect(() => {
    savedSnapshotRef.current = { ...form.values };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const snap = savedSnapshotRef.current;
    if (!snap) return;
    setIsDirty(
      form.values.name !== snap.name
      || form.values.slug !== snap.slug
      || form.values.description !== snap.description
      || form.values.isActive !== snap.isActive
      || form.values.seoTitle !== snap.seoTitle
      || form.values.seoDescription !== snap.seoDescription,
    );
  }, [
    form.values.name,
    form.values.slug,
    form.values.description,
    form.values.isActive,
    form.values.seoTitle,
    form.values.seoDescription,
  ]);

  useEffect(() => {
    if (slugTouched) return;
    const nextSlug = slugifyTiendaValue(form.values.name);
    if (form.values.slug !== nextSlug) {
      form.setFieldValue('slug', nextSlug);
    }
  }, [form.values.name, form.values.slug, slugTouched]);

  useEffect(() => {
    let active = true;
    const token = readTiendaAuthToken();
    if (!token) return;

    const loadExisting = async () => {
      try {
        const response = await tiendaClient.listContent(storeRef, 'category', {
          token,
          query: { sort: 'name:asc', pageSize: 200 },
        });
        if (!active) return;
        const items = parseTiendaResponse<Category>(response) || [];
        setExistingCategories(items.filter((item) => item.documentId !== itemDocumentId));
      } catch (error) {
        console.warn('[CategoryEditorForm] Could not load existing categories', error);
      }
    };

    loadExisting();
    return () => {
      active = false;
    };
  }, [itemDocumentId, storeRef]);

  const nameSuggestions = useMemo(
    () => existingCategories.map((item) => item.name).filter(Boolean),
    [existingCategories],
  );

  const duplicateName = useMemo(() => {
    const normalized = form.values.name.trim().toLowerCase();
    if (!normalized) return null;
    return existingCategories.find((item) => (item.name || '').trim().toLowerCase() === normalized) || null;
  }, [existingCategories, form.values.name]);

  const duplicateSlug = useMemo(() => {
    const normalized = slugifyTiendaValue(form.values.slug || form.values.name);
    if (!normalized) return null;
    return existingCategories.find((item) => (item.slug || '').trim().toLowerCase() === normalized) || null;
  }, [existingCategories, form.values.name, form.values.slug]);

  const handleSubmit = async () => {
    const token = readTiendaAuthToken();
    if (!token) {
      notifications.show({ title: 'Session expired', message: 'Please sign in again.', color: 'red' });
      return;
    }

    form.clearErrors();
    const validation = form.validate();
    if (validation.hasErrors) {
      notifications.show({ title: 'Please review the form', message: 'Some fields need attention before saving.', color: 'orange' });
      return;
    }

    const nextSlug = slugifyTiendaValue(form.values.slug || form.values.name);
    if (!nextSlug) {
      notifications.show({ title: 'Slug required', message: 'A valid slug is required.', color: 'orange' });
      return;
    }

    if (duplicateSlug) {
      notifications.show({
        title: 'Duplicate category',
        message: `A category with slug "${nextSlug}" already exists (${duplicateSlug.name}).`,
        color: 'orange',
      });
      return;
    }

    const payload: Record<string, unknown> = {
      name: form.values.name.trim(),
      slug: nextSlug,
      description: form.values.description.trim(),
      is_active: form.values.isActive,
      seo: {
        ...(initial?.initialSEO
          ? Object.fromEntries(Object.entries(initial.initialSEO).filter(([k]) => k !== 'socialImage' && k !== 'id' && k !== 'documentId'))
          : {}),
        metaTitle: (form.values.seoTitle || form.values.name).trim().slice(0, 60),
        metaDescription: (form.values.seoDescription || form.values.description || '').trim().slice(0, 160),
      },
    };

    try {
      setIsSubmitting(true);
      const response = mode === 'new'
        ? await tiendaClient.createContent(storeRef, 'category', payload, { token })
        : await tiendaClient.updateContent(storeRef, 'category', itemDocumentId || '', payload, { token });

      if (!response || (response?.status && response.status >= 400)) {
        throw createTiendaRequestError(response, `Server error: ${response?.status || 'unknown'}`);
      }

      const responseDocumentId = response?.data?.documentId || itemDocumentId || nextSlug;

      notifications.show({
        title: 'Saved',
        message: `Category "${form.values.name}" saved successfully.`,
        color: 'green',
        autoClose: 3000,
      });

      const destination = mode === 'new'
        ? `/tienda/${storeSlug}/categories/${responseDocumentId}?created=1`
        : `/tienda/${storeSlug}/categories/${responseDocumentId}`;

      router.replace(destination);
      router.refresh();
    } catch (error) {
      if (error instanceof TiendaRequestError) {
        applyTiendaValidationIssues(error.validationIssues, CATEGORY_VALIDATION_FIELDS, (field, message) => {
          form.setFieldError(field, message);
        });
      }

      notifications.show({
        title: error instanceof TiendaRequestError && error.validationIssues.length ? 'Please review these fields' : 'Save failed',
        message: error instanceof Error ? error.message : 'Could not save category.',
        color: 'red',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Stack gap="md" className="tienda-editor-form">
      <Autocomplete
        label="Name"
        value={form.values.name}
        onChange={(value) => form.setFieldValue('name', value)}
        onOptionSubmit={(value) => {
          form.setFieldValue('name', value);
          const match = existingCategories.find((item) => item.name === value);
          if (match && !slugTouched) {
            form.setFieldValue('slug', match.slug || slugifyTiendaValue(value));
          }
        }}
        data={nameSuggestions}
        placeholder="Ceramics"
        description="Pick an existing category to reuse it, or type a new name."
        required
        error={form.errors.name || (duplicateName ? `"${duplicateName.name}" already exists — edit that category instead.` : null)}
        rightSection={form.values.name ? <CloseButton size="sm" onClick={() => form.setFieldValue('name', '')} aria-label="Clear name" /> : null}
      />

      <TextInput
        label="Slug"
        value={form.values.slug}
        onChange={(e) => {
          setSlugTouched(true);
          form.setFieldValue('slug', e.currentTarget.value);
        }}
        placeholder="ceramics"
        required
        error={form.errors.slug || (duplicateSlug ? `Slug "${duplicateSlug.slug}" is already used by "${duplicateSlug.name}".` : null)}
        description={
          form.values.slug ? (
            <span style={{ fontFamily: 'monospace' }}>
              /{storeSlug}/products/c/<strong>{form.values.slug}</strong>
            </span>
          ) : undefined
        }
      />

      <Textarea
        label="Description"
        value={form.values.description}
        onChange={(e) => form.setFieldValue('description', e.currentTarget.value)}
        placeholder="Short description shown on category pages (optional)"
        minRows={3}
        autosize
        error={form.errors.description}
      />

      <Switch
        label="Active"
        description="Hidden categories stay on existing items but are not offered when assigning new ones."
        checked={form.values.isActive}
        onChange={(e) => form.setFieldValue('isActive', e.currentTarget.checked)}
      />

      <TextInput
        label="SEO Title"
        value={form.values.seoTitle}
        onChange={(e) => form.setFieldValue('seoTitle', e.currentTarget.value)}
        placeholder="SEO title (optional)"
        error={form.errors.seoTitle}
        rightSection={form.values.seoTitle ? <CloseButton size="sm" onClick={() => form.setFieldValue('seoTitle', '')} aria-label="Clear SEO title" /> : null}
      />

      <TextInput
        label="SEO Description"
        value={form.values.seoDescription}
        onChange={(e) => form.setFieldValue('seoDescription', e.currentTarget.value)}
        placeholder="SEO description (optional)"
        error={form.errors.seoDescription}
        rightSection={form.values.seoDescription ? <CloseButton size="sm" onClick={() => form.setFieldValue('seoDescription', '')} aria-label="Clear SEO description" /> : null}
      />

      <Group justify="space-between" className="tienda-form-actions">
        <Button
          component="a"
          variant="subtle"
          href={mode === 'edit' && itemDocumentId ? `/tienda/${storeSlug}/categories/${itemDocumentId}` : `/tienda/${storeSlug}/categories`}
        >
          Cancel
        </Button>

        <Button onClick={handleSubmit} loading={isSubmitting} disabled={!isDirty && mode === 'edit'}>
          {mode === 'new' ? 'Create Category' : 'Save Changes'}
        </Button>
      </Group>
    </Stack>
  );
}
