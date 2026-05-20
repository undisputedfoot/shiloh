export interface ApiSuccessResponse<TData> {
  data: TData;
  meta?: unknown;
}

export function ok<TData>(data: TData, meta?: unknown): ApiSuccessResponse<TData> {
  return {
    data,
    ...(meta ? { meta } : {})
  };
}
