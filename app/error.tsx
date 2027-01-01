"use client";

export default function ErrorPage() {
  return (
    <main className="mx-auto max-w-xl space-y-6 p-6 py-16">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p>We could not load this page. Please check your connection and try again.</p>
      <button onClick={() => window.location.reload()} className="btn w-full">Try again</button>
    </main>
  );
}
