import type { ApiErrorBody, ApiErrorCode } from "@orders/shared";

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:4000").replace(
  /\/+$/,
  "",
);

/**
 * Thrown for both transport failures and API error envelopes so callers can
 * branch on `.code` the same way regardless of where the failure happened.
 */
export class ApiRequestError extends Error {
  readonly code: ApiErrorCode | "NETWORK_ERROR";
  readonly statusCode?: number;
  readonly details?: unknown;

  constructor(
    code: ApiErrorCode | "NETWORK_ERROR",
    message: string,
    statusCode?: number,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }

  const error = (value as { error?: unknown }).error;
  return (
    typeof error === "object" &&
    error !== null &&
    typeof (error as { code?: unknown }).code === "string" &&
    typeof (error as { message?: unknown }).message === "string"
  );
}

async function parseJsonBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiRequestError(
      "NETWORK_ERROR",
      "Could not reach the API. Check your connection and that the server is running.",
    );
  }

  const body = await parseJsonBody(response);

  if (!response.ok) {
    if (isApiErrorBody(body)) {
      throw new ApiRequestError(
        body.error.code,
        body.error.message,
        response.status,
        body.error.details,
      );
    }

    throw new ApiRequestError(
      "NETWORK_ERROR",
      `Request failed with status ${response.status}.`,
      response.status,
    );
  }

  return body as T;
}
