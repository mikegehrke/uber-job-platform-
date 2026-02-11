import { ApplicationStatus } from '../enums';

export interface Application {
  id: string;
  jobId: string;
  workerId: string;
  status: ApplicationStatus;
  createdAt: string;
}
