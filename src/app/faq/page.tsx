import { PageShell } from "@/components/store/PageShell";
import { ALL_FAQS, FaqList } from "@/components/store/Faq";

export default function FaqPage() {
  return (
    <PageShell
      title="Frequently Asked Questions"
      intro="Quick answers about orders, payments, delivery, and returns."
    >
      <FaqList items={ALL_FAQS} />
    </PageShell>
  );
}
