import Link from "next/link";
import { notFound } from "next/navigation";

import { apiUrl } from "../../../lib/api";
import AddToCartButton from "./AddToCartButton";
import ProductGallery from "./ProductGallery";


type ProductImage = {
  id: number;
  image_url: string;
  alt_text: string;
  sort_order: number;
};


type Product = {
  id: number;
  name: string;
  category_name: string;
  short_description: string;
  description: string;
  price: string;
  old_price: string | null;
  stock: number;
  discount_percent: number;
  image_url: string | null;
  images: ProductImage[];
  is_featured: boolean;
};


function formatPrice(value: string | null) {
  if (!value) {
    return "";
  }

  return new Intl.NumberFormat("fa-IR").format(
    Number(value)
  );
}


async function getProduct(id: string): Promise<Product> {
  const response = await fetch(
    apiUrl(`/products/${id}/`),
    {
      cache: "no-store",
    }
  );

  if (response.status === 404) {
    notFound();
  }

  if (!response.ok) {
    throw new Error(
      `دریافت محصول با خطا مواجه شد: ${response.status}`
    );
  }

  return response.json();
}


export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(id);

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 px-4 py-10 text-slate-950"
    >
      <div className="mx-auto max-w-7xl">
        <Link
          href="/"
          className="mb-7 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-blue-600"
        >
          بازگشت به فروشگاه
        </Link>

        <section className="grid gap-8 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/50 lg:grid-cols-2 lg:p-10">
          <ProductGallery
            productName={product.name}
            mainImage={product.image_url}
            images={product.images ?? []}
            discountPercent={product.discount_percent}
          />

          <div className="flex flex-col justify-center">
            <span className="text-sm font-bold text-blue-600">
              {product.category_name}
            </span>

            <h1 className="mt-4 text-3xl font-black leading-[1.5] sm:text-4xl">
              {product.name}
            </h1>

            {product.short_description && (
              <p className="mt-5 leading-8 text-slate-500">
                {product.short_description}
              </p>
            )}

            <div className="mt-8 border-y border-slate-100 py-6">
              {product.old_price && (
                <del className="block text-sm text-slate-400">
                  {formatPrice(product.old_price)} تومان
                </del>
              )}

              <div className="mt-2">
                <strong className="text-3xl font-black">
                  {formatPrice(product.price)}
                </strong>

                <span className="mr-2 text-sm text-slate-500">
                  تومان
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-2xl bg-slate-50 p-4">
              <span className="text-sm text-slate-500">
                وضعیت موجودی
              </span>

              <span
                className={`text-sm font-black ${
                  product.stock > 0
                    ? "text-emerald-600"
                    : "text-red-500"
                }`}
              >
                {product.stock > 0
                  ? `${new Intl.NumberFormat("fa-IR").format(
                      product.stock
                    )} عدد موجود`
                  : "ناموجود"}
              </span>
            </div>

            <AddToCartButton
              product={{
                id: product.id,
                name: product.name,
                price: product.price,
                image_url: product.image_url,
                stock: product.stock,
              }}
            />

            <div className="mt-6 grid grid-cols-2 gap-3 text-center text-xs text-slate-500 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 p-4">
                ضمانت اصالت کالا
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                پرداخت امن
              </div>

              <div className="col-span-2 rounded-2xl border border-slate-200 p-4 sm:col-span-1">
                ارسال سریع
              </div>
            </div>
          </div>
        </section>

        {product.description && (
          <section className="mt-8 rounded-[2rem] border border-slate-200 bg-white p-6 lg:p-10">
            <h2 className="text-2xl font-black">
              معرفی و توضیحات محصول
            </h2>

            <p className="mt-5 whitespace-pre-line leading-9 text-slate-600">
              {product.description}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}