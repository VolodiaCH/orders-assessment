import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Product } from "@orders/shared";
import { fetchProducts } from "../api/products";
import { ProductsContext } from "./products-context";

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Failed to load products.";
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    fetchProducts()
      .then((freshProducts) => {
        if (!isActive) {
          return;
        }
        setProducts(freshProducts);
        setError(null);
      })
      .catch((err: unknown) => {
        if (isActive) {
          setError(toErrorMessage(err));
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    try {
      const freshProducts = await fetchProducts();
      setProducts(freshProducts);
      setError(null);
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({ products, isLoading, error, refetch }),
    [products, isLoading, error, refetch],
  );

  return (
    <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
  );
}
