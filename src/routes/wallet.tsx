import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDownToLine, CheckCircle2, LoaderCircle, RefreshCw, ShieldCheck, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app-header";
import { supabase } from "@/integrations/supabase/client";

type Asset = "USDC" | "USDT";
type Balance = { asset: Asset; balance: string; updated_at: string };
type Deposit = { id: string; asset: Asset; expected_amount: string; expires_at: string };
type DepositRequest = {
  deposit: Deposit;
  network: string;
  chainId: number;
  receiverAddress: string;
  tokenAddress: string;
  decimals: number;
};
type Eip1193Provider = {
  isMiniPay?: boolean;
  request(args: { method: string; params?: unknown[] | object }): Promise<unknown>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
};

const TEST_CHAIN_ID = 11142220n;
const ERC20_TRANSFER = "0xa9059cbb";
const ERC20_BALANCE_OF = "0x70a08231";

function getMiniPayProvider(): Eip1193Provider | null {
  if (typeof window === "undefined") return null;
  const provider = (window as Window & { ethereum?: Eip1193Provider }).ethereum;
  return provider?.isMiniPay === true ? provider : null;
}

function asHex(value: bigint): string {
  return "0x" + value.toString(16);
}

function amountToUnits(value: string, decimals: number): bigint {
  if (!/^(?:0|[1-9]\d{0,8})(?:\.\d{1,18})?$/.test(value)) throw new Error("Enter a valid amount.");
  const [whole, fraction = ""] = value.split(".");
  if (fraction.length > decimals) throw new Error(`This token supports at most ${decimals} decimal places.`);
  const units = BigInt(whole) * (10n ** BigInt(decimals)) +
    BigInt((fraction + "0".repeat(decimals)).slice(0, decimals) || "0");
  if (units <= 0n) throw new Error("Amount must be greater than zero.");
  return units;
}

function encodeTransfer(receiver: string, units: bigint): string {
  if (!/^0x[a-fA-F0-9]{40}$/.test(receiver)) throw new Error("The test receiver address is invalid.");
  return ERC20_TRANSFER + receiver.slice(2).toLowerCase().padStart(64, "0") + units.toString(16).padStart(64, "0");
}

function encodeBalanceOf(account: string): string {
  return ERC20_BALANCE_OF + account.slice(2).toLowerCase().padStart(64, "0");
}

function decodeHex(value: unknown): bigint {
  if (typeof value !== "string" || !/^0x[0-9a-f]+$/i.test(value)) throw new Error("MiniPay returned an invalid blockchain value.");
  return BigInt(value);
}

export const Route = createFileRoute("/wallet")({
  ssr: false,
  head: () => ({ meta: [{ title: "Wallet deposits — DRAG X" }] }),
  component: WalletPage,
});

