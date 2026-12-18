import Link from "next/link";
import { Drop } from "@/components/brand/Logo";
import { T } from "@/components/i18n/T";

export default function NotFound() {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-sage px-6 text-center text-ink">
      <div>
        <Drop className="mx-auto h-14 w-auto text-nectar" />
        <p className="display mt-6 text-[clamp(5rem,20vw,14rem)] leading-none">404</p>
        <p className="serif-accent text-3xl"><T k="nf.title" /></p>
        <Link href="/" className="btn mt-10 bg-cream text-forest"><T k="ty.back" /></Link>
      </div>
    </main>
  );
}
