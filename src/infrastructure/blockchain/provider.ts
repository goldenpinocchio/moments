import type { EconomicRewardCandidate, EconomicRewardStatus } from '../../domain/rewardPipeline';

export type BlockchainNetwork = string;

export type WalletAccountStatus = 'pending' | 'active' | 'disabled' | 'failed';

export interface WalletAccountRecord {
  id: string;
  userId: string;
  network: BlockchainNetwork;
  address: string;
  walletType: string;
  status: WalletAccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RewardLedgerRecord {
  id: string;
  userId: string;
  rewardType: string;
  amount: number;
  sourceEventType: EconomicRewardCandidate['sourceEventType'];
  sourceEventId: string;
  status: EconomicRewardStatus;
  network: BlockchainNetwork | null;
  assetIdentifier: string | null;
  blockchainTransactionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WalletProvisionInput {
  userId: string;
  network: BlockchainNetwork;
  walletType?: string;
}

export interface RewardSubmissionInput {
  userId: string;
  reward: EconomicRewardCandidate;
  walletAddress?: string | null;
}

export interface BlockchainProvider {
  provisionWallet(input: WalletProvisionInput): Promise<WalletAccountRecord | null>;
  getWalletAddress(userId: string, network?: BlockchainNetwork): Promise<string | null>;
  submitReward(input: RewardSubmissionInput): Promise<RewardLedgerRecord | null>;
  getTransactionStatus(blockchainTransactionId: string): Promise<EconomicRewardStatus | null>;
  getTokenBalance(address: string, network: BlockchainNetwork, assetIdentifier?: string | null): Promise<string | null>;
}
