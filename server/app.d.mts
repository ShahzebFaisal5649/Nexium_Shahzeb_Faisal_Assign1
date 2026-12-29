export function handle(
  request: { method: string; path: string; query?: Record<string, string>; headers?: Record<string, string>; body?: unknown; ip?: string },
  db?: unknown,
): Promise<{ status: number; data: unknown; cookie?: string }>
