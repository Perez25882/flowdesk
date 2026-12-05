import { useState } from 'react';
import {
  useProducts,
  useCreateProduct,
  useUpdateProduct,
  useAdjustStock,
  useProductImage,
  type Product,
} from '@/hooks/useProducts';
import ImportCatalogue from '@/components/products/ImportCatalogue';
import ProductPhotos from '@/components/products/ProductPhotos';
import { Panel, PanelHead } from '@/components/ui/Panel';
import { Btn, Chip, Icon } from '@/components/ember/kit';
import '@/styles/ember/products.css';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/utils';
import PricingRules, {
  EMPTY_PRICING,
  pricingToPayload,
  type PricingForm,
} from '@/components/products/PricingRules';
import { useBusiness } from '@/hooks/useBusiness';

type Filter = 'all' | 'stock' | 'made' | 'low';
const TONES = [['#1E1E20', '#3A3A3D'], ['#B5793F', '#D9A066'], ['#E2A12B', '#2F6B3F'], ['#C2410C', '#1F4E8C'], ['#7A2E8E', '#E25B3A'], ['#2D6A8A', '#E6B53A']];
const isLow = (p: Product): boolean => (p.commerceMode ?? 'TRACKED') === 'TRACKED' && p.reorderThreshold > 0 && p.stockQuantity <= p.reorderThreshold;

