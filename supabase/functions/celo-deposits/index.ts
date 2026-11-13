import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const CELO_SEPOLIA_CHAIN_ID = 11142220n;

type AcceptedToken = { address: string; decimals: number };
type TokenMap = Record<"USDC" | "USDT", AcceptedToken>;

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function requiredEnv(name: string): string {
  const value = Deno.env.get(name)?.trim();
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}

function isAddress(value: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}

function parseTokenConfig(): TokenMap {
  const raw = JSON.parse(requiredEnv("CELO_ACCEPTED_TOKENS")) as Record<string, AcceptedToken>;
  const result = {} as TokenMap;
  for (const asset of ["USDC", "USDT"] as const) {
    const token = raw[asset];
    if (!token || !isAddress(token.address) || !Number.isInteger(token.decimals) || token.decimals < 0 || token.decimals > 18) {
      throw new Error(`Invalid CELO_ACCEPTED_TOKENS configuration for ${asset}`);
    }
    result[asset] = { address: token.address.toLowerCase(), decimals: token.decimals };
  }
  return result;
}

function toUnits(amount: string, decimals: number): bigint {
  if (!/^(?:0|[1-9]\d{0,8})(?:\.\d{1,18})?$/.test(amount)) throw new Error("Enter a valid positive deposit amount.");
  const [whole, fraction = ""] = amount.split(".");
  if (fraction.length > decimals) throw new Error(`This token supports at most ${decimals} decimal places.`);
  const units = BigInt(whole) * (10n ** BigInt(decimals)) + BigInt((fraction + "0".repeat(decimals)).slice(0, decimals) || "0");
  if (units <= 0n) throw new Error("Deposit amount must be greater than zero.");
  return units;
}

