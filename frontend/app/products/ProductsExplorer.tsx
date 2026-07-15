"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import HeaderCartButton from "../components/HeaderCartButton";
import ProductCardCartButton from "../components/ProductCardCartButton";

type Product = {
  id: number;
  name: string;
  category_name: string;
  short_description: string;
  price: string;
  old_price: string | null;
  stock: number;
  discount_percent: number;
  image_url: string | null;
  is_featured: boolean;
};

type ProductsExplorerProps = {
  initialProducts: Product[];
  loadError: string;
  initialCategory: string;
};

type StockFilter =
  | "all"
  | "available"
  | "unavailable";

type SortOption =
  | "default"
  | "price-asc"
  | "price-desc"
  | "discount";

type IconProps = {
  className?: string;
};

function SearchIcon({
  className = "h-5 w-5",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.4-3.4" />
    </svg>
  );
}

function HeartIcon({
  className = "h-5 w-5",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z" />
    </svg>
  );
}

function ArrowIcon({
  className = "h-5 w-5",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  );
}

function formatPrice(value: string | null) {
  if (!value) {
    return "";
  }

  return new Intl.NumberFormat("fa-IR").format(
    Number(value)
  );
}

function normalizeText(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("fa-IR")
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک");
}

function convertPersianDigits(value: string) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";

  return value.replace(/[۰-۹]/g, (digit) =>
    String(persianDigits.indexOf(digit))
  );
}

function parsePriceInput(value: string) {
  const normalizedValue = convertPersianDigits(value)
    .replaceAll(",", "")
    .replaceAll("٬", "")
    .replaceAll(" ", "");

  if (!normalizedValue) {
    return null;
  }

  const result = Number(normalizedValue);

  return Number.isFinite(result) ? result : null;
}

