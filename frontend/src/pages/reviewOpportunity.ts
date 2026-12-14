import { hasAuthority } from '@/api/client';
import type { ContractSettlement, Job, Review, User } from '@/api/types';

export function reviewOpportunity(job: Job, user: User, settlement: ContractSettlement | null, rows: Review[], blocked = false) {
  return !blocked && (user.id === job.clientUserId || user.id === job.freelancerId) && !hasAuthority(user, 'ROLE_ADMIN') && job.status === 'COMPLETED' && job.contract?.status === 'COMPLETED' && job.contract.milestoneStatus === 'RELEASED'
    && settlement?.contractId === job.contract.id && settlement.jobId === job.id && settlement.milestoneId === job.contract.milestoneId && settlement.moneyStatus === 'SUCCEEDED'
    && rows.some(r => r.contractId === job.contract?.id && r.reviewerId === user.id && r.revieweeId === (user.id === job.clientUserId ? job.freelancerId : job.clientUserId) && !r.submitted);
}
