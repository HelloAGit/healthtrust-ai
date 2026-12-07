import type { APIVerifiableCredential, WalletApi, SmartContractParameters } from "@concordium/browser-wallet-api-helpers";
import { TESTNET_GENESIS_HASH } from "./network";

export type Statement = { type: "AttributeInSet" | "RevealAttribute"; attributeTag: string; set?: string[] };
export async function testnetWallet(expectedAccount = ""): Promise<{ wallet: WalletApi; account: string }> {
  const { detectConcordiumProvider } = await import("@concordium/browser-wallet-api-helpers");
  const wallet = await detectConcordiumProvider(3000);
  const account = await wallet.connect();
  if (!account) throw new Error("Wallet connection declined");
  await checkNetwork(wallet);
  if (expectedAccount && account !== expectedAccount) throw new Error("Select the configured Testnet operator account in your wallet");
  return { wallet, account };
}
export async function checkNetwork(wallet: WalletApi) {
  if (await wallet.getSelectedChain() !== TESTNET_GENESIS_HASH) throw new Error("Select Concordium Testnet in your wallet");
}
export async function prove(wallet: WalletApi, request: { issuer: string; challenge: string; statement: Statement[] }) {
  const { ContractAddress, Web3StatementBuilder } = await import("@concordium/web-sdk");
  await checkNetwork(wallet);
  const match = /^did:ccd:testnet:sci:(\d+):(\d+)\/issuer\/?$/.exec(request.issuer);
  if (!match) throw new Error("Invalid Testnet issuer");
  const builder = new Web3StatementBuilder().addForVerifiableCredentials(
    [ContractAddress.create(BigInt(match[1]), BigInt(match[2]))], b => {
      for (const statement of request.statement) {
        if (statement.type === "RevealAttribute") b.revealAttribute(statement.attributeTag);
        else if (statement.type === "AttributeInSet" && statement.set) b.addMembership(statement.attributeTag, statement.set);
        else throw new Error("Unsupported proof statement");
      }
    });
  return wallet.requestVerifiablePresentation(request.challenge, builder.getStatements());
}
export async function issueToWallet(wallet: WalletApi, credential: APIVerifiableCredential, metadataUrl: { url: string }, callback: Parameters<WalletApi["addWeb3IdCredential"]>[2]) {
  await checkNetwork(wallet);
  return wallet.addWeb3IdCredential(credential, metadataUrl, callback);
}
export async function anchorCommitment(wallet: WalletApi, account: string, commitment: string) {
  const { AccountTransactionType, DataBlob } = await import("@concordium/web-sdk");
  await checkNetwork(wallet);
  if (!/^[0-9a-f]{64}$/.test(commitment)) throw new Error("Invalid commitment");
  const bytes = Uint8Array.from(commitment.match(/../g)!, pair => parseInt(pair, 16));
  return wallet.sendTransaction(account, AccountTransactionType.RegisterData, { data: new DataBlob(bytes.buffer) });
}

export type RegistrationPlan = { network: string; sender: string; agent_uri: string; card_sha256: string;
  contract: { index: number; subindex: number }; parameter_hex: string; schema_json: SmartContractParameters; expires_at: number };

export async function registerAgent(wallet: WalletApi, account: string, plan: RegistrationPlan) {
  await checkNetwork(wallet);
  if (plan.network !== "testnet" || plan.sender !== account || plan.expires_at * 1000 <= Date.now()) throw new Error("Registration plan expired or wallet changed");
  if (await wallet.getMostRecentlySelectedAccount() !== account) throw new Error("Reconnect the selected account");
  const { ConcordiumGRPCClient, ContractAddress, ContractName, InitName, EntrypointName, ReceiveName,
    CcdAmount, Energy, AccountAddress, AccountTransactionType, Parameter, serializeUpdateContractParameters } = await import("@concordium/web-sdk");
  const client = new ConcordiumGRPCClient(wallet.grpcTransport);
  const address = ContractAddress.create(BigInt(plan.contract.index), BigInt(plan.contract.subindex));
  const info = await client.getInstanceInfo(address);
  const schema = await client.getEmbeddedSchema(info.sourceModule);
  if (!schema) throw new Error("Registry has no embedded schema; signing disabled");
  const contractName = ContractName.fromString(InitName.toString(info.name).replace(/^init_/, ""));
  const entrypoint = EntrypointName.fromString("register");
  const version = schema.type === "unversioned" ? schema.version : undefined;
  const parameter = serializeUpdateContractParameters(contractName, entrypoint, plan.schema_json, schema.buffer, version);
  if (Parameter.toHexString(parameter) !== plan.parameter_hex.toLowerCase()) throw new Error("MCP parameter does not match the on-chain schema");
  const payload = { amount: CcdAmount.zero(), address, receiveName: ReceiveName.create(contractName, entrypoint),
    maxContractExecutionEnergy: Energy.create(10000) };
  const simulation = await client.invokeContract({ invoker: AccountAddress.fromBase58(account), contract: address,
    method: payload.receiveName, parameter, amount: payload.amount, energy: payload.maxContractExecutionEnergy });
  if (simulation.tag !== "success") throw new Error("Registration simulation failed; signing disabled");
  await checkNetwork(wallet);
  const base64 = btoa(String.fromCharCode(...new Uint8Array(schema.buffer)));
  return wallet.sendTransaction(account, AccountTransactionType.Update, payload, plan.schema_json,
    { type: "module", value: base64 }, version);
}
