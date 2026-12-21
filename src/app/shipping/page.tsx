import { PageShell } from "@/components/store/PageShell";

export default function ShippingPage() {
  return (
    <PageShell title="Shipping & Delivery">
      <p>
        Most orders are delivered within <strong>3–7 working days</strong> after
        order confirmation, depending on your PIN code.
      </p>
      <h2>Where do we deliver?</h2>
      <p>
        We deliver across India. If your PIN code is temporarily not
        serviceable, our team will inform you during confirmation.
      </p>
      <h2>Delivery charges</h2>
      <p>
        Any applicable delivery charge will be shown clearly before you confirm
        your order at checkout.
      </p>
      <h2>Tracking</h2>
      <p>
        Check live order status anytime in your <strong>My Orders</strong> page.
      </p>
    </PageShell>
  );
}
