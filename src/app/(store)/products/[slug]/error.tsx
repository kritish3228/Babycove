"use client";

import { StorefrontError } from "@/components/storefront/storefront-error";

export default function ProductError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <StorefrontError retry={retry} title="We couldn’t load this product" />;
}
