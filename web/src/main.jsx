import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Link, NavLink, useParams, useSearchParams } from 'react-router-dom';
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { api, auth } from './api.js';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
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
const money = (amount, currency) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: currency || 'INR', maximumFractionDigits: Number(amount) % 1 ? 2 : 0,
}).format(amount);
const title = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Line drawings for products that have no photo yet
const drawings = {
  women: 'M48 18c3 6 21 6 24 0l8 4-8 26 20 62c-18 9-46 9-64 0l20-62-8-26z',
  men: 'M46 20c4 9 24 9 28 0l24 10 10 34-18 5-4-12v59H34V57l-4 12-18-5 10-34z',
  trousers: 'M36 16h48l8 104H70L60 50 50 120H28zM37 28h46',
  footwear: 'M14 62c14 4 25-2 30-14 8 14 26 20 46 23 13 2 18 8 18 19H14zM14 80h94M52 58l8-8M62 65l8-8',
  accessories: 'M30 52h60l7 64H23zM44 66V40c0-22 32-22 32 0v26',
  other: 'M60 52v-8c0-5 9-5 9-13a9 9 0 0 0-18 0M60 52l48 30c5 3 3 10-3 10H15c-6 0-8-7-3-10z',
};
// The product name says more than the category (jeans are not a shirt)
const drawingFor = (p) => drawings[/jeans|trouser|pant|chino|jogger/i.test(p.title) ? 'trousers' : /shirt|tee|top/i.test(p.title) ? 'men' : p.category] || drawings.other;
function Picture({ p, className = 'aspect-4/5' }) {
  if (p.imageUrl) return <img src={p.imageUrl} alt={p.title} className={`${className} w-full rounded-lg bg-panel object-cover`} />;
  return <div className={`${className} grid w-full place-items-center rounded-lg bg-panel`}>
    <svg viewBox="0 0 120 130" aria-hidden="true" className="w-3/5 fill-none stroke-soft" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={drawingFor(p)} />
    </svg>
  </div>;
}

const Status = ({ error }) => <p role="status" className="py-10 text-soft">
  {error ? `${error}. Reload the page to try again.` : 'Loading. The first visit can take a minute while the server wakes.'}
</p>;

const AddButton = ({ p, board, add, className = '' }) => {
  const added = board.items.some((x) => x.id === p.id);
  return <button className={`btn ${className}`} disabled={added} onClick={() => add(p)}>{added ? 'In your outfit' : 'Add to outfit'}</button>;
};

function Search({ board, add }) {
  const [params, setParams] = useSearchParams();
  const { data, error } = useLoad(() => api.products(params), params.toString());
  const lists = useLoad(() => Promise.all(['categories', 'brands', 'retailers'].map(api.list)), '');
  const page = Number(params.get('page') || 1);
  const go = (n) => { const next = new URLSearchParams(params); next.set('page', n); setParams(next); };
  const submit = (e) => {
    e.preventDefault();
    setParams([...new FormData(e.target)].filter(([, v]) => v));
  };
  const category = params.get('category') || '';
  const pick = (value) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set('category', value); else next.delete('category');
    setParams(next);
  };
  return <>
    <h1 className="max-w-2xl pt-8 text-4xl leading-none font-extrabold tracking-tight sm:text-6xl">Compare prices, then hang the outfit together.</h1>
    <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Category">
      {['', ...(lists.data?.[0] || [])].map((c) =>
        <button key={c} className={`btn ${c === category ? 'bg-ink text-wall' : ''}`} aria-pressed={c === category} onClick={() => pick(c)}>{c ? title(c) : 'Everything'}</button>)}
    </div>
    <form key={params + String(!!lists.data)} onSubmit={submit} className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-[2fr_1fr_1fr_7rem_7rem_auto]">
      <input type="hidden" name="category" value={category} />
      <input name="q" className="field col-span-2 md:col-span-1" aria-label="Search" placeholder="Search by name or brand" defaultValue={params.get('q') || ''} />
      {[['brand', 'Any brand', 1], ['retailer', 'Any store', 2]].map(([name, any, i]) =>
        <select key={name} name={name} className="field" aria-label={title(name)} defaultValue={params.get(name) || ''}>
          <option value="">{any}</option>
          {lists.data?.[i].map((v) => <option key={v.name ?? v}>{v.name ?? v}</option>)}
        </select>)}
      {[['minPrice', 'Min ₹'], ['maxPrice', 'Max ₹']].map(([name, label]) =>
        <input key={name} name={name} type="number" min="0" className="field" aria-label={label} placeholder={label} defaultValue={params.get(name) || ''} />)}
      <button className="btn btn-main col-span-2 md:col-span-1">Search</button>
    </form>
    {!data ? <Status error={error} /> : <>
      <p className="mt-8 mb-3 text-sm text-soft">{data.total ? `${data.total} ${data.total === 1 ? 'product' : 'products'}` : 'No products match. Try fewer filters.'}</p>
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 px-2.5 md:grid-cols-3 lg:grid-cols-4">
        {data.items.map((p) => <article key={p.id} className="hung flex min-w-0 flex-col">
          <Link to={`/product/${p.id}`} className="group block">
            <Picture p={p} />
            <h2 className="mt-3 line-clamp-2 text-lg leading-tight font-bold group-hover:underline">{p.title}</h2>
          </Link>
          <p className="text-sm text-soft">{p.brand}</p>
          <div className="mt-auto pt-3">
            {p.lowestPrice != null && <>
              <span className="tag">{money(p.lowestPrice, p.currency)}</span>
              <p className="mt-1 text-sm text-soft">at {p.retailer}</p>
            </>}
            <AddButton p={p} board={board} add={add} className="mt-3 w-full" />
          </div>
        </article>)}
      </div>
      {data.totalPages > 1 && <nav className="mt-10 flex items-center justify-center gap-4" aria-label="Pages">
        <button className="btn" disabled={page <= 1} onClick={() => go(page - 1)}>Previous</button>
        <span className="text-sm">Page {page} of {data.totalPages}</span>
        <button className="btn" disabled={page >= data.totalPages} onClick={() => go(page + 1)}>Next</button>
      </nav>}
    </>}
  </>;
}

