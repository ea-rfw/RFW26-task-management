"use client";

import { useActionState } from "react";
import { signIn } from "./actions";
import "@/styles/rfw.css";

/* Styled from the same tokens as the app so signing in doesn't look like a
   different product from the thing behind it. */
export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, null);

  return (
    <main className="login">
      <form className="login-card" action={action}>
        <div className="login-mark" aria-hidden="true">✨</div>
        <h1 className="login-title">RFW Task Space</h1>
        <p className="login-sub">A calm home base for the team&apos;s tasks.</p>

        <label className="login-label" htmlFor="username">Name</label>
        <input
          id="username"
          name="username"
          className="login-input"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="e.g. Nataly"
          required
          autoFocus
        />

        <label className="login-label" htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          className="login-input"
          autoComplete="current-password"
          required
        />

        {state?.error && (
          <p className="login-error" role="alert">{state.error}</p>
        )}

        <button className="btn btn-primary login-go" type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
