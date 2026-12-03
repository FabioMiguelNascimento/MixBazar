"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowClockwise,
  CaretLeft,
  CaretRight,
  Check,
  CheckCircle,
  ImageSquare,
  Minus,
  Package,
  Plus,
  ShareNetwork,
  Tag,
  X,
} from "@phosphor-icons/react";
import { useEffect, useState, type TouchEvent } from "react";
import { CatalogHeader } from "@/components/catalog/catalog-header";
import { ProductCard } from "@/components/catalog/product-card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  StateIconButton,
  type StateIconButtonState,
} from "@/components/ui/state-icon-button";
import { addProductToCart, getCart } from "@/lib/cart-client";
import { getCatalogProduct, getCatalogProducts } from "@/lib/catalog-client";
import type { CatalogProduct } from "@repo/types";

function formatPrice(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);
}

function formatPriceDelta(value: number) {
  if (value === 0) return null;
  const prefix = value > 0 ? "+" : "−";
  return `${prefix}${formatPrice(Math.abs(value))}`;
}

function selectedOptionPriceDelta(
  product: CatalogProduct,
  selected: Record<string, string>,
) {
  return product.variants.reduce((total, variant) => {
    const option = variant.options.find((item) => item.id === selected[variant.id]);
    return total + (option?.priceDelta ?? 0);
  }, 0);
}