function Product({ board, add }) {
  const { id } = useParams();
  const { data: p, error } = useLoad(() => api.product(id), id);
  if (!p) return <Status error={error} />;
  const best = p.offers.find((o) => o.inStock);
  return <div className="grid gap-8 pt-8 md:grid-cols-[2fr_3fr]">
    <div className="hung mx-2.5 self-start"><Picture p={p} /></div>
    <div>
      <h1 className="text-4xl leading-none font-extrabold tracking-tight sm:text-5xl">{p.title}</h1>
      <p className="mt-2 text-soft">{p.brand}</p>
      <AddButton p={p} board={board} add={add} className="mt-5" />
      <h2 className="mt-10 text-xl font-bold">Prices</h2>
      {!p.offers.length && <p className="mt-2 text-soft">No store lists this yet.</p>}
      <ul className="mt-3 divide-y divide-steel/30 rounded-lg bg-panel">
        {p.offers.map((o) => <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
          <div className="grow">
            <p className="font-semibold">{o.retailer}</p>
            <p className="text-sm text-soft">{o.inStock ? 'In stock' : 'Out of stock'}, updated {new Date(o.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
            {o === best && p.offers.length > 1 && <p className="text-sm font-semibold text-cobalt">Lowest price in stock</p>}
          </div>
          <span className={o === best ? 'tag' : 'font-display text-lg font-bold'}>{money(o.price, o.currency)}</span>
          <a className={`btn ${o === best ? 'btn-main' : ''}`} href={api.buyUrl(o.id)} target="_blank" rel="noopener">Buy<span className="sr-only"> at {o.retailer}</span></a>
        </li>)}
      </ul>
    </div>
  </div>;
}

function Outfits({ user, board, setBoard, signIn }) {
  const [version, setVersion] = useState(0);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const { data, error } = useLoad(() => (user ? api.outfits() : Promise.resolve([])), `${user?.uid}${version}`);
  const move = (i, by) => {
    const items = [...board.items];
    [items[i], items[i + by]] = [items[i + by], items[i]];
    setBoard({ ...board, items });
  };
  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg('');
    try {
      await api.saveOutfit(board.id, { name: board.name, productIds: board.items.map((p) => p.id) });
      setBoard({ name: '', items: [] }); setMsg('Outfit saved'); setVersion(version + 1);
    } catch (err) { setMsg(err.message); }
    setSaving(false);
  };
  const small = 'btn px-3 py-1';
  return <>
    <h1 className="pt-8 text-4xl font-extrabold tracking-tight sm:text-5xl">{board.id ? 'Edit outfit' : 'New outfit'}</h1>
    {!board.items.length
      ? <div className="hung mx-2.5 mt-6"><p className="py-6 text-center text-soft">The rail is empty. <Link className="font-semibold text-cobalt underline" to="/">Pick something from the shop</Link>.</p></div>
      : <ol className="mt-6 flex snap-x gap-5 overflow-x-auto px-2.5 pb-3">
        {board.items.map((p, i) => <li key={p.id} className="hung settle w-40 shrink-0 snap-start">
          <Picture p={p} />
          <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-tight font-semibold">{p.title}</p>
          <div className="mt-2 flex gap-1">
            <button className={small} aria-label={`Move ${p.title} left`} disabled={!i} onClick={() => move(i, -1)}>←</button>
            <button className={small} aria-label={`Move ${p.title} right`} disabled={i === board.items.length - 1} onClick={() => move(i, 1)}>→</button>
            <button className={`${small} grow`} aria-label={`Remove ${p.title}`} onClick={() => setBoard({ ...board, items: board.items.filter((x) => x.id !== p.id) })}>Remove</button>
          </div>
        </li>)}
      </ol>}
    <form onSubmit={save} className="mt-6 flex max-w-xl flex-wrap gap-2">
      <input required maxLength="100" className="field w-auto grow" aria-label="Outfit name" placeholder="Name this outfit" value={board.name} onChange={(e) => setBoard({ ...board, name: e.target.value })} />
      <button className="btn btn-main" disabled={!user || !board.items.length || saving}>{saving ? 'Saving' : 'Save outfit'}</button>
      {board.id && <button type="button" className="btn" onClick={() => setBoard({ name: '', items: [] })}>Cancel</button>}
    </form>
    <p role="status" className="mt-2 text-sm font-semibold">{msg}</p>

    <h2 className="mt-12 text-2xl font-bold">Saved outfits</h2>
    {!user ? <div className="mt-3"><p className="text-soft">Sign in to save outfits and see them again.</p><button className="btn mt-3" onClick={signIn}>Sign in with Google</button></div>
      : !data ? <Status error={error} />
      : !data.length ? <p className="mt-3 text-soft">Nothing saved yet.</p>
      : <ul className="mt-4 grid gap-4 md:grid-cols-2">{data.map((o) => <li key={o.id} className="rounded-2xl border border-steel/40 p-4">
        <div className="flex items-center gap-3">
          <h3 className="min-w-0 grow truncate font-display text-lg font-bold">{o.name}</h3>
          <button className={small} onClick={() => { setBoard({ id: o.id, name: o.name, items: o.items.map((i) => i.product) }); window.scrollTo(0, 0); }}>Edit</button>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {o.items.map((i) => <Link key={i.productId} to={`/product/${i.productId}`} title={i.product.title} aria-label={i.product.title}>
            <Picture p={i.product} className="aspect-square" />
          </Link>)}
        </div>
      </li>)}</ul>}
  </>;
}

function Admin() {
  const [days, setDays] = useState(30);
  const [version, setVersion] = useState(0);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const report = useLoad(() => api.clickReport(days), days);
  const broken = useLoad(() => api.brokenLinks(), version);
  const run = async (work) => {
    setBusy(true); setMsg('');
    try { setMsg(await work()); setVersion((v) => v + 1); } catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  const check = () => run(async () => {
    const r = await api.checkLinks();
    return `Checked ${r.checked} links: ${r.ok} working, ${r.broken} broken, ${r.unknown} could not be confirmed`;
  });
  const fix = (e, id) => {
    e.preventDefault();
    const url = new FormData(e.target).get('url');
    run(async () => { await api.fixLink(id, url); return 'Link saved. It will be checked again.'; });
  };
  return <div className="pt-8">
    <h1 className="text-4xl font-extrabold tracking-tight">Admin</h1>
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <h2 className="grow text-2xl font-bold">Buy clicks{report.data && `: ${report.data.total}`}</h2>
      <select className="field w-auto" aria-label="Period" value={days} onChange={(e) => setDays(Number(e.target.value))}>
        {[7, 30, 90, 365].map((d) => <option key={d} value={d}>Last {d} days</option>)}
      </select>
    </div>
    {!report.data ? <Status error={report.error} /> : <div className="mt-4 grid gap-4 md:grid-cols-3">
      {[['Store', report.data.byRetailer], ['Product', report.data.byProduct], ['Campaign', report.data.byCampaign]].map(([label, rows]) =>
        <table key={label} className="w-full self-start rounded-lg bg-panel text-sm">
          <thead><tr className="border-b border-steel/40"><th className="p-3 text-left">{label}</th><th className="p-3 text-right">Clicks</th></tr></thead>
          <tbody>{rows.length ? rows.map((r) => <tr key={r.productId ?? r.name}><td className="px-3 py-2 break-words">{r.name}</td><td className="px-3 py-2 text-right tabular-nums">{r.clicks}</td></tr>)
            : <tr><td className="px-3 py-2 text-soft" colSpan="2">No clicks yet</td></tr>}</tbody>
        </table>)}
    </div>}
    <div className="mt-12 flex flex-wrap items-center gap-3">
      <h2 className="grow text-2xl font-bold">Broken links</h2>
      <button className="btn btn-main" disabled={busy} onClick={check}>{busy ? 'Working' : 'Check next 20 links'}</button>
    </div>
    <p role="status" className="mt-2 text-sm font-semibold">{msg}</p>
    {!broken.data ? <Status error={broken.error} />
      : !broken.data.length ? <p className="mt-2 text-soft">No broken links found so far.</p>
      : <ul className="mt-3 grid gap-3">{broken.data.map((o) => <li key={o.id} className="rounded-lg bg-panel p-4">
        <p className="font-semibold">{o.product.title} at {o.retailer.name}</p>
        <p className="text-sm break-all text-soft">{o.linkHttpStatus ? `Error ${o.linkHttpStatus}: ` : ''}{o.affiliateUrl}</p>
        <form onSubmit={(e) => fix(e, o.id)} className="mt-2 flex flex-wrap gap-2">
          <input name="url" type="url" required pattern="https://.*" className="field w-auto grow" aria-label={`New link for ${o.product.title}`} placeholder="New https link" />
          <button className="btn" disabled={busy}>Save link</button>
        </form>
      </li>)}</ul>}
  </div>;
}

const Privacy = () => <div className="max-w-xl pt-8">
  <h1 className="text-4xl font-extrabold tracking-tight">Privacy</h1>
  <p className="mt-4">Google sign-in gives us your name, email address and account ID, which we store to keep your outfits.</p>
  <p className="mt-3">We record clicks on Buy links.</p>
  <p className="mt-3">We may earn a commission when you buy through our links.</p>
</div>;

function App() {
  const [user, setUser] = useState(null);
  const [board, setBoard] = useState({ name: '', items: [] });
  const [note, setNote] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  // Only hides the page; the server checks the role on every admin request
  useEffect(() => {
    let live = true;
    setIsAdmin(false);
    if (user) api.me().then((me) => live && setIsAdmin(me.role === 'ADMIN'), () => {});
    return () => { live = false; };
  }, [user?.uid]);
  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); if (!u) setBoard({ name: '', items: [] }); }), []);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(''), 3500);
    return () => clearTimeout(timer);
  }, [note]);
  const add = (p) => {
    if (board.items.length >= 10) return setNote('An outfit holds up to 10 products');
    setBoard({ ...board, items: [...board.items, p] });
    setNote(`Added ${p.title}`);
  };
  const toggle = () => (user ? signOut(auth) : signInWithPopup(auth, new GoogleAuthProvider())).catch((e) => setNote(e.message));
  const link = ({ isActive }) => `rounded-full px-3 py-2 text-sm font-semibold ${isActive ? 'bg-panel' : 'hover:underline'}`;
  return <HashRouter>
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
        <Link to="/" className="grow font-display text-2xl font-extrabold tracking-tight">Outfit Rail</Link>
        <nav className="order-last flex w-full gap-1 sm:order-none sm:w-auto" aria-label="Main">
          <NavLink to="/" end className={link}>Shop</NavLink>
          {isAdmin && <NavLink to="/admin" className={link}>Admin</NavLink>}
          <NavLink to="/outfits" className={link}>Outfits{board.items.length > 0 && <span className="ml-2 rounded-full bg-tag px-2 text-[#18213d]">{board.items.length}</span>}</NavLink>
        </nav>
        <button className="btn" onClick={toggle}>{user ? 'Sign out' : 'Sign in'}</button>
      </header>
      <main className="grow">
        <Routes>
          <Route path="/" element={<Search board={board} add={add} />} />
          <Route path="/product/:id" element={<Product board={board} add={add} />} />
          <Route path="/outfits" element={<Outfits user={user} board={board} setBoard={setBoard} signIn={toggle} />} />
          {isAdmin && <Route path="/admin" element={<Admin />} />}
          <Route path="/privacy" element={<Privacy />} />
        </Routes>
      </main>
      <footer className="mt-16 border-t border-steel/40 py-6 text-sm text-soft">
        <p>These are demo products. We may earn a commission from Buy links.</p>
        <Link className="underline" to="/privacy">Privacy and affiliate disclosure</Link>
      </footer>
    </div>
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center px-4">
      {note && <p className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-wall">{note}</p>}
    </div>
  </HashRouter>;
}
createRoot(document.getElementById('root')).render(<App />);
