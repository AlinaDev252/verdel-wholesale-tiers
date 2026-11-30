import '@shopify/ui-extensions/preact';
import { render } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { validateTiers } from './validate.js';

const NAMESPACE = '$app';
const KEY = 'function-configuration';
const MAX_TIERS = 4;
const DEFAULT_TIERS = [{ min: '6', percent: '10' }];

const COLLECTION = `#graphql
  query Collection($id: ID!) {
    collection(id: $id) { id title }
  }
`;

const DATES = `#graphql
  query Dates($id: ID!) {
    discountNode(id: $id) {
      discount {
        ... on DiscountAutomaticApp { startsAt endsAt }
        ... on DiscountCodeApp { startsAt endsAt }
      }
    }
    currentAppInstallation { id }
  }
`;

const INSTALLATION = `#graphql
  query Installation { currentAppInstallation { id } }
`;

const SAVE_COPY = `#graphql
  mutation SaveCopy($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) { userErrors { field message } }
  }
`;

export default async () => {
  render(<App />, document.body);
};

function readConfig(metafields) {
  try {
    const value = metafields?.find((metafield) => metafield.key === KEY)?.value;
    const parsed = JSON.parse(value || '{}');
    return {
      collectionId: parsed.collectionIds?.[0] ?? null,
      tiers: Array.isArray(parsed.tiers)
        ? parsed.tiers.map(({ min, percent }) => ({ min: String(min), percent: String(percent) }))
        : DEFAULT_TIERS,
    };
  } catch {
    return { collectionId: null, tiers: DEFAULT_TIERS };
  }
}

const toNumbers = (rows) => rows.map(({ min, percent }) => ({ min: Number(min), percent: Number(percent) }));

function App() {
  const { applyMetafieldChange, data, discounts, i18n, query, resourcePicker } = shopify;
  const initial = useMemo(() => readConfig(data?.metafields), [data?.metafields]);
  const [rows, setRows] = useState(initial.tiers);
  const [collection, setCollection] = useState(null);
  const [savedCollection, setSavedCollection] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!initial.collectionId) return;
    query(COLLECTION, { variables: { id: initial.collectionId } }).then((result) => {
      const found = /** @type {any} */ (result)?.data?.collection ?? null;
      setCollection(found);
      setSavedCollection(found);
    });
  }, [initial.collectionId]);

  useEffect(() => {
    const classes = discounts.discountClasses.value;
    if (classes.length !== 1 || classes[0] !== 'product') discounts.updateDiscountClasses(['product']);
  }, []);

  const tierErrors = validateTiers(toNumbers(rows));
  const fieldError = (index, field) =>
    showErrors ? tierErrors.find((item) => item.index === index && item.field === field)?.message : undefined;
  const listError = showErrors ? tierErrors.find((item) => item.index === -1)?.message : undefined;
  const collectionError = showErrors && !collection ? i18n.translate('collectionRequired') : undefined;

  const snapshot = (collectionId, tiers) => JSON.stringify({ collectionId, tiers });
  const current = snapshot(collection ? collection.id : initial.collectionId, rows);
  const saved = snapshot(initial.collectionId, initial.tiers);

  const update = (index, field, value) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  async function chooseCollection() {
    const selection = await resourcePicker({ type: 'collection', action: 'select', multiple: false });
    if (selection?.[0]) setCollection({ id: selection[0].id, title: selection[0].title });
  }

  async function saveStorefrontCopy(config) {
    const discountId = data?.id ? `gid://shopify/DiscountNode/${String(data.id).split('/').pop()}` : null;
    const result = /** @type {any} */ (
      discountId ? await query(DATES, { variables: { id: discountId } }) : await query(INSTALLATION)
    );
    const dates = result?.data?.discountNode?.discount ?? {};
    const saved = /** @type {any} */ (
      await query(SAVE_COPY, {
        variables: {
          metafields: [
            {
              ownerId: result?.data?.currentAppInstallation?.id,
              namespace: 'wholesale',
              key: 'tiers',
              type: 'json',
              value: JSON.stringify({
                ...config,
                collectionTitle: collection.title,
                startsAt: dates.startsAt ?? null,
                endsAt: dates.endsAt ?? null,
              }),
            },
          ],
        },
      })
    );
    const problem = saved?.errors?.[0]?.message ?? saved?.data?.metafieldsSet?.userErrors?.[0]?.message;
    if (problem) throw new Error(problem);
  }

  async function save() {
    setShowErrors(true);
    setError('');
    if (tierErrors.length || !collection) throw new Error(i18n.translate('fixErrors'));
    const config = { collectionIds: [collection.id], tiers: toNumbers(rows) };
    await applyMetafieldChange({
      type: 'updateMetafield',
      namespace: NAMESPACE,
      key: KEY,
      value: JSON.stringify(config),
      valueType: 'json',
    });
    try {
      await saveStorefrontCopy(config);
    } catch (problem) {
      setError(`${i18n.translate('copyFailed', { message: problem.message })}`);
    }
  }

  function reset() {
    setRows(initial.tiers);
    setCollection(savedCollection);
    setShowErrors(false);
    setError('');
  }

  return (
    <s-function-settings onSubmit={(event) => event.waitUntil?.(save())} onReset={reset}>
      <s-heading>{i18n.translate('title')}</s-heading>
      <s-section>
        <s-stack gap="base">
          {error && <s-banner tone="critical">{error}</s-banner>}
          <s-box display="none">
            <s-text-field label="" name="wholesaleTiers" value={current} defaultValue={saved} />
          </s-box>
          <s-stack direction="inline" alignItems="center" justifyContent="space-between" gap="base">
            <s-stack gap="none">
              <s-text type="strong">{i18n.translate('appliesTo')}</s-text>
              <s-text>{collection?.title ?? i18n.translate('noCollection')}</s-text>
              {collectionError && <s-text tone="critical">{collectionError}</s-text>}
            </s-stack>
            <s-button onClick={chooseCollection}>
              {i18n.translate(collection ? 'changeCollection' : 'chooseCollection')}
            </s-button>
          </s-stack>
          <s-text color="subdued">{i18n.translate('customers')}</s-text>
          <s-divider />
          {rows.map((row, index) => (
            <s-grid key={index} gridTemplateColumns="1fr 1fr auto" gap="base" alignItems="end">
              <s-number-field
                label={i18n.translate('min')}
                value={row.min}
                min={2}
                step={1}
                error={fieldError(index, 'min')}
                onInput={(event) => update(index, 'min', event.currentTarget.value)}
              />
              <s-number-field
                label={i18n.translate('percent')}
                value={row.percent}
                min={1}
                max={90}
                step={1}
                suffix="%"
                error={fieldError(index, 'percent')}
                onInput={(event) => update(index, 'percent', event.currentTarget.value)}
              />
              <s-button
                variant="tertiary"
                icon="x"
                accessibilityLabel={`${i18n.translate('remove', { number: index + 1 })}`}
                onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
              />
            </s-grid>
          ))}
          {listError && <s-text tone="critical">{listError}</s-text>}
          {rows.length < MAX_TIERS && (
            <s-button onClick={() => setRows((current) => [...current, { min: '', percent: '' }])}>
              {i18n.translate('add')}
            </s-button>
          )}
          <s-text color="subdued">{i18n.translate('turnOffNote')}</s-text>
        </s-stack>
      </s-section>
    </s-function-settings>
  );
}
