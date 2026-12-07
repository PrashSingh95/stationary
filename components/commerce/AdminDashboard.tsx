'use client';

import { type ChangeEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Boxes,
  IndianRupee,
  LayoutDashboard,
  PackageCheck,
  Pencil,
  Plus,
  Save,
  Settings2,
  Tags,
  Trash2,
  Users,
} from 'lucide-react';

import { ProductVisual } from '@/components/ProductVisual';
import { useCommerce } from '@/components/commerce/CommerceProvider';
import {
  getProductPricing,
  normalizeDiscountPercent,
} from '@/lib/commerce/pricing';
import { productImageMap } from '@/lib/product-images';
import {
  apiBaseUrl,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
} from '@/lib/api/client';
import type { OrderStatus } from '@/types/commerce';
import type { Category, Product } from '@/types/product';
import type { ShopSettings } from '@/data/shop';

const statuses: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

type ProductForm = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  brand: string;
  price: string;
  originalPrice: string;
  discountPercent: string;
  image: string;
  specs: string;
  stockQuantity: string;
  featured: boolean;
  popular: boolean;
};

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
  color: string;
};

type AdminOrder = {
  id: string;
  user: { email: string; name: string };
  phone: string;
  address: string;
  total: number;
  discountAmount: number;
  paymentMethod: string;
  status: OrderStatus;
};

type ApiAdminOrder = {
  id: string;
  user?: { email?: string; name?: string };
  address?: {
    phone?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
  };
  total?: number;
  totalAmount?: number;
  discountAmount?: number;
  paymentMethod: string;
  status: OrderStatus;
};

type AdminSection = 'overview' | 'products' | 'categories' | 'orders' | 'store';

const adminNavigation: Array<{
  id: AdminSection;
  label: string;
  Icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'products', label: 'Products', Icon: Boxes },
  { id: 'categories', label: 'Categories', Icon: Tags },
  { id: 'orders', label: 'Orders', Icon: PackageCheck },
  { id: 'store', label: 'Store details', Icon: Settings2 },
];

const emptyForm: ProductForm = {
  id: '',
  name: '',
  slug: '',
  description: '',
  category: 'notebooks',
  brand: '',
  price: '',
  originalPrice: '',
  discountPercent: '',
  image: 'notebook',
  specs: '',
  stockQuantity: '10',
  featured: false,
  popular: false,
};

const emptyCategoryForm: CategoryForm = {
  name: '',
  slug: '',
  description: '',
  color: 'bg-muted text-muted-foreground',
};

