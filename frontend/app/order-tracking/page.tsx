import { Suspense } from "react";

import OrderTrackingClient from "./OrderTrackingClient";


function OrderTrackingLoading() {
  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-slate-50 px-4"
    >
      <section className="w-full max-w-lg rounded-[2rem] border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/40">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

        <p className="mt-5 font-bold text-slate-500">
          در حال آماده‌سازی صفحه پیگیری سفارش...
        </p>
      </section>
    </main>
  );
}


export default function OrderTrackingPage() {
  return (
    <Suspense
      fallback={
        <OrderTrackingLoading />
      }
    >
      <OrderTrackingClient />
    </Suspense>
  );
}