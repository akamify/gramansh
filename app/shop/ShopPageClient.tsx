"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useCart } from "@/app/context/CartContext";
import ResilientProductImage from "@/app/components/ResilientProductImage";
import { createProductHref, type Product } from "@/app/data/products";
import { fetchBackendProducts } from "@/app/lib/backendProducts";
import {
  collectWeightOptions,
  productMatchesWeightFilters,
  resolveListingVariant,
} from "@/app/lib/shopListing";
import { peekCached, putCached } from "@/app/lib/clientCache";

const PAGE_SIZE = 12;
const CACHE_KEY = "shop:catalog";
const money = (value: number) =>
  `\u20B9${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const sorts = [
  ["featured", "Featured"],
  ["price-asc", "Price: Low to high"],
  ["price-desc", "Price: High to low"],
  ["name-asc", "Name: A to Z"],
  ["name-desc", "Name: Z to A"],
];

export default function ShopPageClient() {
  const { addItem, isVariantInCart, isSyncing, syncError } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [weights, setWeights] = useState<string[]>([]);
  const [priceLimit, setPriceLimit] = useState<number | null>(null);
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const originalOverflow = useRef("");
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await fetchBackendProducts(undefined, {
        throwOnError: true,
      });
      if (!mounted.current) return;
      setProducts(data);
      putCached(CACHE_KEY, 60_000, data);
    } catch {
      if (mounted.current)
        setError("We couldn't refresh the products. Please try again.");
    } finally {
      if (mounted.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const dialog = dialogRef.current;
    const cache = peekCached<Product[]>(CACHE_KEY);
    if (Array.isArray(cache.data)) {
      setProducts(cache.data);
      setIsLoading(false);
    }
    void load();
    return () => {
      mounted.current = false;
      if (dialog?.open)
        document.body.style.overflow = originalOverflow.current;
    };
  }, [load]);

  const availableCategories = useMemo(
    () => [
      ...new Set(
        products.map((p) => p.category).filter((c): c is string => Boolean(c)),
      ),
    ],
    [products],
  );
  const availableWeights = useMemo(
    () => collectWeightOptions(products),
    [products],
  );
  const maxPrice = useMemo(
    () =>
      Math.max(
        1,
        ...products.flatMap((p) =>
          p.variants?.length ? p.variants.map((v) => v.price) : [p.price],
        ),
      ),
    [products],
  );
  const activeCount =
    categories.length + weights.length + (priceLimit !== null ? 1 : 0);
  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    const result = products.filter(
      (p) =>
        (!categories.length || categories.includes(p.category || "")) &&
        productMatchesWeightFilters(p, weights) &&
        (priceLimit === null ||
          resolveListingVariant(p, weights).price <= priceLimit) &&
        (!text ||
          `${p.name} ${p.category || ""} ${p.description || ""}`
            .toLowerCase()
            .includes(text)),
    );
    if (sort === "price-asc")
      result.sort(
        (a, b) =>
          resolveListingVariant(a, weights).price -
          resolveListingVariant(b, weights).price,
      );
    if (sort === "price-desc")
      result.sort(
        (a, b) =>
          resolveListingVariant(b, weights).price -
          resolveListingVariant(a, weights).price,
      );
    if (sort === "name-asc")
      result.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "name-desc")
      result.sort((a, b) => b.name.localeCompare(a.name));
    return result;
  }, [products, query, categories, weights, priceLimit, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const toggle = (
    value: string,
    selected: string[],
    update: (value: string[]) => void,
  ) => {
    update(
      selected.includes(value)
        ? selected.filter((v) => v !== value)
        : [...selected, value],
    );
    setPage(1);
  };
  const clear = () => {
    setCategories([]);
    setWeights([]);
    setPriceLimit(null);
    setQuery("");
    setPage(1);
  };
  const closeFilters = () => dialogRef.current?.close();
  const openFilters = () => {
    originalOverflow.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.showModal();
  };
  const changePage = (next: number) => {
    setPage(next);
    resultsRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
  };

  const filterControls = (prefix: string) => (
    <div className="space-y-7">
      <fieldset>
        <legend className="mb-3 text-sm font-bold text-primary">
          Category
        </legend>
        <div className="space-y-1">
          {availableCategories.map((category) => (
            <label
              key={category}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-surface-container-low"
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={categories.includes(category)}
                onChange={() => toggle(category, categories, setCategories)}
              />
              <span className="text-sm">{category}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-sm font-bold text-primary">
          Pack size
        </legend>
        <div className="flex flex-wrap gap-2">
          {availableWeights.map((weight) => (
            <button
              type="button"
              key={weight}
              aria-pressed={weights.includes(weight)}
              onClick={() => toggle(weight, weights, setWeights)}
              className={`min-h-10 rounded-lg border px-3 text-xs font-semibold transition-colors ${weights.includes(weight) ? "border-primary bg-primary text-white" : "border-outline-variant/60 bg-white hover:border-primary"}`}
            >
              {weight}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label
          htmlFor={`${prefix}-price`}
          className="mb-4 flex justify-between gap-2 text-sm font-bold text-primary"
        >
          Maximum price{" "}
          <span>{money(Math.min(priceLimit ?? maxPrice, maxPrice))}</span>
        </label>
        <input
          id={`${prefix}-price`}
          type="range"
          min="0"
          max={maxPrice}
          step="1"
          value={Math.min(priceLimit ?? maxPrice, maxPrice)}
          onChange={(e) => {
            setPriceLimit(Number(e.target.value));
            setPage(1);
          }}
          className="min-h-8 w-full accent-primary"
        />
      </div>
      <button
        type="button"
        onClick={clear}
        className="min-h-11 text-sm font-semibold text-secondary underline underline-offset-4"
      >
        Clear all filters
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-7 sm:px-6 lg:px-8 lg:pt-10">
      <header className="mb-7 border-b border-outline-variant/40 pb-7">
        <p className="mb-3 text-xs font-semibold text-secondary">Home / Shop</p>
        <h1 className="font-headline text-4xl tracking-tight text-primary sm:text-5xl">
          Goodness for your everyday.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-on-surface-variant">
          Explore cold pressed oils, natural masalas and kitchen essentials.
          Find your favourites, choose your pack and make it yours.
        </p>
      </header>
      <div className="flex items-start gap-8 xl:gap-10">
        <aside className="sticky top-44 hidden w-52 shrink-0 rounded-2xl border border-outline-variant/40 bg-white p-5 lg:block">
          <h2 className="mb-5 text-lg font-bold text-primary">Filters</h2>
          {filterControls("desktop")}
        </aside>
        <div ref={resultsRef} className="min-w-0 flex-1 scroll-mt-44">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="relative min-w-0 flex-1 basis-48">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-3.5 h-4 w-4 text-on-surface-variant"
              />
              <input
                type="search"
                aria-label="Search products"
                placeholder="Search products..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                className="h-11 w-full rounded-xl border border-outline-variant/60 bg-white pl-10 pr-3 text-sm"
              />
            </label>
            <button
              ref={filterTrigger}
              type="button"
              onClick={openFilters}
              aria-haspopup="dialog"
              className="flex h-11 items-center gap-2 rounded-xl border border-outline-variant/60 bg-white px-3 text-sm font-semibold lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeCount > 0 && (
                <span className="rounded-full bg-primary px-1.5 text-xs text-white">
                  {activeCount}
                </span>
              )}
            </button>
            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only">Sort products</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="h-11 max-w-full rounded-xl border border-outline-variant/60 bg-white px-3 text-sm"
              >
                {sorts.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div
            className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant"
            aria-live="polite"
          >
            <p>
              {isLoading
                ? "Finding your essentials..."
                : `${filtered.length} product${filtered.length === 1 ? "" : "s"}`}
            </p>
            {(activeCount > 0 || query) && (
              <button
                type="button"
                onClick={clear}
                className="min-h-9 font-semibold text-secondary underline underline-offset-4"
              >
                Clear filters
              </button>
            )}
          </div>
          {activeCount > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => toggle(c, categories, setCategories)}
                  className="flex min-h-9 items-center gap-2 rounded-full border border-outline-variant/40 bg-white px-3 text-xs"
                  aria-label={`Remove ${c} filter`}
                >
                  {c}
                  <X className="h-3 w-3" />
                </button>
              ))}
              {weights.map((w) => (
                <button
                  key={w}
                  onClick={() => toggle(w, weights, setWeights)}
                  className="flex min-h-9 items-center gap-2 rounded-full border border-outline-variant/40 bg-white px-3 text-xs"
                  aria-label={`Remove ${w} filter`}
                >
                  {w}
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm"
            >
              <span>{error}</span>
              <button
                onClick={() => {
                  setIsLoading(!products.length);
                  void load();
                }}
                className="min-h-10 font-bold underline"
              >
                Try again
              </button>
            </div>
          )}
          {syncError && (
            <p
              role="alert"
              className="mb-4 rounded-xl bg-error-container p-3 text-sm text-on-error-container"
            >
              {syncError}
            </p>
          )}
          {isLoading ? (
            <div
              role="status"
              aria-label="Loading products"
              className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3"
            >
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  aria-hidden="true"
                  className="rounded-2xl border border-outline-variant/30 bg-white p-3"
                >
                  <div className="aspect-square rounded-xl bg-surface-container-low" />
                  <div className="mt-4 h-4 w-3/4 rounded bg-surface-container-low" />
                  <div className="mt-3 h-4 w-1/2 rounded bg-surface-container-low" />
                  <div className="mt-5 h-10 rounded-lg bg-surface-container-low" />
                </div>
              ))}
            </div>
          ) : !filtered.length && !error ? (
            <div className="rounded-2xl border border-outline-variant/40 bg-white px-5 py-16 text-center">
              <Search className="mx-auto mb-4 h-8 w-8 text-secondary" />
              <h2 className="text-xl font-bold text-primary">
                No products found
              </h2>
              <p className="mt-2 text-sm text-on-surface-variant">
                Try another search or clear your filters.
              </p>
              <button
                onClick={clear}
                className="mt-5 min-h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white"
              >
                Show all products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
              {visible.map((product, index) => {
                const variant = resolveListingVariant(product, weights);
                const inStock = variant.stock > 0;
                const inCart = isVariantInCart(product.id, variant.label, "");
                const href = createProductHref(product, variant.label);
                const discount =
                  variant.originalPrice && variant.originalPrice > variant.price
                    ? Math.round(
                        (1 - variant.price / variant.originalPrice) * 100,
                      )
                    : 0;
                return (
                  <article
                    key={product.id}
                    data-product-card
                    className="group flex min-w-0 flex-col rounded-2xl border border-outline-variant/40 bg-white p-2.5 transition-shadow hover:shadow-md sm:p-3"
                  >
                    <Link
                      href={href}
                      className="relative block aspect-square overflow-hidden rounded-xl bg-[#f6f3eb]"
                    >
                      <ResilientProductImage
                        sources={[
                          variant.image,
                          product.image,
                          ...(product.images || []),
                        ]}
                        alt={product.name}
                        eager={index < 2}
                        className="h-full w-full object-contain p-3 sm:p-5"
                      />
                      {discount > 0 && (
                        <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-1 text-[10px] font-bold text-white">
                          {discount}% off
                        </span>
                      )}
                      {!inStock && (
                        <span className="absolute inset-x-0 bottom-0 bg-white/95 py-2 text-center text-xs font-semibold text-on-surface-variant">
                          Out of stock
                        </span>
                      )}
                    </Link>
                    <div className="flex flex-1 flex-col px-1 pb-1 pt-3">
                      <p className="mb-1 text-[10px] font-semibold text-secondary sm:text-xs">
                        {product.category || "Kitchen essentials"}
                      </p>
                      <Link href={href} className="mb-2">
                        <h2 className="line-clamp-2 min-h-10 text-sm font-bold leading-5 text-primary sm:min-h-12 sm:text-base sm:leading-6">
                          {product.name}
                        </h2>
                      </Link>
                      <p className="mb-3 text-xs text-on-surface-variant">
                        {variant.label || "Standard pack"}
                      </p>
                      <div className="mb-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="text-lg font-extrabold text-primary sm:text-xl">
                          {money(variant.price)}
                        </span>
                        {discount > 0 && (
                          <span className="text-xs text-on-surface-variant line-through">
                            {money(variant.originalPrice!)}
                          </span>
                        )}
                      </div>
                      {inCart ? (
                        <Link
                          href="/cart"
                          className="mt-auto flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-2 text-xs font-semibold text-white sm:text-sm"
                        >
                          <Check className="h-4 w-4" />
                          View cart
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={!inStock || isSyncing}
                          aria-label={`Add ${product.name}${variant.label ? `, ${variant.label}` : ""} to cart`}
                          onClick={() =>
                            addItem({
                              id: product.id,
                              name: product.name,
                              price: variant.price,
                              color: "",
                              size: variant.label,
                              image: variant.image,
                              collection: product.collection || "Shop",
                            })
                          }
                          className="mt-auto flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-primary/25 bg-[#eff4ec] px-2 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                        >
                          <ShoppingBag className="h-4 w-4 shrink-0" />
                          {inStock ? "Add to cart" : "Unavailable"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {pages > 1 && (
            <nav
              aria-label="Product pages"
              className="mt-8 flex items-center justify-center gap-4"
            >
              <button
                aria-label="Previous page"
                onClick={() => changePage(currentPage - 1)}
                disabled={currentPage === 1}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-outline-variant bg-white disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="text-sm">
                Page {currentPage} of {pages}
              </span>
              <button
                aria-label="Next page"
                onClick={() => changePage(currentPage + 1)}
                disabled={currentPage === pages}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-outline-variant bg-white disabled:opacity-40"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </div>
      </div>
      <dialog
        ref={dialogRef}
        aria-labelledby="filter-title"
        onClose={() => {
          document.body.style.overflow = originalOverflow.current;
          filterTrigger.current?.focus();
        }}
        onCancel={closeFilters}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeFilters();
        }}
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none rounded-t-3xl border-0 bg-surface p-0 text-on-surface backdrop:bg-black/35 lg:inset-0 lg:m-auto lg:max-w-md lg:rounded-3xl"
      >
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex shrink-0 items-center justify-between border-b border-outline-variant/40 px-5 py-4">
            <h2 id="filter-title" className="text-xl font-bold text-primary">
              Find your essentials
            </h2>
            <button
              autoFocus
              aria-label="Close filters"
              onClick={closeFilters}
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-container"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="overflow-y-auto overscroll-contain p-5">
            {filterControls("mobile")}
          </div>
          <div className="shrink-0 border-t border-outline-variant/40 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              onClick={closeFilters}
              className="min-h-12 w-full rounded-xl bg-primary text-sm font-semibold text-white"
            >
              Show {filtered.length} products
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
