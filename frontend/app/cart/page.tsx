"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { apiUrl } from "../../lib/api";

type CartItem = {
  id: number;
  name: string;
  price: string;
  image_url: string | null;
  stock: number;
  quantity: number;
};

type StoreSettings = {
  free_shipping_threshold: number;
};

const CART_STORAGE_KEY =
  "nova-tech-cart";

const CHECKOUT_TOKEN_STORAGE_KEY =
  "nova-tech-checkout-token";

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object"
    && value !== null
    && !Array.isArray(value)
  );
}

function isCartItem(
  value: unknown
): value is CartItem {
  if (!isRecord(value)) {
    return false;
  }

  const imageUrlIsValid =
    typeof value.image_url === "string"
    || value.image_url === null;

  return (
    typeof value.id === "number"
    && typeof value.name === "string"
    && typeof value.price === "string"
    && imageUrlIsValid
    && typeof value.stock === "number"
    && typeof value.quantity === "number"
    && value.quantity > 0
  );
}

function readCart(): CartItem[] {
  const savedCart =
    window.localStorage.getItem(
      CART_STORAGE_KEY
    );

  if (!savedCart) {
    return [];
  }

  try {
    const parsedCart: unknown =
      JSON.parse(savedCart);

    if (!Array.isArray(parsedCart)) {
      return [];
    }

    return parsedCart.filter(
      isCartItem
    );
  } catch {
    window.localStorage.removeItem(
      CART_STORAGE_KEY
    );

    return [];
  }
}

function parseStoreSettings(
  value: unknown
): StoreSettings {
  if (!isRecord(value)) {
    throw new Error(
      "تنظیمات فروشگاه معتبر نیست."
    );
  }

  const freeShippingThreshold =
    Number(
      value.free_shipping_threshold
    );

  if (
    !Number.isFinite(
      freeShippingThreshold
    )
    || freeShippingThreshold < 0
  ) {
    throw new Error(
      "حد ارسال رایگان معتبر نیست."
    );
  }

  return {
    free_shipping_threshold:
      freeShippingThreshold,
  };
}

function formatPrice(
  value: number
): string {
  return new Intl.NumberFormat(
    "fa-IR"
  ).format(value);
}

