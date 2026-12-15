const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const BEARER_RE = /(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi;
const JWT_RE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const SECRET_PAIR_RE = /((?:password|passwd|secret|token|api[_-]?key|session[_-]?id)\s*[:=]\s*["']?)([^"'\s,&;]+)/gi;

/**
 * Metin içindeki e-posta, JWT, Bearer belirteci ve parola/oturum değerlerini maskeler (Görev 28).
 */
export function maskSensitiveText(input: string): string {
  return input
    .replace(JWT_RE, '[MASKED_JWT]')
    .replace(BEARER_RE, '$1[MASKED_TOKEN]')
    .replace(SECRET_PAIR_RE, '$1[MASKED]')
    .replace(EMAIL_RE, '[MASKED_EMAIL]');
}

/**
 * Kanıt JSON nesnelerini özyinelemeli olarak tarayıp kişisel verileri ve oturum değerlerini maskeler.
 */
export function maskSensitiveData<T>(value: T): T {
  if (typeof value === 'string') {
    return maskSensitiveText(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => maskSensitiveData(item)) as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (/(password|passwd|secret|authorization|cookie_value)/i.test(k) && typeof v === 'string') {
        out[k] = '[MASKED]';
      } else {
        out[k] = maskSensitiveData(v);
      }
    }
    return out as T;
  }
  return value;
}
