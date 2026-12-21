import { PageShell } from "@/components/store/PageShell";

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy Policy">
      <p>
        This policy explains what information we collect when you use Glowmint and
        how we protect it.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>
          When you place an order: your name, mobile number, delivery address,
          and PIN code.
        </li>
        <li>
          Review photos and videos you voluntarily upload, stored securely on
          ImageKit.io CDN.
        </li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To confirm and deliver your order across India.</li>
        <li>To resolve complaints and provide customer support.</li>
      </ul>
      <h2>Security</h2>
      <p>
        Your data is stored securely in Supabase PostgreSQL with Row-Level
        Security (RLS) enabled on every table. Payment gateway secrets are never
        exposed to the browser.
      </p>
    </PageShell>
  );
}
