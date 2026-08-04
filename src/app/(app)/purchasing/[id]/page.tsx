import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getPurchaseOrder } from "@/features/purchasing/services/purchasing.repository";
import { PoStatusActions } from "@/features/purchasing/components/po-status-actions";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatTHB } from "@/lib/format";

const STATUS_VARIANTS = { draft: "neutral", ordered: "warning", received: "success", cancelled: "danger" } as const;

export default async function PurchaseOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await requireDashboardSession();
  const order = await getPurchaseOrder(data.companyId, id);
  if (!order) notFound();

  const total = order.lines.reduce((sum, l) => sum + l.quantity * l.unit_cost, 0);

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/purchasing"
    >
      <Link href={"/purchasing" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← Back to purchasing
      </Link>

      <div className="mb-6 mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-[var(--font-mono)] text-xl font-semibold text-[var(--color-ink)]">{order.po_no}</h1>
            <Badge variant={STATUS_VARIANTS[order.status]}>{order.status}</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            {order.supplierName} · {order.order_date}
          </p>
        </div>
        <PoStatusActions id={order.id} status={order.status} />
      </div>

      {order.status === "received" && (
        <p className="mb-4 rounded-[var(--radius-sm)] bg-[var(--color-success-subtle)] px-3 py-2 text-xs text-[var(--color-success)]">
          Received — stock and cost entries were recorded for every line.
        </p>
      )}

      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Product</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead className="text-right">Unit cost</TableHead>
              <TableHead className="text-right">Line total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.lines.map((line) => (
              <TableRow key={line.id}>
                <TableCell className="font-[var(--font-mono)] text-xs">{line.sku}</TableCell>
                <TableCell>{line.productName}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">{line.quantity}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">{formatTHB(line.unit_cost)}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] text-xs">
                  {formatTHB(line.quantity * line.unit_cost)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <div className="mt-4 flex justify-end text-sm">
        <span className="text-[var(--color-ink-muted)]">
          Total: <span className="font-[var(--font-mono)] font-semibold text-[var(--color-ink)]">{formatTHB(total)}</span>
        </span>
      </div>
    </AppShell>
  );
}
