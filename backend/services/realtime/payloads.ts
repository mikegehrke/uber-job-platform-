export interface BasePayload {
  entity: 'job' | 'application' | 'assignment' | 'contract';
  entityId: string;
  timestamp: string; // ISO
}

export interface JobPublishedPayload extends BasePayload {
  entity: 'job';
  employerId: string;
}

export interface ApplicationCreatedPayload extends BasePayload {
  entity: 'application';
  jobId: string;
  workerId: string;
}

export interface AssignmentPayload extends BasePayload {
  entity: 'assignment';
  jobId: string;
  workerId: string;
}

export interface ContractPayload extends BasePayload {
  entity: 'contract';
  jobId: string;
  workerId: string;
  employerId: string;
}
