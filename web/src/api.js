import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
const firebaseConfig = {
  apiKey: "AIzaSyB-EV_IauMjFVZgtBHVoqU3tFJ7dsD-9jc",
  authDomain: "affiliate-shoping-10d71.firebaseapp.com",
  projectId: "affiliate-shoping-10d71",
  storageBucket: "affiliate-shoping-10d71.firebasestorage.app",
  messagingSenderId: "800258330025",
  appId: "1:800258330025:web:4b1e593f6d1392f59086b8",
  measurementId: "G-MJMRV7HXRB"
};

export const auth = getAuth(initializeApp(firebaseConfig));
export const API = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000' : 'https://outfit-api-uy03.onrender.com');

async function request(path, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json' };
  await auth.authStateReady();
  if (auth.currentUser) headers.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
  const res = await fetch(API + path, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}
export const api = {
  products: (query) => request(`/api/products?${query}`),
  product: (id) => request(`/api/products/${id}`),
  list: (name) => request(`/api/${name}`),
  me: () => request('/api/me'),
  clickReport: (days) => request(`/api/admin/reports/clicks?days=${days}`),
  brokenLinks: () => request('/api/admin/links/broken'),
  checkLinks: () => request('/api/admin/links/check', 'POST'),
  fixLink: (offerId, affiliateUrl) => request(`/api/admin/offers/${offerId}`, 'PATCH', { affiliateUrl }),
  outfits: () => request('/api/outfits'),
  saveOutfit: (id, body) => request(id ? `/api/outfits/${id}` : '/api/outfits', id ? 'PATCH' : 'POST', body),
  buyUrl: (offerId) => `${API}/api/out/${offerId}`,
};
