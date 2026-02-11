import { ContractStatus } from '../enums';

export interface Contract {
  id: string;
  jobId: string;
  workerId: string;
  employerId: string;
  status: ContractStatus;
  pdfUrl?: string;
  hash?: string;
  createdAt: string;
}
