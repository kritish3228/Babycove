"use client";

import type { FormEvent } from "react";
import { useFormStatus } from "react-dom";

type DeleteAddressAction = (formData: FormData) => Promise<void>;

export function DeleteAddressForm({
  action,
  returnTo,
  selectedAddressId,
}: {
  action: DeleteAddressAction;
  returnTo: "addresses" | "checkout";
  selectedAddressId: string | null;
}) {
  function confirmDeletion(event: FormEvent<HTMLFormElement>) {
    if (
      !window.confirm(
        "Are you sure you want to delete this address? This action cannot be undone.",
      )
    ) {
      event.preventDefault();
    }
  }

  return (
    <form
      action={action}
      className="address-delete-form"
      onSubmit={confirmDeletion}
    >
      <input name="returnTo" type="hidden" value={returnTo} />
      <input
        name="selectedAddressId"
        type="hidden"
        value={selectedAddressId ?? ""}
      />
      <DeleteAddressButton />
    </form>
  );
}

function DeleteAddressButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="address-delete-button"
      disabled={pending}
      type="submit"
    >
      {pending ? "Deleting…" : "Delete address"}
    </button>
  );
}
