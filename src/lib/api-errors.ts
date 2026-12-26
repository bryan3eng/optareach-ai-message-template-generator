import { OptaReachApiError } from "./optareach";

export type PublicError = {
  category: "permission" | "not_found" | "validation" | "rate_limit" | "upstream" | "configuration" | "request";
  message: string;
  status: number;
  upstreamBody?: string;
};

export function toPublicError(error: unknown): PublicError {
  if (error instanceof OptaReachApiError) {
    const { status, responseBody } = error;
    if (status === 401 || status === 403) {
      return { category: "permission", status, message: "OptaReach denied this request. Check that the workspace API key has access to this platform and campaign.", upstreamBody: responseBody };
    }
    if (status === 404) {
      return { category: "not_found", status, message: "The requested platform or campaign was not found.", upstreamBody: responseBody };
    }
    if (status === 400 || status === 422) {
      return { category: "validation", status, message: "OptaReach rejected the request as invalid. Review the platform, campaign ID, and prompt fields.", upstreamBody: responseBody };
    }
    if (status === 429) {
      return { category: "rate_limit", status, message: "OptaReach rate-limited this request. Wait before trying again.", upstreamBody: responseBody };
    }
    return { category: "upstream", status, message: `OptaReach returned an upstream error (HTTP ${status}).`, upstreamBody: responseBody };
  }
  return {
    category: "upstream",
    status: 502,
    message: error instanceof Error ? error.message : "An unexpected API request error occurred.",
  };
}
