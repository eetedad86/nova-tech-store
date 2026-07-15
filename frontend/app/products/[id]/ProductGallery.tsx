"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

type ProductImage = {
  id: number;
  image_url: string;
  alt_text: string;
  sort_order: number;
};

type ProductGalleryProps = {
  productName: string;
  mainImage: string | null;
  images: ProductImage[];
  discountPercent: number;
};

type GalleryImage = {
  id: string;
  url: string;
  alt: string;
};

export default function ProductGallery({
  productName,
  mainImage,
  images,
  discountPercent,
}: ProductGalleryProps) {
  const allImages = useMemo<GalleryImage[]>(() => {
    const result: GalleryImage[] = [];

    if (mainImage) {
      result.push({
        id: "main-image",
        url: mainImage,
        alt: productName,
      });
    }

    images.forEach((image) => {
      const imageAlreadyExists = result.some(
        (item) => item.url === image.image_url
      );

      if (image.image_url && !imageAlreadyExists) {
        result.push({
          id: String(image.id),
          url: image.image_url,
          alt: image.alt_text || productName,
        });
      }
    });

    return result;
  }, [mainImage, images, productName]);

  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectedImage =
    allImages[selectedIndex] ?? allImages[0] ?? null;

  return (
    <div className="min-w-0">
      <div className="relative min-h-[350px] overflow-hidden rounded-[1.75rem] bg-slate-100 lg:min-h-[520px]">
        {selectedImage ? (
          <Image
            src={selectedImage.url}
            alt={selectedImage.alt}
            fill
            priority
            unoptimized
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-contain p-5"
          />
        ) : (
          <div className="flex min-h-[350px] items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 lg:min-h-[520px]">
            <span className="font-bold text-slate-400">
              تصویر محصول
            </span>
          </div>
        )}

        {discountPercent > 0 && (
          <span className="absolute right-5 top-5 z-10 rounded-full bg-red-500 px-4 py-2 text-sm font-black text-white shadow-lg">
            {new Intl.NumberFormat("fa-IR").format(
              discountPercent
            )}
            ٪ تخفیف
          </span>
        )}
      </div>

      {allImages.length > 1 && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
          {allImages.map((image, index) => {
            const isSelected = selectedIndex === index;

            return (
              <button
                key={image.id}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`نمایش تصویر ${index + 1} محصول`}
                aria-pressed={isSelected}
                className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-white transition ${
                  isSelected
                    ? "border-blue-600 shadow-md"
                    : "border-slate-200 hover:border-slate-400"
                }`}
              >
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  unoptimized
                  sizes="80px"
                  className="object-cover p-1"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}