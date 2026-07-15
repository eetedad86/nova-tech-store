"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { apiUrl } from "../../../../lib/api";

type PaymentSuccess = {
  status: "success";
  order_id: number;
  tracking_code: string;
  total_amount: string;
  reference_id: string;
};

function formatPrice(value: string) {
  return new Intl.NumberFormat("fa-IR").format(
    Number(value)
  );
}

function getErrorMessage(data: unknown) {
  if (
    data &&
    typeof data === "object" &&
    "detail" in data &&
    typeof data.detail === "string"
  ) {
    return data.detail;
  }

  return "عملیات پرداخت انجام نشد.";
}

export default function MockPaymentPage() {
  const params = useParams<{
    token: string;
  }>();

  const token = params.token;

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);

  const [payment, setPayment] =
    useState<PaymentSuccess | null>(null);

  async function submitPayment(
    result: "success" | "failed"
  ) {
    if (isSubmitting) {
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(
        apiUrl(`/payments/mock/${token}/verify/`),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            result,
          }),
        }
      );

      const data: unknown = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data)
        );
      }

      if (result === "failed") {
        setFailed(true);
        return;
      }

      const successData =
        data as PaymentSuccess;

      window.localStorage.removeItem(
        "nova-tech-cart"
      );

      window.dispatchEvent(
        new Event("cart-updated")
      );

      setPayment(successData);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "پرداخت انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (payment) {
    const trackingPageUrl =
      `/order-tracking?tracking_code=${encodeURIComponent(
        payment.tracking_code
      )}`;

    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10"
      >
        <section className="w-full max-w-xl rounded-[2rem] border border-emerald-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-4xl font-black text-emerald-600">
            ✓
          </div>

          <h1 className="mt-6 text-3xl font-black">
            پرداخت موفق بود
          </h1>

          <p className="mt-3 text-slate-500">
            سفارش شما با موفقیت پرداخت و ثبت شد.
          </p>

          <div className="mt-7 grid gap-4 rounded-2xl bg-slate-50 p-5 text-right">
            <div>
              <span className="text-xs text-slate-400">
                شماره سفارش
              </span>

              <strong className="mt-1 block">
                {new Intl.NumberFormat(
                  "fa-IR"
                ).format(payment.order_id)}
              </strong>
            </div>

            <div>
              <span className="text-xs text-slate-400">
                مبلغ پرداخت‌شده
              </span>

              <strong className="mt-1 block">
                {formatPrice(
                  payment.total_amount
                )}{" "}
                تومان
              </strong>
            </div>

            <div>
              <span className="text-xs text-slate-400">
                شماره پیگیری پرداخت
              </span>

              <strong
                dir="ltr"
                className="mt-1 block break-all text-left text-blue-600"
              >
                {payment.reference_id}
              </strong>
            </div>

            <div>
              <span className="text-xs text-slate-400">
                کد پیگیری سفارش
              </span>

              <strong
                dir="ltr"
                className="mt-1 block break-all text-left text-sm"
              >
                {payment.tracking_code}
              </strong>
            </div>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Link
              href={trackingPageUrl}
              className="inline-flex h-13 items-center justify-center rounded-2xl bg-blue-600 px-6 font-black text-white transition hover:bg-blue-700"
            >
              پیگیری این سفارش
            </Link>

            <Link
              href="/"
              className="inline-flex h-13 items-center justify-center rounded-2xl bg-slate-950 px-6 font-black text-white transition hover:bg-slate-800"
            >
              بازگشت به فروشگاه
            </Link>
          </div>

          <p className="mt-5 text-xs leading-6 text-slate-400">
            کد پیگیری سفارش را برای مراجعات بعدی
            نگه دارید.
          </p>
        </section>
      </main>
    );
  }

  if (failed) {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10"
      >
        <section className="w-full max-w-xl rounded-[2rem] border border-red-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-4xl font-black text-red-600">
            ×
          </div>

          <h1 className="mt-6 text-3xl font-black">
            پرداخت ناموفق بود
          </h1>

          <p className="mt-3 leading-7 text-slate-500">
            وجهی پرداخت نشده و محصولات همچنان داخل
            سبد خرید شما قرار دارند.
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Link
              href="/cart"
              className="inline-flex h-13 items-center justify-center rounded-2xl bg-slate-950 px-6 font-black text-white transition hover:bg-slate-800"
            >
              بازگشت به سبد خرید
            </Link>

            <Link
              href="/"
              className="inline-flex h-13 items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 font-black text-slate-700 transition hover:bg-slate-50"
            >
              صفحه اصلی
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10"
    >
      <section className="w-full max-w-xl overflow-hidden rounded-[2rem] bg-white shadow-2xl">
        <div className="bg-blue-700 px-7 py-8 text-white">
          <span className="text-sm text-blue-200">
            درگاه پرداخت آزمایشی
          </span>

          <h1 className="mt-2 text-2xl font-black">
            شبیه‌ساز درگاه بانکی
          </h1>
        </div>

        <div className="p-7">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-700">
            این صفحه فقط برای توسعه و آزمایش است و
            هیچ پول واقعی جابه‌جا نمی‌شود.
          </div>

          <div className="mt-7 grid gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() =>
                submitPayment("success")
              }
              className="h-14 rounded-2xl bg-emerald-600 px-6 font-black text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? "در حال بررسی..."
                : "شبیه‌سازی پرداخت موفق"}
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() =>
                submitPayment("failed")
              }
              className="h-14 rounded-2xl border border-red-200 bg-red-50 px-6 font-black text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              شبیه‌سازی پرداخت ناموفق
            </button>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold leading-7 text-red-600">
              {error}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}