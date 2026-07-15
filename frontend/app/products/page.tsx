import { apiUrl } from "../../lib/api";
import ProductsExplorer from "./ProductsExplorer";

type Product = {
  id: number;
  name: string;
  category_name: string;
  short_description: string;
  price: string;
  old_price: string | null;
  stock: number;
  discount_percent: number;
  image_url: string | null;
  is_featured: boolean;
};

type ProductsPageProps = {
  searchParams: Promise<{
    category?: string | string[];
  }>;
};

async function getProducts(): Promise<{
  products: Product[];
  loadError: string;
}> {
  try {
    const response = await fetch(
      apiUrl("/products/"),
      {
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        `خطای دریافت محصولات: ${response.status}`
      );
    }

    const products: Product[] =
      await response.json();

    return {
      products,
      loadError: "",
    };
  } catch (error) {
    console.error(
      "دریافت محصولات انجام نشد:",
      error
    );

    return {
      products: [],
      loadError:
        "ارتباط با سرور فروشگاه برقرار نشد. چند لحظه بعد دوباره تلاش کنید.",
    };
  }
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const resolvedSearchParams =
    await searchParams;

  const categoryParameter =
    resolvedSearchParams.category;

  const initialCategory =
    typeof categoryParameter === "string"
      ? categoryParameter
      : "all";

  const { products, loadError } =
    await getProducts();

  return (
    <ProductsExplorer
      key={initialCategory}
      initialProducts={products}
      loadError={loadError}
      initialCategory={initialCategory}
    />
  );
}