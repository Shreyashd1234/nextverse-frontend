const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");
const SESSION_EXPIRED_MESSAGE = "Session expired. Please login again.";
let csrfInitPromise: Promise<void> | null = null;
let csrfInitializedAt = 0;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function isDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function debugLog(message: string, extra?: unknown): void {
  if (isDev() && isBrowser()) {
    console.info(`[api] ${message}`, extra ?? "");
  }
}

export async function initCsrf(force = false): Promise<void> {
  if (!isBrowser()) {
    return;
  }

  const now = Date.now();
  const isFresh = now - csrfInitializedAt < 60_000;

  if (!force && isFresh && getCookie("XSRF-TOKEN")) {
    return;
  }

  if (!csrfInitPromise) {
    csrfInitPromise = fetch(`${API_BASE}/sanctum/csrf-cookie`, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new ApiError("Unable to initialize session.", response.status);
        }

        csrfInitializedAt = Date.now();
      })
      .finally(() => {
        csrfInitPromise = null;
      });
  }

  return csrfInitPromise;
}

function notifySessionExpired(): void {
  if (!isBrowser()) {
    return;
  }

  window.dispatchEvent(new CustomEvent("nextverse:auth-expired", { detail: { message: SESSION_EXPIRED_MESSAGE } }));

  if (window.location.pathname !== "/login") {
    window.location.assign("/login");
  }
}

function getCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((row) => row.startsWith(name + "="))
    ?.split("=")[1];
}

export function getXsrfToken(): string {
  const rawToken = getCookie("XSRF-TOKEN");
  if (!rawToken) {
    throw new Error("CSRF token missing from cookies");
  }
  return decodeURIComponent(rawToken);
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

type RequestOptions = RequestInit & {
  token?: never;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (isBrowser() && window.location.protocol === "https:" && API_BASE.startsWith("http://")) {
    debugLog("Mixed protocol detected. Frontend is https but API base is http.", { API_BASE });
  }

  const { headers, ...rest } = options;

  const method = rest.method?.toUpperCase() || "GET";
  const isStateChanging = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  const additionalHeaders: Record<string, string> = {};

  if (headers instanceof Headers) {
    headers.forEach((value, key) => {
      additionalHeaders[key] = value;
    });
  } else if (Array.isArray(headers)) {
    for (const [key, value] of headers) {
      additionalHeaders[key] = value;
    }
  } else if (headers) {
    Object.assign(additionalHeaders, headers as Record<string, string>);
  }

  try {
    await initCsrf(false);
  } catch {
    // Continue; request-level retries will handle failures.
  }

  if (isStateChanging) {
    try {
      additionalHeaders["X-XSRF-TOKEN"] = getXsrfToken();
    } catch {
      // If token is missing, retry flow below will re-bootstrap CSRF.
    }
  }

  const execute = async (): Promise<{ response: Response; body: unknown }> => {
    let response: Response;
    try {
      response = await fetch(`${API_BASE}/api${path}`, {
        ...rest,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...additionalHeaders,
        },
      });
    } catch {
      throw new ApiError("Network error. Please try again.", 0);
    }

    const contentType = response.headers.get("content-type") || "";
    const body = contentType.includes("application/json") ? await response.json() : null;
    return { response, body };
  };

  let { response, body } = await execute();

  if ((response.status === 419 || response.status === 401) && path !== "/me") {
    debugLog("Auth-related failure detected. Reinitializing CSRF and retrying once.", {
      path,
      status: response.status,
    });

    await initCsrf(true);

    if (isStateChanging) {
      try {
        additionalHeaders["X-XSRF-TOKEN"] = getXsrfToken();
      } catch {
        // No token available after refresh; final error handler below will run.
      }
    }

    ({ response, body } = await execute());
  }

  if (!response.ok) {
    const backendMessage =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : `Request failed with status ${response.status}`;

    const normalizedMessage =
      response.status === 419 || response.status === 401 || /csrf token mismatch/i.test(backendMessage)
        ? SESSION_EXPIRED_MESSAGE
        : backendMessage;

    if ((response.status === 419 || response.status === 401) && path !== "/me") {
      notifySessionExpired();
    }

    throw new ApiError(normalizedMessage, response.status, body);
  }

  return body as T;
}

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  unique_code: string;
  role: string;
  is_active: boolean;
};

