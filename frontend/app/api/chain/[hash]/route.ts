import { NextResponse } from "next/server";
import { ConcordiumGRPCNodeClient, credentials } from "@concordium/web-sdk/nodejs";
import { TransactionHash, TransactionStatusEnum, TransactionKindString, isSuccessTransaction, AccountAddress, BlockHash } from "@concordium/web-sdk";
import { TESTNET_GENESIS_HASH } from "../../../../lib/network";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ hash: string }> }) {
  const { hash } = await context.params;
  if (!/^[0-9a-f]{64}$/.test(hash)) return NextResponse.json({ error: "Invalid transaction hash" }, { status: 400 });
  // Fixed Testnet node: caller cannot supply an RPC URL or trigger signing.
  const client = new ConcordiumGRPCNodeClient("grpc.testnet.concordium.com", 20000, credentials.createSsl(), { timeout: 10000 });
  try {
    const consensus = await client.getConsensusStatus();
    if (BlockHash.toHexString(consensus.genesisBlock) !== TESTNET_GENESIS_HASH) throw new Error("Wrong network");
    const result = await client.getBlockItemStatus(TransactionHash.fromHexString(hash));
    if (result.status !== TransactionStatusEnum.Finalized) return NextResponse.json({ network: "testnet", status: result.status, success: false });
    const { summary, blockHash } = result.outcome;
    if (!summary) throw new Error("Unrecognized transaction summary");
    const data = "transactionType" in summary && summary.transactionType === TransactionKindString.RegisterData ? summary.dataRegistered.data : null;
    return NextResponse.json({ network: "testnet", status: "finalized", success: isSuccessTransaction(summary),
      transaction_hash: hash, block: BlockHash.toHexString(blockHash),
      sender: "sender" in summary ? AccountAddress.toBase58(summary.sender) : null, registered_data: data,
      source: "grpc.testnet.concordium.com:20000" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Testnet status unavailable; no confirmation inferred" }, { status: 503 });
  }
}
