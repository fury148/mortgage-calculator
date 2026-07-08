export const CURRENCIES = [
  { code: "USD", label: "US Dollar" },
  { code: "GBP", label: "British Pound" },
  { code: "EUR", label: "Euro" },
  { code: "CAD", label: "Canadian Dollar" },
  { code: "AUD", label: "Australian Dollar" },
  { code: "NZD", label: "New Zealand Dollar" },
  { code: "CHF", label: "Swiss Franc" },
  { code: "JPY", label: "Japanese Yen" },
  { code: "INR", label: "Indian Rupee" },
  { code: "ZAR", label: "South African Rand" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

const DEFAULT_CURRENCY: CurrencyCode = "USD";

// Fixed (not the runtime default) so server-rendered HTML always matches
// client hydration, regardless of the server's or the browser's locale.
const LOCALE = "en-US";

export function isSupportedCurrency(code: string): code is CurrencyCode {
  return CURRENCIES.some((c) => c.code === code);
}

export function formatCurrency(value: number, currency: string = DEFAULT_CURRENCY): string {
  return value.toLocaleString(LOCALE, {
    style: "currency",
    currency: isSupportedCurrency(currency) ? currency : DEFAULT_CURRENCY,
  });
}

export function currencySymbol(currency: string = DEFAULT_CURRENCY): string {
  const parts = new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: isSupportedCurrency(currency) ? currency : DEFAULT_CURRENCY,
    currencyDisplay: "narrowSymbol",
  }).formatToParts(0);
  return parts.find((p) => p.type === "currency")?.value ?? currency;
}