function missingRequiredVariant(product: CatalogProduct, selected: Record<string, string>) {
  return product.variants.find(
    (variant) => variant.active && variant.required && !selected[variant.id],
  );
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [recommended, setRecommended] = useState<CatalogProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [addState, setAddState] = useState<StateIconButtonState>("default");
  const [addError, setAddError] = useState(false);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [shareState, setShareState] = useState<StateIconButtonState>("default");

  useEffect(() => {
    if (!params.slug) return;
    void getCatalogProduct(params.slug)
      .then(async (nextProduct) => {
        setProduct(nextProduct);
        setSelectedImage(0);
        const related = await getCatalogProducts({ category: nextProduct.category.slug }).catch(
          () => [],
        );
        setRecommended(related.filter((item) => item.id !== nextProduct.id).slice(0, 4));
      })
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, [loadAttempt, params.slug]);

  useEffect(() => {
    if (!lightboxOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowLeft") setSelectedImage((current) => Math.max(0, current - 1));
      if (event.key === "ArrowRight" && product) {
        setSelectedImage((current) => Math.min(product.images.length - 1, current + 1));
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, product]);

  function moveImage(direction: -1 | 1) {
    if (!product?.images.length) return;
    setSelectedImage((current) =>
      Math.min(product.images.length - 1, Math.max(0, current + direction)),
    );
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    setTouchStart(event.changedTouches[0]?.clientX ?? null);
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStart === null) return;
    const distance = (event.changedTouches[0]?.clientX ?? touchStart) - touchStart;
    if (Math.abs(distance) > 40) moveImage(distance > 0 ? -1 : 1);
    setTouchStart(null);
  }

  async function shareProduct() {
    if (!product) return;
    setShareState("loading");
    const shareData = {
      title: `${product.name} — Mix Bazar`,
      text: product.description ?? `Confira ${product.name} no Mix Bazar.`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareState("filled");
        return;
      }
      await navigator.clipboard.writeText(shareData.url);
      setShareState("filled");
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") {
        setShareState("default");
        return;
      }
      setShareState("default");
    }
  }

  const optionPriceDelta = product ? selectedOptionPriceDelta(product, selected) : 0;

  return (
    <main className="min-h-svh bg-background">
      <CatalogHeader />
      <section className="mx-auto max-w-7xl px-6 py-10 md:py-16">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 overflow-x-auto text-sm">
            <Link href="/catalogo" className="shrink-0 text-jungle transition hover:text-pine">
              Catálogo
            </Link>
            {product ? (
              <>
                <CaretRight size={15} className="shrink-0 text-pine/60" aria-hidden="true" />
                <Link
                  href={`/catalogo?category=${product.category.slug}`}
                  className="shrink-0 text-jungle transition hover:text-pine"
                >
                  {product.category.name}
                </Link>
                <CaretRight size={15} className="shrink-0 text-pine/60" aria-hidden="true" />
                <span className="truncate text-pine" aria-current="page">
                  {product.name}
                </span>
              </>
            ) : null}
          </nav>
          {product ? (
            <StateIconButton
              state={shareState}
              onStateChange={setShareState}
              returnToDefaultOnFinish
              finishDuration={2200}
              variant="outline"
              iconSet={{ default: ShareNetwork, filled: CheckCircle }}
              defaultLabel="Compartilhar"
              loadingLabel="Compartilhando…"
              filledLabel="Compartilhado"
              className="min-h-10 w-[12.75rem] self-start px-3.5 sm:self-auto"
              onClick={() => void shareProduct()}
            />
          ) : null}
        </div>

        {isLoading ? (
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <div className="aspect-square animate-pulse rounded-card bg-platinum" />
            <div className="space-y-4 pt-4">
              <div className="h-8 w-3/4 animate-pulse rounded bg-platinum" />
              <div className="h-10 w-1/3 animate-pulse rounded bg-platinum" />
              <div className="h-24 w-full animate-pulse rounded bg-platinum" />
            </div>
          </div>
        ) : error || !product ? (
          <div className="mt-16 rounded-card bg-platinum p-10 text-center" role="alert">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-gunmetal">
              Este produto não está disponível.
            </h1>
            <p className="mt-2 text-sm text-pine">Escolha outro item no catálogo.</p>
            {error ? (
              <button
                type="button"
                onClick={() => {
                  setError(false);
                  setIsLoading(true);
                  setLoadAttempt((current) => current + 1);
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-button border border-border bg-background px-5 py-2.5 text-sm font-semibold text-gunmetal transition hover:border-jungle hover:text-jungle"
              >
                <ArrowClockwise size={16} aria-hidden="true" />
                Tentar novamente
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="mt-10 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
              <div className="space-y-4">
                <div
                  className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-card bg-platinum"
                  onClick={() => product.images.length && setLightboxOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") setLightboxOpen(true);
                  }}
                  role={product.images.length ? "button" : undefined}
                  tabIndex={product.images.length ? 0 : undefined}
                  aria-label={product.images.length ? "Ampliar imagens do produto" : undefined}
                >
                  {product.images[selectedImage] ? (
                    <img
                      src={product.images[selectedImage].url}
                      alt={product.images[selectedImage].alt ?? product.name}
                      className="size-full object-cover transition duration-700 ease-out group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-pine/50">
                      <ImageSquare size={64} weight="duotone" aria-hidden="true" />
                    </div>
                  )}
                  {product.images.length > 1 ? (
                    <>
                      <button
                        type="button"
                        className="absolute left-3 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-button bg-background/90 text-pine opacity-0 shadow-sm transition group-hover:opacity-100 focus-visible:opacity-100 hover:text-jungle"
                        onClick={(event) => {
                          event.stopPropagation();
                          moveImage(-1);
                        }}
                        disabled={selectedImage === 0}
                        aria-label="Imagem anterior"
                      >
                        <CaretLeft size={20} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-button bg-background/90 text-pine opacity-0 shadow-sm transition group-hover:opacity-100 focus-visible:opacity-100 hover:text-jungle"
                        onClick={(event) => {
                          event.stopPropagation();
                          moveImage(1);
                        }}
                        disabled={selectedImage === product.images.length - 1}
                        aria-label="Próxima imagem"
                      >
                        <CaretRight size={20} aria-hidden="true" />
                      </button>
                      <span className="absolute bottom-4 right-4 rounded-button bg-gunmetal/75 px-3 py-1 text-xs font-medium text-platinum">
                        {selectedImage + 1} / {product.images.length}
                      </span>
                    </>
                  ) : null}
                </div>
                {product.images.length > 1 ? (
                  <div className="grid grid-cols-4 gap-3" aria-label="Imagens do produto">
                    {product.images.map((image, index) => (
                      <button
                        type="button"
                        key={image.id}
                        onClick={() => setSelectedImage(index)}
                        className={`overflow-hidden rounded-input border-2 bg-platinum transition ${selectedImage === index ? "border-jungle" : "border-transparent hover:border-jungle/50"}`}
                        aria-label={`Ver imagem ${index + 1} de ${product.images.length}`}
                        aria-pressed={selectedImage === index}
                      >
                        <img src={image.url} alt="" className="aspect-square size-full object-cover" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="pt-2">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-button bg-success-bg px-3 py-1.5 text-xs font-semibold text-pine">
                    <Tag size={15} aria-hidden="true" />
                    {product.category.name}
                  </span>
                </div>
                <div className="mt-5">
                  <h1 className="max-w-full font-heading text-4xl font-semibold leading-[1.1] tracking-[-0.03em] text-gunmetal">
                    {product.name}
                  </h1>
                </div>
                <p className="mt-5 font-heading text-2xl font-semibold text-gunmetal" aria-live="polite">
                  <span
                    key={`${product.id}-${product.price + optionPriceDelta}`}
                    className="inline-block animate-in fade-in slide-in-from-bottom-1 duration-200"
                  >
                    {formatPrice(product.price + optionPriceDelta)}
                  </span>
                </p>
                <div
                  className={`grid overflow-hidden transition-all duration-200 motion-reduce:transition-none ${optionPriceDelta ? "mt-1 grid-rows-[1fr] opacity-100" : "mt-0 grid-rows-[0fr] opacity-0"}`}
                  aria-hidden={!optionPriceDelta}
                >
                  <p className="min-h-0 overflow-hidden text-xs text-pine">
                    Preço base {formatPrice(product.price)} · opções selecionadas {formatPriceDelta(optionPriceDelta)}
                  </p>
                </div>
                {product.description ? (
                  <p className="mt-6 leading-7 text-pine">{product.description}</p>
                ) : null}

                {product.variants.length ? (
                  <section className="mt-8 rounded-card border border-border bg-platinum p-4" aria-labelledby="product-options-title">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 id="product-options-title" className="font-heading text-lg font-semibold tracking-tight text-gunmetal">
                          Personalize sua cesta
                        </h2>
                        <p className="mt-0.5 text-sm leading-5 text-pine">
                          Escolha uma opção para continuar.
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 space-y-4">
                    {product.variants
                      .filter((variant) => variant.active)
                      .map((variant) => (
                        <fieldset key={variant.id}>
                          <legend className="flex items-center gap-2 text-sm font-semibold text-gunmetal">
                            <span>{variant.name}</span>
                            {variant.required ? <span className="text-xs font-medium text-danger-text">Obrigatório</span> : <span className="text-xs font-medium text-pine/70">Opcional</span>}
                          </legend>
                          <RadioGroup<string>
                            value={selected[variant.id] ?? ""}
                            onValueChange={(value: string) => {
                              setSelectionError(null);
                              setSelected((current) => ({
                                ...current,
                                [variant.id]: value,
                              }));
                            }}
                            name={variant.id}
                            aria-label={variant.name}
                            className="mt-2 grid gap-2 sm:grid-cols-2"
                          >
                            {variant.options
                              .filter((option) => option.active)
                              .map((option) => {
                                const isSelected = selected[variant.id] === option.id;
                                return (
                                  <label
                                    key={option.id}
                                    className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-input border px-3 py-2.5 text-left text-sm transition ${isSelected ? "border-jungle bg-background text-gunmetal ring-2 ring-jungle/15" : "border-border bg-background hover:border-jungle"}`}
                                  >
                                    <span className="flex items-center gap-2">
                                      <RadioGroupItem value={option.id} aria-label={option.name} />
                                      <span className="font-medium">{option.name}</span>
                                    </span>
                                    <span className="flex items-center gap-2">
                                      <span className="text-xs text-pine/80">
                                        {formatPriceDelta(option.priceDelta) ?? "Sem adicional"}
                                      </span>
                                      {isSelected ? <Check size={17} className="text-jungle" aria-hidden="true" /> : null}
                                    </span>
                                  </label>
                                );
                              })}
                          </RadioGroup>
                        </fieldset>
                      ))}
                    </div>
                    {selectionError ? (
                      <p className="mt-4 rounded-input border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger-text" role="alert">
                        {selectionError}
                      </p>
                    ) : null}
                  </section>
                ) : null}
                <div className="mt-10 flex flex-wrap items-center gap-4">
                  <div className="inline-flex items-center rounded-button border border-border bg-background">
                    <button
                      type="button"
                      className="inline-flex size-10 items-center justify-center rounded-button text-pine transition hover:bg-muted hover:text-jungle disabled:opacity-40"
                      onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                      disabled={quantity === 1}
                      aria-label="Diminuir quantidade"
                    >
                      <Minus size={16} aria-hidden="true" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-semibold text-gunmetal">{quantity}</span>
                    <button
                      type="button"
                      className="inline-flex size-10 items-center justify-center rounded-button text-pine transition hover:bg-muted hover:text-jungle"
                      onClick={() => setQuantity((value) => Math.min(99, value + 1))}
                      aria-label="Aumentar quantidade"
                    >
                      <Plus size={16} aria-hidden="true" />
                    </button>
                  </div>
                  <StateIconButton
                    state={addState}
                    onStateChange={setAddState}
                    returnToDefaultOnFinish
                    disabled={isAdding}
                    onClick={async () => {
                      const missingVariant = missingRequiredVariant(product, selected);
                      if (missingVariant) {
                        setSelectionError(`Escolha uma opção em ${missingVariant.name.toLowerCase()} para continuar.`);
                        setAddError(false);
                        return;
                      }

                      setIsAdding(true);
                      setAddState("loading");
                      setAddError(false);
                      try {
                        const cart = await getCart();
                        await addProductToCart(cart.id, {
                          productId: product.id,
                          quantity,
                          selectedOptions: Object.entries(selected).map(([variantId, optionId]) => ({
                            variantId,
                            optionId,
                          })),
                        });
                        setAddState("filled");
                      } catch {
                        setAddError(true);
                        setAddState("default");
                      } finally {
                        setIsAdding(false);
                      }
                    }}
                  />
                </div>
                {addError ? (
                  <p className="mt-3 rounded-input border border-danger-border bg-danger-bg px-3 py-2.5 text-sm text-danger-text" role="alert">
                    Não foi possível adicionar este item. Confira as opções e tente novamente.
                  </p>
                ) : null}
              </div>
            </div>

            {recommended.length ? (
              <section className="mt-24 border-t border-border pt-14" aria-labelledby="recommended-title">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-button bg-success-bg px-3 py-1.5 text-xs font-semibold text-pine">
                      <Package size={15} aria-hidden="true" />
                      Da mesma categoria
                    </div>
                    <h2 id="recommended-title" className="mt-4 font-heading text-3xl font-semibold tracking-tight text-gunmetal">
                      Você também pode gostar
                    </h2>
                  </div>
                  <Link href={`/catalogo?category=${product.category.slug}`} className="hidden items-center gap-2 text-sm font-medium text-jungle transition hover:text-pine sm:inline-flex">
                    Ver todos
                    <CaretRight size={16} aria-hidden="true" />
                  </Link>
                </div>
                <div className="mt-10 grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
                  {recommended.map((item) => <ProductCard key={item.id} product={item} />)}
                </div>
              </section>
            ) : null}
          </>
        )}
      </section>

      {lightboxOpen && product?.images.length ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gunmetal/90 p-4 md:p-10"
          role="dialog"
          aria-modal="true"
          aria-label={`Imagens de ${product.name}`}
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 inline-flex size-11 items-center justify-center rounded-button bg-platinum text-gunmetal transition hover:bg-white md:right-8 md:top-8"
            onClick={() => setLightboxOpen(false)}
            aria-label="Fechar imagens"
          >
            <X size={21} aria-hidden="true" />
          </button>
          <div
            className="relative flex w-full max-w-5xl items-center justify-center"
            onClick={(event) => event.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <img
              src={product.images[selectedImage].url}
              alt={product.images[selectedImage].alt ?? product.name}
              className="max-h-[80svh] w-full rounded-card object-contain md:max-h-[82svh]"
            />
            {product.images.length > 1 ? (
              <>
                <button
                  type="button"
                  className="absolute left-2 inline-flex size-11 items-center justify-center rounded-button bg-platinum text-gunmetal transition hover:bg-white md:-left-6"
                  onClick={() => moveImage(-1)}
                  disabled={selectedImage === 0}
                  aria-label="Imagem anterior"
                >
                  <CaretLeft size={22} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="absolute right-2 inline-flex size-11 items-center justify-center rounded-button bg-platinum text-gunmetal transition hover:bg-white md:-right-6"
                  onClick={() => moveImage(1)}
                  disabled={selectedImage === product.images.length - 1}
                  aria-label="Próxima imagem"
                >
                  <CaretRight size={22} aria-hidden="true" />
                </button>
                <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-button bg-gunmetal/75 px-3 py-1 text-xs font-medium text-platinum">
                  {selectedImage + 1} / {product.images.length}
                </span>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </main>
  );
}
