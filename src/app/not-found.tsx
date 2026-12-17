import Link from "next/link";
import { Drop } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-forest px-6 text-center text-cream">
      <div>
        <Drop className="mx-auto h-14 w-auto text-nectar" />
        <p className="display mt-6 text-[clamp(5rem,20vw,14rem)] leading-none">404</p>
        <p className="serif-accent text-3xl">This universe doesn&apos;t exist (yet).</p>
        <Link href="/" className="btn mt-10 bg-cream text-forest">Back to NECTAR</Link>
      </div>
    </main>
  );
}
