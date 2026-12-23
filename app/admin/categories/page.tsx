"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { csrfFetch } from "@/lib/csrf-client";

interface Category { id: string; name: string; slug: string; description: string | null }

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    const response = await fetch("/api/categories", { credentials: "same-origin", cache: "no-store" });
    const data = await response.json();
    if (response.ok) setCategories(data.categories ?? []);
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/categories", { credentials: "same-origin", cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setCategories(data.categories ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function createCategory(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await csrfFetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create category.");
      setName("");
      setDescription("");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create category.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="space-y-6">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Taxonomy</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-charcoal">Categories & filters</h1>
        <p className="mt-1 text-sm text-muted">Manage scholarship categories and filter taxonomy.</p>
      </section>
      <form onSubmit={createCategory} className="card grid gap-4 p-5 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="category-name" className="label">Category name</label>
          <input id="category-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="STEM" className="input" />
        </div>
        <div>
          <label htmlFor="category-description" className="label">Description</label>
          <input id="category-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Science and technology awards" className="input" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary btn-sm"><Plus className="h-4 w-4" /> Add category</button>
      </form>
      {error ? <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-[12px] text-danger">{error}</div> : null}
      {categories.length === 0 ? (
        <div className="card p-10 text-center text-[13px] text-muted">No categories have been created yet.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <div key={category.id} className="card p-5">
              <h2 className="font-display text-sm font-bold text-charcoal">{category.name}</h2>
              <p className="mt-1 text-[12px] text-muted">{category.description || "No description"}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
