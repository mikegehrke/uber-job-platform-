import { JobStatus } from '../enums';

export interface Job {
  id: string;
  employerId: string;
  title: string;
  description: string;
  location: string;
  hourlyRate: number;
  status: JobStatus;
  createdAt: string;
}
