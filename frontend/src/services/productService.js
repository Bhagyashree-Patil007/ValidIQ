import api from './api.js';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Axios sets a default JSON content type. FormData must omit that header so
// the browser can add the multipart boundary itself.
function multipartConfig() {
  return {
    transformRequest: [
      (data, headers) => {
        if (typeof FormData !== 'undefined' && data instanceof FormData) {
          if (headers && typeof headers.delete === 'function') {
            headers.delete('Content-Type');
          } else if (headers) {
            delete headers['Content-Type'];
          }
        }
        return data;
      },
    ],
  };
}

export function getProductImageUrl(imagePath) {
  if (!imagePath) {
    return '';
  }

  if (/^https?:\/\//i.test(imagePath)) {
    return imagePath;
  }

  const origin = API_BASE_URL.replace(/\/api\/?$/, '');
  const normalized = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  return `${origin}${normalized}`;
}

export async function createProduct(formData) {
  const { data } = await api.post('/products', formData, multipartConfig());
  return data;
}

export async function getMyProducts() {
  const { data } = await api.get('/products/mine');
  return data;
}

export async function getFounderAnalytics(filters = {}, { signal } = {}) {
  const params = {};
  for (const key of ['productId', 'category', 'from', 'to', 'granularity']) {
    if (filters[key]) {
      params[key] = filters[key];
    }
  }

  const { data } = await api.get('/founder/analytics', { params, signal });
  return data;
}

export async function getDiscoverableProducts({
  search = '',
  category = '',
  page = 1,
  limit = 12,
  signal,
} = {}) {
  const params = { page, limit };
  if (search.trim()) {
    params.q = search.trim();
  }
  if (category) {
    params.category = category;
  }

  const { data } = await api.get('/products/discover', { params, signal });
  return data;
}

export async function getDiscoverableProductById(productId, { signal } = {}) {
  const { data } = await api.get(`/products/discover/${productId}`, { signal });
  return data;
}

export async function getMyProductVote(productId, { signal } = {}) {
  const { data } = await api.get(`/products/${productId}/vote`, { signal });
  return data;
}

export async function saveMyProductVote(productId, vote) {
  const { data } = await api.put(`/products/${productId}/vote`, { vote });
  return data;
}

export async function getMyProductFeedback(productId, { signal } = {}) {
  const { data } = await api.get(`/products/${productId}/feedback/mine`, { signal });
  return data;
}

export async function createProductFeedback(productId, feedback) {
  const { data } = await api.post(`/products/${productId}/feedback`, { feedback });
  return data;
}

export async function updateProductFeedback(feedbackId, feedback) {
  const { data } = await api.patch(`/products/feedback/${feedbackId}`, { feedback });
  return data;
}

export async function deleteProductFeedback(feedbackId) {
  const { data } = await api.delete(`/products/feedback/${feedbackId}`);
  return data;
}

export async function getProductValidation(productId, { signal } = {}) {
  const { data } = await api.get(`/products/${productId}/validation`, { signal });
  return data;
}

export async function getProductInsights(productId, { signal } = {}) {
  const { data } = await api.get(`/products/${productId}/insights`, {
    signal,
    timeout: 40000,
  });
  return data;
}

export async function downloadProductValidationReport(productId, { signal } = {}) {
  const { data } = await api.get(`/products/${productId}/report.pdf`, {
    responseType: 'blob',
    signal,
    timeout: 45000,
  });
  return data;
}

export async function getProductById(productId) {
  const { data } = await api.get(`/products/${productId}`);
  return data;
}

export async function updateProduct(productId, formData) {
  const { data } = await api.put(`/products/${productId}`, formData, multipartConfig());
  return data;
}

export async function deleteProduct(productId) {
  const { data } = await api.delete(`/products/${productId}`);
  return data;
}
