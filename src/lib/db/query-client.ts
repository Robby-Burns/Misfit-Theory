export interface QueryResult<T> {
  rows: T[];
}

export interface QueryClient {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  transaction?<T>(fn: (tx: QueryClient) => Promise<T>): Promise<T>;
}
