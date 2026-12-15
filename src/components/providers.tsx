"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { BizProvider } from "@/lib/biz/state";
import { customersSeed, productsSeed, suppliersSeed, invoicesSeed, posSeed } from "@/lib/golden-cache";

const SEEDS = {
  customers: customersSeed as Parameters<typeof BizProvider>[0]["seeds"]["customers"],
  products: productsSeed as Parameters<typeof BizProvider>[0]["seeds"]["products"],
  suppliers: suppliersSeed as Parameters<typeof BizProvider>[0]["seeds"]["suppliers"],
  invoices: invoicesSeed as Parameters<typeof BizProvider>[0]["seeds"]["invoices"],
  pos: posSeed as Parameters<typeof BizProvider>[0]["seeds"]["pos"],
};

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchInterval: 10000,
            staleTime: 5000,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <BizProvider seeds={SEEDS}>
        <MotionProvider>{children}</MotionProvider>
      </BizProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
