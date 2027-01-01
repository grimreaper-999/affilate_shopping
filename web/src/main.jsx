import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Link, useParams, useSearchParams } from 'react-router-dom';
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { api, auth } from './api.js';
import './index.css';

function useLoad(fn, key) {
  const [state, set] = useState({});
  useEffect(() => {
    let live = true;
    set({});
    fn().then((data) => live && set({ data }), (e) => live && set({ error: e.message }));
    return () => { live = false; };
  }, [key]);
  return state;
}
const Status = ({ error }) => <p role="status">{error || 'Loading. A sleeping server can take a minute.'}</p>;
const Picture = ({ p }) => p.imageUrl
  ? <img src={p.imageUrl} alt={p.title} className="aspect-3/4 w-full object-cover" />
  : <div className="grid aspect-3/4 place-items-center bg-slate-500/20">No image</div>;

function Search({ add }) {
  const [params, setParams] = useSearchParams();
  const { data, error } = useLoad(() => api.products(params), params.toString());
  const lists = useLoad(() => Promise.all(['categories', 'brands', 'retailers'].map(api.list)), '');
  const page = Number(params.get('page') || 1);
  const go = (n) => { const next = new URLSearchParams(params); next.set('page', n); setParams(next); };
  const submit = (e) => {
    e.preventDefault();
    setParams([...new FormData(e.target)].filter(([, v]) => v));
  };
  return <>
    <h1>Shop</h1>
    <form key={params + String(!!lists.data)} onSubmit={submit} className="flex flex-wrap gap-2">
      <input name="q" aria-label="Search" placeholder="Search" defaultValue={params.get('q') || ''} />
      {['category', 'brand', 'retailer'].map((name, i) =>
        <select key={name} name={name} aria-label={name} defaultValue={params.get(name) || ''}>
          <option value="">Any {name}</option>
          {lists.data?.[i].map((v) => <option key={v.name ?? v}>{v.name ?? v}</option>)}
        </select>)}
      {['minPrice', 'maxPrice'].map((name) =>
        <input key={name} name={name} type="number" min="0" className="w-32" aria-label={name} placeholder={name === 'minPrice' ? 'Min price' : 'Max price'} defaultValue={params.get(name) || ''} />)}
      <button>Search</button>
    </form>
    {!data ? <Status error={error} /> : <>
      <p className="my-2">{data.total ? `${data.total} products` : 'No products match. Try fewer filters.'}</p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data.items.map((p) => <article key={p.id} className="min-w-0">
          <Link to={`/product/${p.id}`}><Picture p={p} /><h2 className="line-clamp-2 font-semibold">{p.title}</h2></Link>
          <p>{p.brand}</p>
          {p.lowestPrice != null && <p>{p.currency} {p.lowestPrice} at {p.retailer}</p>}
          <button onClick={() => add(p)}>Add to outfit</button>
        </article>)}
      </div>
      <nav className="my-4 flex items-center gap-3">
        <button disabled={page <= 1} onClick={() => go(page - 1)}>Previous</button>
        <span>Page {page} of {data.totalPages || 1}</span>
        <button disabled={page >= data.totalPages} onClick={() => go(page + 1)}>Next</button>
      </nav>
    </>}
  </>;
}

function Product({ add }) {
  const { id } = useParams();
  const { data: p, error } = useLoad(() => api.product(id), id);
  if (!p) return <Status error={error} />;
  return <div className="grid gap-4 md:grid-cols-2">
    <Picture p={p} />
    <div><h1>{p.title}</h1><p>{p.brand}</p>
      <button onClick={() => add(p)}>Add to outfit</button>
      {p.offers.map((o) => <p key={o.id} className="my-3">
        {o.currency} {o.price} at {o.retailer} · {o.inStock ? 'In stock' : 'Out of stock'} · Updated {new Date(o.updatedAt).toLocaleDateString()}{' '}
        <a className="underline" href={api.buyUrl(o.id)} target="_blank" rel="noopener">Buy</a>
      </p>)}
    </div>
  </div>;
}