export default function ProductsExplorer({
  initialProducts,
  loadError,
  initialCategory,
}: ProductsExplorerProps) {
  const [searchQuery, setSearchQuery] =
    useState("");

  const [selectedCategory, setSelectedCategory] =
    useState(() => {
        const categoryExists =
        initialProducts.some(
            (product) =>
            product.category_name ===
            initialCategory
        );

        return categoryExists
        ? initialCategory
        : "all";
    });

  const [stockFilter, setStockFilter] =
    useState<StockFilter>("all");

  const [minimumPrice, setMinimumPrice] =
    useState("");

  const [maximumPrice, setMaximumPrice] =
    useState("");

  const [sortOption, setSortOption] =
    useState<SortOption>("default");

  const categories = useMemo(() => {
    const uniqueCategories = new Set(
      initialProducts
        .map((product) => product.category_name)
        .filter(Boolean)
    );

    return Array.from(uniqueCategories).sort(
      (firstCategory, secondCategory) =>
        firstCategory.localeCompare(
          secondCategory,
          "fa"
        )
    );
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    const normalizedSearch =
      normalizeText(searchQuery);

    const parsedMinimumPrice =
      parsePriceInput(minimumPrice);

    const parsedMaximumPrice =
      parsePriceInput(maximumPrice);

    const result = initialProducts.filter(
      (product) => {
        const productPrice = Number(product.price);

        const searchableText = normalizeText(
          [
            product.name,
            product.category_name,
            product.short_description,
          ].join(" ")
        );

        const matchesSearch =
          !normalizedSearch ||
          searchableText.includes(normalizedSearch);

        const matchesCategory =
          selectedCategory === "all" ||
          product.category_name === selectedCategory;

        const matchesStock =
          stockFilter === "all" ||
          (stockFilter === "available" &&
            product.stock > 0) ||
          (stockFilter === "unavailable" &&
            product.stock <= 0);

        const matchesMinimumPrice =
          parsedMinimumPrice === null ||
          productPrice >= parsedMinimumPrice;

        const matchesMaximumPrice =
          parsedMaximumPrice === null ||
          productPrice <= parsedMaximumPrice;

        return (
          matchesSearch &&
          matchesCategory &&
          matchesStock &&
          matchesMinimumPrice &&
          matchesMaximumPrice
        );
      }
    );

    const sortedProducts = [...result];

    if (sortOption === "price-asc") {
      sortedProducts.sort(
        (firstProduct, secondProduct) =>
          Number(firstProduct.price) -
          Number(secondProduct.price)
      );
    }

    if (sortOption === "price-desc") {
      sortedProducts.sort(
        (firstProduct, secondProduct) =>
          Number(secondProduct.price) -
          Number(firstProduct.price)
      );
    }

    if (sortOption === "discount") {
      sortedProducts.sort(
        (firstProduct, secondProduct) =>
          secondProduct.discount_percent -
          firstProduct.discount_percent
      );
    }

    return sortedProducts;
  }, [
    initialProducts,
    searchQuery,
    selectedCategory,
    stockFilter,
    minimumPrice,
    maximumPrice,
    sortOption,
  ]);

  function clearFilters() {
    setSearchQuery("");
    setSelectedCategory("all");
    setStockFilter("all");
    setMinimumPrice("");
    setMaximumPrice("");
    setSortOption("default");
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 text-slate-950"
    >
      <div className="bg-slate-950 px-4 py-2.5 text-center text-xs text-slate-200 sm:text-sm">
        ارسال رایگان برای سفارش‌های بالای ۳ میلیون تومان
        <span className="mx-2 text-blue-400">
          •
        </span>
        ضمانت اصالت و سلامت کالا
      </div>

      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-xl font-black text-white shadow-lg shadow-blue-600/25">
              N
            </span>

            <span>
              <strong className="block text-xl font-black tracking-tight">
                نوا تک
              </strong>

              <span className="hidden text-[10px] text-slate-500 sm:block">
                تجربه متفاوت تکنولوژی
              </span>
            </span>
          </Link>

          <nav className="mr-auto hidden items-center gap-6 text-sm font-bold text-slate-600 sm:flex">
            <Link
              href="/"
              className="transition hover:text-blue-600"
            >
              صفحه اصلی
            </Link>

            <span className="text-blue-600">
              محصولات
            </span>
          </nav>

          <div className="mr-auto sm:mr-0">
            <HeaderCartButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8 lg:py-12">
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-10 text-white sm:px-10 lg:px-14">
          <div className="absolute -right-32 -top-32 h-72 w-72 rounded-full bg-blue-600/30 blur-3xl" />

          <div className="absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />

          <div className="relative">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white"
            >
              بازگشت به صفحه اصلی
              <ArrowIcon className="h-4 w-4" />
            </Link>

            <h1 className="mt-6 text-3xl font-black sm:text-4xl">
              همه محصولات
            </h1>

            <p className="mt-4 max-w-2xl leading-8 text-slate-300">
              محصولات را بر اساس نام، دسته‌بندی،
              موجودی و محدوده قیمت جست‌وجو و
              فیلتر کنید.
            </p>

            <div className="mt-6 inline-flex rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-blue-200">
              {new Intl.NumberFormat("fa-IR").format(
                initialProducts.length
              )}{" "}
              محصول در فروشگاه
            </div>
          </div>
        </section>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-28">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">
                فیلتر محصولات
              </h2>

              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-bold text-blue-600 transition hover:text-blue-800"
              >
                پاک‌کردن فیلترها
              </button>
            </div>

            <div className="mt-6">
              <label
                htmlFor="product-search"
                className="text-sm font-bold text-slate-700"
              >
                جست‌وجوی محصول
              </label>

              <div className="relative mt-2">
                <SearchIcon className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                <input
                  id="product-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) =>
                    setSearchQuery(event.target.value)
                  }
                  placeholder="نام یا دسته‌بندی..."
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pr-12 pl-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

            <div className="mt-6">
              <label
                htmlFor="category-filter"
                className="text-sm font-bold text-slate-700"
              >
                دسته‌بندی
              </label>

              <select
                id="category-filter"
                value={selectedCategory}
                onChange={(event) =>
                  setSelectedCategory(
                    event.target.value
                  )
                }
                className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
              >
                <option value="all">
                  همه دسته‌بندی‌ها
                </option>

                {categories.map((category) => (
                  <option
                    key={category}
                    value={category}
                  >
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6">
              <label
                htmlFor="stock-filter"
                className="text-sm font-bold text-slate-700"
              >
                وضعیت موجودی
              </label>

              <select
                id="stock-filter"
                value={stockFilter}
                onChange={(event) =>
                  setStockFilter(
                    event.target.value as StockFilter
                  )
                }
                className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
              >
                <option value="all">
                  همه محصولات
                </option>

                <option value="available">
                  فقط کالاهای موجود
                </option>

                <option value="unavailable">
                  فقط کالاهای ناموجود
                </option>
              </select>
            </div>

            <div className="mt-6">
              <span className="text-sm font-bold text-slate-700">
                محدوده قیمت
              </span>

              <div className="mt-2 grid gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  value={minimumPrice}
                  onChange={(event) =>
                    setMinimumPrice(
                      event.target.value
                    )
                  }
                  placeholder="حداقل قیمت"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
                />

                <input
                  type="text"
                  inputMode="numeric"
                  value={maximumPrice}
                  onChange={(event) =>
                    setMaximumPrice(
                      event.target.value
                    )
                  }
                  placeholder="حداکثر قیمت"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
                />
              </div>

              <p className="mt-2 text-xs leading-6 text-slate-400">
                قیمت‌ها را به تومان وارد کنید.
              </p>
            </div>
          </aside>

          <section>
            <div className="mb-5 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                نمایش{" "}
                <strong className="text-slate-950">
                  {new Intl.NumberFormat(
                    "fa-IR"
                  ).format(
                    filteredProducts.length
                  )}
                </strong>{" "}
                محصول
              </p>

              <div className="flex items-center gap-3">
                <label
                  htmlFor="sort-products"
                  className="shrink-0 text-sm text-slate-500"
                >
                  مرتب‌سازی:
                </label>

                <select
                  id="sort-products"
                  value={sortOption}
                  onChange={(event) =>
                    setSortOption(
                      event.target
                        .value as SortOption
                    )
                  }
                  className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold outline-none focus:border-blue-500"
                >
                  <option value="default">
                    ترتیب پیش‌فرض
                  </option>

                  <option value="price-asc">
                    ارزان‌ترین
                  </option>

                  <option value="price-desc">
                    گران‌ترین
                  </option>

                  <option value="discount">
                    بیشترین تخفیف
                  </option>
                </select>
              </div>
            </div>

            {loadError && (
              <div className="mb-5 rounded-3xl border border-red-200 bg-red-50 p-5 text-sm font-bold leading-7 text-red-700">
                {loadError}
              </div>
            )}

            {filteredProducts.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map(
                  (product) => (
                    <article
                      key={product.id}
                      className="group rounded-[1.75rem] border border-slate-200/70 bg-white p-3 shadow-sm transition duration-300 hover:-translate-y-2 hover:border-blue-200 hover:shadow-xl"
                    >
                      <Link
                        href={`/products/${product.id}`}
                        className="block"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
                          {product.image_url ? (
                            <div
                              className="h-full w-full bg-cover bg-center transition duration-700 group-hover:scale-110"
                              style={{
                                backgroundImage: `url('${product.image_url}')`,
                              }}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
                              <span className="text-sm font-bold text-slate-400">
                                تصویر محصول
                              </span>
                            </div>
                          )}

                          {product.discount_percent >
                            0 && (
                            <span className="absolute right-3 top-3 rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
                              {new Intl.NumberFormat(
                                "fa-IR"
                              ).format(
                                product.discount_percent
                              )}
                              ٪
                            </span>
                          )}

                          <button
                            type="button"
                            aria-label={`افزودن ${product.name} به علاقه‌مندی`}
                            onClick={(event) => {
                              event.preventDefault();
                            }}
                            className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-lg backdrop-blur transition hover:bg-red-50 hover:text-red-500"
                          >
                            <HeartIcon />
                          </button>
                        </div>
                      </Link>

                      <div className="p-3 pt-5">
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="text-slate-400">
                            {product.category_name}
                          </span>

                          <span
                            className={`font-bold ${
                              product.stock > 0
                                ? "text-emerald-600"
                                : "text-red-500"
                            }`}
                          >
                            {product.stock > 0
                              ? `${new Intl.NumberFormat(
                                  "fa-IR"
                                ).format(
                                  product.stock
                                )} عدد موجود`
                              : "ناموجود"}
                          </span>
                        </div>

                        <Link
                          href={`/products/${product.id}`}
                          className="block"
                        >
                          <h2 className="mt-3 min-h-14 text-base font-bold leading-7 text-slate-900 transition hover:text-blue-600">
                            {product.name}
                          </h2>
                        </Link>

                        {product.short_description && (
                          <p className="mt-2 line-clamp-2 min-h-12 text-sm leading-6 text-slate-500">
                            {
                              product.short_description
                            }
                          </p>
                        )}

                        <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
                          <div>
                            {product.old_price && (
                              <del className="block text-xs text-slate-400">
                                {formatPrice(
                                  product.old_price
                                )}{" "}
                                تومان
                              </del>
                            )}

                            <div className="mt-1">
                              <strong className="text-lg font-black">
                                {formatPrice(
                                  product.price
                                )}
                              </strong>

                              <span className="mr-1 text-xs text-slate-500">
                                تومان
                              </span>
                            </div>
                          </div>

                          <ProductCardCartButton
                            product={{
                              id: product.id,
                              name: product.name,
                              price: product.price,
                              image_url:
                                product.image_url,
                              stock: product.stock,
                            }}
                          />
                        </div>
                      </div>
                    </article>
                  )
                )}
              </div>
            ) : (
              <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <SearchIcon className="h-7 w-7" />
                </div>

                <h2 className="mt-5 text-xl font-black">
                  محصولی پیدا نشد
                </h2>

                <p className="mt-2 text-sm leading-7 text-slate-500">
                  عبارت جست‌وجو یا فیلترهای انتخاب‌شده
                  را تغییر دهید.
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-6 rounded-2xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                >
                  پاک‌کردن همه فیلترها
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}