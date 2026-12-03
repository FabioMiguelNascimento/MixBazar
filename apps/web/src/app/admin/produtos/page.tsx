"use client";

import { Check, PencilSimple, Plus, X } from "@phosphor-icons/react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createAdminProduct,
  getAdminCategories,
  getAdminProducts,
  updateAdminProduct,
} from "@/lib/catalog-client";
import type { CatalogCategory, CatalogProduct } from "@repo/types";

type ProductForm = {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  imageUrl: string;
  active: boolean;
  available: boolean;
};

const emptyForm: ProductForm = {
  categoryId: "",
  name: "",
  slug: "",
  description: "",
  price: "",
  imageUrl: "",
  active: true,
  available: true,
};

function toSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value / 100);
}

function formFromProduct(product: CatalogProduct): ProductForm {
  return {
    categoryId: product.categoryId,
    name: product.name,
    slug: product.slug,
    description: product.description ?? "",
    price: (product.price / 100).toFixed(2).replace(".", ","),
    imageUrl: product.images.find((image) => image.isPrimary)?.url ?? product.images[0]?.url ?? "",
    active: product.active,
    available: product.available,
  };
}

function priceInCents(value: string) {
  const normalized = value.replace(/\./g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
}

export default function AdminProductsPage() {
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    setError(false);
    try {
      const [nextCategories, nextProducts] = await Promise.all([
        getAdminCategories(),
        getAdminProducts(),
      ]);
      setCategories(nextCategories);
      setProducts(nextProducts);
      setForm((current) =>
        current.categoryId || !nextCategories[0]
          ? current
          : { ...current, categoryId: nextCategories[0].id },
      );
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([getAdminCategories(), getAdminProducts()])
      .then(([nextCategories, nextProducts]) => {
        if (!active) return;
        setCategories(nextCategories);
        setProducts(nextProducts);
        setForm((current) =>
          current.categoryId || !nextCategories[0]
            ? current
            : { ...current, categoryId: nextCategories[0].id },
        );
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function updateField(field: keyof ProductForm, value: string | boolean) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function startCreate() {
    setEditingId(null);
    setFeedback(null);
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? "" });
  }

  function startEdit(product: CatalogProduct) {
    setEditingId(product.id);
    setFeedback(null);
    setForm(formFromProduct(product));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError(false);
    setFeedback(null);

    const imageUrl = form.imageUrl.trim();
    const input = {
      categoryId: form.categoryId,
      name: form.name.trim(),
      slug: form.slug.trim() || toSlug(form.name),
      description: form.description.trim() || undefined,
      price: priceInCents(form.price),
      active: form.active,
      available: form.available,
      images: imageUrl
        ? [{ url: imageUrl, alt: form.name.trim(), sortOrder: 0, isPrimary: true }]
        : [],
      variants: [],
    };

    try {
      if (editingId) {
        await updateAdminProduct(editingId, input);
        setFeedback("Produto atualizado.");
      } else {
        await createAdminProduct(input);
        setFeedback("Produto cadastrado.");
        startCreate();
      }
      await load();
    } catch {
      setError(true);
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleAvailability(product: CatalogProduct) {
    setError(false);
    try {
      await updateAdminProduct(product.id, { available: !product.available });
      await load();
    } catch {
      setError(true);
    }
  }

  return (
    <main className="min-h-svh bg-background">
      <section className="mx-auto max-w-7xl px-6 py-10 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-jungle">
              Catálogo
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold tracking-tight text-gunmetal">
              Produtos
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-pine">
              Cadastre os produtos que aparecem no catálogo e controle sua disponibilidade.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={startCreate}>
            <Plus size={17} aria-hidden="true" />
            Novo produto
          </Button>
        </div>

        {error ? (
          <div className="mt-8 rounded-card border border-danger-border bg-danger-bg p-5 text-sm text-danger-text" role="alert">
            Não foi possível carregar ou salvar os produtos. Tente novamente.
          </div>
        ) : null}
        {feedback ? <p className="mt-6 text-sm font-medium text-pine">{feedback}</p> : null}

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <section aria-labelledby="product-list-title">
            <div className="flex items-center justify-between gap-4">
              <h2 id="product-list-title" className="font-heading text-2xl font-semibold tracking-tight text-gunmetal">
                Produtos cadastrados
              </h2>
              <span className="text-sm text-pine">{products.length} item(ns)</span>
            </div>
            {isLoading ? (
              <div className="mt-5 h-48 animate-pulse rounded-card bg-platinum" />
            ) : products.length ? (
              <div className="mt-5 overflow-hidden rounded-card border border-border bg-background">
                {products.map((product) => (
                  <article key={product.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-5 last:border-b-0">
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-[0.12em] text-pine/70">
                        {product.category.name}
                      </p>
                      <h3 className="mt-1 truncate font-heading font-semibold text-gunmetal">{product.name}</h3>
                      <p className="mt-1 text-sm text-pine">{formatPrice(product.price)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-button px-3 py-1 text-xs font-semibold ${product.available && product.active ? "bg-success-bg text-pine" : "bg-muted text-pine/70"}`}>
                        {product.active && product.available ? "Disponível" : "Fora do catálogo"}
                      </span>
                      <button type="button" onClick={() => void toggleAvailability(product)} className="inline-flex size-9 items-center justify-center rounded-button text-pine transition hover:bg-muted hover:text-jungle" aria-label={product.available ? `Desativar ${product.name}` : `Ativar ${product.name}`}>
                        {product.available ? <Check size={17} aria-hidden="true" /> : <X size={17} aria-hidden="true" />}
                      </button>
                      <button type="button" onClick={() => startEdit(product)} className="inline-flex size-9 items-center justify-center rounded-button text-pine transition hover:bg-muted hover:text-jungle" aria-label={`Editar ${product.name}`}>
                        <PencilSimple size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-card bg-platinum p-8 text-center text-sm text-pine">
                Nenhum produto cadastrado.
              </div>
            )}
          </section>

          <form onSubmit={save} className="h-fit rounded-card bg-platinum p-6">
            <h2 className="font-heading text-xl font-semibold tracking-tight text-gunmetal">
              {editingId ? "Editar produto" : "Cadastrar produto"}
            </h2>
            <div className="mt-6 grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="product-name">Nome *</Label>
                <Input id="product-name" value={form.name} onChange={(event) => updateField("name", event.target.value)} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-slug">Slug *</Label>
                <Input id="product-slug" value={form.slug} onChange={(event) => updateField("slug", event.target.value)} placeholder="gerado-a-partir-do-nome" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-category">Categoria *</Label>
                <select id="product-category" value={form.categoryId} onChange={(event) => updateField("categoryId", event.target.value)} className="h-11 rounded-input border border-border bg-background px-3 text-sm text-gunmetal" required>
                  <option value="">Selecione uma categoria</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-price">Preço *</Label>
                <Input id="product-price" inputMode="decimal" placeholder="0,00" value={form.price} onChange={(event) => updateField("price", event.target.value)} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-image">URL da imagem</Label>
                <Input id="product-image" type="url" placeholder="https://..." value={form.imageUrl} onChange={(event) => updateField("imageUrl", event.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-description">Descrição</Label>
                <textarea id="product-description" value={form.description} onChange={(event) => updateField("description", event.target.value)} className="min-h-24 rounded-input border border-border bg-background px-3 py-2 text-sm text-gunmetal outline-none focus-visible:ring-2 focus-visible:ring-jungle/50" />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-gunmetal">
                <input type="checkbox" checked={form.active} onChange={(event) => updateField("active", event.target.checked)} />
                Aparecer no catálogo
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-gunmetal">
                <input type="checkbox" checked={form.available} onChange={(event) => updateField("available", event.target.checked)} />
                Disponível para solicitação
              </label>
              <Button type="submit" size="lg" disabled={isSaving || !categories.length}>
                {isSaving ? "Salvando..." : editingId ? "Salvar alterações" : "Cadastrar produto"}
              </Button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