export type DashboardStats = {
  leads: number;
  meetings: number;
  clients: number;
  users: number;
  conversion: number;
};

export type PriorityTask = {
  type: "lead" | "meeting";
  title: string;
  time: string | null;
};

export type Lead = {
  id: number;
  business_name: string;
  contact_name: string;
  phone: string;
  service_type: string;
  status: string;
  assigned_to: number | null;
  created_by: number;
  created_at: string;
  updated_at: string;
};

export type Meeting = {
  id: number;
  lead_id: number;
  user_id: number;
  title: string;
  scheduled_at: string;
  status: string;
  remarks: string | null;
  created_at: string;
  updated_at: string;
};

export type Client = {
  id: number;
  client_code: string;
  lead_id: number;
  user_id?: number | null;
  assigned_growth_id: number | null;
  service_type: string;
  price: string | null;
  timeline: string | null;
  stage: string;
  created_at: string;
  updated_at: string;
};

export type ClientPortalData = {
  project: {
    name: string | null;
    progress: number;
    status: string;
  };
  metrics: {
    tasks_done: number;
    tasks_pending: number;
    meetings_completed: number;
  };
  analytics: {
    progress_chart: number[];
    conversion_chart: number[];
    meeting_completion: number[];
  };
  meetings: Array<{
    id: number;
    title: string;
    scheduled_at: string;
    status: string;
  }>;
  updates_timeline: Array<{
    type: string;
    title: string;
    status: string;
    time: string;
  }>;
  services: string[];
};

export type ProjectStatusData = {
  has_project: boolean;
  project_id?: number;
  project_name?: string | null;
  progress: number;
  status_label: string;
  is_live: boolean;
  downtime_reason: string | null;
  last_updated_at: string | null;
};

export type ProjectStatusUpdateResponse = {
  message: string;
  data: ProjectStatusData;
};

export type ClientMeetingItem = {
  id: number;
  title: string;
  scheduled_at: string;
  status: string;
  remarks: string | null;
  minutes: {
    id: number;
    title: string;
    summary: string;
  } | null;
};

export type ClientMeetingsData = {
  upcoming: ClientMeetingItem[];
  past: ClientMeetingItem[];
};

export type PaymentItem = {
  id: number;
  project_id: number;
  client_id: number;
  type: "advance" | "final" | "renewal" | string;
  amount: number;
  status: "pending" | "paid" | string;
  due_date: string | null;
  is_overdue?: boolean;
  created_at: string;
};

export type PaymentTrackingData = {
  project_id: number | null;
  advance: PaymentItem | null;
  final: PaymentItem | null;
  renewals: PaymentItem[];
};

export type ServiceItem = {
  id: number;
  name: string;
  status: string;
  price?: number;
  description: string;
};

export type GrowthProjectsData = {
  projects: Array<Record<string, unknown>>;
  assigned_leads: Lead[];
  meetings: Meeting[];
};

export type GrowthDashboardData = {
  stats: {
    assigned_leads: number;
    assigned_clients: number;
    meetings: number;
    projects: number;
  };
  upcoming_meetings: Meeting[];
  my_clients: Client[];
  my_projects: Project[];
  notes: Note[];
};

export type AdminDashboardData = {
  stats: {
    leads: number;
    clients: number;
    meetings: number;
    users: number;
  };
  recent_users: Array<{
    id: number;
    name: string;
    email: string;
    role: string;
    is_active: boolean;
  }>;
  recent_projects: Array<{
    id: string;
    type: "lead" | "client";
    name: string;
    created_at: string;
  }>;
  all_projects: Project[];
  all_clients: Client[];
  growth_users: Array<{
    id: number;
    name: string;
    email: string;
  }>;
};

export type Project = {
  id: number;
  client_id: number;
  growth_id: number | null;
  growth_user_id: number | null;
  name: string;
  progress: number;
  status_label: string;
  is_live: boolean;
  downtime_reason: string | null;
  last_updated_at: string | null;
  status: "ongoing" | "completed" | string;
  created_at: string;
  updated_at: string;
  client?: {
    id: number;
    client_code: string;
    user_id?: number | null;
    assigned_growth_id?: number | null;
    service_type?: string;
    stage?: string;
  };
  growth_user?: {
    id: number;
    name: string;
    email: string;
  };
};

export type BasicUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at?: string;
};

