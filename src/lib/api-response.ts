import { NextResponse } from "next/server";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    [key: string]: unknown;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export function apiSuccess<T>(data: T, status = 200, meta?: ApiSuccessResponse<T>["meta"]): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(meta ? { meta } : {}),
    },
    { status }
  );
}

export function apiError(message: string, code = "BAD_REQUEST", status = 400, details?: unknown): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        message,
        code,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

export function apiUnauthorized(message = "Unauthorized access"): NextResponse<ApiErrorResponse> {
  return apiError(message, "UNAUTHORIZED", 401);
}

export function apiForbidden(message = "Forbidden: insufficient permissions"): NextResponse<ApiErrorResponse> {
  return apiError(message, "FORBIDDEN", 403);
}

export function apiNotFound(message = "Resource not found"): NextResponse<ApiErrorResponse> {
  return apiError(message, "NOT_FOUND", 404);
}

export function apiServerError(message = "Internal server error", details?: unknown): NextResponse<ApiErrorResponse> {
  return apiError(message, "INTERNAL_SERVER_ERROR", 500, details);
}
