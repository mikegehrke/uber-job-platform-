import { AssignmentStatus } from '../enums';

export interface Assignment {
  id: string;
  jobId: string;
  workerId: string;
  status: AssignmentStatus;
  startedAt?: string;
  completedAt?: string;
}
