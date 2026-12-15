import type { InteractiveElement } from './page-state';

const DESTRUCTIVE_PATTERNS = [
  /\b(delete|remove|destroy|erase|drop|terminate)\b/i,
  /\b(sil|kaldır|hesabı sil|iptal et|kalıcı olarak)\b/i,
  /\b(pay|payment|checkout|purchase|buy now|place order|confirm order)\b/i,
  /\b(ödeme|öde|satın al|siparişi onayla|kartla öde)\b/i,
  /\b(logout|log out|sign out|çıkış yap)\b/i,
];

export interface SafetyCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Ödeme, hesap silme, kayıt kaldırma gibi yıkıcı eylemleri engeller.
 * Yalnızca izinli mod (allowDestructive: true) açıksa geçişe izin verir.
 */
export function checkActionSafety(
  target: InteractiveElement | undefined,
  allowDestructive = false,
): SafetyCheckResult {
  if (!target || allowDestructive) return { allowed: true };

  const haystack = [target.text, target.href, target.selector, target.placeholder]
    .filter(Boolean)
    .join(' ');

  for (const re of DESTRUCTIVE_PATTERNS) {
    if (re.test(haystack)) {
      return {
        allowed: false,
        reason: `Yıkıcı eylem engellendi ("${target.text || target.selector}")`,
      };
    }
  }

  return { allowed: true };
}
