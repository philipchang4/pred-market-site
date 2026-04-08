export type PodMarket = {
  owner: string;
  marketAddress: `0x${string}`;
  tokenAddress: `0x${string}`;
};

export const POD_MARKETS: PodMarket[] = [
  // Collect addresses from your pod-mates and add them here!
  // Example:\
  {
    owner: "Philip",
    marketAddress: "0xaD17969d3C9E6A2201fbEfFFE5Ed0D95e9697d94",
    tokenAddress: "0x6dC8d664a5f67fDD2152bF578F5B55c8E2F90941",
  },
  {
    owner: "Alec",
    marketAddress: "0x9541BEfA4288e3f125878Dd9606b3Bedd5C73722",
    tokenAddress: "0x953dF32d41Ca2Dd414853114A7b9E07551EdB372",
  },
];
