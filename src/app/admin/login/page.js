

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminLogin() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  return (
  <main className="admin-login-page">
      <form className="admin-login-card" onSubmit={handleLogin}>
        <a href="/" className="admin-logo">
          slotly<span>.</span>
        </a>

        <p className="admin-login-label">ADMIN PORTAL</p>
        <h1>Welcome back</h1>
        <p className="admin-login-description">
          Sign in to manage your appointments and services.
        </p>

        <label>Email address</label>
        <input
          type="email"
          placeholder="admin@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label>Password</label>
        <input
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {errorMessage && (
          <p className="admin-login-error">{errorMessage}</p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in →"}
        </button>

        <a href="/" className="admin-login-back">
          ← Back to website
        </a>
      </form>
    </main>
  );
}
