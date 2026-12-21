import { PageShell } from "@/components/store/PageShell";

export default function TermsPage() {
  return (
    <PageShell title="Terms & Conditions">
      <p>
        By using Glowmint or placing an order, you agree to the following terms.
      </p>
      <h2>Orders</h2>
      <ul>
        <li>
          Placing an order submits a purchase request subject to confirmation
          and stock availability.
        </li>
        <li>
          We reserve the right to cancel an order if details cannot be verified
          or an item becomes unavailable.
        </li>
      </ul>
      <h2>Prices &amp; payment</h2>
      <ul>
        <li>All prices are in Indian Rupees (₹).</li>
        <li>
          Only enabled payment gateways shown at checkout are accepted for
          orders.
        </li>
      </ul>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India.</p>
    </PageShell>
  );
}
