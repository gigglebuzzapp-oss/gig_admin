import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// Get the base URL from environment or use default
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://gig-bak1.onrender.com'; // Always use backend URL

// Ensure we're using the correct backend URL
if (!API_BASE_URL.includes('gig-bak1.onrender.com')) {
  console.error('❌ Wrong API URL detected:', API_BASE_URL);
  console.error('❌ Expected: https://gig-bak1.onrender.com');
}

// Debug: Log the API base URL
console.log('🔍 queryClient API_BASE_URL:', API_BASE_URL);
console.log('🔍 queryClient VITE_API_BASE_URL env:', import.meta.env.VITE_API_BASE_URL);

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const token = localStorage.getItem("token");
  // Ensure the URL is absolute by combining base URL with the endpoint
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
  
  console.log('🔍 apiRequest - Original URL:', url);
  console.log('🔍 apiRequest - Full URL:', fullUrl);
  
  const res = await fetch(fullUrl, {
    method,
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    mode: 'cors',
    cache: 'no-cache',
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const token = localStorage.getItem("token");
    const url = queryKey[0] as string;
    // Ensure the URL is absolute by combining base URL with the endpoint
    const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
    
    const res = await fetch(fullUrl, {
      mode: 'cors',
      cache: 'no-cache',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
