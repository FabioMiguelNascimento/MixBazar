/** Entidades de domínio compartilhadas (exemplo mínimo). */

export interface DiscountApplyInput {
  orderId: string;
  discountCode: string;
}

export interface OrderSummary {
  id: string;
  total: number;
  discountApplied: boolean;
}

export type CatalogProductStatus = "ACTIVE" | "INACTIVE" | "UNAVAILABLE";

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  active: boolean;
  sortOrder: number;
}

export interface CatalogProduct {
  id: string;
  categoryId: string;
  category: CatalogCategory;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  active: boolean;
  available: boolean;
  images: Array<{
    id: string;
    url: string;
    alt: string | null;
    sortOrder: number;
    isPrimary: boolean;
  }>;
  variants: Array<{
    id: string;
    name: string;
    required: boolean;
    active: boolean;
    sortOrder: number;
    options: Array<{
      id: string;
      name: string;
      priceDelta: number;
      active: boolean;
      sortOrder: number;
    }>;
  }>;
}

export interface SelectedOption {
  variantId: string;
  optionId: string;
}

export interface CartItem {
  id: string;
  cartId: string;
  productId: string | null;
  basketId: string | null;
  quantity: number;
  selectedOptions: SelectedOption[];
}

export interface Cart {
  id: string;
  userId: string | null;
  visitorKey: string | null;
  status: "ACTIVE" | "CONVERTED";
  items: CartItem[];
}

export interface BasketItem {
  id: string;
  basketId: string;
  productId: string;
  quantity: number;
  selectedOptions: SelectedOption[];
}

export interface Basket {
  id: string;
  userId: string | null;
  visitorKey: string | null;
  name: string;
  status: "ACTIVE" | "ARCHIVED";
  items: BasketItem[];
}

export type OrderStatus =
  "REQUESTED" | "IN_SERVICE" | "CONFIRMED" | "PREPARING" | "COMPLETED" | "CANCELLED";

export interface OrderItemSnapshot {
  id: string;
  orderId: string;
  productId: string | null;
  basketId: string | null;
  itemName: string;
  basketItemsSnapshot: unknown;
  selectedOptions: SelectedOption[];
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  id: string;
  customerId: string;
  status: OrderStatus;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  subtotal: number;
  total: number;
  items: OrderItemSnapshot[];
}