export default function CartPage() {
  const [
    cart,
    setCart,
  ] = useState<CartItem[]>([]);

  const [
    storeSettings,
    setStoreSettings,
  ] = useState<StoreSettings | null>(
    null
  );

  const [
    isLoaded,
    setIsLoaded,
  ] = useState(false);

  const [
    settingsError,
    setSettingsError,
  ] = useState("");

  useEffect(() => {
    let isActive = true;

    async function initializeCart() {
      const loadedCart =
        readCart();

      if (isActive) {
        setCart(loadedCart);
      }

      try {
        const response =
          await fetch(
            apiUrl("/store-settings/"),
            {
              cache: "no-store",
            }
          );

        const responseData: unknown =
          await response
            .json()
            .catch(() => null);

        if (!response.ok) {
          throw new Error(
            "تنظیمات ارسال دریافت نشد."
          );
        }

        const parsedSettings =
          parseStoreSettings(
            responseData
          );

        if (isActive) {
          setStoreSettings(
            parsedSettings
          );
        }
      } catch (loadError) {
        if (isActive) {
          setSettingsError(
            loadError instanceof Error
              ? loadError.message
              : (
                  "تنظیمات ارسال دریافت نشد."
                )
          );
        }
      } finally {
        if (isActive) {
          setIsLoaded(true);
        }
      }
    }

    void initializeCart();

    return () => {
      isActive = false;
    };
  }, []);

  function saveCart(
    nextCart: CartItem[]
  ) {
    setCart(nextCart);

    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(nextCart)
    );

    if (nextCart.length === 0) {
      window.localStorage.removeItem(
        CHECKOUT_TOKEN_STORAGE_KEY
      );
    }

    window.dispatchEvent(
      new Event("cart-updated")
    );
  }

  function increaseQuantity(
    productId: number
  ) {
    const nextCart =
      cart.map((item) => {
        if (
          item.id !== productId
        ) {
          return item;
        }

        return {
          ...item,

          quantity: Math.min(
            item.quantity + 1,
            item.stock
          ),
        };
      });

    saveCart(nextCart);
  }

  function decreaseQuantity(
    productId: number
  ) {
    const selectedItem =
      cart.find(
        (item) =>
          item.id === productId
      );

    if (!selectedItem) {
      return;
    }

    if (
      selectedItem.quantity <= 1
    ) {
      removeProduct(productId);
      return;
    }

    const nextCart =
      cart.map((item) =>
        item.id === productId
          ? {
              ...item,

              quantity:
                item.quantity - 1,
            }
          : item
      );

    saveCart(nextCart);
  }

  function removeProduct(
    productId: number
  ) {
    const nextCart =
      cart.filter(
        (item) =>
          item.id !== productId
      );

    saveCart(nextCart);
  }

  function clearCart() {
    saveCart([]);
  }

  const totalQuantity =
    useMemo(
      () =>
        cart.reduce(
          (
            total,
            item
          ) =>
            total
            + item.quantity,
          0
        ),
      [cart]
    );

  const totalPrice =
    useMemo(
      () =>
        cart.reduce(
          (
            total,
            item
          ) =>
            total
            + (
                Number(
                  item.price
                )
                * item.quantity
              ),
          0
        ),
      [cart]
    );

  const freeShippingThreshold =
    storeSettings
      ?.free_shipping_threshold
    ?? null;

  const hasFreeShipping =
    freeShippingThreshold !== null
    && totalPrice
      >= freeShippingThreshold;

  const remainingForFreeShipping =
    freeShippingThreshold === null
      ? 0
      : Math.max(
          freeShippingThreshold
          - totalPrice,
          0
        );

  if (!isLoaded) {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-slate-50"
      >
        <p className="font-bold text-slate-500">
          در حال دریافت سبد خرید...
        </p>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-slate-50 px-4"
      >
        <section className="w-full max-w-lg rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-xl shadow-slate-200/50">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-9 w-9"
              aria-hidden="true"
            >
              <path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L20 7H6" />

              <circle
                cx="9.5"
                cy="20"
                r="1"
              />

              <circle
                cx="17.5"
                cy="20"
                r="1"
              />
            </svg>
          </div>

          <h1 className="mt-6 text-2xl font-black text-slate-950">
            سبد خرید شما خالی است
          </h1>

          <p className="mt-3 leading-7 text-slate-500">
            هنوز محصولی به سبد خرید
            اضافه نکرده‌اید.
          </p>

          <Link
            href="/"
            className="mt-7 inline-flex h-13 items-center justify-center rounded-2xl bg-slate-950 px-8 font-black text-white transition hover:bg-blue-600"
          >
            مشاهده محصولات
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 px-4 py-10 text-slate-950"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-sm font-bold text-blue-600">
              خرید شما
            </span>

            <h1 className="mt-2 text-3xl font-black">
              سبد خرید
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              {formatPrice(
                totalQuantity
              )}{" "}
              محصول در سبد خرید
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:border-blue-200 hover:text-blue-600"
            >
              ادامه خرید
            </Link>

            <button
              type="button"
              onClick={clearCart}
              className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100"
            >
              خالی‌کردن سبد
            </button>
          </div>
        </div>

        <div className="grid items-start gap-7 lg:grid-cols-[1fr_380px]">
          <section className="grid gap-4">
            {cart.map((item) => (
              <article
                key={item.id}
                className="grid gap-5 rounded-[1.75rem] border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[150px_1fr] sm:p-5"
              >
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-slate-100">
                  {item.image_url ? (
                    <div
                      className="absolute inset-0 bg-cover bg-center"
                      style={{
                        backgroundImage:
                          `url('${item.image_url}')`,
                      }}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
                      <span className="text-sm font-bold text-slate-400">
                        تصویر محصول
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-col justify-between gap-5">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <Link
                        href={
                          `/products/${item.id}`
                        }
                        className="text-lg font-black leading-8 transition hover:text-blue-600"
                      >
                        {item.name}
                      </Link>

                      <button
                        type="button"
                        onClick={
                          () =>
                            removeProduct(
                              item.id
                            )
                        }
                        className="shrink-0 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100"
                      >
                        حذف
                      </button>
                    </div>

                    <p className="mt-2 text-sm text-slate-500">
                      قیمت واحد:{" "}

                      {formatPrice(
                        Number(
                          item.price
                        )
                      )}{" "}
                      تومان
                    </p>
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-5 border-t border-slate-100 pt-4">
                    <div>
                      <span className="block text-xs text-slate-400">
                        مبلغ این محصول
                      </span>

                      <strong className="mt-1 block text-xl font-black">
                        {formatPrice(
                          Number(
                            item.price
                          )
                          * item.quantity
                        )}{" "}

                        <span className="text-xs font-normal text-slate-500">
                          تومان
                        </span>
                      </strong>
                    </div>

                    <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        onClick={
                          () =>
                            increaseQuantity(
                              item.id
                            )
                        }
                        disabled={
                          item.quantity
                          >= item.stock
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl font-black shadow-sm transition hover:bg-blue-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        +
                      </button>

                      <span className="min-w-12 text-center font-black">
                        {formatPrice(
                          item.quantity
                        )}
                      </span>

                      <button
                        type="button"
                        onClick={
                          () =>
                            decreaseQuantity(
                              item.id
                            )
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl font-black shadow-sm transition hover:bg-red-500 hover:text-white"
                      >
                        −
                      </button>
                    </div>
                  </div>

                  {item.quantity
                    >= item.stock && (
                    <p className="text-xs font-bold text-amber-600">
                      حداکثر موجودی این
                      محصول انتخاب شده است.
                    </p>
                  )}
                </div>
              </article>
            ))}
          </section>

          <aside className="sticky top-6 rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/40">
            <h2 className="text-xl font-black">
              خلاصه سفارش
            </h2>

            <div className="mt-6 grid gap-4 border-b border-slate-100 pb-6 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">
                  تعداد کالا
                </span>

                <strong>
                  {formatPrice(
                    totalQuantity
                  )}
                </strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">
                  مجموع کالاها
                </span>

                <strong>
                  {formatPrice(
                    totalPrice
                  )}{" "}
                  تومان
                </strong>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">
                  هزینه ارسال
                </span>

                {hasFreeShipping ? (
                  <strong className="text-emerald-600">
                    رایگان
                  </strong>
                ) : (
                  <strong className="text-left text-slate-600">
                    در مرحله بعد
                    محاسبه می‌شود
                  </strong>
                )}
              </div>
            </div>

            {!settingsError
              && !hasFreeShipping
              && freeShippingThreshold
                !== null && (
                <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-7 text-blue-700">
                  با افزودن{" "}

                  <strong>
                    {formatPrice(
                      remainingForFreeShipping
                    )}{" "}
                    تومان
                  </strong>{" "}

                  دیگر، ارسال سفارش
                  رایگان می‌شود.
                </div>
              )}

            {settingsError && (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-700">
                هزینه ارسال در مرحله
                بعد محاسبه می‌شود.
              </div>
            )}

            <div className="mt-6 flex items-end justify-between gap-4">
              <span className="text-sm text-slate-500">
                جمع فعلی سبد
              </span>

              <div className="text-left">
                <strong className="block text-2xl font-black">
                  {formatPrice(
                    totalPrice
                  )}
                </strong>

                <span className="text-xs text-slate-500">
                  تومان
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-6 text-slate-400">
              مبلغ نهایی پس از انتخاب
              روش ارسال در مرحله بعد
              مشخص می‌شود.
            </p>

            <Link
              href="/checkout"
              className="mt-6 flex h-14 w-full items-center justify-center rounded-2xl bg-slate-950 px-6 font-black text-white transition hover:bg-blue-600"
            >
              ادامه فرایند خرید
            </Link>

            <p className="mt-3 text-center text-xs leading-6 text-slate-400">
              در مرحله بعد اطلاعات
              دریافت‌کننده و روش ارسال
              را وارد می‌کنید.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}