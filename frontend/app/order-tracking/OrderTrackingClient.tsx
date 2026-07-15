"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { FormEvent } from "react";
import {
  useMemo,
  useState,
} from "react";

import HeaderCartButton from "../components/HeaderCartButton";
import { apiUrl } from "../../lib/api";

type OrderItem = {
  product_name: string;
  quantity: number;
  unit_price: string;
  line_total: number | string;
};

type TrackedOrder = {
  id: number;
  tracking_code: string;
  full_name: string;
  province: string;
  city: string;

  status: string;
  status_label: string;

  shipping_method: string;
  shipping_method_label: string;
  shipment_tracking_code: string;
  shipped_at: string | null;

  subtotal_amount: string;
  shipping_cost: string;
  total_amount: string;

  is_paid: boolean;
  payment_reference: string;
  paid_at: string | null;

  created_at: string;
  updated_at: string;

  items: OrderItem[];
};

type ApiError = {
  detail?: string;
  tracking_code?: string[];
  phone?: string[];
};

type IconProps = {
  className?: string;
};

type CopyState =
  | "idle"
  | "success"
  | "error";

const orderSteps = [
  {
    value: "pending",
    title: "ثبت سفارش",
  },
  {
    value: "processing",
    title: "آماده‌سازی",
  },
  {
    value: "shipped",
    title: "ارسال سفارش",
  },
  {
    value: "delivered",
    title: "تحویل سفارش",
  },
];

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
      <circle
        cx="11"
        cy="11"
        r="7"
      />

      <path d="m20 20-3.4-3.4" />
    </svg>
  );
}

