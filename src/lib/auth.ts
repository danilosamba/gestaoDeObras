
export function isTokenExpired(token: string): boolean {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    
    // Decode base64url to base64 and then to string
    const base64Url = parts[1];
    let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    
    // Add padding if necessary
    while (base64.length % 4) {
      base64 += '=';
    }

    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    const payload = JSON.parse(jsonPayload);
    
    if (!payload.exp) return false;
    
    // exp is in seconds, Date.now() is in milliseconds
    // We check if the token has already expired or is about to expire in the next 5 seconds
    // to be safe against minor latency.
    return (payload.exp * 1000) < (Date.now() + 5000);
  } catch (e) {
    console.error('Error decoding token:', e);
    // If we can't decode it, don't proactively say it's expired
    // Let the 401 interceptor handle it if it's actually invalid
    return false;
  }
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  // Use window.location to ensure we leave the current application state
  window.location.href = '/login';
}
