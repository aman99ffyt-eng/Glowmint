import Link from "next/link";
import { WhatsAppButton } from "@/components/store/WhatsAppButton";

export function Footer() {
  return (
    <footer className="mt-16 border-t bg-secondary/50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-display text-2xl font-semibold text-primary">
            Glowmint
          </p>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            A small, carefully picked collection of everyday fashion and
            accessories. Every order is confirmed personally before delivery.
          </p>
          <div className="mt-4 max-w-xs">
            <WhatsAppButton
              message="Hi Glowmint, I have a question about your store."
              label="Chat on WhatsApp"
            />
          </div>
        </div>

        <div className="text-sm">
          <p className="mb-3 font-semibold text-foreground">Shop</p>
          <ul className="space-y-2 text-muted-foreground">
            <li>
              <Link href="/shop" className="hover:text-primary">
                All products
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-primary">
                About us
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-primary">
                Contact us
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-primary">
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-primary">
                My Orders &amp; Complaints
              </Link>
            </li>
          </ul>
        </div>

        <div className="text-sm">
          <p className="mb-3 font-semibold text-foreground">Policies</p>
          <ul className="space-y-2 text-muted-foreground">
            <li>
              <Link href="/shipping" className="hover:text-primary">
                Shipping &amp; delivery
              </Link>
            </li>
            <li>
              <Link href="/returns" className="hover:text-primary">
                Returns &amp; cancellation
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-primary">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-primary">
                Terms &amp; conditions
              </Link>
            </li>
            <li>
              <Link
                href="/admin"
                className="font-medium text-primary hover:underline"
              >
                Admin Panel
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} Glowmint. Prices in INR, inclusive of
            taxes where applicable.
          </p>
          <p>Secured by Supabase • Media powered by ImageKit.io</p>
        </div>
      </div>
    </footer>
  );
}
