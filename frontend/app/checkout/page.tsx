"use client";

import Link from "next/link";
import type {
  ChangeEvent,
  FormEvent,
} from "react";
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { apiUrl } from "../../lib/api";

type ShippingMethod =
  | "post"
  | "tipax"
  | "express";

type CartItem = {
  id: number;
  name: string;
  price: string;
  image_url: string | null;
  stock: number;
  quantity: number;
};

type CheckoutForm = {
  full_name: string;
  phone: string;
  province: string;
  city: string;
  address: string;
  postal_code: string;
  notes: string;
  shipping_method: ShippingMethod | "";
};

type CheckoutFieldErrors = {
  phone?: string;
  postal_code?: string;
};

type ShippingOption = {
  value: ShippingMethod;
  title: string;
  description: string;
  cost: number;
};

type StoreShippingSettings = {
  free_shipping_threshold: number;
  shipping_options: ShippingOption[];
};

type CreatedOrder = {
  id: number;
};

type PaymentStartResponse = {
  payment_url: string;
};

type StoredCheckoutToken = {
  token: string;
  cart_fingerprint: string;
};

const CART_STORAGE_KEY =
  "nova-tech-cart";

const CHECKOUT_TOKEN_STORAGE_KEY =
  "nova-tech-checkout-token";

const MOBILE_PATTERN =
  /^09[0-9]{9}$/;

const POSTAL_CODE_PATTERN =
  /^[0-9]{10}$/;

const PERSIAN_DIGITS =
  "۰۱۲۳۴۵۶۷۸۹";

const ARABIC_DIGITS =
  "٠١٢٣٤٥٦٧٨٩";

const initialForm: CheckoutForm = {
  full_name: "",
  phone: "",
  province: "",
  city: "",
  address: "",
  postal_code: "",
  notes: "",
  shipping_method: "",
};

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object"
    && value !== null
    && !Array.isArray(value)
  );
}

function isShippingMethod(
  value: unknown
): value is ShippingMethod {
  return (
    value === "post"
    || value === "tipax"
    || value === "express"
  );
}

function convertToEnglishDigits(
  value: string
): string {
  return value
    .split("")
    .map((character) => {
      const persianIndex =
        PERSIAN_DIGITS.indexOf(
          character
        );

      if (persianIndex !== -1) {
        return String(
          persianIndex
        );
      }

      const arabicIndex =
        ARABIC_DIGITS.indexOf(
          character
        );

      if (arabicIndex !== -1) {
        return String(
          arabicIndex
        );
      }

      return character;
    })
    .join("");
}

function normalizeNumericInput(
  value: string,
  maxLength: number
): string {
  return convertToEnglishDigits(
    value
  )
    .replace(/[^0-9]/g, "")
    .slice(0, maxLength);
}

function validateCustomerInformation(
  form: CheckoutForm
): CheckoutFieldErrors {
  const errors: CheckoutFieldErrors =
    {};

  if (
    !MOBILE_PATTERN.test(
      form.phone
    )
  ) {
    errors.phone =
      "شماره موبایل باید ۱۱ رقم باشد و با 09 شروع شود.";
  }

  if (
    !POSTAL_CODE_PATTERN.test(
      form.postal_code
    )
  ) {
    errors.postal_code =
      "واردکردن کد پستی ۱۰ رقمی الزامی است.";
  }

  return errors;
}

function isCartItem(
  value: unknown
): value is CartItem {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "number"
    && typeof value.name === "string"
    && typeof value.price === "string"
    && (
      typeof value.image_url === "string"
      || value.image_url === null
    )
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

function createCheckoutToken(): string {
  if (
    typeof window.crypto
      .randomUUID === "function"
  ) {
    return window.crypto.randomUUID();
  }

  return (
    "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx"
      .replace(
        /[xy]/g,
        (character) => {
          const randomValue =
            Math.floor(
              Math.random() * 16
            );

          const replacement =
            character === "x"
              ? randomValue
              : (
                  randomValue & 3
                ) | 8;

          return replacement
            .toString(16);
        }
      )
  );
}

function getCartFingerprint(
  cart: CartItem[]
): string {
  const normalizedCart =
    [...cart]
      .sort(
        (
          firstItem,
          secondItem
        ) =>
          firstItem.id
          - secondItem.id
      )
      .map((item) => ({
        id: item.id,
        quantity: item.quantity,
      }));

  return JSON.stringify(
    normalizedCart
  );
}

function isStoredCheckoutToken(
  value: unknown
): value is StoredCheckoutToken {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.token === "string"
    && typeof value.cart_fingerprint
      === "string"
  );
}

