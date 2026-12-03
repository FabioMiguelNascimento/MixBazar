import type {
  CategoryCreateInput,
  CategoryUpdateInput,
  ProductCreateInput,
  ProductUpdateInput,
} from "@repo/contracts";
import type { CatalogCategory, CatalogProduct } from "@repo/types";

const BASE = process.env["NEXT_PUBLIC_API_URL"] ?? "/api/v1";

type ApiPayload<T> = { success: true; data: T } | { success: false };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const payload = (await response.json().catch(() => null)) as ApiPayload<T> | null;

  if (!response.ok || !payload || !payload.success) {
    throw new Error("CATALOG_REQUEST_FAILED");
  }

  return payload.data;
}

export function getCatalogCategories() {
  return request<CatalogCategory[]>("/catalog/categories");
}

export function getCatalogProducts(params: { search?: string; category?: string } = {}) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.category) query.set("category", params.category);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request<CatalogProduct[]>(`/catalog/products${suffix}`);
}

export function getCatalogProduct(slug: string) {
  return request<CatalogProduct>(`/catalog/products/${encodeURIComponent(slug)}`);
}

export function getAdminCategories() {
  return request<CatalogCategory[]>("/catalog/admin/categories");
}

export function getAdminProducts() {
  return request<CatalogProduct[]>("/catalog/admin/products");
}

export function createAdminProduct(input: ProductCreateInput) {
  return request<CatalogProduct>("/catalog/admin/products", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAdminProduct(id: string, input: ProductUpdateInput) {
  return request<CatalogProduct>(`/catalog/admin/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function createAdminCategory(input: CategoryCreateInput) {
  return request<CatalogCategory>("/catalog/admin/categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAdminCategory(id: string, input: CategoryUpdateInput) {
  return request<CatalogCategory>(`/catalog/admin/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
