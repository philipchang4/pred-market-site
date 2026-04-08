'use client';

import {
  Transaction,
  TransactionButton,
  TransactionStatus,
} from '@coinbase/onchainkit/transaction';
import { useMemo } from 'react';
import { useReadContracts } from 'wagmi';
import type { useAccount } from 'wagmi';
import { encodeFunctionData, formatEther, parseEther } from 'viem';
import { baseSepolia } from 'viem/chains';

import type { PodMarket } from '@/lib/podConfig';
import { ERC20ABI, PredictionMarketABI } from '@/lib/contracts';

const MARKET_ID = 0n;
const VOTE_AMOUNT = parseEther('1');

type MarketTuple = readonly [string, bigint, bigint, boolean, boolean];

interface MarketCardProps {
  pod: PodMarket;
  account: ReturnType<typeof useAccount>;
}

export function MarketCard({ pod, account }: MarketCardProps) {
  const walletAddress = account.address;

  const contracts = useMemo(() => {
    const marketsRead = {
      address: pod.marketAddress,
      abi: PredictionMarketABI,
      functionName: 'markets' as const,
      args: [MARKET_ID] as const,
    };
    if (!walletAddress) {
      return [marketsRead];
    }
    return [
      marketsRead,
      {
        address: pod.marketAddress,
        abi: PredictionMarketABI,
        functionName: 'hasVoted' as const,
        args: [MARKET_ID, walletAddress] as const,
      },
    ];
  }, [pod.marketAddress, walletAddress]);

  const { data, isPending, isError, refetch } = useReadContracts({ contracts });

  const voteYesCalls = useMemo(
    () => [
      {
        to: pod.tokenAddress,
        data: encodeFunctionData({
          abi: ERC20ABI,
          functionName: 'approve',
          args: [pod.marketAddress, VOTE_AMOUNT],
        }),
      },
      {
        to: pod.marketAddress,
        data: encodeFunctionData({
          abi: PredictionMarketABI,
          functionName: 'vote',
          args: [MARKET_ID, true, VOTE_AMOUNT],
        }),
      },
    ],
    [pod.marketAddress, pod.tokenAddress],
  );

  const voteNoCalls = useMemo(
    () => [
      {
        to: pod.tokenAddress,
        data: encodeFunctionData({
          abi: ERC20ABI,
          functionName: 'approve',
          args: [pod.marketAddress, VOTE_AMOUNT],
        }),
      },
      {
        to: pod.marketAddress,
        data: encodeFunctionData({
          abi: PredictionMarketABI,
          functionName: 'vote',
          args: [MARKET_ID, false, VOTE_AMOUNT],
        }),
      },
    ],
    [pod.marketAddress, pod.tokenAddress],
  );

  const marketRead = data?.[0];
  const votedRead = data?.[1];

  const marketTuple: MarketTuple | undefined =
    marketRead?.status === 'success'
      ? (marketRead.result as MarketTuple)
      : undefined;
  const hasVoted =
    votedRead?.status === 'success'
      ? Boolean(votedRead.result as boolean)
      : false;

  const question = marketTuple?.[0] ?? '';
  const yesPool = marketTuple?.[1] ?? 0n;
  const noPool = marketTuple?.[2] ?? 0n;
  const resolved = marketTuple?.[3] ?? false;
  const outcome = marketTuple?.[4] ?? false;

  const totalPool = yesPool + noPool;
  const yesBarPct =
    totalPool === 0n ? 50 : Number((yesPool * 100n) / totalPool);
  const noBarPct = 100 - yesBarPct;

  if (isPending && !data) {
    return (
      <div className="border border-gray-700 rounded-xl p-5 min-h-[200px] bg-gray-900/40 animate-pulse">
        <div className="h-4 bg-gray-700 rounded w-3/4 mb-4" />
        <div className="h-3 bg-gray-800 rounded w-full mb-2" />
        <div className="h-8 bg-gray-800 rounded w-full" />
      </div>
    );
  }

  if (isError || marketRead?.status === 'failure') {
    return (
      <div className="border border-red-900/50 rounded-xl p-5 min-h-[200px] bg-red-950/20">
        <p className="text-sm text-red-400">
          Could not load {pod.owner}&apos;s market. Check the address on Base Sepolia.
        </p>
      </div>
    );
  }

  let statusLine: { text: string; className: string };
  if (resolved) {
    statusLine = {
      text: `Resolved — outcome: ${outcome ? 'Yes' : 'No'}`,
      className: 'text-amber-200',
    };
  } else if (!walletAddress) {
    statusLine = {
      text: 'Connect a wallet to see whether you have voted.',
      className: 'text-gray-500',
    };
  } else if (hasVoted) {
    statusLine = {
      text: 'You have already voted on this market.',
      className: 'text-gray-400',
    };
  } else {
    statusLine = {
      text: 'You have not voted yet.',
      className: 'text-emerald-200/90',
    };
  }

  const voteDisabled =
    !walletAddress || resolved || hasVoted || isPending || !marketTuple;

  return (
    <div className="border border-gray-700 rounded-xl p-5 flex flex-col gap-4 bg-gray-900/40 min-h-[200px]">
      <div className="text-xs text-gray-500">{pod.owner}&apos;s market</div>
      <h2 className="text-lg font-semibold text-white leading-snug">{question}</h2>

      <div className="space-y-2">
        <div className="flex justify-between text-sm text-gray-300">
          <span>
            Yes <span className="text-emerald-400">{formatEther(yesPool)}</span>
          </span>
          <span>
            No <span className="text-rose-400">{formatEther(noPool)}</span>
          </span>
        </div>
        <div className="h-3 w-full rounded-full overflow-hidden flex">
          <div
            className="h-full bg-emerald-500 transition-all shrink-0"
            style={{ width: `${yesBarPct}%` }}
          />
          <div
            className="h-full bg-rose-600 transition-all shrink-0"
            style={{ width: `${noBarPct}%` }}
          />
        </div>
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-2">
        <p className={`text-sm ${statusLine.className}`}>{statusLine.text}</p>

        <div className="flex gap-2">
          <Transaction
            chainId={baseSepolia.id}
            calls={voteYesCalls}
            onSuccess={() => {
              void refetch();
            }}
            className="flex-1"
          >
            <TransactionButton
              text="Vote Yes"
              disabled={voteDisabled}
              className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white py-2 text-sm font-medium disabled:opacity-40"
            />
            <TransactionStatus>{null}</TransactionStatus>
          </Transaction>
          <Transaction
            chainId={baseSepolia.id}
            calls={voteNoCalls}
            onSuccess={() => {
              void refetch();
            }}
            className="flex-1"
          >
            <TransactionButton
              text="Vote No"
              disabled={voteDisabled}
              className="w-full rounded-lg bg-rose-700 hover:bg-rose-600 text-white py-2 text-sm font-medium disabled:opacity-40"
            />
            <TransactionStatus>{null}</TransactionStatus>
          </Transaction>
        </div>
      </div>
    </div>
  );
}
