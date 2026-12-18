import { cacheLife } from "next/cache";
import { T } from "@/components/i18n/T";

/**
 * "© <year> NECTAR. Todos los derechos reservados." The year comes from the clock, cached for a day,
 * so it rolls over on its own on January 1st without a redeploy.
 */
export async function Copyright({ brand = "NECTAR", className }: { brand?: string; className?: string }) {
  "use cache";
  cacheLife("days");
  return (
    <p className={className}>
      © {new Date().getFullYear()} {brand}. <T k="footer.rights" />
    </p>
  );
}
