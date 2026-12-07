const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api/public';
const adminBaseUrl = import.meta.env.VITE_ADMIN_API_BASE_URL || baseUrl.replace(/\/public$/, '');
let csrfToken = '';

export async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.error?.message || 'Something went wrong. Please try again.');
  return body;
}

export function getVehicles(params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null));
  return request(`/vehicles${query.size ? `?${query}` : ''}`);
}

export const getVehicle = (id) => request(`/vehicles/${id}`);
export const sendEnquiry = (data) => request('/buyer-enquiries', { method: 'POST', body: JSON.stringify(data) });
export const getTrackedBuyerEnquiry = (trackingToken) => request('/buyer-enquiries/track', {
  headers: { Authorization: `Bearer ${trackingToken}` },
});

async function adminRequest(path, options = {}) {
  const response = await fetch(`${adminBaseUrl}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}), ...(options.headers || {}) },
    ...options,
  });
  const body = await response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.error?.message || 'The admin request could not be completed.');
  return body;
}

export async function adminLogin(email, password) { const data = await adminRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); csrfToken = data.csrfToken; return data.user; }
export async function adminMe() { const data = await adminRequest('/auth/me'); csrfToken = data.csrfToken; return data.user; }
export const adminLogout = () => adminRequest('/auth/logout', { method: 'POST' });
export const getAdminListings = () => adminRequest('/ecommerce-admin/listings');
export const createAdminListing = (data) => adminRequest('/ecommerce-admin/listings', { method: 'POST', body: JSON.stringify(data) });
export const updateAdminListing = (id, data) => adminRequest(`/ecommerce-admin/listings/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const getAdminEnquiries = () => adminRequest('/ecommerce-admin/buyer-enquiries');
export const updateAdminEnquiry = (id, data) => adminRequest(`/ecommerce-admin/buyer-enquiries/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
