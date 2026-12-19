const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export type Role = "ADMINISTRATOR" | "SUPPORT_AGENT";

export type PublicUser = {
  id: string;
  email: string;
  role: Role;
};

export type ApiErrorBody = {
  error?: string;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function authHeaders(token?: string | null): HeadersInit {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function parseError(response: Response): Promise<ApiError> {
  let message = "Request failed";
  try {
    const body = (await response.json()) as ApiErrorBody;
    if (body.error) {
      message = body.error;
    }
  } catch {
    // keep default
  }
  return new ApiError(message, response.status);
}

export async function login(
  email: string,
  password: string,
): Promise<{ token: string; user: PublicUser }> {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  return response.json() as Promise<{ token: string; user: PublicUser }>;
}

export async function fetchMe(token: string): Promise<PublicUser> {
  const response = await fetch(`${API_BASE}/auth/me`, {
    headers: authHeaders(token),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  const body = (await response.json()) as { user: PublicUser };
  return body.user;
}

export type Agent = PublicUser;

export async function listAgents(token: string): Promise<Agent[]> {
  const response = await fetch(`${API_BASE}/agents`, {
    headers: authHeaders(token),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  const body = (await response.json()) as { agents: Agent[] };
  return body.agents;
}

export async function createAgent(
  token: string,
  email: string,
  password: string,
): Promise<Agent> {
  const response = await fetch(`${API_BASE}/agents`, {
    method: "POST",
    headers: {
      ...authHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  const body = (await response.json()) as { user: Agent };
  return body.user;
}

export async function removeAgent(token: string, id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/agents/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
}

export type DocumentStatus = "PROCESSING" | "READY" | "FAILED";

export type DocumentSummary = {
  id: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  status: DocumentStatus;
  failureReason: string | null;
  retrievalEligible?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export async function listDocuments(token: string): Promise<DocumentSummary[]> {
  const response = await fetch(`${API_BASE}/documents`, {
    headers: authHeaders(token),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  const body = (await response.json()) as { documents: DocumentSummary[] };
  return body.documents;
}

export async function getDocument(
  token: string,
  id: string,
): Promise<DocumentSummary> {
  const response = await fetch(`${API_BASE}/documents/${id}`, {
    headers: authHeaders(token),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  const body = (await response.json()) as { document: DocumentSummary };
  return body.document;
}

export async function uploadDocument(
  token: string,
  file: File,
): Promise<DocumentSummary> {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(`${API_BASE}/documents`, {
    method: "POST",
    headers: authHeaders(token),
    body: form,
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  const body = (await response.json()) as { document: DocumentSummary };
  return body.document;
}

export async function replaceDocument(
  token: string,
  id: string,
  file: File,
): Promise<DocumentSummary> {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(`${API_BASE}/documents/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: form,
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  const body = (await response.json()) as { document: DocumentSummary };
  return body.document;
}

export async function deleteDocument(token: string, id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/documents/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
}

export type AnswerSource = {
  documentId: string;
  originalFilename: string;
  chunkId: string;
  chunkIndex: number;
  excerpt: string;
};

export type AskResult =
  | {
      status: "answered";
      answer: string;
      sources: AnswerSource[];
    }
  | {
      status: "insufficient_evidence";
      message: string;
      sources: AnswerSource[];
    };

export async function askQuestion(
  token: string,
  question: string,
): Promise<AskResult> {
  const response = await fetch(`${API_BASE}/answers`, {
    method: "POST",
    headers: {
      ...authHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question }),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  return response.json() as Promise<AskResult>;
}

export type CustomPromptSettings = {
  customPrompt: string;
};

export async function getCustomPrompt(
  token: string,
): Promise<CustomPromptSettings> {
  const response = await fetch(`${API_BASE}/settings/custom-prompt`, {
    headers: authHeaders(token),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  return response.json() as Promise<CustomPromptSettings>;
}

export async function saveCustomPrompt(
  token: string,
  customPrompt: string,
): Promise<CustomPromptSettings> {
  const response = await fetch(`${API_BASE}/settings/custom-prompt`, {
    method: "PUT",
    headers: {
      ...authHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ customPrompt }),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  return response.json() as Promise<CustomPromptSettings>;
}

export async function resetCustomPrompt(
  token: string,
): Promise<CustomPromptSettings> {
  const response = await fetch(`${API_BASE}/settings/custom-prompt/reset`, {
    method: "POST",
    headers: authHeaders(token),
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  return response.json() as Promise<CustomPromptSettings>;
}
