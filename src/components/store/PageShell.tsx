import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";

export function PageShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="font-display text-3xl font-semibold text-foreground md:text-4xl">
          {title}
        </h1>
        {intro && (
          <p className="mt-2 text-base text-muted-foreground">{intro}</p>
        )}
        <div className="prose-store mt-7 text-[15px] text-foreground/90">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
