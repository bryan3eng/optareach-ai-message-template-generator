const API_ORIGIN = "https://optareach.com";
const API_ROOT = "/api/v1";

export type TemplateInput = {
  objective?: string;
  tone?: string;
  contextNotes?: string;
};

export class OptaReachApiError extends Error {
  readonly status: number;
  readonly responseBody: string;

  constructor(status: number, responseBody: string) {
    super(`OptaReach API request failed with HTTP ${status}`);
    this.name = "OptaReachApiError";
    this.status = status;
    this.responseBody = responseBody;
  }
}

type RequestOptions = {
  apiKey: string;
  fetchImpl?: typeof fetch;
};

/** Server-side transport boundary for the documented public OptaReach API. */
async function request<T>(
  path: string,
  init: RequestInit,
  { apiKey, fetchImpl = fetch }: RequestOptions,
): Promise<T> {
  const response = await fetchImpl(`${API_ORIGIN}${API_ROOT}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "x-api-key": apiKey,
      ...init.headers,
    },
    cache: "no-store",
  });

  const responseBody = await response.text();
  if (!response.ok) {
    throw new OptaReachApiError(response.status, responseBody);
  }

  try {
    return JSON.parse(responseBody) as T;
  } catch {
    throw new Error("OptaReach API returned a successful response that was not valid JSON.");
  }
}

// Campaign object fields are intentionally opaque: the supplied API reference
// documents the array envelope but not the fields on each Campaign object.
export type CampaignListResponse = { data: unknown[] };
export type TemplateResponse = { data: unknown };

export function listCampaigns(
  platform: string,
  options: RequestOptions,
): Promise<CampaignListResponse> {
  return request<CampaignListResponse>(
    `/platforms/${encodeURIComponent(platform)}/campaigns`,
    { method: "GET" },
    options,
  );
}

export function generateMessageTemplate(
  platform: string,
  campaignId: string,
  input: TemplateInput,
  options: RequestOptions,
): Promise<TemplateResponse> {
  return request<TemplateResponse>(
    `/platforms/${encodeURIComponent(platform)}/campaigns/${encodeURIComponent(campaignId)}/message-template/generate`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
    options,
  );
}
