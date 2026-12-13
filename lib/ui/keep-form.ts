import { startTransition, type FormEvent } from "react";

/**
 * Submits a form to a `useActionState` action without React's automatic reset, so
 * what the user typed stays on screen (after an error, and after saving).
 */
export function keepValues(dispatch: (form: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => dispatch(form));
  };
}
