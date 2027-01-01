import { API, firebaseConfig } from './config.js';

const $ = (s) => document.querySelector(s);
const el = (tag, text = '', props = {}) => Object.assign(document.createElement(tag), { textContent: text, ...props });
const picked = new Map();
let page = 1, auth = null;

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth?.currentUser) headers.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
const run = async (fn) => {
  try { await fn(); } catch (e) { $('#msg').textContent = e.message; }
};

async function load() {
  $('#msg').textContent = 'Loading. A free server can take a minute to wake up.';
  const query = new URLSearchParams([...new FormData($('#filters'))].filter(([, v]) => v));
  query.set('page', page);
  const { items, total, totalPages } = await api(`/api/products?${query}`);
  $('#msg').textContent = total ? `${total} products` : 'No products match. Try fewer filters.';
  $('#products').replaceChildren(...items.map(card));
  $('#page').textContent = `Page ${page} of ${totalPages || 1}`;
  $('#prev').disabled = page <= 1;
  $('#next').disabled = page >= totalPages;
}

function card(p) {
  const box = el('article');
  if (p.imageUrl) box.append(el('img', '', { src: p.imageUrl, alt: p.title }));
  const offers = el('div');
  box.append(
    el('h3', p.title), el('p', p.brand || ''),
    el('button', 'See prices', { onclick: () => run(async () => {
      const full = await api(`/api/products/${p.id}`);
      offers.replaceChildren(...full.offers.map((o) => {
        const line = el('p', `${o.currency} ${o.price} at ${o.retailer}${o.inStock ? '' : ' (out of stock)'} `);
        line.append(el('a', 'Buy', { href: `${API}/api/out/${o.id}`, target: '_blank', rel: 'noopener' }));
        return line;
      }));
    }) }),
    el('button', 'Add to outfit', { onclick: () => {
      if (picked.size >= 10) { $('#msg').textContent = 'An outfit holds up to 10 products.'; return; }
      picked.set(p.id, p.title); showPicked();
    } }),
    offers,
  );
  return box;
}

function showPicked() {
  $('#picked').replaceChildren(...[...picked].map(([id, title]) => {
    const li = el('li', `${title} `);
    li.append(el('button', 'Remove', { onclick: () => { picked.delete(id); showPicked(); } }));
    return li;
  }));
}

async function loadOutfits() {
  const list = await api('/api/outfits');
  $('#outfits').replaceChildren(...list.map((o) =>
    el('li', `${o.name}: ${(o.items || []).map((i) => i.product.title).join(', ')}`)));
}

$('#filters').onsubmit = (e) => { e.preventDefault(); page = 1; run(load); };
$('#prev').onclick = () => { page--; run(load); };
$('#next').onclick = () => { page++; run(load); };
$('#save').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    if (!auth?.currentUser) throw new Error('Sign in to save an outfit.');
    if (!picked.size) throw new Error('Add at least one product first.');
    await api('/api/outfits', { method: 'POST', body: JSON.stringify({ name: e.target.elements.name.value, productIds: [...picked.keys()] }) });
    picked.clear(); showPicked(); e.target.reset();
    $('#msg').textContent = 'Outfit saved';
    await loadOutfits();
  });
};

run(async () => {
  for (const name of ['category', 'brand', 'retailer']) {
    const plural = name === 'category' ? 'categories' : `${name}s`;
    for (const v of await api(`/api/${plural}`)) {
      $(`[name=${name}]`).append(el('option', v.name ?? v, { value: v.name ?? v }));
    }
  }
  await load();
});

run(async () => {
  if (!firebaseConfig.apiKey) { $('#auth').disabled = true; $('#auth').title = 'Add Firebase settings in config.js'; return; }
  const base = 'https://www.gstatic.com/firebasejs/10.14.1';
  const { initializeApp } = await import(`${base}/firebase-app.js`);
  const fb = await import(`${base}/firebase-auth.js`);
  auth = fb.getAuth(initializeApp(firebaseConfig));
  $('#auth').onclick = () => run(() => auth.currentUser ? fb.signOut(auth) : fb.signInWithPopup(auth, new fb.GoogleAuthProvider()));
  fb.onAuthStateChanged(auth, (user) => {
    $('#auth').textContent = user ? 'Sign out' : 'Sign in';
    if (user) run(loadOutfits);
    else $('#outfits').replaceChildren(el('li', 'Sign in to see your outfits.'));
  });
});
