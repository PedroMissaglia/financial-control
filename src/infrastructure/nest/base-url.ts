const DEFAULT_API_URL = 'http://127.0.0.1:3001';

export function nestBaseUrl(): string {
  return (process.env.API_URL || DEFAULT_API_URL).replace(/\/$/, '');
}
