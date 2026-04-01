'use client';

import { PrivyProvider as BasePrivyProvider } from '@privy-io/react-auth';
import { polygon, polygonAmoy } from 'viem/chains';

const chain = process.env.NEXT_PUBLIC_CHAIN === 'polygon' ? polygon : polygonAmoy;

export default function PrivyProvider({ children }: { children: React.ReactNode }) {
  return (
    <BasePrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID!}
      config={{
        loginMethods: ['google', 'wallet'],
        appearance: {
          theme: 'dark',
          accentColor: '#f59e0b',
        },
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'all-users',
          },
        },
        defaultChain: chain,
        supportedChains: [chain],
        externalWallets: {
          coinbaseWallet: {},
        },
      }}
    >
      {children}
    </BasePrivyProvider>
  );
}
