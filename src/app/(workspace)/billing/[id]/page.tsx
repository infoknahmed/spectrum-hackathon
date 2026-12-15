import { m } from "motion/react";
import { Page } from "@/components/hud/Page";
import { InvoiceViewClient } from "./client";
import { invoicesSeed } from "@/lib/golden-cache";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const invoices = invoicesSeed as Array<{ id: string }>;
  return invoices.map((inv) => ({ id: inv.id }));
}

export default async function InvoiceViewPage({ params }: Props) {
  const { id } = await params;

  return (
    <Page glow className="bg-transparent">
      <InvoiceViewClient id={id} />
    </Page>
  );
}