function isUuid(
  value: string
): boolean {
  return (
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      .test(value)
  );
}

function getOrCreateCheckoutToken(
  cart: CartItem[]
): string {
  const cartFingerprint =
    getCartFingerprint(cart);

  const savedValue =
    window.localStorage.getItem(
      CHECKOUT_TOKEN_STORAGE_KEY
    );

  if (savedValue) {
    try {
      const parsedValue: unknown =
        JSON.parse(savedValue);

      if (
        isStoredCheckoutToken(
          parsedValue
        )
        && isUuid(parsedValue.token)
        && parsedValue
          .cart_fingerprint
          === cartFingerprint
      ) {
        return parsedValue.token;
      }
    } catch {
      window.localStorage.removeItem(
        CHECKOUT_TOKEN_STORAGE_KEY
      );
    }
  }

  const token =
    createCheckoutToken();

  const storedValue:
    StoredCheckoutToken = {
      token,
      cart_fingerprint:
        cartFingerprint,
    };

  window.localStorage.setItem(
    CHECKOUT_TOKEN_STORAGE_KEY,
    JSON.stringify(storedValue)
  );

  return token;
}

function parseShippingOption(
  value: unknown
): ShippingOption {
  if (!isRecord(value)) {
    throw new Error(
      "یکی از روش‌های ارسال معتبر نیست."
    );
  }

  const method =
    value.value;

  const title =
    value.title;

  const description =
    value.description;

  const cost =
    Number(value.cost);

  if (
    !isShippingMethod(method)
    || typeof title !== "string"
    || typeof description !== "string"
    || !Number.isFinite(cost)
    || cost < 0
  ) {
    throw new Error(
      "یکی از روش‌های ارسال معتبر نیست."
    );
  }

  return {
    value: method,
    title,
    description,
    cost,
  };
}

function parseStoreSettings(
  data: unknown
): StoreShippingSettings {
  if (!isRecord(data)) {
    throw new Error(
      "تنظیمات ارسال فروشگاه معتبر نیست."
    );
  }

  const threshold =
    Number(
      data.free_shipping_threshold
    );

  const rawShippingOptions =
    data.shipping_options;

  if (
    !Number.isFinite(threshold)
    || threshold < 0
    || !Array.isArray(
      rawShippingOptions
    )
  ) {
    throw new Error(
      "تنظیمات ارسال فروشگاه معتبر نیست."
    );
  }

  const shippingOptions =
    rawShippingOptions.map(
      parseShippingOption
    );

  const availableMethods =
    new Set(
      shippingOptions.map(
        (option) => option.value
      )
    );

  if (
    shippingOptions.length !== 3
    || !availableMethods.has("post")
    || !availableMethods.has("tipax")
    || !availableMethods.has(
      "express"
    )
  ) {
    throw new Error(
      "روش‌های ارسال فروشگاه کامل نیستند."
    );
  }

  return {
    free_shipping_threshold:
      threshold,

    shipping_options:
      shippingOptions,
  };
}

function parseCreatedOrder(
  data: unknown
): CreatedOrder {
  if (
    !isRecord(data)
    || typeof data.id !== "number"
  ) {
    throw new Error(
      "پاسخ ثبت سفارش معتبر نیست."
    );
  }

  return {
    id: data.id,
  };
}

function parsePaymentResponse(
  data: unknown
): PaymentStartResponse {
  if (
    !isRecord(data)
    || typeof data.payment_url
      !== "string"
    || !data.payment_url
  ) {
    throw new Error(
      "پاسخ شروع پرداخت معتبر نیست."
    );
  }

  return {
    payment_url:
      data.payment_url,
  };
}

function formatPrice(
  value: number
): string {
  return new Intl.NumberFormat(
    "fa-IR"
  ).format(value);
}