function CheckIcon({
  className = "h-5 w-5",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function PackageIcon({
  className = "h-6 w-6",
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
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4.5 7.8 7.5 4.3 7.5-4.3" />
      <path d="M12 12v9" />
    </svg>
  );
}

function TruckIcon({
  className = "h-6 w-6",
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
      <path d="M3 6h11v11H3z" />
      <path d="M14 10h4l3 3v4h-7z" />
      <circle
        cx="7"
        cy="19"
        r="2"
      />
      <circle
        cx="18"
        cy="19"
        r="2"
      />
    </svg>
  );
}

function CopyIcon({
  className = "h-4 w-4",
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
      <rect
        x="8"
        y="8"
        width="11"
        height="11"
        rx="2"
      />

      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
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

function formatPrice(
  value: string | number
) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return "۰";
  }

  return new Intl.NumberFormat(
    "fa-IR"
  ).format(numericValue);
}

function formatDate(
  value: string | null
) {
  if (!value) {
    return "ثبت نشده";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "ثبت نشده";
  }

  return new Intl.DateTimeFormat(
    "fa-IR",
    {
      dateStyle: "medium",
      timeStyle: "short",
    }
  ).format(date);
}

function getApiError(
  data: ApiError | null
) {
  if (!data) {
    return (
      "دریافت اطلاعات سفارش " +
      "انجام نشد."
    );
  }

  if (data.detail) {
    return data.detail;
  }

  if (data.tracking_code?.[0]) {
    return (
      "کد پیگیری واردشده " +
      "معتبر نیست."
    );
  }

  if (data.phone?.[0]) {
    return (
      "شماره تماس واردشده " +
      "معتبر نیست."
    );
  }

  return (
    "اطلاعات واردشده را " +
    "بررسی کنید."
  );
}

async function copyToClipboard(
  text: string
) {
  if (
    navigator.clipboard &&
    navigator.clipboard.writeText
  ) {
    await navigator.clipboard.writeText(
      text
    );

    return;
  }

  const textArea =
    document.createElement(
      "textarea"
    );

  textArea.value = text;
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";

  document.body.appendChild(
    textArea
  );

  textArea.focus();
  textArea.select();

  const copied =
    document.execCommand("copy");

  document.body.removeChild(
    textArea
  );

  if (!copied) {
    throw new Error(
      "Copy operation failed."
    );
  }
}

export default function OrderTrackingClient() {
  const searchParams =
    useSearchParams();

  const initialTrackingCode =
    searchParams.get(
      "tracking_code"
    ) ?? "";

  const [
    trackingCode,
    setTrackingCode,
  ] = useState(
    initialTrackingCode
  );

  const [phone, setPhone] =
    useState("");

  const [order, setOrder] =
    useState<TrackedOrder | null>(
      null
    );

  const [error, setError] =
    useState("");

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const [
    copyState,
    setCopyState,
  ] = useState<CopyState>("idle");

  const currentStepIndex =
    useMemo(() => {
      if (!order) {
        return -1;
      }

      return orderSteps.findIndex(
        (step) =>
          step.value === order.status
      );
    }, [order]);

  const shipmentTrackingCode =
    order?.shipment_tracking_code
      ?.trim() ?? "";

  const orderHasBeenShipped =
    order?.status === "shipped" ||
    order?.status === "delivered";

  const hasShipmentInformation =
    Boolean(
      orderHasBeenShipped &&
      shipmentTrackingCode
    );

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setOrder(null);
    setCopyState("idle");

    if (!trackingCode.trim()) {
      setError(
        "کد پیگیری سفارش را وارد کنید."
      );

      return;
    }

    if (!phone.trim()) {
      setError(
        "شماره تماس سفارش را وارد کنید."
      );

      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        apiUrl("/orders/track/"),
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            tracking_code:
              trackingCode.trim(),
            phone: phone.trim(),
          }),
        }
      );

      let data:
        | TrackedOrder
        | ApiError
        | null = null;

      try {
        data =
          await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        setError(
          getApiError(
            data as ApiError | null
          )
        );

        return;
      }

      setOrder(
        data as TrackedOrder
      );
    } catch {
      setError(
        "ارتباط با سرور برقرار نشد. " +
        "مطمئن شوید سرور Django " +
        "روشن است."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopyShipmentCode() {
    if (!shipmentTrackingCode) {
      return;
    }

    setCopyState("idle");

    try {
      await copyToClipboard(
        shipmentTrackingCode
      );

      setCopyState("success");

      window.setTimeout(() => {
        setCopyState("idle");
      }, 2500);
    } catch {
      setCopyState("error");
    }
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 text-slate-950"
    >
      <div className="bg-slate-950 px-4 py-2.5 text-center text-xs text-slate-200 sm:text-sm">
        پیگیری سریع و آنلاین وضعیت سفارش
      </div>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-xl font-black text-white shadow-lg shadow-blue-600/25">
              N
            </span>

            <span>
              <strong className="block text-xl font-black">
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

            <Link
              href="/products"
              className="transition hover:text-blue-600"
            >
              محصولات
            </Link>

            <span className="text-blue-600">
              پیگیری سفارش
            </span>
          </nav>

          <div className="mr-auto sm:mr-0">
            <HeaderCartButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-10 lg:px-8 lg:py-16">
        <section className="relative overflow-hidden rounded-[2.25rem] bg-slate-950 px-6 py-12 text-white sm:px-10 lg:px-14">
          <div className="absolute -right-32 -top-32 h-72 w-72 rounded-full bg-blue-600/30 blur-3xl" />

          <div className="absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />

          <div className="relative max-w-2xl">
            <span className="inline-flex rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-sm text-blue-200">
              وضعیت سفارش شما
            </span>

            <h1 className="mt-5 text-3xl font-black sm:text-4xl">
              پیگیری سفارش
            </h1>

            <p className="mt-4 leading-8 text-slate-300">
              کد پیگیری سفارش و شماره
              تماسی را که هنگام خرید ثبت
              کرده‌اید وارد کنید.
            </p>
          </div>
        </section>

        <section className="mt-7 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <form
            onSubmit={handleSubmit}
            className="grid gap-5 md:grid-cols-2"
          >
            <div>
              <label
                htmlFor="tracking-code"
                className="text-sm font-bold text-slate-700"
              >
                کد پیگیری سفارش
              </label>

              <input
                id="tracking-code"
                type="text"
                value={trackingCode}
                onChange={(event) =>
                  setTrackingCode(
                    event.target.value
                  )
                }
                dir="ltr"
                autoComplete="off"
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className="mt-2 h-13 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div>
              <label
                htmlFor="order-phone"
                className="text-sm font-bold text-slate-700"
              >
                شماره تماس
              </label>

              <input
                id="order-phone"
                type="tel"
                value={phone}
                onChange={(event) =>
                  setPhone(
                    event.target.value
                  )
                }
                dir="ltr"
                autoComplete="tel"
                placeholder="09123456789"
                className="mt-2 h-13 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold leading-7 text-red-700 md:col-span-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-13 items-center justify-center gap-3 rounded-2xl bg-blue-600 px-7 font-black text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 md:col-span-2"
            >
              <SearchIcon />

              {isSubmitting
                ? "در حال بررسی سفارش..."
                : "پیگیری سفارش"}
            </button>
          </form>
        </section>

        {order && (
          <section className="mt-7 space-y-6">
            <div
              className={`rounded-[2rem] border p-6 sm:p-8 ${
                order.status ===
                "canceled"
                  ? "border-red-200 bg-red-50"
                  : "border-emerald-200 bg-emerald-50"
              }`}
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-sm text-slate-500">
                    وضعیت فعلی سفارش
                  </span>

                  <h2
                    className={`mt-2 text-2xl font-black ${
                      order.status ===
                      "canceled"
                        ? "text-red-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {order.status_label}
                  </h2>
                </div>

                <div className="rounded-2xl bg-white px-5 py-4 shadow-sm">
                  <span className="block text-xs text-slate-500">
                    شماره سفارش
                  </span>

                  <strong className="mt-1 block text-lg">
                    #
                    {new Intl.NumberFormat(
                      "fa-IR"
                    ).format(order.id)}
                  </strong>
                </div>
              </div>
            </div>

            {order.status !==
              "canceled" && (
              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-black">
                  مراحل سفارش
                </h2>

                <div className="mt-8 grid gap-5 sm:grid-cols-4">
                  {orderSteps.map(
                    (step, index) => {
                      const isCompleted =
                        index <=
                        currentStepIndex;

                      return (
                        <div
                          key={step.value}
                          className="relative"
                        >
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-full ${
                              isCompleted
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {isCompleted ? (
                              <CheckIcon />
                            ) : (
                              <span className="font-black">
                                {new Intl.NumberFormat(
                                  "fa-IR"
                                ).format(
                                  index + 1
                                )}
                              </span>
                            )}
                          </div>

                          <h3
                            className={`mt-3 text-sm font-black ${
                              isCompleted
                                ? "text-blue-700"
                                : "text-slate-400"
                            }`}
                          >
                            {step.title}
                          </h3>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-[2rem] border border-slate-200 bg-white p-6">
                <h2 className="text-xl font-black">
                  اطلاعات سفارش
                </h2>

                <dl className="mt-6 grid gap-4 text-sm">
                  <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <dt className="text-slate-500">
                      نام خریدار
                    </dt>

                    <dd className="font-bold">
                      {order.full_name}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <dt className="text-slate-500">
                      مقصد
                    </dt>

                    <dd className="font-bold">
                      {order.province}،{" "}
                      {order.city}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <dt className="text-slate-500">
                      تاریخ ثبت
                    </dt>

                    <dd className="font-bold">
                      {formatDate(
                        order.created_at
                      )}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">
                      مبلغ نهایی
                    </dt>

                    <dd className="text-lg font-black">
                      {formatPrice(
                        order.total_amount
                      )}{" "}
                      تومان
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-[2rem] border border-slate-200 bg-white p-6">
                <h2 className="text-xl font-black">
                  وضعیت پرداخت
                </h2>

                <div
                  className={`mt-6 rounded-2xl p-5 ${
                    order.is_paid
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  <strong className="text-lg">
                    {order.is_paid
                      ? "پرداخت موفق"
                      : "پرداخت نشده"}
                  </strong>

                  <p className="mt-2 text-sm leading-7">
                    {order.is_paid
                      ? `زمان پرداخت: ${formatDate(
                          order.paid_at
                        )}`
                      : "برای این سفارش پرداخت موفقی ثبت نشده است."}
                  </p>
                </div>

                {order.payment_reference && (
                  <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                    <span className="block text-xs text-slate-500">
                      شماره پیگیری پرداخت
                    </span>

                    <strong
                      dir="ltr"
                      className="mt-2 block break-all text-left text-sm"
                    >
                      {
                        order.payment_reference
                      }
                    </strong>
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
              <div className="rounded-[2rem] border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                    <TruckIcon />
                  </span>

                  <div>
                    <h2 className="text-xl font-black">
                      اطلاعات ارسال
                    </h2>

                    <span className="text-sm text-slate-500">
                      روش، هزینه و وضعیت مرسوله
                    </span>
                  </div>
                </div>

                <dl className="mt-6 grid gap-4 text-sm">
                  <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <dt className="text-slate-500">
                      روش ارسال
                    </dt>

                    <dd className="font-black">
                      {
                        order.shipping_method_label
                      }
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <dt className="text-slate-500">
                      مبلغ کالاها
                    </dt>

                    <dd className="font-bold">
                      {formatPrice(
                        order.subtotal_amount
                      )}{" "}
                      تومان
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <dt className="text-slate-500">
                      هزینه ارسال
                    </dt>

                    <dd
                      className={`font-black ${
                        Number(
                          order.shipping_cost
                        ) === 0
                          ? "text-emerald-600"
                          : ""
                      }`}
                    >
                      {Number(
                        order.shipping_cost
                      ) === 0
                        ? "رایگان"
                        : `${formatPrice(
                            order.shipping_cost
                          )} تومان`}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">
                      مبلغ نهایی
                    </dt>

                    <dd className="text-lg font-black text-blue-700">
                      {formatPrice(
                        order.total_amount
                      )}{" "}
                      تومان
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 border-t border-slate-100 pt-6">
                  {hasShipmentInformation ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span className="block text-xs font-bold text-emerald-700">
                            کد رهگیری مرسوله
                          </span>

                          <strong
                            dir="ltr"
                            className="mt-2 block break-all text-left text-lg text-emerald-900"
                          >
                            {
                              shipmentTrackingCode
                            }
                          </strong>
                        </div>

                        <button
                          type="button"
                          onClick={
                            handleCopyShipmentCode
                          }
                          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-3 text-xs font-black text-emerald-700 shadow-sm transition hover:bg-emerald-100"
                        >
                          {copyState ===
                          "success" ? (
                            <CheckIcon className="h-4 w-4" />
                          ) : (
                            <CopyIcon />
                          )}

                          {copyState ===
                          "success"
                            ? "کپی شد"
                            : "کپی"}
                        </button>
                      </div>

                      <div className="mt-4 border-t border-emerald-200 pt-4">
                        <span className="text-xs text-emerald-700">
                          زمان ارسال
                        </span>

                        <strong className="mt-1 block text-sm text-emerald-900">
                          {formatDate(
                            order.shipped_at
                          )}
                        </strong>
                      </div>

                      {copyState ===
                        "error" && (
                        <p className="mt-3 text-xs font-bold text-red-600">
                          کپی خودکار انجام
                          نشد. کد را به‌صورت
                          دستی انتخاب کنید.
                        </p>
                      )}
                    </div>
                  ) : order.status ===
                    "canceled" ? (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold leading-7 text-red-700">
                      این سفارش لغو شده و
                      مرسوله‌ای برای آن ارسال
                      نشده است.
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-700">
                      <strong className="block">
                        سفارش هنوز ارسال نشده
                        است.
                      </strong>

                      <span className="mt-1 block">
                        پس از تحویل سفارش به
                        شرکت حمل، کد مرسوله و
                        زمان ارسال در این بخش
                        نمایش داده می‌شود.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                    <PackageIcon />
                  </span>

                  <div>
                    <h2 className="text-xl font-black">
                      محصولات سفارش
                    </h2>

                    <span className="text-sm text-slate-500">
                      {new Intl.NumberFormat(
                        "fa-IR"
                      ).format(
                        order.items.length
                      )}{" "}
                      قلم محصول
                    </span>
                  </div>
                </div>

                <div className="mt-6 divide-y divide-slate-100">
                  {order.items.map(
                    (item, index) => (
                      <div
                        key={`${item.product_name}-${index}`}
                        className="grid gap-3 py-5 sm:grid-cols-[1fr_auto] sm:items-center"
                      >
                        <div>
                          <strong className="block">
                            {
                              item.product_name
                            }
                          </strong>

                          <span className="mt-2 block text-sm text-slate-500">
                            تعداد:{" "}
                            {new Intl.NumberFormat(
                              "fa-IR"
                            ).format(
                              item.quantity
                            )}
                            {" × "}
                            {formatPrice(
                              item.unit_price
                            )}{" "}
                            تومان
                          </span>
                        </div>

                        <span className="font-black">
                          {formatPrice(
                            item.line_total
                          )}{" "}
                          تومان
                        </span>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-center">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:text-blue-600"
              >
                بازگشت به محصولات
                <ArrowIcon />
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}