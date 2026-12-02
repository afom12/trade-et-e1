"use client";

import type { ComponentProps } from "react";

/** A filter <select> that applies itself as soon as the visitor picks a value. */
export function AutoSubmitSelect(props: Omit<ComponentProps<"select">, "onChange">) {
  return <select {...props} onChange={(event) => event.currentTarget.form?.requestSubmit()} />;
}
