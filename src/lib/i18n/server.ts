import "server-only";
import { cookies } from "next/headers";
import { messages, type MessageKey } from "./messages";
import { LANG_COOKIE, fill, type Lang } from "./config";

/** For server actions and dynamic pages: the language the visitor chose (Spanish by default). */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return v === "en" ? "en" : "es";
}

export async function getT() {
  const lang = await getLang();
  return { lang, t: (k: MessageKey, vars?: Record<string, string | number>) => fill(messages[lang][k], vars) };
}
