import { PageShell } from "@/components/store/PageShell";

export default function ReturnsPage() {
  return (
    <PageShell title="Returns & Cancellation">
      <h2>Cancelling</h2>
      <ul>
        <li>
          You can cancel anytime before dispatch — just message us on WhatsApp
          with your order ID or raise a request in My Orders.
        </li>
      </ul>
      <h2>Damaged or wrong item</h2>
      <ul>
        <li>Please record an unboxing video when you open the parcel.</li>
        <li>
          Raise a complaint inside <strong>My Orders</strong> within 48 hours of
          delivery with your order details.
        </li>
        <li>
          Our support desk will review it and post a resolution update live.
        </li>
      </ul>
      <h2>Not eligible</h2>
      <ul>
        <li>
          Used items, items without original packaging, and hygiene beauty
          products unless damaged on arrival.
        </li>
      </ul>
    </PageShell>
  );
}
