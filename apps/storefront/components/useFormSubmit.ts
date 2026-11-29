"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * Wires up a server action so that the form is NOT cleared on an error.
 * (React 19 resets the fields after a `<form action>` – annoying after a failed submission.)
 */
export function useFormSubmit<State>(
  action: (previous: Awaited<State>, form: FormData) => Promise<State>,
  initialState: Awaited<State>,
) {
  const [state, dispatch, pending] = useActionState<State, FormData>(action, initialState);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => dispatch(form));
  }

  return { state, pending, onSubmit };
}
