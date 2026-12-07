
import { logout } from './auth';

const { fetch: originalFetch } = window;

window.fetch = async (...args) => {
  const [resource, config] = args;
  
  let response;
  try {
    response = await originalFetch(resource, config);
  } catch (error) {
    // If the fetch itself fails (network error), just rethrow
    throw error;
  }

  if (response.status === 401) {
    const url = typeof resource === 'string' 
      ? resource 
      : resource instanceof URL 
        ? resource.href 
        : resource.url;
    
    // Only intercept 401s from our own API and ignore the login endpoint
    const isInternalApi = url.startsWith('/api/') || url.includes(window.location.origin + '/api/');
    const isLoginEndpoint = url.includes('/api/auth/login') || url.includes('/api/login');

    if (isInternalApi && !isLoginEndpoint && !window.location.pathname.includes('/login')) {
      logout();
    }
  }

  return response;
};
