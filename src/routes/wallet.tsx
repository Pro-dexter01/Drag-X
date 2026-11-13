import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowDownToLine, CheckCircle2, Copy, LoaderCircle, RefreshCw, ShieldCheck, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app-header";
import { supabase } from "@/integrations/supabase/client";

type Asset = "USDC" | "USDT";
type Balance = { asset: Asset; balance: string; updated_at: string };
type Deposit = {
  id: string;
  asset: Asset;
  expected_amount: string;
  expires_at: string;
};
type DepositRequest = {
  deposit: Deposit;
  network: string;
  chainId: number;
  receiverAddress: string;
  tokenAddress: string;
  decimals: number;
};

export const Route = createFileRoute("/wallet")({
  ssr: false,
  head: () => ({ meta: [{ title: "Wallet deposits — DRAG X" }] }),
  component: WalletPage,
});

function WalletPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [asset, setAsset] = useState<Asset>("USDC");
  const [amount, setAmount] = useState("5");
  const [balances, setBalances] = useState<Balance[]>([]);
  const [deposit, setDeposit] = useState<DepositRequest | null>(null);
  const [txHash, setTxHash] = useState("");
  const [verifying, setVerifying] = useState(false);

  const refreshBalance = useCallback(async () => {
    const { data, error } = await supabase.functions.invoke("celo-deposits", {
      body: { action: "balance" },
    });
    if (error) throw error;
    setBalances((data?.balances ?? []) as Balance[]);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (!data.session) {
        await navigate({ to: "/account", replace: true });
        return;
      }
      try {
        await refreshBalance();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not load wallet.");
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => { active = false; };
  }, [navigate, refreshBalance]);

  async function createDeposit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("celo-deposits", {
        body: { action: "create", asset, amount: amount.trim() },
      });
      if (error) throw error;
      if (!data?.deposit?.id || !data?.receiverAddress) throw new Error(data?.error ?? "The deposit request could not be created.");
      setDeposit(data as DepositRequest);
      setTxHash("");
      toast.success("Deposit instructions created.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create deposit.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyDeposit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deposit) return;
    setVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke("celo-deposits", {
        body: { action: "verify", depositId: deposit.deposit.id, txHash: txHash.trim() },
      });
      if (error) throw error;
      if (data?.credited) {
        setBalances((data.balances ?? []) as Balance[]);
        setDeposit(null);
        setTxHash("");
        toast.success("Testnet deposit verified and credited.");
      } else {
        toast.error(data?.error ?? "The transfer has not been verified yet.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not verify transaction.");
    } finally {
      setVerifying(false);
    }
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(label + " copied.");
    } catch {
      toast.error("Clipboard access is unavailable. Select and copy the text manually.");
    }
  }

  const formatBalance = (assetCode: Asset) =>
    balances.find((item) => item.asset === assetCode)?.balance ?? "0";

  if (!ready) {
    return <div className="min-h-screen bg-[#050505] text-white"><AppHeader /><div className="mx-auto flex max-w-3xl items-center justify-center px-5 py-32 text-sm text-white/50"><LoaderCircle className="mr-2 h-4 w-4 animate-spin" />Loading wallet…</div></div>;
  }

  return (
    <div className="min-h-screen bg-[#050505] pb-28 text-white">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/[.08] text-primary"><WalletCards className="h-6 w-6" /></div>
          <div><p className="text-[9px] font-black tracking-[.3em] text-primary">DRAG X ACCOUNT</p><h1 className="display text-3xl">YOUR WALLET.</h1></div>
        </div>

        <div className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-400/[.07] p-4">
          <div className="flex items-center gap-2 text-xs font-black tracking-[.16em] text-amber-300"><ShieldCheck className="h-4 w-4" /> TEST NETWORK ONLY</div>
          <p className="mt-2 text-xs leading-5 text-white/60">This development build uses Celo Sepolia testnet. Test tokens have no real-world value. Never send real USDC, USDT, CELO or other funds to these instructions.</p>
        </div>

        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          {(["USDC", "USDT"] as const).map((code) => (
            <div key={code} className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
              <p className="text-[9px] font-black tracking-[.22em] text-white/40">{code} TEST BALANCE</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{formatBalance(code)} <span className="text-xs text-white/35">{code}</span></p>
            </div>
          ))}
        </section>

        <section className="mt-8 rounded-3xl border border-white/10 bg-white/[.025] p-5 sm:p-7">
          <p className="text-[9px] font-black tracking-[.25em] text-primary">01 / CREATE DEPOSIT</p>
          <h2 className="display mt-2 text-2xl">ADD FUNDS.</h2>
          <p className="mt-2 text-xs leading-5 text-white/45">Choose a test token and amount. DRAG X will create a one-time deposit request with your receiving address.</p>
          <form onSubmit={createDeposit} className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-[10px] font-bold tracking-[.16em] text-white/55">ASSET</label>
              <div className="grid grid-cols-2 gap-2">
                {(["USDC", "USDT"] as const).map((code) => (
                  <button key={code} type="button" onClick={() => setAsset(code)} className={`rounded-xl border px-4 py-3 text-xs font-black tracking-wider transition ${asset === code ? "border-primary bg-primary/10 text-primary" : "border-white/10 bg-black/30 text-white/50"}`} >{code} TEST</button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="deposit-amount" className="mb-2 block text-[10px] font-bold tracking-[.16em] text-white/55">AMOUNT</label>
              <input id="deposit-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="5.00" className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none focus:border-primary/60" required />
            </div>
            <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-[10px] font-black tracking-[.2em] text-black transition hover:brightness-110 disabled:opacity-50">
              {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ArrowDownToLine className="h-4 w-4" />}
              {loading ? "CREATING REQUEST…" : "GENERATE DEPOSIT ADDRESS"}
            </button>
          </form>
        </section>

        {deposit && (
          <section className="mt-5 rounded-3xl border border-primary/30 bg-primary/[.045] p-5 sm:p-7">
            <p className="text-[9px] font-black tracking-[.25em] text-primary">02 / SEND TEST TOKENS</p>
            <h2 className="display mt-2 text-2xl">TRANSFER EXACTLY.</h2>
            <div className="mt-5 space-y-4 text-xs">
              <div className="flex items-center justify-between gap-3"><span className="text-white/45">Network</span><strong>{deposit.network}</strong></div>
              <div className="flex items-center justify-between gap-3"><span className="text-white/45">Chain ID</span><strong>{deposit.chainId}</strong></div>
              <div className="flex items-center justify-between gap-3"><span className="text-white/45">Asset</span><strong>{deposit.deposit.asset} TEST</strong></div>
              <div className="flex items-center justify-between gap-3"><span className="text-white/45">Exact amount</span><strong className="text-primary">{deposit.deposit.expected_amount} {deposit.deposit.asset} TEST</strong></div>
              <div>
                <p className="mb-2 text-white/45">Receiving address</p>
                <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-black/50 p-3">
                  <code className="min-w-0 flex-1 break-all text-[11px] leading-5">{deposit.receiverAddress}</code>
                  <button type="button" onClick={() => void copy(deposit.receiverAddress, "Address")} aria-label="Copy receiving address" className="shrink-0 rounded-lg border border-white/10 p-2 text-primary"><Copy className="h-4 w-4" /></button>
                </div>
              </div>
              <div>
                <p className="mb-2 text-white/45">Token contract</p>
                <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-black/50 p-3">
                  <code className="min-w-0 flex-1 break-all text-[10px] leading-5">{deposit.tokenAddress}</code>
                  <button type="button" onClick={() => void copy(deposit.tokenAddress, "Token contract")} aria-label="Copy token contract" className="shrink-0 rounded-lg border border-white/10 p-2 text-primary"><Copy className="h-4 w-4" /></button>
                </div>
              </div>
              <p className="rounded-xl border border-amber-400/20 bg-amber-400/[.05] p-3 text-[11px] leading-5 text-amber-200/80">Only send the exact asset and amount on Celo Sepolia. Sending on another network or sending a different amount will not credit this request.</p>
            </div>
            <form onSubmit={verifyDeposit} className="mt-6 space-y-3">
              <label htmlFor="tx-hash" className="block text-[10px] font-bold tracking-[.16em] text-white/55">TRANSACTION HASH</label>
              <input id="tx-hash" value={txHash} onChange={(event) => setTxHash(event.target.value)} placeholder="0x…" autoCapitalize="none" autoComplete="off" spellCheck={false} className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 font-mono text-xs text-white outline-none focus:border-primary/60" required />
              <button disabled={verifying} className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/50 bg-primary/10 px-5 py-3.5 text-[10px] font-black tracking-[.2em] text-primary transition hover:bg-primary/15 disabled:opacity-50">
                {verifying ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {verifying ? "VERIFYING ON-CHAIN…" : "VERIFY TRANSFER"}
              </button>
            </form>
            <p className="mt-3 text-[10px] leading-5 text-white/35">Request expires {new Date(deposit.deposit.expires_at).toLocaleString()}.</p>
          </section>
        )}

        <button type="button" onClick={() => void refreshBalance().then(() => toast.success("Wallet refreshed.")).catch(() => toast.error("Could not refresh wallet."))} className="mt-5 inline-flex items-center gap-2 text-[10px] font-bold tracking-[.15em] text-white/45 hover:text-primary"><RefreshCw className="h-3.5 w-3.5" /> REFRESH BALANCE</button>
        <p className="mt-6 text-[10px] leading-5 text-white/30">Deposits are credited only after the server verifies the token contract, recipient, exact amount, successful receipt and required confirmations. A screenshot or client-side success message is never accepted as proof.</p>
      </main>
    </div>
  );
}
