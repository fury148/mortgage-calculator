// Shared Tailwind class strings for consistent styling across the app.
// Colors reference the semantic tokens defined in tailwind.config.ts / globals.css
// (surface, primary, secondary, muted, border, accent) so light/dark both work
// without needing a `dark:` variant on every usage.

export const card = "rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-6";

export const sectionTitle = "text-base font-semibold text-primary sm:text-lg";

export const label = "flex flex-col gap-1.5 text-sm text-secondary";

export const input =
  "w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-[16px] text-primary shadow-subtle outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 sm:text-sm";

export const select = input + " appearance-none";

export const button = {
  primary:
    "inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-background shadow-subtle transition hover:opacity-90 active:opacity-80 disabled:opacity-50 sm:py-2",
  secondary:
    "inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-primary shadow-subtle transition hover:bg-background disabled:opacity-50 sm:py-2",
  ghost:
    "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-secondary transition hover:bg-background hover:text-primary disabled:opacity-50",
  link: "text-sm font-medium text-accent underline-offset-4 hover:underline",
  danger: "text-sm font-medium text-muted transition hover:text-red-600 disabled:opacity-50 dark:hover:text-red-400",
};

export const chip =
  "inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-medium text-secondary";

export const statLabel = "text-xs font-medium uppercase tracking-wide text-muted";
export const statValue = "mt-0.5 text-lg font-semibold text-primary";