export function AdminDashboard() {
  const {
    user,
    logout,
    orders: localOrders,
    products: localProducts,
    deletedProductIds,
    categories,
    updateOrderStatus,
    createProduct,
    updateProduct,
    deleteProduct,
    createCategory,
    updateCategory,
    deleteCategory,
    settings,
    updateShopSettings,
  } = useCommerce();
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [activeSection, setActiveSection] = useState<AdminSection>('products');
  const [categoryForm, setCategoryForm] =
    useState<CategoryForm>(emptyCategoryForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingCategorySlug, setEditingCategorySlug] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState('');
  const [inventoryError, setInventoryError] = useState('');
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [apiProducts, setApiProducts] = useState<Product[]>([]);
  const [apiOrders, setApiOrders] = useState<AdminOrder[]>([]);
  const [ordersError, setOrdersError] = useState('');
  const [formError, setFormError] = useState('');
  const [imageError, setImageError] = useState('');
  const pricingPreview = getFormPricing(form);

  const products = useMemo(() => {
    const catalog = new Map(apiProducts.map((product) => [product.id, product]));
    localProducts.forEach((product) => catalog.set(product.id, product));
    deletedProductIds.forEach((id) => catalog.delete(id));
    return Array.from(catalog.values());
  }, [apiProducts, deletedProductIds, localProducts]);

  const orders = useMemo<AdminOrder[]>(() => {
    const apiOrderIds = new Set(apiOrders.map((order) => order.id));
    return [
      ...localOrders
        .filter((order) => !apiOrderIds.has(order.id))
        .map((order) => ({
          id: order.id,
          user: { email: order.user.email, name: order.user.name },
          phone: order.address.phone,
          address: [order.address.line1, order.address.line2, order.address.city, order.address.state, order.address.postalCode].filter(Boolean).join(', '),
          total: order.total,
          discountAmount: order.discountAmount,
          paymentMethod: order.paymentMethod,
          status: order.status,
        })),
      ...apiOrders,
    ];
  }, [apiOrders, localOrders]);

  useEffect(() => {
    let active = true;
    void apiGet<Product[]>('/api/v1/products').then((result) => {
      if (active && result) setApiProducts(result);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!apiBaseUrl || user?.role !== 'admin') return;
    let active = true;
    void apiGet<ApiAdminOrder[]>('/api/v1/admin/orders').then((result) => {
      if (!active) return;
      if (result) {
        setApiOrders(result.map((order) => ({
          id: order.id,
          user: { email: order.user?.email ?? 'Customer', name: order.user?.name ?? 'Customer' },
          phone: order.address?.phone ?? '',
          address: [order.address?.line1, order.address?.line2, order.address?.city, order.address?.state, order.address?.postalCode].filter(Boolean).join(', '),
          total: order.total ?? order.totalAmount ?? 0,
          discountAmount: order.discountAmount ?? 0,
          paymentMethod: order.paymentMethod,
          status: order.status,
        })));
      } else {
        setOrdersError('Could not load server orders. Check your admin access.');
      }
    });
    return () => {
      active = false;
    };
  }, [user?.role]);

  const revenue = orders.reduce((sum, order) => sum + order.total, 0);
  const lowStock = products.filter(
    (product) => (product.stockQuantity ?? (product.inStock ? 20 : 0)) <= 3,
  ).length;
  const customers = useMemo(
    () => new Set(orders.map((order) => order.user.email)).size,
    [orders],
  );
  const categoryCounts = categories.map((category) => ({
    ...category,
    count: products.filter((product) => product.category === category.slug)
      .length,
  }));

  if (!user) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center">
        <h2 className="text-xl font-bold">Admin login required</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with an account that has the admin role.
        </p>
        <Link
          className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
          href="/login"
        >
          Login as admin
        </Link>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center">
        <h2 className="text-xl font-bold">Admin access required</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This account does not have the admin role. Sign in with the configured
          store admin account.
        </p>
        <Link
          className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
          href="/login"
        >
          Switch account
        </Link>
      </div>
    );
  }

  function updateForm(field: keyof ProductForm, value: string | boolean) {
    if (field === 'image') setImageError('');
    setFormError('');
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'name' && !editingId) {
        next.slug = slugify(String(value));
      }
      return next;
    });
  }

  function updateCategoryForm(field: keyof CategoryForm, value: string) {
    setCategoryForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'name') {
        next.slug = slugify(value);
      }
      return next;
    });
  }

  function editProduct(product: Product) {
    setEditingId(product.id);
    setImageError('');
    setForm({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      brand: product.brand,
      price: String(getProductPricing(product).sellingPrice),
      originalPrice: String(product.originalPrice ?? product.price),
      discountPercent: product.discountPercent
        ? String(product.discountPercent)
        : '',
      image: product.images[0] ?? 'notebook',
      specs: product.specs.join(', '),
      stockQuantity: String(
        product.stockQuantity ?? (product.inStock ? 20 : 0),
      ),
      featured: product.featured,
      popular: Boolean(product.popular),
    });
  }

  async function submitProduct(event: { preventDefault: () => void }) {
    event.preventDefault();
    const error = validateProductForm(form);
    if (error) {
      setFormError(error);
      return;
    }
    const product = formToProduct(form, editingId);
    if (apiBaseUrl) {
      const result = editingId
        ? await apiPatch<{ updated: boolean }>(
            `/api/v1/admin/products/${encodeURIComponent(product.id)}`,
            { ...product, active: true },
          )
        : await apiPost<Product>('/api/v1/admin/products', product);
      if (!result) {
        setFormError('Could not save product. Check your admin access and try again.');
        return;
      }
    }
    if (editingId) updateProduct(product);
    else createProduct(product);
    setEditingId(null);
    setFormError('');
    setImageError('');
    setForm(emptyForm);
  }

  async function submitCategory(event: { preventDefault: () => void }) {
    event.preventDefault();
    const category = formToCategory(categoryForm);
    if (
      categories.some(
        (item) => item.slug === category.slug && item.slug !== editingCategorySlug,
      )
    ) {
      setCategoryError('A category with this slug already exists.');
      return;
    }
    if (apiBaseUrl) {
      const result = editingCategorySlug
        ? await apiPatch<Category>(
            `/api/v1/admin/categories/${encodeURIComponent(editingCategorySlug)}`,
            category,
          )
        : await apiPost<Category>('/api/v1/admin/categories', category);
      if (!result) {
        setCategoryError('Could not save category. Check your admin access and try again.');
        return;
      }
    }
    if (editingCategorySlug) {
      updateCategory(category, editingCategorySlug);
    } else {
      createCategory(category);
    }
    setEditingCategorySlug(null);
    setCategoryError('');
    setCategoryForm(emptyCategoryForm);
  }

  function editCategory(category: Category) {
    setEditingCategorySlug(category.slug);
    setCategoryError('');
    setCategoryForm({
      name: category.name,
      slug: category.slug,
      description: category.description,
      color: category.color,
    });
  }

  async function removeCategory(category: Category) {
    if (products.some((product) => product.category === category.slug)) {
      setCategoryError('Move this category’s products before deleting it.');
      return;
    }
    if (window.confirm(`Delete the ${category.name} category?`)) {
      if (apiBaseUrl) {
        const result = await apiDelete<{ deleted: boolean }>(
          `/api/v1/admin/categories/${encodeURIComponent(category.slug)}`,
        );
        if (!result) {
          setCategoryError('Could not delete category. Check product assignments and admin access.');
          return;
        }
      }
      deleteCategory(category.slug);
      setCategoryError('');
      if (editingCategorySlug === category.slug) {
        setEditingCategorySlug(null);
        setCategoryForm(emptyCategoryForm);
      }
    }
  }

  async function saveStoreSettings(nextSettings: ShopSettings) {
    if (apiBaseUrl) {
      const saved = await apiPatch<ShopSettings>(
        '/api/v1/admin/settings',
        nextSettings,
      );
      if (!saved) return false;
      updateShopSettings(saved);
      return true;
    }
    updateShopSettings(nextSettings);
    return true;
  }

  async function saveStock(product: Product, stockQuantity: number) {
    const nextProduct = {
      ...product,
      stockQuantity: Math.max(0, stockQuantity),
      inStock: stockQuantity > 0,
    };
    if (apiBaseUrl) {
      const result = await apiPatch<{ updated: boolean }>(
        `/api/v1/admin/products/${encodeURIComponent(product.id)}`,
        { ...nextProduct, active: true },
      );
      if (!result) {
        setInventoryError('Could not update stock. Check your admin access and try again.');
        return false;
      }
    }
    setInventoryError('');
    updateProduct(nextProduct);
    setStockDrafts((current) => {
      const next = { ...current };
      delete next[product.id];
      return next;
    });
    return true;
  }

  async function removeProduct(product: Product) {
    if (!window.confirm(`Delete ${product.name}? This removes it from the storefront.`)) return;
    if (apiBaseUrl) {
      const result = await apiDelete<{ deleted: boolean }>(
        `/api/v1/admin/products/${encodeURIComponent(product.id)}`,
      );
      if (!result) {
        setInventoryError('Could not delete product. Check your admin access and try again.');
        return;
      }
    }
    setInventoryError('');
    deleteProduct(product.id);
  }

  async function changeOrderStatus(orderId: string, status: OrderStatus) {
    if (apiOrders.some((order) => order.id === orderId)) {
      const result = await apiPatch<{ status: OrderStatus }>(
        `/api/v1/admin/orders/${encodeURIComponent(orderId)}/status`,
        { status },
      );
      if (!result) {
        setOrdersError('Could not update this order. Check your admin access and try again.');
        return;
      }
      setApiOrders((current) => current.map((order) =>
        order.id === orderId ? { ...order, status } : order,
      ));
      setOrdersError('');
      return;
    }
    updateOrderStatus(orderId, status);
  }

  async function uploadProductImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setImageError('Please choose an image file.');
      return;
    }

    try {
      const image = await resizeImage(file);
      updateForm('image', image);
    } catch {
      setImageError('Image could not be loaded. Try another file.');
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="h-fit rounded-xl border border-border bg-card p-4 shadow-sm lg:sticky lg:top-6">
        <div className="mb-5 px-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Store admin</p>
          <p className="mt-2 truncate text-sm font-semibold" title={user.email}>{user.email}</p>
        </div>
        <nav aria-label="Admin sections" className="flex gap-2 overflow-x-auto lg:grid lg:overflow-visible">
          {adminNavigation.map(({ id, label, Icon }) => (
            <button
              aria-current={activeSection === id ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${
                activeSection === id
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
              key={id}
              onClick={() => setActiveSection(id)}
              type="button"
            >
              <Icon className="size-4" />
              {label}
              {id === 'orders' && orders.length > 0 ? (
                <span className={`ml-auto rounded-full px-2 py-0.5 text-xs ${activeSection === id ? 'bg-white/15 text-white' : 'bg-muted text-foreground'}`}>
                  {orders.length}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
        <button
          className="mt-5 w-full rounded-lg border border-border px-3 py-2 text-left text-sm font-semibold hover:bg-muted"
          onClick={logout}
          type="button"
        >
          Sign out
        </button>
      </aside>

      <div className="min-w-0 space-y-6">
        <header className="rounded-xl border border-border bg-card px-5 py-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Store administration</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight">
            {adminNavigation.find((item) => item.id === activeSection)?.label}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeSection === 'overview' && 'A quick view of your shop performance and inventory.'}
            {activeSection === 'products' && 'Add products, update prices and discounts, and manage stock.'}
            {activeSection === 'categories' && 'Organize and maintain the categories shown in your storefront.'}
            {activeSection === 'orders' && 'Review customer details and keep order statuses up to date.'}
            {activeSection === 'store' && 'Manage the shop name, contact details, and opening hours.'}
          </p>
        </header>

      {activeSection === 'overview' ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { Icon: PackageCheck, label: 'Orders', value: orders.length },
          { Icon: IndianRupee, label: 'Revenue', value: `₹${revenue}` },
          { Icon: Boxes, label: 'Low stock', value: lowStock },
          { Icon: Users, label: 'Customers', value: customers },
        ].map(({ Icon, label, value }) => (
          <div
            className="rounded-lg border border-border bg-card p-5 shadow-sm"
            key={label}
          >
            <Icon className="size-6 text-teal-700" />
            <p className="mt-4 text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div> : null}

      {activeSection === 'store' ? <StoreSettingsEditor
        key={JSON.stringify(settings)}
        settings={settings}
        onSave={saveStoreSettings}
      /> : null}

      {activeSection === 'orders' ? orders.length > 0 ? (
        <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">Orders</h2>
          {ordersError ? <p className="mt-2 text-sm font-medium text-rose-700" role="alert">{ordersError}</p> : null}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-3">Order</th>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Delivery address</th>
                  <th>Amount</th>
                  <th>Discount</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr className="border-b border-border" key={order.id}>
                    <td className="py-3 font-semibold">{order.id}</td>
                    <td>
                      <p className="font-semibold">{order.user.name}</p>
                      <p className="text-xs text-muted-foreground">{order.user.email}</p>
                    </td>
                    <td>{order.phone || '—'}</td>
                    <td className="max-w-64 whitespace-normal">{order.address || '—'}</td>
                    <td>₹{order.total}</td>
                    <td>
                      {order.discountAmount
                        ? `-₹${order.discountAmount}`
                        : 'None'}
                    </td>
                    <td>{order.paymentMethod}</td>
                    <td>
                      <select
                        className="h-9 rounded-lg border border-input bg-background px-2"
                        onChange={(event) =>
                          void changeOrderStatus(order.id, event.target.value as OrderStatus)
                        }
                        value={order.status}
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="rounded-lg border border-dashed border-border bg-card p-8 text-center">
          <PackageCheck className="mx-auto size-8 text-teal-700" />
          <h2 className="mt-3 text-xl font-bold">No orders yet</h2>
          {ordersError ? (
            <p className="mt-2 text-sm font-medium text-rose-700" role="alert">{ordersError}</p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">New customer orders will appear here.</p>
          )}
        </section>
      ) : null}

      {activeSection === 'products' ? <section className="grid gap-6 lg:grid-cols-[390px_1fr]">
        <form
          className="h-fit rounded-lg border border-border bg-card p-5 shadow-sm"
          onSubmit={submitProduct}
        >
          <h2 className="flex items-center gap-2 text-lg font-bold">
            {editingId ? (
              <Pencil className="size-5" />
            ) : (
              <Plus className="size-5" />
            )}
            {editingId ? 'Edit product' : 'Add product'}
          </h2>
          <div className="mt-4 grid gap-3">
            {formError ? (
              <p
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700"
                role="alert"
              >
                {formError}
              </p>
            ) : null}
            <AdminInput
              label="Name"
              onChange={(value) => updateForm('name', value)}
              required
              value={form.name}
            />
            <AdminInput
              label="Slug"
              onChange={(value) => updateForm('slug', slugify(value))}
              required
              value={form.slug}
            />
            <label>
              <span className="text-sm font-medium">Category</span>
              <select
                className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                onChange={(event) => updateForm('category', event.target.value)}
                value={form.category}
              >
                {categories.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <AdminInput
              label="Brand"
              onChange={(value) => updateForm('brand', value)}
              required
              value={form.brand}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput
                label="Original price"
                onChange={(value) => updateForm('originalPrice', value)}
                required
                type="number"
                min={0}
                value={form.originalPrice}
              />
              <AdminInput
                disabled
                label="Selling price"
                onChange={() => undefined}
                type="number"
                value={String(pricingPreview.sellingPrice)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminInput
                label="Stock"
                onChange={(value) => updateForm('stockQuantity', value)}
                required
                type="number"
                min={0}
                value={form.stockQuantity}
              />
              <AdminInput
                label="Discount %"
                onChange={(value) => updateForm('discountPercent', value)}
                type="number"
                min={0}
                max={100}
                value={form.discountPercent}
              />
            </div>
            <div className="grid gap-4 rounded-lg border border-border p-4">
              <p className="text-sm font-semibold">Product image</p>
              <div className="grid gap-4 sm:grid-cols-[110px_1fr]">
                <ProductVisual
                  label={form.name || 'Product image'}
                  type={form.image}
                />
                <div className="grid gap-4">
                  <label>
                    <span className="text-sm font-medium">Upload image</span>
                    <input
                      accept="image/*"
                      className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                      onChange={uploadProductImage}
                      type="file"
                    />
                  </label>
                  <div className="flex items-center gap-3 text-xs font-semibold text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    OR
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  <label>
                    <span className="text-sm font-medium">Choose preset</span>
                    <select
                      className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      onChange={(event) =>
                        updateForm('image', event.target.value)
                      }
                      value={form.image in productImageMap ? form.image : ''}
                    >
                      <option value="">Uploaded/custom image</option>
                      {Object.keys(productImageMap).map((key) => (
                        <option key={key} value={key}>
                          {key}
                        </option>
                      ))}
                    </select>
                  </label>
                  {imageError ? (
                    <p className="text-xs font-medium text-rose-700">
                      {imageError}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
            <label>
              <span className="text-sm font-medium">Description</span>
              <textarea
                className="mt-1 min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                onChange={(event) =>
                  updateForm('description', event.target.value)
                }
                required
                value={form.description}
              />
            </label>
            <AdminInput
              label="Specs"
              onChange={(value) => updateForm('specs', value)}
              placeholder="Comma separated"
              value={form.specs}
            />
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <AdminCheckbox
                checked={form.featured}
                label="Featured"
                onChange={(checked) => updateForm('featured', checked)}
              />
              <AdminCheckbox
                checked={form.popular}
                label="Popular"
                onChange={(checked) => updateForm('popular', checked)}
              />
            </div>
          </div>
          <div className="mt-5 flex gap-2">
            <button className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800">
              <Save className="size-4" />
              {editingId ? 'Save' : 'Create'}
            </button>
            {editingId ? (
              <button
                className="h-10 rounded-lg border border-border px-4 text-sm font-semibold"
                onClick={() => {
                  setEditingId(null);
                  setFormError('');
                  setImageError('');
                  setForm(emptyForm);
                }}
                type="button"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>

        <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">Products and inventory</h2>
          {inventoryError ? <p className="mt-3 text-sm font-medium text-rose-700" role="alert">{inventoryError}</p> : null}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-3">Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Discount</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const stock =
                    product.stockQuantity ?? (product.inStock ? 20 : 0);
                  return (
                    <tr className="border-b border-border" key={product.id}>
                      <td className="py-3">
                        <div className="grid grid-cols-[56px_1fr] items-center gap-3">
                          <ProductVisual
                            label={product.name}
                            type={product.images[0]}
                          />
                          <div>
                            <p className="font-semibold">{product.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {product.brand}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>{categoryName(categories, product.category)}</td>
                      <td>
                        <div className="font-semibold">
                          ₹{getProductPricing(product).sellingPrice}
                        </div>
                        {product.originalPrice &&
                        product.originalPrice >
                          getProductPricing(product).sellingPrice ? (
                          <div className="text-xs text-muted-foreground">
                            MRP ₹{product.originalPrice}
                          </div>
                        ) : null}
                      </td>
                      <td>
                        {product.discountPercent
                          ? `${product.discountPercent}%`
                          : 'None'}
                      </td>
                      <td>
                        <input
                          aria-label={`Stock quantity for ${product.name}`}
                          className="h-9 w-20 rounded-lg border border-input bg-background px-2"
                          min={0}
                          onChange={(event) =>
                            setStockDrafts((current) => ({
                              ...current,
                              [product.id]: event.target.value,
                            }))
                          }
                          onBlur={() => {
                            const draft = stockDrafts[product.id];
                            if (draft !== undefined) void saveStock(product, Number(draft));
                          }}
                          onWheel={(event) => event.currentTarget.blur()}
                          type="number"
                          value={stockDrafts[product.id] ?? stock}
                        />
                      </td>
                      <td>
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-semibold ${
                            stock > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {stock > 0 ? 'Available' : 'Out of stock'}
                        </span>
                      </td>
                      <td>
                        <div className="flex justify-end gap-2">
                          <button
                            aria-label={`Edit ${product.name}`}
                            className="grid size-9 place-items-center rounded-lg border border-border hover:bg-muted"
                            onClick={() => editProduct(product)}
                            type="button"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            aria-label={`Delete ${product.name}`}
                            className="grid size-9 place-items-center rounded-lg border border-border text-rose-700 hover:bg-rose-50"
                            onClick={() => void removeProduct(product)}
                            type="button"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </section> : null}

      {activeSection === 'categories' ? <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          <form
            className="rounded-lg border border-border p-4"
            onSubmit={submitCategory}
          >
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Plus className="size-5" />
              {editingCategorySlug ? 'Edit category' : 'Create category'}
            </h2>
            <div className="mt-4 grid gap-3">
              {categoryError ? (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700" role="alert">
                  {categoryError}
                </p>
              ) : null}
              <AdminInput
                label="Name"
                onChange={(value) => updateCategoryForm('name', value)}
                required
                value={categoryForm.name}
              />
              <AdminInput
                disabled={Boolean(editingCategorySlug)}
                label="Slug"
                onChange={(value) => updateCategoryForm('slug', slugify(value))}
                required
                value={categoryForm.slug}
              />
              <label>
                <span className="text-sm font-medium">Badge color</span>
                <select
                  className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  onChange={(event) =>
                    setCategoryForm((current) => ({
                      ...current,
                      color: event.target.value,
                    }))
                  }
                  value={categoryForm.color}
                >
                  <option value="bg-teal-100 text-teal-900">Teal</option>
                  <option value="bg-rose-100 text-rose-900">Rose</option>
                  <option value="bg-sky-100 text-sky-900">Sky</option>
                  <option value="bg-amber-100 text-amber-950">Amber</option>
                  <option value="bg-emerald-100 text-emerald-950">Emerald</option>
                  <option value="bg-indigo-100 text-indigo-950">Indigo</option>
                  <option value="bg-zinc-100 text-zinc-900">Zinc</option>
                </select>
              </label>
              <label>
                <span className="text-sm font-medium">Description</span>
                <textarea
                  className="mt-1 min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  onChange={(event) =>
                    updateCategoryForm('description', event.target.value)
                  }
                  required
                  value={categoryForm.description}
                />
              </label>
            </div>
            <button className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800">
              <Save className="size-4" />
              {editingCategorySlug ? 'Save category' : 'Create category'}
            </button>
            {editingCategorySlug ? (
              <button
                className="mt-2 h-10 w-full rounded-lg border border-border px-4 text-sm font-semibold"
                onClick={() => {
                  setEditingCategorySlug(null);
                  setCategoryError('');
                  setCategoryForm(emptyCategoryForm);
                }}
                type="button"
              >
                Cancel edit
              </button>
            ) : null}
          </form>

          <div>
            <h2 className="text-lg font-bold">Categories</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {categoryCounts.map((category) => (
                <div
                  className="rounded-lg border border-border p-4"
                  key={category.slug}
                >
                  <span className="inline-flex rounded-full bg-muted px-2 py-1 text-xs font-semibold text-muted-foreground">
                    {category.count} products
                  </span>
                  <p className="mt-3 font-semibold">{category.name}</p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {category.description}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted"
                      onClick={() => editCategory(category)}
                      type="button"
                    >
                      <Pencil className="size-3.5" /> Edit
                    </button>
                    <button
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                      onClick={() => removeCategory(category)}
                      type="button"
                    >
                      <Trash2 className="size-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section> : null}
      </div>
    </div>
  );
}

function StoreSettingsEditor({
  settings,
  onSave,
}: {
  settings: ShopSettings;
  onSave: (settings: ShopSettings) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(settings);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setSaveError('');
    if (!(await onSave(draft))) {
      setSaveError('Could not save store details. Check your admin access and try again.');
    }
    setSaving(false);
  }

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-bold">Store details</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Update the shop name and contact details shown across the storefront.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <AdminInput
          label="Store name"
          onChange={(value) => setDraft((current) => ({ ...current, name: value }))}
          required
          value={draft.name}
        />
        <AdminInput
          label="WhatsApp number (country code, digits only)"
          onChange={(value) => setDraft((current) => ({ ...current, phone: value.replace(/\D/g, '') }))}
          required
          value={draft.phone}
        />
        <AdminInput
          label="Display phone"
          onChange={(value) => setDraft((current) => ({ ...current, displayPhone: value }))}
          required
          value={draft.displayPhone}
        />
        <AdminInput
          label="Opening hours"
          onChange={(value) => setDraft((current) => ({ ...current, hours: value }))}
          required
          value={draft.hours}
        />
        <label className="md:col-span-2">
          <span className="text-sm font-medium">Store address</span>
          <textarea
            className="mt-1 min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            onChange={(event) =>
              setDraft((current) => ({ ...current, address: event.target.value }))
            }
            required
            value={draft.address}
          />
        </label>
      </div>
      <button
        className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        disabled={saving}
        onClick={() => void save()}
        type="button"
      >
        <Save className="size-4" /> {saving ? 'Saving…' : 'Save store details'}
      </button>
      {saveError ? <p className="mt-2 text-sm font-medium text-rose-700" role="alert">{saveError}</p> : null}
    </section>
  );
}

function AdminInput({
  label,
  value,
  onChange,
  disabled,
  max,
  min,
  placeholder,
  required,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  max?: number;
  min?: number;
  placeholder?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <label>
      <span className="text-sm font-medium">{label}</span>
      <input
        className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
        disabled={disabled}
        max={max}
        min={min}
        onChange={(event) => onChange(event.target.value)}
        onWheel={
          type === 'number' ? (event) => event.currentTarget.blur() : undefined
        }
        placeholder={placeholder}
        required={required}
        type={type}
        value={value}
      />
    </label>
  );
}

function AdminCheckbox({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 transition hover:bg-muted">
      <input
        checked={checked}
        className="peer sr-only"
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
      <span
        aria-hidden="true"
        className="grid size-5 place-items-center rounded border border-input bg-background text-transparent transition peer-checked:border-teal-700 peer-checked:bg-teal-700 peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal-700"
      >
        <svg
          className="size-3"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
          viewBox="0 0 24 24"
        >
          <path d="m5 12 4 4L19 6" />
        </svg>
      </span>
      <span className="text-sm font-medium">{label}</span>
    </label>
  );
}

function formToProduct(form: ProductForm, editingId: string | null): Product {
  const stockQuantity = Math.max(0, Number(form.stockQuantity) || 0);
  const pricing = getFormPricing(form);
  const slug = slugify(form.slug || form.name);

  return {
    id: editingId ?? `p-${slug}-${Date.now().toString().slice(-4)}`,
    name: form.name.trim(),
    slug,
    description: form.description.trim(),
    category: form.category,
    brand: form.brand.trim(),
    price: pricing.sellingPrice,
    originalPrice: pricing.discountPercent > 0 ? pricing.mrp : undefined,
    discountPercent: pricing.discountPercent,
    images: [form.image.trim() || 'notebook'],
    inStock: stockQuantity > 0,
    featured: form.featured,
    popular: form.popular,
    specs: form.specs
      .split(',')
      .map((spec) => spec.trim())
      .filter(Boolean),
    stockQuantity,
  };
}

function validateProductForm(form: ProductForm) {
  const mrp = Number(form.originalPrice) || Number(form.price) || 0;
  const discountPercent = Number(form.discountPercent) || 0;
  const stockQuantity = Number(form.stockQuantity) || 0;

  if (mrp <= 0) return 'Original price must be greater than 0.';
  if (discountPercent < 0 || discountPercent > 100) {
    return 'Discount must be between 0 and 100%.';
  }
  if (discountPercent > 0 && !form.originalPrice) {
    return 'Original price is required when adding a discount.';
  }
  if (stockQuantity < 0) return 'Stock cannot be negative.';

  return '';
}

function getFormPricing(form: ProductForm) {
  const mrp = Math.max(
    0,
    Number(form.originalPrice) || Number(form.price) || 0,
  );
  const discountPercent = normalizeDiscountPercent(
    Number(form.discountPercent) || 0,
  );
  const sellingPrice =
    discountPercent > 0
      ? Math.max(0, Math.round(mrp - (mrp * discountPercent) / 100))
      : mrp;

  return {
    mrp,
    sellingPrice,
    discountPercent,
  };
}

function formToCategory(form: CategoryForm): Category {
  const slug = slugify(form.slug || form.name);

  return {
    name: form.name.trim(),
    slug,
    description: form.description.trim(),
    color: form.color,
  };
}

function resizeImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read image.'));
        return;
      }

      const image = new Image();
      image.onerror = () => reject(new Error('Could not load image.'));
      image.onload = () => {
        const maxSize = 900;
        const scale = Math.min(
          1,
          maxSize / Math.max(image.width, image.height),
        );
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Could not prepare image.'));
          return;
        }

        context.fillStyle = '#f7f1e8';
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function categoryName(categories: Category[], slug: string) {
  return categories.find((category) => category.slug === slug)?.name ?? slug;
}
