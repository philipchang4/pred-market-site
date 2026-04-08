import { NextResponse } from 'next/server';
import { createPublicClient, formatEther, http } from 'viem';
import { baseSepolia } from 'viem/chains';

import { PredictionMarketABI } from '@/lib/contracts';
import { POD_MARKETS } from '@/lib/podConfig';

export const dynamic = 'force-dynamic';

const rpcUrl =
  process.env.BASE_SEPOLIA_RPC ||
  process.env.NEXT_PUBLIC_RPC_URL ||
  'https://sepolia.base.org';

export async function GET() {
  const client = createPublicClient({
    chain: baseSepolia,
    transport: http(rpcUrl),
  });

  try {
    const markets = await Promise.all(
      POD_MARKETS.map(async (pod) => {
        const [question, yesPool, noPool, resolved, outcome] =
          await client.readContract({
            address: pod.marketAddress,
            abi: PredictionMarketABI,
            functionName: 'markets',
            args: [0n],
          });

        return {
          owner: pod.owner,
          marketAddress: pod.marketAddress,
          tokenAddress: pod.tokenAddress,
          question,
          yesPool: formatEther(yesPool),
          noPool: formatEther(noPool),
          resolved,
          outcome,
        };
      }),
    );

    return NextResponse.json({ markets });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to read market data from chain';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
