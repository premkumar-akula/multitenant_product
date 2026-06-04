const API_BASE = import.meta.env.VITE_API_URL ?? "";

function getToken(): string | null {
  return localStorage.getItem("token");
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data as T;
}

export type AuthUser = {
  userId: string;
  organizationId: string;
  orgId: string;
  schemaName: string;
  email: string;
};

export type Employee = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  department: string | null;
  job_title: string | null;
  salary: string | null;
  hired_at: string | null;
};

export type EmployeeForm = {
  firstName: string;
  lastName: string;
  email?: string;
  department?: string;
  jobTitle?: string;
  salary?: number;
  hiredAt?: string;
};