export type Note = {
  id: number;
  user_id: number | null;
  growth_user_id: number;
  lead_id: number | null;
  client_id: number | null;
  title: string;
  content: string;
  visibility: string;
  created_at: string;
  updated_at: string;
};

export type MeetingMinute = {
  id: number;
  meeting_id: number;
  growth_user_id: number;
  title: string;
  agenda: string;
  discussion: string;
  decisions: string;
  action_items: string;
  confirmed_at: string | null;
  pdf_url: string | null;
};

export type MoMItem = {
  id: number;
  meeting_id: number;
  meeting_title?: string | null;
  title: string;
  content: string;
  file_path?: string | null;
  created_at: string;
};

export type Conversation = {
  id: number;
  name: string;
  type: string;
  client_id: number | null;
  project_id: number | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
};

export type ConversationMessage = {
  id: number;
  conversation_id: number;
  sender_id: number;
  message: string;
  type?: "text" | "link" | "mom_pdf" | string;
  sender?: {
    id: number;
    name: string;
    role?: string;
  };
  created_at: string;
  updated_at: string;
};

export async function login(email: string, password: string) {
  // Sanctum requires csrf-cookie to be fetched immediately before login for cookie-based auth.
  await initCsrf(true);

  const buildLoginHeaders = () => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    try {
      headers["X-XSRF-TOKEN"] = getXsrfToken();
    } catch {
      // If unavailable, backend response handling below will guide retry/failure.
    }

    return headers;
  };

  const executeLogin = async () => {
    try {
      return await fetch(`${API_BASE}/login`, {
        method: "POST",
        credentials: "include",
        headers: buildLoginHeaders(),
        body: JSON.stringify({ email, password }),
      });
    } catch {
      throw new ApiError("Network error. Please check your connection and try again.", 0);
    }
  };

  let res = await executeLogin();

  if (res.status === 419) {
    // Token may be stale/rotated. Re-fetch csrf-cookie and retry exactly once.
    await initCsrf(true);
    res = await executeLogin();
  }

  const contentType = res.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await res.json() : null;

  if (!res.ok) {
    const backendMessage =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : "Login failed. Please try again.";

    if (res.status === 419 || /csrf/i.test(backendMessage)) {
      throw new ApiError("CSRF token missing or expired. Please refresh and try again.", res.status, body);
    }

    if (res.status === 401 || res.status === 422) {
      throw new ApiError("Invalid credentials", res.status, body);
    }

    throw new ApiError(backendMessage, res.status, body);
  }

  const response = body as { user: AuthUser };

  // Verify session is established
  await fetch(`${API_BASE}/api/me`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  }).catch(() => {
    // Non-blocking verification call; auth state is still resolved by /api/me in app context.
  });

  return response;
}

