import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('wagmi', () => ({
  useAccount: () => ({ address: undefined }),
  useChainId: () => 84532,
  useSwitchChain: () => ({ switchChain: vi.fn() }),
  useReadContracts: () => ({
    data: [
      {
        status: 'success',
        result: [
          'Test market question?',
          1_000_000_000_000_000_000n,
          2_000_000_000_000_000_000n,
          false,
          false,
        ],
      },
    ],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('@coinbase/onchainkit/transaction', () => ({
  Transaction: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="ockTransaction-wrap">{children}</div>
  ),
  TransactionButton: ({ text }: { text?: React.ReactNode }) => (
    <button type="button">{text}</button>
  ),
  TransactionStatus: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@coinbase/onchainkit', () => ({
  OnchainKitProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@coinbase/onchainkit/identity', () => ({
  Address: () => null,
  Avatar: () => null,
  EthBalance: () => null,
  Identity: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Name: () => null,
}));

vi.mock('@coinbase/onchainkit/wallet', () => ({
  ConnectWallet: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Wallet: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  WalletDropdown: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  WalletDropdownDisconnect: () => null,
  WalletDropdownLink: () => null,
}));

describe('App (empty POD_MARKETS)', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('renders the setup checklist when POD_MARKETS is empty', async () => {
    vi.doMock('@/lib/podConfig', () => ({
      POD_MARKETS: [],
    }));
    const { default: AppEmpty } = await import('./page');
    render(<AppEmpty />);
    expect(screen.getByText('🔮 Prediction Market Aggregator')).toBeInTheDocument();
    expect(screen.getByText(/isn't wired up yet/)).toBeInTheDocument();
    expect(screen.getByText('lib/podConfig.ts')).toBeInTheDocument();
    expect(screen.getByText('App running')).toBeInTheDocument();
  });
});

describe('App (with POD_MARKETS entries)', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('renders MarketCard stubs when POD_MARKETS has entries', async () => {
    vi.doMock('@/lib/podConfig', () => ({
      POD_MARKETS: [
        {
          owner: 'TestAlice',
          marketAddress: '0x1111111111111111111111111111111111111111',
          tokenAddress: '0x2222222222222222222222222222222222222222',
        },
        {
          owner: 'TestBob',
          marketAddress: '0x3333333333333333333333333333333333333333',
          tokenAddress: '0x4444444444444444444444444444444444444444',
        },
      ],
    }));

    const { default: AppWithMarkets } = await import('./page');
    render(<AppWithMarkets />);

    expect(screen.queryByText('MarketCard not implemented yet')).not.toBeInTheDocument();
    expect(screen.getAllByText('Test market question?')).toHaveLength(2);
    expect(screen.getByText(/TestAlice/)).toBeInTheDocument();
    expect(screen.getByText(/TestBob/)).toBeInTheDocument();
  });
});
