import Link from "next/link";

import HeaderCartButton from "./components/HeaderCartButton";
import ProductCardCartButton from "./components/ProductCardCartButton";
import { apiUrl } from "../lib/api";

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

type Category = {
  id: number;
  name: string;
  description: string;
  image_url: string | null;
  sort_order: number;
  product_count: number;
};

type IconProps = {
  className?: string;
};

function formatPrice(value: string | null) {
  if (!value) {
    return "";
  }

  return new Intl.NumberFormat("fa-IR").format(
    Number(value)
  );
}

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

function UserIcon({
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
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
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

export default async function Home() {
  let products: Product[] = [];
  let categories: Category[] = [];

  try {
    const response = await fetch(
      apiUrl("/products/"),
      {
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        `خطای دریافت محصولات: ${response.status}`
      );
    }

    products = await response.json();
  } catch (error) {
    console.error(
      "دریافت محصولات انجام نشد:",
      error
    );
  }

  try {
    const response = await fetch(
      apiUrl("/categories/"),
      {
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        `خطای دریافت دسته‌بندی‌ها: ${response.status}`
      );
    }

    categories = await response.json();
  } catch (error) {
    console.error(
      "دریافت دسته‌بندی‌ها انجام نشد:",
      error
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-slate-50">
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
              <strong className="block text-xl font-black tracking-tight text-slate-950">
                نوا تک
              </strong>

              <span className="hidden text-[10px] text-slate-500 sm:block">
                تجربه متفاوت تکنولوژی
              </span>
            </span>
          </Link>

          <div className="relative hidden flex-1 lg:block">
            <SearchIcon className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

            <input
              type="search"
              placeholder="جست‌وجوی محصول، برند یا دسته‌بندی..."
              className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-100 pr-12 pl-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <nav className="mr-auto hidden items-center gap-7 text-sm font-medium text-slate-600 xl:flex">
            <a
              href="#categories"
              className="transition hover:text-blue-600"
            >
              دسته‌بندی‌ها
            </a>

            <Link
              href="/products"
              className="transition hover:text-blue-600"
            >
              محصولات
            </Link>

            <a
              href="#special"
              className="transition hover:text-blue-600"
            >
              تخفیف‌ها
            </a>
          </nav>

          <div className="mr-auto flex items-center gap-2 xl:mr-0">
            <Link
              href="/order-tracking"
              className="hidden h-11 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 px-4 text-sm font-bold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 sm:inline-flex"
            >
              پیگیری سفارش
            </Link>

            <button
              type="button"
              aria-label="حساب کاربری"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
            >
              <UserIcon />
            </button>

            <HeaderCartButton />
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-4 lg:hidden">
          <div className="relative">
            <SearchIcon className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

            <input
              type="search"
              placeholder="جست‌وجو در محصولات..."
              className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-100 pr-12 pl-4 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-10">
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 text-white lg:rounded-[2.75rem]">
          <div className="hero-grid absolute inset-0 opacity-50" />

          <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-blue-600/30 blur-3xl" />

          <div className="absolute -bottom-48 left-10 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />

          <div className="relative grid min-h-[590px] items-center gap-10 px-6 py-12 sm:px-10 lg:grid-cols-2 lg:px-16 lg:py-16">
            <div className="z-10 max-w-xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-sm text-blue-200">
                <span className="h-2 w-2 animate-pulse rounded-full bg-blue-400" />
                جدیدترین محصولات دیجیتال ۲۰۲۶
              </div>

              <h1 className="text-4xl font-black leading-[1.35] tracking-tight sm:text-5xl lg:text-6xl">
                تکنولوژی را
                <span className="block bg-gradient-to-l from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                  متفاوت تجربه کن
                </span>
              </h1>

              <p className="mt-6 max-w-lg text-base leading-8 text-slate-300 sm:text-lg">
                مجموعه‌ای منتخب از جدیدترین لوازم دیجیتال با
                ضمانت اصالت، ارسال سریع و پشتیبانی تخصصی.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/products"
                  className="inline-flex h-13 items-center justify-center gap-3 rounded-2xl bg-blue-600 px-7 font-bold text-white shadow-xl shadow-blue-600/25 transition hover:-translate-y-1 hover:bg-blue-500"
                >
                  مشاهده محصولات
                  <ArrowIcon />
                </Link>

                <a
                  href="#categories"
                  className="inline-flex h-13 items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-7 font-bold text-white transition hover:bg-white/10"
                >
                  مشاهده دسته‌بندی‌ها
                </a>
              </div>

              <div className="mt-10 flex flex-wrap gap-6 border-t border-white/10 pt-7 text-sm">
                <div>
                  <strong className="block text-2xl font-black">
                    +۲۵۰۰
                  </strong>
                  <span className="text-slate-400">
                    مشتری راضی
                  </span>
                </div>

                <div>
                  <strong className="block text-2xl font-black">
                    +۴۰۰
                  </strong>
                  <span className="text-slate-400">
                    محصول منتخب
                  </span>
                </div>

                <div>
                  <strong className="block text-2xl font-black">
                    ۴.۹
                  </strong>
                  <span className="text-slate-400">
                    امتیاز کاربران
                  </span>
                </div>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-xl lg:mr-auto">
              <div className="float-soft relative aspect-square overflow-hidden rounded-[2.5rem] border border-white/10 bg-white/5 p-4">
                <div
                  className="h-full w-full rounded-[2rem] bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "linear-gradient(to top, rgba(2,6,23,.45), transparent), url('https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=90')",
                  }}
                />

                <div className="glass-card absolute bottom-8 right-8 rounded-2xl p-4">
                  <span className="text-xs text-slate-300">
                    پیشنهاد ویژه امروز
                  </span>

                  <strong className="mt-1 block text-lg">
                    هدفون حرفه‌ای بی‌سیم
                  </strong>

                  <span className="mt-2 block text-blue-300">
                    از ۶٬۹۹۰٬۰۰۰ تومان
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="categories"
          className="scroll-mt-32 py-16 lg:py-24"
        >
          <div className="mb-8 flex items-end justify-between gap-5">
            <div>
              <span className="text-sm font-bold text-blue-600">
                انتخاب سریع‌تر
              </span>

              <h2 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
                دسته‌بندی‌های محبوب
              </h2>
            </div>

            <Link
              href="/products"
              className="hidden items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-blue-600 sm:flex"
            >
              مشاهده همه
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          <div className="no-scrollbar flex snap-x gap-4 overflow-x-auto pb-4 lg:grid lg:grid-cols-4 lg:overflow-visible">
            {categories.length > 0 ? (
              categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/products?category=${encodeURIComponent(
                    category.name
                  )}`}
                  className="group soft-shadow relative min-w-[260px] snap-start overflow-hidden rounded-3xl bg-slate-900 lg:min-w-0"
                >
                  {category.image_url ? (
                    <div
                      className="h-72 bg-cover bg-center transition duration-700 group-hover:scale-110"
                      style={{
                        backgroundImage: `linear-gradient(to top, rgba(2,6,23,.92), rgba(2,6,23,.08)), url('${category.image_url}')`,
                      }}
                    />
                  ) : (
                    <div className="h-72 bg-gradient-to-br from-blue-700 via-slate-800 to-slate-950 transition duration-700 group-hover:scale-110" />
                  )}

                  <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                    <span className="text-xs text-slate-300">
                      {new Intl.NumberFormat(
                        "fa-IR"
                      ).format(category.product_count)}{" "}
                      محصول
                    </span>

                    <h3 className="mt-1 text-xl font-black">
                      {category.name}
                    </h3>

                    <span className="mt-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition group-hover:bg-blue-600">
                      <ArrowIcon className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="col-span-full w-full rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                هنوز دسته‌بندی فعالی ثبت نشده است.
              </div>
            )}
          </div>
        </section>

        <section
          id="products"
          className="scroll-mt-32 pb-16 lg:pb-24"
        >
          <div className="mb-8 flex items-end justify-between gap-5">
            <div>
              <span className="text-sm font-bold text-blue-600">
                انتخاب کاربران
              </span>

              <h2 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
                محصولات پرفروش
              </h2>
            </div>

            <Link
              href="/products"
              className="hidden rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:text-blue-600 sm:block"
            >
              همه محصولات
            </Link>
          </div>

          {products.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="product-shadow group rounded-[1.75rem] border border-slate-200/70 bg-white p-3 transition duration-300 hover:-translate-y-2 hover:border-blue-200"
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

                    {product.discount_percent > 0 && (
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
                      className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-lg backdrop-blur transition hover:bg-red-50 hover:text-red-500"
                    >
                      <HeartIcon />
                    </button>
                  </div>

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
                      <h3 className="mt-3 min-h-14 text-base font-bold leading-7 text-slate-900 transition hover:text-blue-600">
                        {product.name}
                      </h3>
                    </Link>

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
                          <strong className="text-lg font-black text-slate-950">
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
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              هنوز محصول فعالی ثبت نشده است.
            </div>
          )}
        </section>

        <section
          id="special"
          className="relative mb-16 overflow-hidden rounded-[2rem] bg-gradient-to-l from-blue-700 via-blue-600 to-violet-600 px-6 py-12 text-white sm:px-10 lg:mb-24 lg:px-16"
        >
          <div className="absolute -left-24 -top-24 h-64 w-64 rounded-full border-[40px] border-white/5" />

          <div className="absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="rounded-full bg-white/15 px-4 py-2 text-sm">
                فروش ویژه محدود
              </span>

              <h2 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">
                تا ۳۰٪ تخفیف روی لوازم جانبی منتخب
              </h2>

              <p className="mt-4 leading-8 text-blue-100">
                مجموعه‌ای از پرفروش‌ترین محصولات با قیمت ویژه و
                ضمانت اصالت.
              </p>
            </div>

            <Link
              href="/products"
              className="inline-flex h-13 shrink-0 items-center gap-3 rounded-2xl bg-white px-7 font-black text-blue-700 shadow-xl transition hover:-translate-y-1"
            >
              مشاهده پیشنهادها
              <ArrowIcon />
            </Link>
          </div>
        </section>

        <section className="grid gap-4 pb-16 sm:grid-cols-2 lg:grid-cols-4 lg:pb-24">
          {[
            [
              "ارسال سریع",
              "تحویل سریع به سراسر کشور",
              "01",
            ],
            [
              "ضمانت اصالت",
              "تضمین سلامت و اصالت کالا",
              "02",
            ],
            [
              "پرداخت امن",
              "اتصال به درگاه معتبر بانکی",
              "03",
            ],
            [
              "پشتیبانی تخصصی",
              "پاسخ‌گویی پیش و پس از خرید",
              "04",
            ],
          ].map(
            ([title, description, number]) => (
              <div
                key={title}
                className="rounded-3xl border border-slate-200 bg-white p-6 transition hover:border-blue-200 hover:shadow-lg"
              >
                <span className="text-sm font-black text-blue-600">
                  {number}
                </span>

                <h3 className="mt-5 text-lg font-black text-slate-950">
                  {title}
                </h3>

                <p className="mt-2 text-sm leading-7 text-slate-500">
                  {description}
                </p>
              </div>
            )
          )}
        </section>
      </div>

      <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-xl font-black text-white">
                N
              </span>

              <strong className="text-xl font-black text-white">
                نوا تک
              </strong>
            </div>

            <p className="mt-5 max-w-xs text-sm leading-7 text-slate-400">
              فروشگاه تخصصی لوازم دیجیتال با تمرکز بر کیفیت،
              اصالت و تجربه خرید حرفه‌ای.
            </p>
          </div>

          <div>
            <h3 className="font-black text-white">
              دسترسی سریع
            </h3>

            <div className="mt-5 grid gap-3 text-sm text-slate-400">
              <Link
                href="/"
                className="hover:text-white"
              >
                صفحه اصلی
              </Link>

              <Link
                href="/products"
                className="hover:text-white"
              >
                محصولات
              </Link>

              <a
                href="#"
                className="hover:text-white"
              >
                درباره ما
              </a>

              <a
                href="#"
                className="hover:text-white"
              >
                تماس با ما
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-black text-white">
              خدمات مشتریان
            </h3>

            <div className="mt-5 grid gap-3 text-sm text-slate-400">
              <Link
                href="/order-tracking"
                className="hover:text-white"
              >
                پیگیری سفارش
              </Link>

              <a
                href="#"
                className="hover:text-white"
              >
                شرایط بازگشت
              </a>

              <a
                href="#"
                className="hover:text-white"
              >
                پرسش‌های متداول
              </a>

              <a
                href="#"
                className="hover:text-white"
              >
                حریم خصوصی
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-black text-white">
              عضویت در خبرنامه
            </h3>

            <p className="mt-5 text-sm leading-7 text-slate-400">
              از تخفیف‌ها و محصولات جدید زودتر باخبر شوید.
            </p>

            <div className="mt-4 flex rounded-2xl border border-slate-700 bg-slate-900 p-1">
              <input
                type="email"
                placeholder="ایمیل شما"
                className="min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none"
              />

              <button
                type="button"
                className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white"
              >
                عضویت
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 px-4 py-5 text-center text-xs text-slate-500">
          تمامی حقوق فروشگاه نوا تک محفوظ است.
        </div>
      </footer>
    </main>
  );
}