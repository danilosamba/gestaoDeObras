
import { logout } from './auth';

const { fetch: originalFetch } = window;

window.fetch = async (...args) => {
  const [resource, config] = args;

  const response = await originalFetch(resource, config);

  if (response.status === 401) {
    const url = typeof resource === 'string'
      ? resource
      : resource instanceof URL
        ? resource.href
        : resource.url;

    // Don't logout if we are already on the login page or attempting to login
    if (!url.includes('/api/auth/login') && !window.location.pathname.includes('/login')) {
      logout();
    }
  }

  return response;
};
