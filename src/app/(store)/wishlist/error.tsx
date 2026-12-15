"use client";

import { StorefrontError } from "@/components/storefront/storefront-error";

export default function WishlistError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <StorefrontError retry={retry} title="We couldn’t load your wishlist" />
  );
}