/** The first photo, or the mock's colour block when there is none. */
function Photo({ product }: { product: Product }): React.JSX.Element {
  const image = product.images?.[0];
  const { src } = useProductImage(image?.path ?? null);
  const [a, b] = TONES[[...product.name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % TONES.length]!;
  return image && src ? <img src={src} alt={product.name} /> : <span style={{ position: 'absolute', inset: 0, background: `linear-gradient(135deg,${a},${b})` }} />;
}

const EMPTY_FORM = {
  name: '',
  unit: '',
  price: '',
  stockQuantity: '',
  reorderThreshold: '',
  aliases: '',
  sku: '',
  commerceMode: 'TRACKED' as NonNullable<Product['commerceMode']>,
  variantOfId: '',
  variantLabel: '',
};

/**
 * The catalogue.
 *
 * Two changes worth naming. The stock +/- controls were unlabelled icon
 * buttons, so a screen reader announced two identical "button"s next to a
 * number; they now say what they change and by how much. And the aliases
 * field, which is the thing that actually makes message matching work, was
 * presented as an afterthought labelled "Aliases (comma separated)", it now
 * explains itself, because a shop owner has no reason to know what an alias is.
 */
export default function ProductsPage(): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [pricing, setPricing] = useState<PricingForm>(EMPTY_PRICING);
  const { data: business } = useBusiness();

  const [filter, setFilter] = useState<Filter>('all');
  const { data: products, isLoading, isError, refetch } = useProducts(search || undefined);
  const low = (products ?? []).filter(isLow);
  const shown = (products ?? []).filter((p) => filter === 'all' ? true : filter === 'low' ? isLow(p)
    : filter === 'made' ? p.commerceMode === 'MADE_TO_ORDER' : (p.commerceMode ?? 'TRACKED') === 'TRACKED' && p.stockQuantity > 0);
  const most = Math.max(1, ...(products ?? []).map((p) => p.stockQuantity));
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const adjustStock = useAdjustStock();

  const isSaving = createProduct.isPending || updateProduct.isPending;
  const canSave = form.name.trim().length > 0 && form.price.trim().length > 0;

  function closeForm(): void {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPricing(EMPTY_PRICING);
  }

  function handleSubmit(): void {
    const data = {
      name: form.name.trim(),
      unit: form.unit.trim(),
      price: Number(form.price),
      stockQuantity: Number(form.stockQuantity) || 0,
      reorderThreshold: Number(form.reorderThreshold) || 0,
      aliases: form.aliases
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      ...(form.sku.trim() ? { sku: form.sku.trim() } : {}),
      ...pricingToPayload(pricing),
    };

    if (editingId) {
      updateProduct.mutate({ id: editingId, data }, { onSuccess: closeForm });
    } else {
      createProduct.mutate({ ...data, commerceMode: form.commerceMode,
        ...(form.variantOfId ? { variantOfId: form.variantOfId, variantLabel: form.variantLabel.trim() } : {}),
      }, { onSuccess: closeForm });
    }
  }

  function startEdit(product: Product): void {
    setForm({
      name: product.name,
      unit: product.unit,
      price: String(product.price),
      stockQuantity: String(product.stockQuantity),
      reorderThreshold: String(product.reorderThreshold),
      aliases: product.aliases.join(', '),
      sku: product.sku ?? '',
      commerceMode: product.commerceMode ?? 'TRACKED',
      variantOfId: product.variantOfId ?? '',
      variantLabel: product.variantLabel ?? '',
    });
    setPricing({
      floorPrice: product.floorPrice === null || product.floorPrice === undefined
        ? ''
        : String(product.floorPrice),
      discountPercent: product.discountPercent ? String(product.discountPercent) : '',
      discountLabel: product.discountLabel ?? '',
      // Back to the `YYYY-MM-DD` a date input accepts. Anything else renders as
      // an empty field, and the owner then saves the form having silently
      // dropped the expiry they set last week.
      discountEndsAt: product.discountEndsAt ? product.discountEndsAt.slice(0, 10) : '',
      tiers: (product.tiers ?? []).map((tier) => ({
        minQuantity: String(tier.minQuantity),
        percentOff: String(tier.percentOff),
      })),
    });
    setEditingId(product.id);
    setShowForm(true);
  }

  return (
    <div className="em-page em-prod flex flex-col">
      <div className="em-top">
        <h1>Products</h1>
        {products && <span className="cnt mono">{products.length} ITEMS</span>}
        <div className="acts">
          <Btn kind="line" sm icon={null} onClick={() => { setShowImport((open) => !open); closeForm(); }}>Import from a spreadsheet</Btn>
          <Btn kind={showForm ? 'line' : 'ink'} sm icon={showForm ? null : 'plus'}
            onClick={() => { setShowImport(false); if (showForm) closeForm(); else setShowForm(true); }}>
            {showForm ? 'Cancel' : 'Add product'}
          </Btn>
        </div>
      </div>

      {low.length > 0 && (
        <div className="alert" role="status">
          <span className="i"><Icon name="box" size={18} /></span>
          <div>
            <b>{low.length} product{low.length === 1 ? ' is' : 's are'} running low</b>
            <small>{low.slice(0, 3).map((p) => p.name).join(', ')}{low.length > 3 ? ' and more' : ''} {low.length === 1 ? 'is' : 'are'} at or below the level you set.</small>
          </div>
          <Btn kind="white" sm icon="right" onClick={() => setFilter('low')}>Review stock</Btn>
        </div>
      )}

      {showImport && (
        <Panel>
          <PanelHead title="Import from a spreadsheet" />
          <ImportCatalogue onDone={() => setShowImport(false)} />
        </Panel>
      )}

      {showForm && (
        <Panel>
          <PanelHead title={editingId ? 'Edit product' : 'New product'} />

          <div className="p-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-text-primary">Name</span>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Jasmine rice"
                  className="fd-input fd-input-compact h-11 py-0 sm:h-10"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-text-primary">Sold by</span>
                <input
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  placeholder="bag, crate, kg"
                  className="fd-input fd-input-compact h-11 py-0 sm:h-10"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-text-primary">SKU for WhatsApp quotes</span>
                <input className="fd-input fd-input-compact h-11 py-0 sm:h-10" value={form.sku}
                  onChange={(event) => setForm({ ...form, sku: event.target.value })} />
              </label>

              {!editingId && <>
                <label className="flex flex-col gap-1.5 text-sm font-medium">Item type
                  <select className="fd-input fd-input-compact h-11 py-0 sm:h-10" value={form.commerceMode}
                    onChange={(event) => setForm({ ...form, commerceMode: event.target.value as typeof form.commerceMode,
                      ...(event.target.value !== 'TRACKED' ? { stockQuantity: '', reorderThreshold: '' } : {}) })}>
                    <option value="TRACKED">Stocked product</option>
                    <option value="MADE_TO_ORDER">Made to order</option>
                    <option value="SERVICE">Service sold as an item</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium">Variant of
                  <select className="fd-input fd-input-compact h-11 py-0 sm:h-10" value={form.variantOfId}
                    onChange={(event) => setForm({ ...form, variantOfId: event.target.value })}>
                    <option value="">None</option>
                    {products?.filter((item) => !item.variantOfId && item.active).map((item) =>
                      <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                {form.variantOfId && <label className="flex flex-col gap-1.5 text-sm font-medium">Variant label
                  <input className="fd-input fd-input-compact h-11 py-0 sm:h-10" value={form.variantLabel}
                    onChange={(event) => setForm({ ...form, variantLabel: event.target.value })} />
                </label>}
              </>}

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-text-primary">Price, in cedis</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.01}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="92.00"
                  className="fd-input fd-input-compact h-11 py-0 sm:h-10"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-text-primary">In stock now</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.stockQuantity}
                  disabled={form.commerceMode !== 'TRACKED'}
                  onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                  placeholder="40"
                  className="fd-input fd-input-compact h-11 py-0 sm:h-10"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-text-primary">Warn me below</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.reorderThreshold}
                  disabled={form.commerceMode !== 'TRACKED'}
                  onChange={(e) => setForm({ ...form, reorderThreshold: e.target.value })}
                  placeholder="8"
                  className="fd-input fd-input-compact h-11 py-0 sm:h-10"
                />
              </label>

              <label className="flex flex-col gap-1.5 lg:col-span-3">
                <span className="text-sm font-medium text-text-primary">
                  Other names customers use
                </span>
                <input
                  value={form.aliases}
                  onChange={(e) => setForm({ ...form, aliases: e.target.value })}
                  placeholder="rice, jasmin, 5kg rice"
                  className="fd-input fd-input-compact h-11 py-0 sm:h-10"
                />
                <span className="text-xs text-text-muted">
                  Separate with commas. Lets Flowdesk match &ldquo;5kg rice&rdquo; to this product.
                </span>
              </label>

              <PricingRules
                price={form.price}
                unit={form.unit}
                value={pricing}
                onChange={setPricing}
                bargainingEnabled={business?.bargainingEnabled ?? false}
              />

              {/*
                Photos need a product to belong to, so they appear once it
                exists rather than as a field that silently discards what was
                picked. A new product saves first and is reopened for its
                pictures, one extra tap, against an upload that goes nowhere.
              */}
              {editingId ? (
                <div className="lg:col-span-3">
                  <ProductPhotos productId={editingId} productName={form.name || 'this product'} />
                </div>
              ) : (
                <p className="text-xs text-text-muted lg:col-span-3">
                  Save this product first, then reopen it to add photos.
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center gap-2">
              <Button onClick={handleSubmit} disabled={!canSave} isLoading={isSaving}>
                {editingId ? 'Save changes' : 'Add product'}
              </Button>
              <Button variant="ghost" onClick={closeForm}>
                Cancel
              </Button>
            </div>
          </div>
        </Panel>
      )}

      <div className="tools">
        <div className="em-seg" role="group" aria-label="Show">
          {([['all', 'All'], ['stock', 'In stock now'], ['made', 'Made to order'], ['low', 'Low stock']] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {label}
              {value === 'all' && products && <em>{products.length}</em>}
              {value === 'low' && low.length > 0 && <em className="hot">{low.length}</em>}
            </button>
          ))}
        </div>
        <label className="em-search">
          <Icon name="search" size={17} />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or SKU" aria-label="Search products" />
        </label>
      </div>

      {isLoading && <p className="msg" role="status">Loading products…</p>}
      {isError && <div className="msg" role="alert"><b>Products could not load</b><Btn kind="line" sm icon={null} onClick={() => void refetch()}>Try again</Btn></div>}
      {products && shown.length === 0 && (
        <div className="msg">
          <b>{search || filter !== 'all' ? 'No matches' : 'Nothing in the catalogue'}</b>
          {search || filter !== 'all' ? 'Nothing matched that.' : 'Add what you sell so Flowdesk can spot it in messages.'}
          {!search && filter === 'all' && <div><Btn kind="ink" sm icon={null} onClick={() => setShowImport(true)}>Import from a spreadsheet</Btn></div>}
        </div>
      )}

      <div className="pg">
        {shown.map((product) => {
          const tracked = (product.commerceMode ?? 'TRACKED') === 'TRACKED';
          const lowNow = isLow(product);
          return (
            <div key={product.id} className={`pc${product.active ? '' : ' off'}`}>
              <button type="button" className="ph" onClick={() => startEdit(product)} aria-label={`Edit ${product.name}`}>
                <Photo product={product} />
                {product.sku && <span className="pin mono">{product.sku}</span>}
                {lowNow && <span className="lw"><Chip tone="sig">Low · {product.stockQuantity} left</Chip></span>}
              </button>
              <div className="pb">
                <div className="pr"><b>{product.name}</b><span className="num">{formatCurrency(product.price).replace(/\.00$/, '')}</span></div>
                <small>{[product.variantLabel, product.unit && `per ${product.unit}`, product.aliases.length > 0 && `also ${product.aliases.slice(0, 2).join(', ')}`].filter(Boolean).join(' · ') || '\u00a0'}</small>
                <div className="st">
                  {tracked ? (
                    <>
                      <div className="mt"><i style={{ width: `${Math.min(100, (product.stockQuantity / most) * 100)}%`, background: lowNow ? 'var(--sig)' : '#3FA66A' }} /></div>
                      <span className="num">{product.stockQuantity} in stock</span>
                      <span className="qty">
                        <button type="button" aria-label={`Remove one ${product.name} from stock`} disabled={product.stockQuantity <= 0}
                          onClick={() => adjustStock.mutate({ id: product.id, data: { quantity: -1, type: 'ADJUSTMENT' } })}>−</button>
                        <button type="button" aria-label={`Add one ${product.name} to stock`}
                          onClick={() => adjustStock.mutate({ id: product.id, data: { quantity: 1, type: 'RESTOCK' } })}>+</button>
                      </span>
                    </>
                  ) : (
                    <span className="mu"><Icon name="clock" size={14} /> {product.commerceMode === 'SERVICE' ? 'Service' : 'Made to order'}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
