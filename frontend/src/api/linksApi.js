// CONCEPT: async/await
// Every call to the backend goes through request(), so error handling lives in one place.
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function request(path, options = {}) {
  // `await` pauses THIS function until the network answers; the browser stays
  // responsive because the wait happens outside the JavaScript thread.
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (res.status === 204) return null; // DELETE has no body

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Throwing here makes the caller's try/catch handle it, just like a sync error.
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

// Same thing with .then() chains, for comparison (not used):
//   fetch(url).then(res => res.json()).then(data => ...).catch(err => ...)

export const getLinks = (params) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== false));
  return request(`/links?${new URLSearchParams(clean)}`);
};
export const createLink = (body) => request('/links', { method: 'POST', body: JSON.stringify(body) });
export const updateLink = (id, body) => request(`/links/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
export const deleteLink = (id) => request(`/links/${id}`, { method: 'DELETE' });
export const refreshPreview = (id) => request(`/links/${id}/refresh-preview`, { method: 'POST' });
export const importLinks = (urls) => request('/links/import', { method: 'POST', body: JSON.stringify({ urls }) });
export const getTags = () => request('/tags');