function formatUnits(value: bigint, decimals: number): string {
  const scale = 10n ** BigInt(decimals);
  const whole = value / scale;
  const fraction = (value % scale).toString().padStart(decimals, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

async function rpc<T>(url: string, method: string, params: unknown[]): Promise<T> {
  const result = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!result.ok) throw new Error("Celo RPC request failed.");
  const payload = await result.json();
  if (payload.error) throw new Error("Celo RPC could not verify the transaction.");
  return payload.result as T;
}

async function main(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ error: "Method not allowed." }, 405);

  try {
    if (Deno.env.get("DRAGX_ENVIRONMENT") !== "test") {
      return response({ error: "Celo deposits are restricted to the isolated test environment until production approval." }, 503);
    }
    const chainId = BigInt(requiredEnv("CELO_CHAIN_ID"));
    if (chainId !== CELO_SEPOLIA_CHAIN_ID) {
      return response({ error: "Only Celo Sepolia testnet is enabled in this build." }, 503);
    }
    const rpcUrl = requiredEnv("CELO_RPC_URL");
    const receiver = requiredEnv("CELO_RECEIVER_ADDRESS");
    if (!isAddress(receiver)) throw new Error("Invalid receiving wallet address configuration.");
    const tokens = parseTokenConfig();

    const supabaseUrl = requiredEnv("SUPABASE_URL");
    const serviceKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "");
    if (!jwt || jwt === authHeader) return response({ error: "Sign in to use wallet deposits." }, 401);

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: authData, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !authData.user) return response({ error: "Your session is invalid. Please sign in again." }, 401);
    const userId = authData.user.id;
    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === "balance") {
      const { data, error } = await admin.from("wallet_balances").select("asset,balance,updated_at").eq("user_id", userId);
      if (error) throw new Error("Could not load your wallet balance.");
      return response({ balances: data ?? [], network: "CELO_SEPOLIA" });
    }

    if (action === "create") {
      const asset = body?.asset as "USDC" | "USDT";
      const amount = String(body?.amount ?? "");
      if (asset !== "USDC" && asset !== "USDT") return response({ error: "Choose a supported stablecoin." }, 400);
      const token = tokens[asset];
      let units: bigint;
      try {
        units = toUnits(amount, token.decimals);
      } catch (error) {
        return response({ error: error instanceof Error ? error.message : "Invalid deposit amount." }, 400);
      }
      const normalizedAmount = formatUnits(units, token.decimals);
      const { data, error } = await admin.from("wallet_deposits").insert({
        user_id: userId,
        chain_id: Number(CELO_SEPOLIA_CHAIN_ID),
        network: "CELO_SEPOLIA",
        asset,
        token_address: token.address,
        receiver_address: receiver.toLowerCase(),
        expected_amount: normalizedAmount,
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      }).select("id,asset,expected_amount,expires_at").single();
      if (error || !data) throw new Error("Could not create a deposit request. Confirm the test database has the wallet schema.");
      return response({
        deposit: { ...data, expected_amount: normalizedAmount },
        network: "Celo Sepolia",
        chainId: Number(CELO_SEPOLIA_CHAIN_ID),
        receiverAddress: receiver,
        tokenAddress: token.address,
        decimals: token.decimals,
      });
    }

    if (action === "verify") {
      const depositId = String(body?.depositId ?? "");
      const txHash = String(body?.txHash ?? "").trim();
      if (!/^[0-9a-fA-F-]{36}$/.test(depositId)) return response({ error: "Invalid deposit request." }, 400);
      if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) return response({ error: "Enter a valid transaction hash." }, 400);

      const { data: deposit, error: depositError } = await admin.from("wallet_deposits")
        .select("id,user_id,chain_id,asset,token_address,receiver_address,expected_amount,status,expires_at")
        .eq("id", depositId).eq("user_id", userId).maybeSingle();
      if (depositError || !deposit) return response({ error: "Deposit request was not found." }, 404);
      if (deposit.status === "CONFIRMED") return response({ error: "This deposit has already been credited." }, 409);
      if (deposit.status !== "PENDING" || new Date(deposit.expires_at).getTime() < Date.now()) {
        return response({ error: "This deposit request has expired. Create a new one." }, 410);
      }

      const actualChainId = BigInt(await rpc<string>(rpcUrl, "eth_chainId", []));
      if (actualChainId !== CELO_SEPOLIA_CHAIN_ID) throw new Error("Configured RPC is not connected to Celo Sepolia.");
      const receipt = await rpc<any>(rpcUrl, "eth_getTransactionReceipt", [txHash]);
      if (!receipt) return response({ error: "Transaction not found yet. Wait for it to be included, then try again." }, 202);
      if (BigInt(receipt.status) !== 1n) return response({ error: "The blockchain transaction failed." }, 400);

      const latestBlock = BigInt(await rpc<string>(rpcUrl, "eth_blockNumber", []));
      const receiptBlock = BigInt(receipt.blockNumber);
      const confirmations = Number(latestBlock - receiptBlock + 1n);
      if (confirmations < 3) return response({ error: "Payment is on-chain but still awaiting confirmations. Try again shortly.", confirmations }, 202);

      const token = tokens[deposit.asset as "USDC" | "USDT"];
      if (token.address !== String(deposit.token_address).toLowerCase()) throw new Error("Deposit token configuration mismatch.");
      const expectedAmountText = String(deposit.expected_amount).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
      const expectedUnits = toUnits(expectedAmountText, token.decimals);
      const receiverTopic = "0x" + deposit.receiver_address.slice(2).toLowerCase().padStart(64, "0");
      const matches = (receipt.logs ?? []).filter((log: any) =>
        String(log.address).toLowerCase() === token.address &&
        String(log.topics?.[0]).toLowerCase() === TRANSFER_TOPIC &&
        String(log.topics?.[2]).toLowerCase() === receiverTopic &&
        BigInt(log.data) === expectedUnits
      );
      if (matches.length !== 1) return response({ error: "No single exact transfer to the DRAG X receiving wallet was found. Check the network, token and amount." }, 400);

      const { data: creditResult, error: creditError } = await admin.rpc("credit_verified_celo_deposit", {
        p_deposit_id: depositId,
        p_tx_hash: txHash.toLowerCase(),
        p_confirmations: confirmations,
      });
      if (creditError) throw new Error("Payment was verified, but wallet credit could not be completed. Contact DRAG X support with your deposit ID.");
      const { data: balances, error: balanceError } = await admin.from("wallet_balances")
        .select("asset,balance,updated_at").eq("user_id", userId);
      if (balanceError) throw new Error("Payment was credited, but the updated balance could not be loaded.");
      return response({ credited: true, credit: creditResult, balances: balances ?? [], confirmations });
    }

    return response({ error: "Unknown wallet action." }, 400);
  } catch (error) {
    console.error("celo-deposits error:", error);
    return response({ error: error instanceof Error ? error.message : "Wallet request failed." }, 500);
  }
}

Deno.serve(main);
