const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

export function safeMediaUrl(url: unknown): string {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('/') || raw.startsWith('https://') || raw.startsWith('http://')) {
    return escapeHtml(raw);
  }
  return '';
}
