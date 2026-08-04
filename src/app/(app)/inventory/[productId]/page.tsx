import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { getProduct } from "@/features/products/services/product.repository";
import { listMovements, getStockOnHand } from "@/features/inventory/services/inventory.repository";
import { AdjustmentForm } from "@/features/inventory/components/adjustment-form";
import { Card } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const MOVEMENT_LABELS = { purchase: "Purchase receipt", sale: "Sale fulfillment", adjustment: "Adjustment" } as const;
const MOVEMENT_VARIANTS = { purchase: "success", sale: "warning", adjustment: "neutral" } as const;

export default async function InventoryProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const { data } = await requireDashboardSession();
  const product = await getProduct(data.companyId, productId);
  if (!product) notFound();

  const [movements, stockOnHand] = await Promise.all([
    listMovements(data.companyId, productId),
    getStockOnHand(data.companyId, productId),
  ]);

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/inventory"
    >
      <Link href={"/inventory" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← Back to inventory
      </Link>

      <div className="mb-6 mt-3 flex items-center justify-between">
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
            {product.name}
          </h1>
          <p className="mt-1 font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)]">{product.sku}</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-[var(--color-ink-muted)]">Stock on hand</div>
          <div className="font-[var(--font-mono)] text-2xl font-semibold text-[var(--color-ink)]">{stockOnHand}</div>
        </div>
      </div>

      <Card className="mb-8 p-5">
        <h2 className="mb-4 text-sm font-semibold text-[var(--color-ink)]">Adjust stock</h2>
        <AdjustmentForm productId={productId} />
      </Card>

      <h2 className="mb-3 text-sm font-semibold text-[var(--color-ink)]">Movement history</h2>
      {movements.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          No movements yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Note</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movements.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="text-[var(--color-ink-muted)]">{m.created_at.slice(0, 10)}</TableCell>
                <TableCell>
                  <Badge variant={MOVEMENT_VARIANTS[m.movement_type]}>{MOVEMENT_LABELS[m.movement_type]}</Badge>
                </TableCell>
                <TableCell
                  className={`text-right font-[var(--font-mono)] text-xs font-semibold ${
                    m.quantity_delta >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-danger)]"
                  }`}
                >
                  {m.quantity_delta > 0 ? "+" : ""}
                  {m.quantity_delta}
                </TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{m.reference ?? "—"}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{m.note ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
