"use client";

import { FormEvent, useEffect, useState } from "react";
import { MagnifyingGlass, SlidersHorizontal } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CatalogHeader } from "@/components/catalog/catalog-header";
import { ProductCard } from "@/components/catalog/product-card";
import { getCatalogCategories, getCatalogProducts } from "@/lib/catalog-client";
import type { CatalogCategory, CatalogProduct } from "@repo/types";

export default function CatalogPage() {
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    void Promise.all([getCatalogCategories(), getCatalogProducts()])
      .then(([nextCategories, nextProducts]) => {
        setCategories(nextCategories);
        setProducts(nextProducts);
      })
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, []);

  async function loadProducts(nextSearch = search, category = activeCategory) {
    setIsLoading(true);
    setError(false);
    try {
      setProducts(await getCatalogProducts({ search: nextSearch.trim(), category }));
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadProducts();
  }

  function handleCategory(category?: string) {
    setActiveCategory(category);
    void loadProducts(search, category);
  }

  return (
    <main className="min-h-svh bg-background">
      <CatalogHeader />
      <section className="mx-auto max-w-7xl px-6 pb-12 pt-16 md:pb-16 md:pt-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-jungle">Mix Bazar</p>
          <h1 className="mt-3 font-heading text-4xl font-semibold leading-[1.1] tracking-[-0.03em] text-gunmetal lg:text-[2.75rem]">
            Encontre algo especial para cada momento.
          </h1>
          <p className="mt-5 text-base leading-7 text-pine">
            Explore produtos para presentear, cuidar da casa e montar uma cesta do seu jeito.
          </p>
        </div>

        <form className="mt-10 flex max-w-2xl gap-3" onSubmit={handleSearch} role="search">
          <div className="relative flex-1">
            <MagnifyingGlass
              className="absolute left-3 top-1/2 -translate-y-1/2 text-pine"
              size={19}
              aria-hidden="true"
            />
            <Input
              className="h-11 pl-10"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar no catálogo"
              aria-label="Buscar no catálogo"
            />
          </div>
          <Button type="submit" size="lg" className="h-11 px-5">
            Buscar
          </Button>
        </form>

        <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2" aria-label="Categorias">
          <SlidersHorizontal size={18} className="mr-1 shrink-0 text-pine" aria-hidden="true" />
          <button
            type="button"
            onClick={() => handleCategory(undefined)}
            className={`shrink-0 rounded-button border px-4 py-2 text-sm font-medium transition ${
              !activeCategory
                ? "border-jungle bg-jungle text-platinum"
                : "border-border bg-background text-gunmetal hover:bg-muted"
            }`}
          >
            Todos
          </button>
          {categories.map((category) => (
            <button
              type="button"
              key={category.id}
              onClick={() => handleCategory(category.slug)}
              className={`shrink-0 rounded-button border px-4 py-2 text-sm font-medium transition ${
                activeCategory === category.slug
                  ? "border-jungle bg-jungle text-platinum"
                  : "border-border bg-background text-gunmetal hover:bg-muted"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>

        <div className="mt-12">
          {error ? (
            <div
              className="rounded-card border border-danger-border bg-danger-bg p-6 text-sm text-danger-text"
              role="alert"
            >
              Não foi possível carregar o catálogo agora. Tente novamente em instantes.
            </div>
          ) : isLoading ? (
            <div
              className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4"
              aria-label="Carregando catálogo"
            >
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="aspect-[4/4.5] rounded-card bg-platinum" />
                  <div className="mt-4 h-3 w-1/3 rounded bg-platinum" />
                  <div className="mt-2 h-5 w-2/3 rounded bg-platinum" />
                </div>
              ))}
            </div>
          ) : products.length ? (
            <div className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-card bg-platinum p-10 text-center">
              <h2 className="font-heading text-xl font-semibold tracking-tight text-gunmetal">
                Nenhum produto encontrado.
              </h2>
              <p className="mt-2 text-sm text-pine">Tente outra busca ou escolha uma categoria.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
