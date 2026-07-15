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

type Props = {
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

export default function ProductCardCartButton({ product }: Props) {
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
    <button
      type="button"
      onClick={handleAddToCart}
      disabled={product.stock === 0 || added}
      aria-label={`افزودن ${product.name} به سبد خرید`}
      title={
        product.stock > 0
          ? "افزودن به سبد خرید"
          : "محصول ناموجود است"
      }
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white transition ${
  product.stock === 0
    ? "cursor-not-allowed bg-slate-300"
    : added
      ? "cursor-not-allowed bg-emerald-600"
      : "bg-slate-950 hover:bg-blue-600"
}`}
    >
      {added ? (
        <span className="text-xl font-black">✓</span>
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L20 7H6" />
          <circle cx="9.5" cy="20" r="1" />
          <circle cx="17.5" cy="20" r="1" />
        </svg>
      )}
    </button>
  );
}