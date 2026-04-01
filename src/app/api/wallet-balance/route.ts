import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';

const USDC_ABI = ['function balanceOf(address account) view returns (uint256)'];

// USDC contracts — mainnet has two variants, testnet uses Circle's mock
const NATIVE_USDC  = process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS || '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
// Bridged USDC.e only exists on mainnet; skip on testnet
const BRIDGED_USDC = process.env.NEXT_PUBLIC_CHAIN === 'polygon' ? '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174' : null;

// Use the configured RPC first (Alchemy), then public fallbacks for the same network
const PRIMARY_RPC = process.env.NEXT_PUBLIC_POLYGON_RPC_URL!;
const IS_MAINNET = process.env.NEXT_PUBLIC_CHAIN === 'polygon';

const RPCS = IS_MAINNET
  ? [PRIMARY_RPC, 'https://rpc.ankr.com/polygon', 'https://polygon.llamarpc.com']
  : [PRIMARY_RPC, 'https://rpc-amoy.polygon.technology'];

// Query a single RPC directly via fetch (no ethers provider retry noise)
async function queryBalanceOf(rpc: string, contractAddress: string, walletAddress: string): Promise<number> {
  const data = new ethers.Interface(USDC_ABI).encodeFunctionData('balanceOf', [walletAddress]);
  const res = await fetch(rpc, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: contractAddress, data }, 'latest'] }),
    signal: AbortSignal.timeout(5000),
  });
  const json = await res.json();
  if (json.error || !json.result || json.result === '0x') return 0;
  return Number(ethers.formatUnits(BigInt(json.result), 6));
}

async function getBalance(contractAddress: string, walletAddress: string): Promise<number> {
  for (const rpc of RPCS) {
    try {
      return await queryBalanceOf(rpc, contractAddress, walletAddress);
    } catch {
      continue;
    }
  }
  return 0;
}

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get('address');
  if (!address || !ethers.isAddress(address)) {
    return NextResponse.json({ error: 'Invalid address' }, { status: 400 });
  }

  try {
    const [native, bridged] = await Promise.all([
      getBalance(NATIVE_USDC, address),
      BRIDGED_USDC ? getBalance(BRIDGED_USDC, address) : Promise.resolve(0),
    ]);

    return NextResponse.json({
      usdc: (native + bridged).toFixed(2),
      native: native.toFixed(2),
      bridged: bridged.toFixed(2),
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
