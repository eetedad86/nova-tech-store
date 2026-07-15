"use client";

import { useRef, useState } from "react";

type CartProduct = {
  id: number;
  name: string;
  price: string;
  image_url: string | null;
  stock: number;
};

type CartItem = CartProduct & {
  quantity: number;
};

type AddToCartButtonProps = {
  product: CartProduct;
};

const CART_STORAGE_KEY = "nova-tech-cart";

function readCart(): CartItem[] {
  const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);

  if (!savedCart) {
    return [];
  }

  try {
    const parsedCart = JSON.parse(savedCart);

    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch {
    window.localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

export default function AddToCartButton({
  product,
}: AddToCartButtonProps) {
  const [added, setAdded] = useState(false);
  const isLocked = useRef(false);

    function handleAddToCart() {
    if (product.stock <= 0 || isLocked.current) {
        return;
    }

    isLocked.current = true;

    const cart = readCart();

    const existingProduct = cart.find(
      (item) => item.id === product.id
    );

    if (existingProduct) {
      existingProduct.quantity = Math.min(
        existingProduct.quantity + 1,
        product.stock
      );
    } else {
      cart.push({
        ...product,
        quantity: 1,
      });
    }

    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(cart)
    );

    window.dispatchEvent(new Event("cart-updated"));

    setAdded(true);

    window.setTimeout(() => {
    setAdded(false);
    isLocked.current = false;
    }, 1500);
  }

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={product.stock === 0 || added}
        className={`h-14 w-full rounded-2xl px-8 font-black text-white transition ${
            product.stock === 0
            ? "cursor-not-allowed bg-slate-300"
            : added
                ? "cursor-not-allowed bg-emerald-600"
                : "bg-slate-950 hover:bg-blue-600"
        }`}
        >
        {product.stock === 0
            ? "این محصول ناموجود است"
            : added
            ? "به سبد خرید اضافه شد"
            : "افزودن به سبد خرید"}
        </button>

      <p
        aria-live="polite"
        className="mt-3 min-h-6 text-center text-sm font-bold text-emerald-600"
      >
        {added
          ? "محصول با موفقیت در سبد خرید ذخیره شد."
          : ""}
      </p>
    </div>
  );
}