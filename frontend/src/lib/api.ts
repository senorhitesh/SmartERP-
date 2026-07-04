const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface User {
  id: string;
  email: string;
  name?: string;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export function getAuthToken(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('smarterp_token');
  }
  return null;
}

export function setAuthSession(session: AuthSession) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('smarterp_token', session.access_token);
    localStorage.setItem('smarterp_refresh', session.refresh_token);
    localStorage.setItem('smarterp_user', JSON.stringify(session.user));
  }
}

export function clearAuthSession() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('smarterp_token');
    localStorage.removeItem('smarterp_refresh');
    localStorage.removeItem('smarterp_user');
    localStorage.removeItem('smarterp_company_id');
  }
}

export function getSavedUser(): User | null {
  if (typeof window !== 'undefined') {
    const userStr = localStorage.getItem('smarterp_user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function getSelectedCompanyId(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('smarterp_company_id');
  }
  return null;
}

export function setSelectedCompanyId(companyId: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('smarterp_company_id', companyId);
  }
}

export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = getAuthToken();
  const companyId = getSelectedCompanyId();
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  if (companyId) {
    headers.set('X-Company-ID', companyId);
  }
  
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail = 'An error occurred';
    try {
      const errorJson = await response.json();
      if (errorJson.detail) {
        if (typeof errorJson.detail === 'string') {
          errorDetail = errorJson.detail;
        } else if (Array.isArray(errorJson.detail)) {
          // Format validation errors (e.g. from Pydantic)
          errorDetail = errorJson.detail
            .map((err: any) => {
              const field = err.loc ? err.loc.filter((l: any) => l !== 'body').join('.') : '';
              return `${field ? field + ': ' : ''}${err.msg}`;
            })
            .join(', ');
        } else if (typeof errorJson.detail === 'object') {
          errorDetail = JSON.stringify(errorJson.detail);
        }
      } else {
        errorDetail = errorJson.message || errorDetail;
      }
    } catch {
      errorDetail = response.statusText;
    }
    
    // Auto logout on 401 Unauthorized
    if (response.status === 401 && endpoint !== '/auth/login') {
      clearAuthSession();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    
    throw new Error(errorDetail);
  }

  // Handle empty or 204 responses
  if (response.status === 204) {
    return null;
  }

  return response.json();
}
