'use client';

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { products } from '@/data/products';
import { categories } from '@/data/categories';
import { getProductPricing } from '@/lib/commerce/pricing';
import { shop, type ShopSettings } from '@/data/shop';
import { apiBaseUrl, apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/client';
import type {
  Address,
  CartLine,
  CommerceUser,
  Order,
  OrderStatus,
  PaymentMethod,
} from '@/types/commerce';
import type { Category, Product } from '@/types/product';

type CheckoutInput = {
  address: Omit<Address, 'id'>;
  paymentMethod: PaymentMethod;
};

type CommerceContextValue = {
  user: CommerceUser | null;
  cart: CartLine[];
  orders: Order[];
  products: Product[];
  deletedProductIds: string[];
  categories: Category[];
  settings: ShopSettings;
  productsById: Map<string, Product>;
  cartItems: Array<{
    product: Product;
    quantity: number;
    subtotal: number;
    discountPercent: number;
    discountAmount: number;
    total: number;
  }>;
  cartCount: number;
  cartTotal: number;
  cartDiscountAmount: number;
  cartGrandTotal: number;
  login: (email: string, password: string) => Promise<CommerceUser>;
  register: (name: string, email: string, password: string) => Promise<CommerceUser>;
  logout: () => void;
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  placeOrder: (input: CheckoutInput) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  createProduct: (product: Product) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  updateProductStock: (productId: string, stockQuantity: number) => void;
  createCategory: (category: Category) => void;
  updateCategory: (category: Category, previousSlug: string) => void;
  deleteCategory: (categorySlug: string) => void;
  updateShopSettings: (settings: ShopSettings) => void;
};

const storageKey = 'bpb-commerce-v2';
const CommerceContext = createContext<CommerceContextValue | null>(null);

type StoredState = {
  user: CommerceUser | null;
  cart: CartLine[];
  orders: Order[];
  products: Product[];
  deletedProductIds: string[];
  categories: Category[];
  settings: ShopSettings;
};

const initialState: StoredState = {
  user: null,
  cart: [],
  orders: [],
  products: products.map((product) => ({
    ...product,
    stockQuantity: product.stockQuantity ?? (product.inStock ? 20 : 0),
  })),
  deletedProductIds: [],
  categories,
  settings: shop,
};

export function CommerceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredState>(initialState);
  const [hasLoadedStoredState, setHasLoadedStoredState] = useState(false);
  const productsById = useMemo(
    () => new Map(state.products.map((product) => [product.id, product])),
    [state.products],
  );

  useEffect(() => {
    queueMicrotask(() => {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as Partial<StoredState>;
          setState({
            user: null,
            cart: parsed.cart ?? [],
            orders: parsed.orders ?? [],
            products: parsed.products?.length
              ? parsed.products
              : initialState.products,
            deletedProductIds: parsed.deletedProductIds ?? [],
            categories: parsed.categories?.length
              ? parsed.categories
              : initialState.categories,
            settings: parsed.settings ?? initialState.settings,
          });
        } catch {
          setState(initialState);
        }
      }

      setHasLoadedStoredState(true);
    });
  }, []);

  useEffect(() => {
    if (!hasLoadedStoredState || !apiBaseUrl) return;
    let active = true;
    void Promise.all([
      apiGet<CommerceUser>('/api/v1/auth/me'),
      apiGet<Product[]>('/api/v1/products'),
      apiGet<Category[]>('/api/v1/categories'),
      apiGet<ShopSettings>('/api/v1/settings'),
    ]).then(([user, remoteProducts, remoteCategories, remoteSettings]) => {
      if (!active) return;
      setState((current) => ({
        ...current,
        user,
        products: remoteProducts ?? current.products,
        categories: remoteCategories ?? current.categories,
        settings: remoteSettings ?? current.settings,
      }));
    });
    return () => {
      active = false;
    };
  }, [hasLoadedStoredState]);

  useEffect(() => {
    if (!hasLoadedStoredState) return;
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  }, [hasLoadedStoredState, state]);

  const cartItems = useMemo(
    () =>
      state.cart
        .map((line) => {
          const product = productsById.get(line.productId);
          if (!product) return null;
          const pricing = getProductPricing(product);
          const subtotal = pricing.mrp * line.quantity;
          const discountAmount = pricing.discountAmount * line.quantity;
          return {
            product,
            quantity: line.quantity,
            subtotal,
            discountPercent: pricing.discountPercent,
            discountAmount,
            total: pricing.sellingPrice * line.quantity,
          };
        })
        .filter(Boolean) as Array<{
        product: Product;
        quantity: number;
        subtotal: number;
        discountPercent: number;
        discountAmount: number;
        total: number;
      }>,
    [productsById, state.cart],
  );

  const cartTotal = cartItems.reduce((sum, item) => sum + item.subtotal, 0);
  const cartDiscountAmount = cartItems.reduce(
    (sum, item) => sum + item.discountAmount,
    0,
  );
  const cartGrandTotal = cartItems.reduce((sum, item) => sum + item.total, 0);
  const cartCount = state.cart.reduce((sum, line) => sum + line.quantity, 0);

  function upsertUser(name: string, email: string, role: CommerceUser['role']) {
    const user = {
      id: `user-${email.toLowerCase()}`,
      name,
      email: email.toLowerCase(),
      role,
    };
    setState((current) => ({ ...current, user }));
    return user;
  }

  const value: CommerceContextValue = {
    user: state.user,
    cart: state.cart,
    orders: state.orders,
    products: state.products,
    deletedProductIds: state.deletedProductIds,
    categories: state.categories,
    settings: state.settings,
    productsById,
    cartItems,
    cartCount,
    cartTotal,
    cartDiscountAmount,
    cartGrandTotal,
    async login(email, password) {
      if (!apiBaseUrl) throw new Error('Authentication service is not configured.');
      const user = await apiPost<CommerceUser, { email: string; password: string }>(
        '/api/v1/auth/login',
        { email, password },
      );
      if (!user) throw new Error('Email or password is incorrect.');
      return upsertUser(user.name, user.email, user.role);
    },
    async register(name, email, password) {
      if (!apiBaseUrl) throw new Error('Authentication service is not configured.');
      const user = await apiPost<CommerceUser, { name: string; email: string; password: string }>(
        '/api/v1/auth/register',
        { name, email, password },
      );
      if (!user) throw new Error('Could not create the account. Check the details and try again.');
      return upsertUser(user.name, user.email, user.role);
    },
    logout() {
      if (apiBaseUrl) void apiPost<{ loggedOut: boolean }>('/api/v1/auth/logout');
      setState((current) => ({ ...current, user: null }));
    },
    addToCart(product, quantity = 1) {
      setState((current) => {
        const existing = current.cart.find(
          (line) => line.productId === product.id,
        );
        const cart = existing
          ? current.cart.map((line) =>
              line.productId === product.id
                ? { ...line, quantity: Math.min(line.quantity + quantity, 99) }
                : line,
            )
          : [...current.cart, { productId: product.id, quantity }];
        return { ...current, cart };
      });
    },
    updateQuantity(productId, quantity) {
      setState((current) => ({
        ...current,
        cart: current.cart
          .map((line) =>
            line.productId === productId
              ? { ...line, quantity: Math.max(1, Math.min(quantity, 99)) }
              : line,
          )
          .filter((line) => line.quantity > 0),
      }));
    },
    removeFromCart(productId) {
      setState((current) => ({
        ...current,
        cart: current.cart.filter((line) => line.productId !== productId),
      }));
    },
    clearCart() {
      setState((current) => ({ ...current, cart: [] }));
    },
    async placeOrder(input) {
      const user = state.user ?? {
        id: 'guest',
        name: 'Guest Customer',
        email: 'guest@bpb.local',
        role: 'customer',
      };
      let addressId = `addr-${Date.now()}`;
      let serverOrder: { id: string; totalAmount: number; paymentStatus: 'PENDING' | 'PAID' } | null = null;
      if (apiBaseUrl) {
        if (!state.user) throw new Error('Sign in before placing an order.');
        type RemoteCart = {
          items: Array<{ id: string; quantity: number; product: Product }>;
        };
        const remoteCart = await apiGet<RemoteCart>('/api/v1/cart');
        if (!remoteCart) throw new Error('Could not prepare your cart for checkout.');
        const wantedItems = new Map(state.cart.map((line) => [line.productId, line.quantity]));
        for (const item of remoteCart.items) {
          const quantity = wantedItems.get(item.product.id);
          if (quantity === undefined) {
            const removed = await apiDelete<{ deleted: boolean }>(`/api/v1/cart/items/${encodeURIComponent(item.id)}`);
            if (!removed) throw new Error('Could not sync your cart. Please try again.');
          } else {
            const updated = await apiPatch<RemoteCart>(`/api/v1/cart/items/${encodeURIComponent(item.id)}`, { quantity });
            if (!updated) throw new Error('Could not sync your cart. Please try again.');
            wantedItems.delete(item.product.id);
          }
        }
        for (const [productId, quantity] of wantedItems) {
          const added = await apiPost<RemoteCart, { productId: string; quantity: number }>(
            '/api/v1/cart/items',
            { productId, quantity },
          );
          if (!added) throw new Error('Could not sync your cart. Please try again.');
        }
        const savedAddress = await apiPost<{ id: string }, Omit<Address, 'id'>>(
          '/api/v1/addresses',
          input.address,
        );
        if (!savedAddress) throw new Error('Could not save the delivery address.');
        addressId = savedAddress.id;
        serverOrder = await apiPost<{ id: string; totalAmount: number; paymentStatus: 'PENDING' | 'PAID' }, { addressId: string; paymentMethod: PaymentMethod }>(
          '/api/v1/orders',
          { addressId, paymentMethod: input.paymentMethod },
        );
        if (!serverOrder) throw new Error('Could not place the order. Please check stock and try again.');
      }
      const address = { ...input.address, id: addressId };
      const order: Order = {
        id: serverOrder?.id ?? `BPB-${Date.now().toString().slice(-8)}`,
        user,
        items: cartItems,
        address,
        paymentMethod: input.paymentMethod,
        paymentStatus: serverOrder?.paymentStatus ?? (input.paymentMethod === 'COD' ? 'PENDING' : 'PAID'),
        status: 'PENDING',
        subtotal: cartTotal,
        discountAmount: cartDiscountAmount,
        total: serverOrder?.totalAmount ?? cartGrandTotal,
        createdAt: new Date().toISOString(),
      };

      setState((current) => ({
        ...current,
        user,
        cart: [],
        orders: [order, ...current.orders],
        products: current.products.map((product) => {
          const ordered = cartItems.find(
            (item) => item.product.id === product.id,
          );
          if (!ordered) return product;
          const nextStock = Math.max(
            0,
            (product.stockQuantity ?? (product.inStock ? 20 : 0)) -
              ordered.quantity,
          );
          return {
            ...product,
            stockQuantity: nextStock,
            inStock: nextStock > 0,
          };
        }),
      }));
      return order;
    },
    updateOrderStatus(orderId, status) {
      setState((current) => ({
        ...current,
        orders: current.orders.map((order) =>
          order.id === orderId ? { ...order, status } : order,
        ),
      }));
    },
    createProduct(product) {
      setState((current) => ({
        ...current,
        deletedProductIds: current.deletedProductIds.filter((id) => id !== product.id),
        products: [
          {
            ...product,
            stockQuantity: product.stockQuantity ?? (product.inStock ? 1 : 0),
            inStock: (product.stockQuantity ?? (product.inStock ? 1 : 0)) > 0,
          },
          ...current.products.filter((item) => item.id !== product.id),
        ],
      }));
    },
    updateProduct(product) {
      setState((current) => ({
        ...current,
        deletedProductIds: current.deletedProductIds.filter((id) => id !== product.id),
        products: [
          {
            ...product,
            stockQuantity: product.stockQuantity ?? (product.inStock ? 1 : 0),
            inStock: (product.stockQuantity ?? (product.inStock ? 1 : 0)) > 0,
          },
          ...current.products.filter((item) => item.id !== product.id),
        ],
      }));
    },
    deleteProduct(productId) {
      setState((current) => ({
        ...current,
        deletedProductIds: [...new Set([...current.deletedProductIds, productId])],
        products: current.products.filter(
          (product) => product.id !== productId,
        ),
        cart: current.cart.filter((line) => line.productId !== productId),
      }));
    },
    updateProductStock(productId, stockQuantity) {
      const nextStock = Math.max(0, stockQuantity);
      setState((current) => ({
        ...current,
        products: current.products.map((product) =>
          product.id === productId
            ? {
                ...product,
                stockQuantity: nextStock,
                inStock: nextStock > 0,
              }
            : product,
        ),
      }));
    },
    createCategory(category) {
      setState((current) => ({
        ...current,
        categories: [
          category,
          ...current.categories.filter((item) => item.slug !== category.slug),
        ],
      }));
    },
    updateCategory(category, previousSlug) {
      setState((current) => ({
        ...current,
        categories: current.categories.map((item) =>
          item.slug === previousSlug ? category : item,
        ),
        products: current.products.map((product) =>
          product.category === previousSlug
            ? { ...product, category: category.slug }
            : product,
        ),
      }));
    },
    deleteCategory(categorySlug) {
      setState((current) => ({
        ...current,
        categories: current.categories.filter(
          (category) => category.slug !== categorySlug,
        ),
      }));
    },
    updateShopSettings(settings) {
      setState((current) => ({ ...current, settings }));
    },
  };

  return (
    <CommerceContext.Provider value={value}>
      {children}
    </CommerceContext.Provider>
  );
}

export function useCommerce() {
  const context = useContext(CommerceContext);
  if (!context) {
    throw new Error('useCommerce must be used inside CommerceProvider');
  }
  return context;
}