function getApiError(
  data: unknown
): string {
  if (typeof data === "string") {
    return data;
  }

  if (!isRecord(data)) {
    return (
      "درخواست انجام نشد. "
      + "دوباره تلاش کنید."
    );
  }

  if (
    typeof data.detail
      === "string"
  ) {
    return data.detail;
  }

  for (
    const value
    of Object.values(data)
  ) {
    if (
      typeof value === "string"
    ) {
      return value;
    }

    if (
      Array.isArray(value)
      && value.length > 0
    ) {
      return getApiError(
        value[0]
      );
    }

    if (isRecord(value)) {
      return getApiError(value);
    }
  }

  return (
    "اطلاعات را بررسی کنید "
    + "و دوباره تلاش کنید."
  );
}

export default function CheckoutPage() {
  const [
    cart,
    setCart,
  ] = useState<CartItem[]>([]);

  const [
    form,
    setForm,
  ] = useState<CheckoutForm>(
    initialForm
  );

  const [
    fieldErrors,
    setFieldErrors,
  ] = useState<CheckoutFieldErrors>(
    {}
  );

  const [
    checkoutToken,
    setCheckoutToken,
  ] = useState("");

  const [
    shippingSettings,
    setShippingSettings,
  ] = useState<
    StoreShippingSettings | null
  >(null);

  const [
    isLoaded,
    setIsLoaded,
  ] = useState(false);

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    settingsError,
    setSettingsError,
  ] = useState("");

  useEffect(() => {
    let isActive = true;

    async function initializeCheckout() {
      const loadedCart =
        readCart();

      if (!isActive) {
        return;
      }

      setCart(loadedCart);

      if (
        loadedCart.length > 0
      ) {
        setCheckoutToken(
          getOrCreateCheckoutToken(
            loadedCart
          )
        );
      }

      try {
        const response =
          await fetch(
            apiUrl("/store-settings/"),
            {
              cache: "no-store",
            }
          );

        const responseData:
          unknown =
            await response
              .json()
              .catch(() => null);

        if (!response.ok) {
          throw new Error(
            getApiError(
              responseData
            )
          );
        }

        const parsedSettings =
          parseStoreSettings(
            responseData
          );

        if (isActive) {
          setShippingSettings(
            parsedSettings
          );
        }
      } catch (loadError) {
        if (isActive) {
          setSettingsError(
            loadError instanceof Error
              ? loadError.message
              : (
                  "دریافت تنظیمات ارسال انجام نشد."
                )
          );
        }
      } finally {
        if (isActive) {
          setIsLoaded(true);
        }
      }
    }

    void initializeCheckout();

    return () => {
      isActive = false;
    };
  }, []);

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

  const subtotalAmount =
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

  const shippingOptions =
    shippingSettings
      ?.shipping_options
    ?? [];

  const freeShippingThreshold =
    shippingSettings
      ?.free_shipping_threshold
    ?? 0;

  const hasFreeShipping =
    shippingSettings !== null
    && subtotalAmount
      >= freeShippingThreshold;

  const selectedShipping =
    shippingOptions.find(
      (option) =>
        option.value
        === form.shipping_method
    ) ?? null;

  const shippingCost =
    hasFreeShipping
      ? 0
      : (
          selectedShipping
            ?.cost
          ?? 0
        );

  const finalAmount =
    subtotalAmount
    + shippingCost;

  const remainingForFreeShipping =
    Math.max(
      freeShippingThreshold
      - subtotalAmount,
      0
    );

  const shippingIsMissing =
    !hasFreeShipping
    && !form.shipping_method;

  const defaultPostTitle =
    shippingOptions.find(
      (option) =>
        option.value === "post"
    )?.title
    ?? "پست پیشتاز";

  const shippingSummaryTitle =
    selectedShipping?.title
    ?? (
      hasFreeShipping
        ? `${defaultPostTitle} (پیش‌فرض)`
        : "انتخاب نشده"
    );

  function handleChange(
    event: ChangeEvent<
      HTMLInputElement
      | HTMLTextAreaElement
    >
  ) {
    const {
      name,
      value,
    } = event.target;

    let normalizedValue =
      value;

    if (name === "phone") {
      normalizedValue =
        normalizeNumericInput(
          value,
          11
        );
    }

    if (
      name === "postal_code"
    ) {
      normalizedValue =
        normalizeNumericInput(
          value,
          10
        );
    }

    setForm(
      (currentForm) => ({
        ...currentForm,
        [name]:
          normalizedValue,
      })
    );

    if (
      name === "phone"
      || name === "postal_code"
    ) {
      setFieldErrors(
        (currentErrors) => ({
          ...currentErrors,
          [name]: undefined,
        })
      );
    }

    setError("");
  }

  function selectShippingMethod(
    shippingMethod:
      ShippingMethod
  ) {
    setForm(
      (currentForm) => ({
        ...currentForm,
        shipping_method:
          shippingMethod,
      })
    );

    setError("");
  }

  async function handleSubmit(
    event:
      FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      cart.length === 0
      || isSubmitting
    ) {
      return;
    }

    if (!shippingSettings) {
      setError(
        "تنظیمات ارسال آماده نیست. صفحه را دوباره بارگذاری کنید."
      );

      return;
    }

    const normalizedForm:
      CheckoutForm = {
        ...form,

        full_name:
          form.full_name.trim(),

        phone:
          normalizeNumericInput(
            form.phone,
            11
          ),

        province:
          form.province.trim(),

        city:
          form.city.trim(),

        address:
          form.address.trim(),

        postal_code:
          normalizeNumericInput(
            form.postal_code,
            10
          ),

        notes:
          form.notes.trim(),
      };

    setForm(normalizedForm);

    const validationErrors =
      validateCustomerInformation(
        normalizedForm
      );

    setFieldErrors(
      validationErrors
    );

    if (
      Object.keys(
        validationErrors
      ).length > 0
    ) {
      setError(
        "شماره موبایل و کد پستی را به‌درستی وارد کنید."
      );

      return;
    }

    if (shippingIsMissing) {
      setError(
        "برای ادامه خرید، روش ارسال را انتخاب کنید."
      );

      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const effectiveCheckoutToken =
        checkoutToken
        || getOrCreateCheckoutToken(
          cart
        );

      setCheckoutToken(
        effectiveCheckoutToken
      );

      const orderResponse =
        await fetch(
          apiUrl("/orders/"),
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              checkout_token:
                effectiveCheckoutToken,

              full_name:
                normalizedForm
                  .full_name,

              phone:
                normalizedForm.phone,

              province:
                normalizedForm
                  .province,

              city:
                normalizedForm.city,

              address:
                normalizedForm.address,

              postal_code:
                normalizedForm
                  .postal_code,

              notes:
                normalizedForm.notes,

              shipping_method:
                normalizedForm
                  .shipping_method
                || "post",

              items: cart.map(
                (item) => ({
                  product_id:
                    item.id,

                  quantity:
                    item.quantity,
                })
              ),
            }),
          }
        );

      const orderData: unknown =
        await orderResponse
          .json()
          .catch(() => null);

      if (!orderResponse.ok) {
        throw new Error(
          getApiError(orderData)
        );
      }

      const order =
        parseCreatedOrder(
          orderData
        );

      const paymentResponse =
        await fetch(
          apiUrl("/payments/start/"),
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              order_id: order.id,
            }),
          }
        );

      const paymentData:
        unknown =
          await paymentResponse
            .json()
            .catch(() => null);

      if (!paymentResponse.ok) {
        throw new Error(
          getApiError(
            paymentData
          )
        );
      }

      const payment =
        parsePaymentResponse(
          paymentData
        );

      window.location.assign(
        payment.payment_url
      );
    } catch (submitError) {
      setError(
        submitError
        instanceof Error
          ? submitError.message
          : (
              "ثبت سفارش و شروع پرداخت انجام نشد."
            )
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isLoaded) {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-slate-50"
      >
        <p className="font-bold text-slate-500">
          در حال آماده‌سازی
          تسویه‌حساب...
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
          <h1 className="text-2xl font-black">
            سبد خرید خالی است
          </h1>

          <p className="mt-3 leading-7 text-slate-500">
            برای ادامه تسویه‌حساب
            ابتدا محصولی به سبد خرید
            اضافه کنید.
          </p>

          <Link
            href="/products"
            className="mt-7 inline-flex h-13 items-center justify-center rounded-2xl bg-slate-950 px-8 font-black text-white"
          >
            مشاهده محصولات
          </Link>
        </section>
      </main>
    );
  }

  if (
    settingsError
    || !shippingSettings
  ) {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-slate-50 px-4"
      >
        <section className="w-full max-w-lg rounded-[2rem] border border-red-200 bg-white p-10 text-center shadow-xl shadow-slate-200/50">
          <h1 className="text-2xl font-black">
            تنظیمات ارسال دریافت نشد
          </h1>

          <p className="mt-3 leading-7 text-slate-500">
            {settingsError
              || "ارتباط با تنظیمات فروشگاه برقرار نشد."}
          </p>

          <button
            type="button"
            onClick={
              () =>
                window.location
                  .reload()
            }
            className="mt-7 inline-flex h-13 items-center justify-center rounded-2xl bg-slate-950 px-8 font-black text-white transition hover:bg-blue-600"
          >
            تلاش دوباره
          </button>
        </section>
      </main>
    );
  }

  const inputClass =
    "h-13 rounded-2xl border border-slate-200 bg-slate-50 px-4 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10";

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 px-4 py-10 text-slate-950"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <Link
            href="/cart"
            className="text-sm font-bold text-slate-500 transition hover:text-blue-600"
          >
            بازگشت به سبد خرید
          </Link>

          <span className="mt-7 block text-sm font-bold text-blue-600">
            مرحله نهایی خرید
          </span>

          <h1 className="mt-2 text-3xl font-black">
            اطلاعات تحویل سفارش
          </h1>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid items-start gap-7 lg:grid-cols-[1fr_380px]"
        >
          <div className="grid gap-7">
            <section className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
              <h2 className="text-xl font-black">
                مشخصات دریافت‌کننده
              </h2>

              <p className="mt-2 text-sm leading-7 text-slate-500">
                اطلاعات را دقیق وارد
                کنید تا سفارش بدون
                مشکل ارسال شود.
              </p>

              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm font-bold">
                    نام و نام خانوادگی
                  </span>

                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    required
                    maxLength={150}
                    autoComplete="name"
                    className={inputClass}
                    placeholder="مثلاً رضا احمدی"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-bold">
                    شماره موبایل
                  </span>

                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    required
                    minLength={11}
                    maxLength={11}
                    pattern="09[0-9]{9}"
                    inputMode="numeric"
                    autoComplete="tel"
                    dir="ltr"
                    aria-invalid={
                      Boolean(
                        fieldErrors.phone
                      )
                    }
                    className={`${inputClass} text-left ${
                      fieldErrors.phone
                        ? "border-red-400"
                        : ""
                    }`}
                    placeholder="09123456789"
                  />

                  {fieldErrors.phone && (
                    <span className="text-xs font-bold text-red-600">
                      {fieldErrors.phone}
                    </span>
                  )}
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-bold">
                    استان
                  </span>

                  <input
                    type="text"
                    name="province"
                    value={form.province}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    autoComplete="address-level1"
                    className={inputClass}
                    placeholder="استان"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-bold">
                    شهر
                  </span>

                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    autoComplete="address-level2"
                    className={inputClass}
                    placeholder="شهر"
                  />
                </label>

                <label className="grid gap-2 sm:col-span-2">
                  <span className="text-sm font-bold">
                    آدرس کامل
                  </span>

                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    required
                    rows={5}
                    autoComplete="street-address"
                    className="resize-none rounded-2xl border border-slate-200 bg-slate-50 p-4 leading-8 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                    placeholder="خیابان، کوچه، پلاک، واحد و سایر جزئیات"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-bold">
                    کد پستی
                  </span>

                  <input
                    type="text"
                    name="postal_code"
                    value={form.postal_code}
                    onChange={handleChange}
                    required
                    minLength={10}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    dir="ltr"
                    aria-invalid={
                      Boolean(
                        fieldErrors
                          .postal_code
                      )
                    }
                    className={`${inputClass} text-left ${
                      fieldErrors
                        .postal_code
                        ? "border-red-400"
                        : ""
                    }`}
                    placeholder="1234567890"
                  />

                  {fieldErrors
                    .postal_code && (
                    <span className="text-xs font-bold text-red-600">
                      {
                        fieldErrors
                          .postal_code
                      }
                    </span>
                  )}
                </label>

                <label className="grid gap-2 sm:col-span-2">
                  <span className="text-sm font-bold">
                    توضیحات سفارش

                    <span className="mr-2 font-normal text-slate-400">
                      اختیاری
                    </span>
                  </span>

                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows={3}
                    className="resize-none rounded-2xl border border-slate-200 bg-slate-50 p-4 leading-8 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                    placeholder="مثلاً قبل از ارسال تماس بگیرید"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black">
                    روش ارسال
                  </h2>

                  <p className="mt-2 text-sm leading-7 text-slate-500">
                    روش مناسب تحویل
                    سفارش را انتخاب
                    کنید.
                  </p>
                </div>

                {!hasFreeShipping && (
                  <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
                    انتخاب الزامی
                  </span>
                )}
              </div>

              {hasFreeShipping ? (
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold leading-7 text-emerald-700">
                  سفارش شما مشمول
                  ارسال رایگان شده است.
                  انتخاب روش ارسال
                  اختیاری است.
                </div>
              ) : (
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

              <div className="mt-6 grid gap-4">
                {shippingOptions.map(
                  (option) => {
                    const isSelected =
                      form.shipping_method
                      === option.value;

                    const displayedCost =
                      hasFreeShipping
                        ? 0
                        : option.cost;

                    return (
                      <label
                        key={option.value}
                        className={`cursor-pointer rounded-2xl border p-5 transition ${
                          isSelected
                            ? "border-blue-500 bg-blue-50 ring-4 ring-blue-500/10"
                            : "border-slate-200 bg-white hover:border-blue-200"
                        }`}
                      >
                        <input
                          type="radio"
                          name="shipping_method"
                          value={option.value}
                          checked={isSelected}
                          onChange={
                            () =>
                              selectShippingMethod(
                                option.value
                              )
                          }
                          className="sr-only"
                        />

                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <strong className="block">
                              {option.title}
                            </strong>

                            <span className="mt-2 block text-sm leading-7 text-slate-500">
                              {
                                option
                                  .description
                              }
                            </span>
                          </div>

                          <strong
                            className={
                              displayedCost
                              === 0
                                ? "shrink-0 text-emerald-600"
                                : "shrink-0"
                            }
                          >
                            {displayedCost
                            === 0
                              ? "رایگان"
                              : `${formatPrice(
                                  displayedCost
                                )} تومان`}
                          </strong>
                        </div>
                      </label>
                    );
                  }
                )}
              </div>
            </section>
          </div>

          <aside className="sticky top-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/40">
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
                  مبلغ کالاها
                </span>

                <strong>
                  {formatPrice(
                    subtotalAmount
                  )}{" "}
                  تومان
                </strong>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">
                  روش ارسال
                </span>

                <strong
                  className={
                    shippingIsMissing
                      ? "text-red-600"
                      : ""
                  }
                >
                  {
                    shippingSummaryTitle
                  }
                </strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">
                  هزینه ارسال
                </span>

                <strong
                  className={
                    shippingCost === 0
                      ? "text-emerald-600"
                      : ""
                  }
                >
                  {shippingIsMissing
                    ? "پس از انتخاب"
                    : shippingCost === 0
                      ? "رایگان"
                      : `${formatPrice(
                          shippingCost
                        )} تومان`}
                </strong>
              </div>
            </div>

            <div className="mt-6 flex items-end justify-between gap-4">
              <span className="text-sm text-slate-500">
                مبلغ نهایی
              </span>

              <div className="text-left">
                <strong className="block text-2xl font-black">
                  {formatPrice(
                    finalAmount
                  )}
                </strong>

                <span className="text-xs text-slate-500">
                  تومان
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-6 text-slate-400">
              مبلغ نهایی توسط سرور
              فروشگاه دوباره محاسبه
              و تأیید می‌شود.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold leading-7 text-red-600"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={
                isSubmitting
                || shippingIsMissing
              }
              className="mt-6 h-14 w-full rounded-2xl bg-slate-950 px-6 font-black text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isSubmitting
                ? "در حال ثبت سفارش..."
                : shippingIsMissing
                  ? "ابتدا روش ارسال را انتخاب کنید"
                  : "ثبت سفارش و ادامه پرداخت"}
            </button>
          </aside>
        </form>
      </div>
    </main>
  );
}