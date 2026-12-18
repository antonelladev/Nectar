import { messages, type MessageKey } from "@/lib/i18n/messages";
import { CONTENT_ES } from "@/lib/i18n/content-es";
import { fill } from "@/lib/i18n/config";

type Vars = Record<string, string | number>;

/** Both languages side by side; globals.css hides the one that does not match <html lang>. */
export function L({ es, en }: { es: React.ReactNode; en: React.ReactNode }) {
  return (
    <>
      <span data-lang="es" lang="es">{es}</span>
      <span data-lang="en" lang="en">{en}</span>
    </>
  );
}

/** A UI string from the dictionary. Works in server and client components. */
export function T({ k, vars }: { k: MessageKey; vars?: Vars }) {
  return <L es={fill(messages.es[k], vars)} en={fill(messages.en[k], vars)} />;
}

/** Text written in the admin (in English): shows the Spanish version when there is one. */
export function Tx({ children, map }: { children: string | null | undefined; map?: (s: string) => string }) {
  if (!children) return null;
  const f = map ?? ((s: string) => s);
  const es = CONTENT_ES[children.trim()];
  if (!es || es === children) return <>{f(children)}</>;
  return <L es={f(es)} en={f(children)} />;
}
