import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Badge, NeonButton, Panel, inputClass } from "@/components/dx";
import { findPlan, naira } from "@/lib/mirakuru";
import { adminMirakuruOrders, adminReviewMirakuruOrder } from "@/lib/mirakuru.functions";

export const Route = createFileRoute("/admin/mirakuru")({
  head: () => ({
    meta: [{ title: "Mirakuru Orders — DRAG X" }, { name: "robots", content: "noindex" }],
  }),
  component: MirakuruOrdersPage,
});

const STATUS: Record<string, string> = {
  SELECTED: "PACKAGE CHOSEN",
  BUY_CLICKED: "BUY CLICKED",
  PAID: "PAID",
  REJECTED: "REJECTED",
  REVOKED: "REVOKED",
};

const when = (value: string | null) => (value ? new Date(value).toLocaleString() : "—");

function MirakuruOrdersPage() {
  const qc = useQueryClient();
  const load = useServerFn(adminMirakuruOrders);
  const review = useServerFn(adminReviewMirakuruOrder);
  const [search, setSearch] = useState("");
  const q = useQuery({
    queryKey: ["admin-mirakuru", search],
    queryFn: () => load({ data: { search } }),
    retry: false,
    refetchInterval: 5_000,
  });
  const m = useMutation({
    mutationFn: (v: { orderId: string; action: "PAID" | "REJECTED" | "REVOKED" }) =>
      review({ data: v }),
    onSuccess: () => {
      toast.success("Order updated.");
      qc.invalidateQueries({ queryKey: ["admin-mirakuru"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });

  return (
    <AdminShell title="MIRAKURU ORDERS">
      <Panel>
        <p className="text-xs leading-5 text-muted-foreground">
          This list is the true record. A customer can edit a WhatsApp message, so check its order
          number, price and Device ID here. Mark an order paid only after the money is in your
          account.
        </p>
        <input
          className={inputClass + " mt-4"}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order number or Device ID"
        />
      </Panel>
      <div className="mt-4 space-y-3">
        {(q.data?.orders ?? []).map((order: any) => {
          const open = order.status === "SELECTED" || order.status === "BUY_CLICKED";
          return (
            <Panel key={order.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-bold text-foreground">{order.reference}</p>
                  <p className="mt-1 text-sm text-foreground">
                    {findPlan(order.plan)?.label ?? order.plan} · {naira(Number(order.amount))}
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                    {order.device_id}
                  </p>
                  <p className="mt-2 text-[10px] text-muted-foreground">
                    Chosen {when(order.selected_at)} · Buy clicked {when(order.buy_clicked_at)}
                    {order.status === "PAID"
                      ? ` · Expires ${order.expires_at ? when(order.expires_at) : "never"}`
                      : ""}
                  </p>
                </div>
                <Badge>{STATUS[order.status] ?? order.status}</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {open || order.status === "REJECTED" ? (
                  <NeonButton
                    disabled={m.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Has ${naira(Number(order.amount))} for ${order.reference} reached your account?`,
                        )
                      )
                        m.mutate({ orderId: order.id, action: "PAID" });
                    }}
                  >
                    MARK PAID
                  </NeonButton>
                ) : null}
                {open ? (
                  <NeonButton
                    variant="outline"
                    disabled={m.isPending}
                    onClick={() => m.mutate({ orderId: order.id, action: "REJECTED" })}
                  >
                    REJECT
                  </NeonButton>
                ) : null}
                {order.status === "PAID" ? (
                  <NeonButton
                    variant="outline"
                    disabled={m.isPending}
                    onClick={() => {
                      if (window.confirm(`Remove premium given by ${order.reference}?`))
                        m.mutate({ orderId: order.id, action: "REVOKED" });
                    }}
                  >
                    REVOKE
                  </NeonButton>
                ) : null}
              </div>
            </Panel>
          );
        })}
        {q.data && q.data.orders.length === 0 ? (
          <p className="text-xs text-muted-foreground">No orders found.</p>
        ) : null}
        {q.isError ? (
          <p className="text-xs text-red-300">
            Could not load orders. Check that the Mirakuru database migration has run.
          </p>
        ) : null}
      </div>
    </AdminShell>
  );
}
