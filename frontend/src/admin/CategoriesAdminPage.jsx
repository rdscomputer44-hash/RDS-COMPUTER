import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth as useClerkAuth } from '@clerk/react';
import api, { getErrorMessage, invalidateApiCache } from '../services/api.js';

export default function CategoriesAdminPage() {
  const { getToken, isLoaded } = useClerkAuth();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const token = await getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const { data } = await api.get('/categories', { headers });
      setCategories(data);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, [getToken]);

  useEffect(() => {
    if (isLoaded) load();
  }, [isLoaded, load]);

  function reset() {
    setName('');
    setDescription('');
    setEditing(null);
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication session expired. Please sign in again.');
      const headers = { Authorization: `Bearer ${token}` };
      if (editing) await api.put(`/categories/${editing}`, { name, description }, { headers });
      else await api.post('/categories', { name, description }, { headers });
      invalidateApiCache();
      reset();
      await load();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function startEdit(category) {
    setEditing(category._id);
    setName(category.name);
    setDescription(category.description || '');
  }

  async function remove(category) {
    if (!window.confirm(`Delete category “${category.name}”? Categories with products cannot be deleted.`))
      return;
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication session expired. Please sign in again.');
      await api.delete(`/categories/${category._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      invalidateApiCache();
      setError('');
      await load();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-400">
          Store Organization
        </span>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-white">Categories</h1>
        <p className="mt-1 text-xs text-slate-400">
          Create and organize the collections your customers browse.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <form className="glass-card h-fit rounded-2xl p-6" onSubmit={submit}>
          <h2 className="font-display text-base font-bold text-white">
            {editing ? 'Edit Category' : 'New Category'}
          </h2>
          <div className="mt-4 space-y-4">
            <label className="block text-xs font-semibold text-slate-300">
              Category name
              <input
                required
                minLength="2"
                maxLength="60"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-300">
              Description (optional)
              <textarea
                rows="3"
                maxLength="240"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
              />
            </label>
          </div>
          <div className="mt-5 flex gap-2.5">
            <button className="btn-primary-tech py-2.5 text-xs" disabled={busy}>
              <Plus size={15} />
              <span>{busy ? 'Saving…' : editing ? 'Save Changes' : 'Add Category'}</span>
            </button>
            {editing && (
              <button type="button" onClick={reset} className="btn-ghost-tech py-2.5 text-xs">
                <X size={15} />
                <span>Cancel</span>
              </button>
            )}
          </div>
        </form>

        <section className="glass-card rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-display text-base font-bold text-white">All Categories</h2>
            <span className="text-xs text-slate-400">{categories.length} total</span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {categories.map((category) => (
              <article key={category._id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-white">{category.name}</div>
                  <div className="truncate text-[11px] text-slate-400">
                    {category.description || category.slug}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(category)}
                    aria-label={`Edit ${category.name}`}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(category)}
                    aria-label={`Delete ${category.name}`}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:border-rose-400/40 hover:text-rose-300"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {!categories.length && (
            <div className="py-10 text-center text-xs text-slate-400">No categories yet.</div>
          )}
        </section>
      </div>
    </div>
  );
}