export const api = {
  login: async (payload: { email: string; password: string; unique_code?: string }) => {
    const response = await login(payload.email, payload.password);
    return response as { user: AuthUser };
  },

  logout: () =>
    request<{ message: string }>("/logout", {
      method: "POST",
    }),

  me: () => request<{ user: AuthUser }>("/me"),

  getDashboardStats: () => request<DashboardStats>("/dashboard-stats"),
  getPriorityTasks: () => request<PriorityTask[]>("/priority-tasks"),

  getLeads: () => request<Lead[]>("/leads"),
  createLead: (payload: Partial<Lead>) =>
    request<Lead>("/leads", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateLead: (id: number, payload: Partial<Lead>) =>
    request<Lead>(`/leads/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteLead: (id: number) =>
    request<{ message: string }>(`/leads/${id}`, {
      method: "DELETE",
    }),
  convertLead: (id: number, payload?: Partial<{ name: string; email: string; password: string; unique_code: string }>) =>
    request<{
      message: string;
      client_code: string;
      project_id: number;
      conversation_id: number;
      client: Client;
      project: Record<string, unknown>;
      conversation: Conversation;
      client_user: {
        id: number;
        name: string;
        email: string;
        unique_code: string;
        generated_password: string;
      };
    }>(`/leads/${id}/convert`, {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }),

  getMeetings: () => request<Meeting[]>("/meetings"),
  createMeeting: (payload: Partial<Meeting>) =>
    request<Meeting>("/meetings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateMeeting: (id: number, payload: Partial<Meeting>) =>
    request<Meeting>(`/meetings/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteMeeting: (id: number) =>
    request<{ message: string }>(`/meetings/${id}`, {
      method: "DELETE",
    }),
  createMeetingMinutes: (
    meetingId: number,
    payload: {
      title: string;
      agenda: string;
      discussion: string;
      decisions: string;
      action_items: string;
      confirm?: boolean;
    }
  ) =>
    request<{ message: string; minutes: MeetingMinute; download_url: string }>(
      `/meetings/${meetingId}/minutes`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
  getMeetingMinutes: (meetingId: number) => request<MeetingMinute>(`/meetings/${meetingId}/minutes`),
  saveMeetingMoM: (payload: {
    meeting_id: number;
    title: string;
    client_name: string;
    agenda: string;
    discussion: string;
    decisions: string;
    actions: string;
  }) =>
    request<{ message: string; mom: MoMItem; file_url?: string }>("/meetings/save-mom", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  generateMeetingMoM: async (payload: {
    meeting_title: string;
    client_name: string;
    date: string;
    discussion_points: string;
    decisions: string;
  }) => {
    // Always refresh csrf cookie before MoM generation to avoid stale token/session failures.
    await fetch(`${API_BASE}/sanctum/csrf-cookie`, {
      credentials: "include",
    });

    try {
      return await request<{ title: string; formatted_text: string }>("/meetings/generate-mom", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 419) {
        await fetch(`${API_BASE}/sanctum/csrf-cookie`, {
          credentials: "include",
        });

        return request<{ title: string; formatted_text: string }>("/meetings/generate-mom", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      throw error;
    }
  },
  getMeetingMoMHistory: () => request<MoMItem[]>("/meetings/mom"),
  getMeetingMinutesDownloadUrl: (id: number) => `${API_BASE}/api/meeting-minutes/${id}/download`,

  getClients: () => request<Client[]>("/clients"),

  getClientPortal: () => request<ClientPortalData>("/client/portal"),
  getClientProjectStatus: () => request<ProjectStatusData>("/client/project-status"),
  getClientMeetings: () => request<ClientMeetingsData>("/client/meetings"),
  getClientPayments: () => request<PaymentTrackingData>("/client/payments"),
  getClientServices: () => request<ServiceItem[]>("/client/services"),

  getGrowthProjects: () => request<GrowthProjectsData>("/growth/projects"),
  getGrowthDashboard: () => request<GrowthDashboardData>("/growth/dashboard"),
  getAdminDashboard: () => request<AdminDashboardData>("/admin/dashboard"),
  getProjects: () => request<Project[]>("/projects"),
  getProject: (id: number) => request<Project>(`/projects/${id}`),
  getPayments: (projectId?: number) =>
    request<PaymentItem[]>(`/payments${projectId ? `?project_id=${projectId}` : ""}`),
  createPayment: (payload: {
    project_id: number;
    type: "advance" | "final" | "renewal";
    amount: number;
    status?: "pending" | "paid";
    due_date?: string | null;
  }) =>
    request<PaymentItem>("/payments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updatePayment: (id: number, payload: { status: "pending" | "paid" }) =>
    request<PaymentItem>(`/payments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  updateProject: (id: number, payload: Partial<Pick<Project, "name" | "progress" | "status" | "growth_id">>) =>
    request<Project>(`/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  updateProjectStatus: (
    id: number,
    payload: Partial<Pick<Project, "progress" | "status_label" | "is_live" | "downtime_reason">>
  ) =>
    request<ProjectStatusUpdateResponse>(`/project-status/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  getUsers: () => request<BasicUser[]>("/users"),

  getNotes: () => request<Note[]>("/notes"),
  createNote: (payload: { title: string; content: string; lead_id?: number; client_id?: number }) =>
    request<Note>("/notes", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteNote: (id: number) =>
    request<{ message: string }>(`/notes/${id}`, {
      method: "DELETE",
    }),

  getConversations: () => request<Conversation[]>("/conversations"),
  getConversationMessages: (conversationId: number) =>
    request<ConversationMessage[]>(`/conversations/${conversationId}/messages`),
  sendConversationMessage: (
    conversationId: number,
    message: string,
    type: "text" | "link" | "mom_pdf" = "text",
    extras?: { url?: string; title?: string }
  ) =>
    request<ConversationMessage>(`/messages`, {
      method: "POST",
      body: JSON.stringify({ conversation_id: conversationId, message, type, ...(extras ?? {}) }),
    }),

};
