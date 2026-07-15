"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type CartItem = {
  id: number;
  name: string;
  price: string;
  image_url: string | null;
  stock: number;
  quantity: number;
};

const CART_STORAGE_KEY = "nova-tech-cart";

function readCartCount() {
  const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);

  if (!savedCart) {
    return 0;
  }

  try {
    const cart: CartItem[] = JSON.parse(savedCart);

    if (!Array.isArray(cart)) {
      return 0;
    }

    return cart.reduce(
      (total, item) => total + item.quantity,
      0
    );
  } catch {
    return 0;
  }
}

export default function HeaderCartButton() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    function updateCartCount() {
      setCount(readCartCount());
    }

    updateCartCount();

    window.addEventListener(
      "cart-updated",
      updateCartCount
    );

    window.addEventListener(
      "storage",
      updateCartCount
    );

    return () => {
      window.removeEventListener(
        "cart-updated",
        updateCartCount
      );

      window.removeEventListener(
        "storage",
        updateCartCount
      );
    };
  }, []);

  return (
    <Link
      href="/cart"
      aria-label="مشاهده سبد خرید"
      title="سبد خرید"
      className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white transition hover:bg-blue-600"
    >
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

      {count > 0 && (
        <span className="absolute -left-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold ring-2 ring-white">
          {new Intl.NumberFormat("fa-IR").format(count)}
        </span>
      )}
    </Link>
  );
}