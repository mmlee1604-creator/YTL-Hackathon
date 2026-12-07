// Public endpoints need no token; authenticated requests send the active demo or Supabase token.
(function () {
  const localApiHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const defaultApiBase = localApiHost
    ? 'http://localhost:8787/api'
    : 'https://jomworklah.onrender.com/api';
  const base = String(window.JKL_API_BASE || defaultApiBase).replace(/\/+$/, '');
  const TIMEOUT_MS = 15000;
  // Generating a roadmap can include an AI step, so it gets longer than a normal request.
  const SLOW_TIMEOUT_MS = 45000;
  // Live resume parsing (ILMU or DeepSeek OCR) can take up to 3 minutes on the backend.
  const UPLOAD_TIMEOUT_MS = 185000;

  class ApiError extends Error {
    constructor(message, { status = 0, code = 'NETWORK_ERROR' } = {}) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.code = code;
    }
  }

  async function request(method, path, { body, token, multipart = false, timeoutMs } = {}) {
    const resolvedTimeout = timeoutMs ?? (
      multipart || path.startsWith('/parse-resume')
        ? UPLOAD_TIMEOUT_MS
        : (method === 'POST' && path === '/me/roadmap' ? SLOW_TIMEOUT_MS : TIMEOUT_MS)
    );
    let response;
    try {
      response = await fetch(base + path, {
        method,
        headers: {
          ...(body === undefined || multipart ? {} : { 'content-type': 'application/json' }),
          ...(token ? { authorization: 'Bearer ' + token } : {})
        },
        body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(resolvedTimeout)
      });
    } catch (error) {
      const timedOut = error && (error.name === 'TimeoutError' || error.name === 'AbortError');
      throw new ApiError(timedOut ? 'The server took too long to respond.' : 'Could not reach the server at ' + base + '.');
    }
    if (response.status === 204) return null;
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      // A non-JSON body is reported with the HTTP status below.
    }
    if (!response.ok) {
      throw new ApiError(payload?.error?.message || 'Request failed (HTTP ' + response.status + ').', {
        status: response.status,
        code: payload?.error?.code || 'HTTP_' + response.status
      });
    }
    return payload;
  }

  window.jklApi = {
    base,
    ApiError,
    get: (path, options) => request('GET', path, options),
    post: (path, body, options) => request('POST', path, { ...options, body }),
    upload: (path, file, { token } = {}) => {
      const body = new FormData();
      body.append('file', file, file.name);
      return request('POST', path, { body, token, multipart: true });
    },
    // Authenticated file download: fetches the blob, pulls the server-suggested
    // filename, and triggers a browser save. JSON error bodies surface as ApiError.
    download: async (path, { token } = {}) => {
      let response;
      try {
        response = await fetch(base + path, {
          headers: token ? { authorization: 'Bearer ' + token } : {},
          signal: AbortSignal.timeout(TIMEOUT_MS)
        });
      } catch (error) {
        const timedOut = error && (error.name === 'TimeoutError' || error.name === 'AbortError');
        throw new ApiError(timedOut ? 'The server took too long to respond.' : 'Could not reach the server at ' + base + '.');
      }
      if (!response.ok) {
        let payload = null;
        try {
          payload = await response.json();
        } catch {
          // non-JSON error body
        }
        throw new ApiError(payload?.error?.message || 'Download failed (HTTP ' + response.status + ').', {
          status: response.status,
          code: payload?.error?.code || 'HTTP_' + response.status
        });
      }
      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition') || '';
      const match = disposition.match(/filename="?([^";]+)"?/);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = match ? match[1] : 'download.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    },
    put: (path, body, options) => request('PUT', path, { ...options, body }),
    patch: (path, body, options) => request('PATCH', path, { ...options, body }),
    delete: (path, options) => request('DELETE', path, options)
  };
})();