function Outfits({ user, board, setBoard }) {
  const [version, setVersion] = useState(0);
  const [msg, setMsg] = useState('');
  const { data, error } = useLoad(() => (user ? api.outfits() : Promise.resolve([])), `${user?.uid}${version}`);
  const move = (i, by) => {
    const items = [...board.items];
    [items[i], items[i + by]] = [items[i + by], items[i]];
    setBoard({ ...board, items });
  };
  const save = async (e) => {
    e.preventDefault();
    try {
      await api.saveOutfit(board.id, { name: board.name, productIds: board.items.map((p) => p.id) });
      setBoard({ name: '', items: [] }); setMsg('Outfit saved'); setVersion(version + 1);
    } catch (err) { setMsg(err.message); }
  };
  return <>
    <h1>{board.id ? 'Edit outfit' : 'New outfit'}</h1>
    {!board.items.length && <p>Add products from the shop.</p>}
    <ol>{board.items.map((p, i) => <li key={p.id} className="my-2 flex flex-wrap items-center gap-2">
      <span className="grow">{p.title}</span>
      <button aria-label={`Move ${p.title} up`} disabled={!i} onClick={() => move(i, -1)}>↑</button>
      <button aria-label={`Move ${p.title} down`} disabled={i === board.items.length - 1} onClick={() => move(i, 1)}>↓</button>
      <button onClick={() => setBoard({ ...board, items: board.items.filter((x) => x.id !== p.id) })}>Remove</button>
    </li>)}</ol>
    <form onSubmit={save} className="flex flex-wrap gap-2">
      <input required maxLength="100" aria-label="Outfit name" placeholder="Outfit name" value={board.name} onChange={(e) => setBoard({ ...board, name: e.target.value })} />
      <button disabled={!user || !board.items.length}>Save outfit</button>
      {board.id && <button type="button" onClick={() => setBoard({ name: '', items: [] })}>Cancel</button>}
    </form>
    <p role="status">{msg}</p>
    <h1>Saved outfits</h1>
    {!user ? <p>Sign in to save and see outfits.</p> : !data ? <Status error={error} /> : data.map((o) =>
      <p key={o.id} className="my-2">{o.name}: {o.items.map((i) => i.product.title).join(', ')}{' '}
        <button onClick={() => setBoard({ id: o.id, name: o.name, items: o.items.map((i) => i.product) })}>Open and edit</button></p>)}
  </>;
}

const Privacy = () => <>
  <h1>Privacy</h1>
  <p>Google sign-in gives us your name, email address and account ID, which we store to keep your outfits.</p>
  <p>We record clicks on Buy links.</p>
  <p>We may earn a commission when you buy through our links.</p>
</>;

function App() {
  const [user, setUser] = useState(null);
  const [board, setBoard] = useState({ name: '', items: [] });
  const [note, setNote] = useState('');
  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); if (!u) setBoard({ name: '', items: [] }); }), []);
  const add = (p) => {
    if (board.items.some((x) => x.id === p.id)) return setNote('Already in your outfit');
    if (board.items.length >= 10) return setNote('An outfit holds up to 10 products');
    setBoard({ ...board, items: [...board.items, p] });
    setNote(`Added ${p.title}`);
  };
  const toggle = () => (user ? signOut(auth) : signInWithPopup(auth, new GoogleAuthProvider())).catch((e) => setNote(e.message));
  return <HashRouter>
    <div className="mx-auto max-w-5xl p-4">
      <header className="flex flex-wrap items-center gap-4 border-b pb-3">
        <strong className="grow text-xl">Outfit Rail</strong>
        <nav className="flex gap-4"><Link to="/">Shop</Link><Link to="/outfits">Outfits ({board.items.length})</Link></nav>
        <button onClick={toggle}>{user ? 'Sign out' : 'Sign in'}</button>
      </header>
      <p className="text-sm">Demo products only. We may earn a commission from Buy links.</p>
      <p role="status">{note}</p>
      <main>
        <Routes>
          <Route path="/" element={<Search add={add} />} />
          <Route path="/product/:id" element={<Product add={add} />} />
          <Route path="/outfits" element={<Outfits user={user} board={board} setBoard={setBoard} />} />
          <Route path="/privacy" element={<Privacy />} />
        </Routes>
      </main>
      <footer className="mt-8 border-t pt-3"><Link to="/privacy">Privacy and affiliate disclosure</Link></footer>
    </div>
  </HashRouter>;
}
createRoot(document.getElementById('root')).render(<App />);
