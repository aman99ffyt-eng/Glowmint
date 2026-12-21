import { PageShell } from "@/components/store/PageShell";

export default function AboutPage() {
  return (
    <PageShell title="About Us">
      <p>
        We started <strong>Glowmint</strong> with a simple idea: everyday
        accessories should be pretty, useful and genuinely affordable — without
        the endless scrolling of a giant marketplace.
      </p>
      <p>
        So we keep our collection small. Every bag, pair of earrings, hair clip
        and organiser here was picked one at a time, and most are priced between
        ₹99 and ₹399.
      </p>
      <h2>How it works</h2>
      <ul>
        <li>
          You place an order on the website using any enabled payment method
          (Razorpay, Cashfree, PhonePe / FreePay, or Manual UPI).
        </li>
        <li>
          A real person from our team confirms the product, price and address.
        </li>
        <li>
          Once confirmed, we arrange dispatch across India with live order &amp;
          complaint tracking inside My Orders.
        </li>
      </ul>
      <h2>Our promises</h2>
      <ul>
        <li>Verified photo and video reviews powered by ImageKit.io.</li>
        <li>Clear prices in rupees, inclusive of applicable taxes.</li>
        <li>
          We never ask for card numbers, UPI PINs, OTPs or passwords on calls.
        </li>
      </ul>
    </PageShell>
  );
}