function WalletPage() {
  const navigate = useNavigate();
  const connectionAttempted = useRef(false);
  const [ready, setReady] = useState(false);
  const [miniPay, setMiniPay] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [asset, setAsset] = useState<Asset>("USDT");
  const [amount, setAmount] = useState("5");
  const [balances, setBalances] = useState<Balance[]>([]);
  const [deposit, setDeposit] = useState<DepositRequest | null>(null);
  const [txHash, setTxHash] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState("");

  const refreshBalance = useCallback(async () => {
    const { data, error } = await supabase.functions.invoke("celo-deposits", {
      body: { action: "balance" },
    });
    if (error) throw error;
    setBalances((data?.balances ?? []) as Balance[]);
  }, []);

  const connectMiniPay = useCallback(async () => {
    const provider = getMiniPayProvider();
    if (!provider) {
      setMiniPay(false);
      setConnected(false);
      return;
    }
    setMiniPay(true);
    setConnecting(true);
    try {
      const chain = decodeHex(await provider.request({ method: "eth_chainId" }));
      if (chain !== TEST_CHAIN_ID) {
        setConnected(false);
        setMessage("Switch MiniPay to Celo Sepolia using Developer Settings → Use Testnet, then reopen this page.");
        return;
      }
      const accounts = await provider.request({ method: "eth_requestAccounts" }) as string[];
      if (!Array.isArray(accounts) || !accounts[0] || !/^0x[a-fA-F0-9]{40}$/.test(accounts[0])) {
        throw new Error("MiniPay did not return an available account.");
      }
      setConnected(true);
      setMessage("");
    } catch (error) {
      setConnected(false);
      setMessage(error instanceof Error ? error.message : "MiniPay connection was not completed.");
    } finally {
      setConnecting(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const provider = getMiniPayProvider();
    if (provider) {
      setMiniPay(true);
      const handleAccounts = (...args: unknown[]) => setConnected(Array.isArray(args[0]) && args[0].length > 0);
      const handleChain = () => { setConnected(false); void connectMiniPay(); };
      provider.on?.("accountsChanged", handleAccounts);
      provider.on?.("chainChanged", handleChain);
      if (!connectionAttempted.current) {
        connectionAttempted.current = true;
        void connectMiniPay();
      }
      return () => {
        active = false;
        provider.removeListener?.("accountsChanged", handleAccounts);
        provider.removeListener?.("chainChanged", handleChain);
      };
    }
    setMiniPay(false);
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
  }, [connectMiniPay, navigate, refreshBalance]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (!data.session) {
        await navigate({ to: "/account", replace: true });
        return;
      }
      try { await refreshBalance(); }
      catch (error) { toast.error(error instanceof Error ? error.message : "Could not load wallet."); }
      finally { if (active) setReady(true); }
    })();
    return () => { active = false; };
  }, [navigate, refreshBalance]);

  async function verifyTransfer(intent: DepositRequest, hash: string) {
    const { data, error } = await supabase.functions.invoke("celo-deposits", {
      body: { action: "verify", depositId: intent.deposit.id, txHash: hash },
    });
    if (error) throw error;
    if (data?.credited) {
      setBalances((data.balances ?? []) as Balance[]);
      setDeposit(null);
      setTxHash("");
      setMessage("Testnet transfer verified and credited to your DRAG X test balance.");
      toast.success("Testnet deposit verified.");
      return;
    }
    setMessage(data?.error ?? "Transfer submitted. Waiting for blockchain confirmation; use Check status shortly.");
  }

  async function startDeposit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const provider = getMiniPayProvider();
    if (!provider || !connected) {
      toast.error("Open DRAG X inside MiniPay and connect your testnet wallet.");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const chain = decodeHex(await provider.request({ method: "eth_chainId" }));
      if (chain !== TEST_CHAIN_ID) throw new Error("MiniPay is not on Celo Sepolia. Enable Use Testnet and reopen DRAG X.");
      const accounts = await provider.request({ method: "eth_accounts" }) as string[];
      const account = accounts?.[0];
      if (!account || !/^0x[a-fA-F0-9]{40}$/.test(account)) throw new Error("Reconnect MiniPay and try again.");

      const { data, error } = await supabase.functions.invoke("celo-deposits", {
        body: { action: "create", asset, amount: amount.trim() },
      });
      if (error) throw error;
      if (!data?.deposit?.id || !data?.receiverAddress || !data?.tokenAddress || !Number.isInteger(data?.decimals)) {
        throw new Error(data?.error ?? "The test deposit request could not be created.");
      }
      const intent = data as DepositRequest;
      setDeposit(intent);

      const units = amountToUnits(intent.deposit.expected_amount, intent.decimals);
      const calldata = encodeTransfer(intent.receiverAddress, units);
      const tokenBalanceHex = await provider.request({
        method: "eth_call",
        params: [{ to: intent.tokenAddress, data: encodeBalanceOf(account) }, "latest"],
      });
      if (decodeHex(tokenBalanceHex) < units) throw new Error(`Your ${asset} test-token balance is too low for this transfer.`);

      const tx = { from: account, to: intent.tokenAddress, data: calldata, value: "0x0" };
      const gas = decodeHex(await provider.request({ method: "eth_estimateGas", params: [tx] }));
      const gasPrice = decodeHex(await provider.request({ method: "eth_gasPrice" }));
      const nativeBalance = decodeHex(await provider.request({ method: "eth_getBalance", params: [account, "latest"] }));
      if (nativeBalance < gas * gasPrice) throw new Error("Your wallet does not have enough test CELO to pay the network fee.");

      const hash = await provider.request({ method: "eth_sendTransaction", params: [tx] });
      if (typeof hash !== "string" || !/^0x[a-fA-F0-9]{64}$/.test(hash)) throw new Error("MiniPay did not return a valid transaction hash.");
      setTxHash(hash);
      setMessage("Transfer submitted. DRAG X is checking the transaction on Celo Sepolia…");
      await verifyTransfer(intent, hash);
    } catch (error) {
      const text = error instanceof Error ? error.message : "The transfer could not be completed.";
      setMessage(text);
      toast.error(text);
    } finally {
      setLoading(false);
    }
  }

  async function checkStatus() {
    if (!deposit || !txHash) return;
    setVerifying(true);
    try { await verifyTransfer(deposit, txHash); }
    catch (error) {
      const text = error instanceof Error ? error.message : "Could not check the transaction.";
      setMessage(text);
      toast.error(text);
    } finally { setVerifying(false); }
  }

  const formatBalance = (code: Asset) => balances.find((item) => item.asset === code)?.balance ?? "0";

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
          <p className="mt-2 text-xs leading-5 text-white/60">This is a Celo Sepolia test build. Test tokens have no cash value. Do not send real funds. Live payments are not enabled.</p>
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
          <p className="text-[9px] font-black tracking-[.25em] text-primary">MINIPAY / CELO SEPOLIA</p>
          <h2 className="display mt-2 text-2xl">PAY FROM MINIPAY.</h2>
          {!miniPay ? (
            <p className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[.05] p-4 text-xs leading-5 text-amber-100/80">Open this DRAG X page using MiniPay's Developer Settings → Load URL. The MiniPay wallet connection is detected automatically.</p>
          ) : (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-3 text-xs">
              <span className={connected ? "h-2 w-2 rounded-full bg-emerald-400" : "h-2 w-2 rounded-full bg-amber-400"} />
              <span className="text-white/70">{connecting ? "Connecting to MiniPay…" : connected ? "MiniPay connected · Celo Sepolia" : "MiniPay detected · connection pending"}</span>
            </div>
          )}
          {message && <p role="status" className="mt-4 rounded-xl border border-primary/20 bg-primary/[.06] p-3 text-xs leading-5 text-white/75">{message}</p>}
          <form onSubmit={startDeposit} className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-[10px] font-bold tracking-[.16em] text-white/55">TEST TOKEN</label>
              <div className="grid grid-cols-2 gap-2">
                {(["USDT", "USDC"] as const).map((code) => (
                  <button key={code} type="button" onClick={() => setAsset(code)} className={`rounded-xl border px-4 py-3 text-xs font-black tracking-wider transition ${asset === code ? "border-primary bg-primary/10 text-primary" : "border-white/10 bg-black/30 text-white/50"}`}>{code} TEST</button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="deposit-amount" className="mb-2 block text-[10px] font-bold tracking-[.16em] text-white/55">AMOUNT</label>
              <input id="deposit-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="5.00" className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none focus:border-primary/60" required />
            </div>
            <button disabled={loading || connecting || !miniPay || !connected} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-[10px] font-black tracking-[.2em] text-black transition hover:brightness-110 disabled:opacity-50">
              {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ArrowDownToLine className="h-4 w-4" />}
              {loading ? "WAITING FOR MINIPAY…" : "SEND TEST PAYMENT"}
            </button>
          </form>
          {deposit && txHash && (
            <div className="mt-5 rounded-xl border border-white/10 bg-black/40 p-4">
              <p className="text-[10px] font-bold tracking-[.15em] text-white/50">TRANSACTION SUBMITTED</p>
              <p className="mt-2 break-all font-mono text-[10px] text-white/60">{txHash}</p>
              <button type="button" disabled={verifying} onClick={() => void checkStatus()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/50 bg-primary/10 px-4 py-3 text-[10px] font-black tracking-[.16em] text-primary disabled:opacity-50">
                {verifying ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                CHECK PAYMENT STATUS
              </button>
            </div>
          )}
        </section>

        <p className="mt-6 text-[10px] leading-5 text-white/30">MiniPay asks you to approve each test transfer. DRAG X never receives your recovery phrase or private key and does not display your wallet account address. The server credits a test balance only after verifying the on-chain token, recipient, exact amount, successful receipt and required confirmations.</p>
      </main>
    </div>
  );
}
