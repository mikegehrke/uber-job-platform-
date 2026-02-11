export const Channels = {
  JOBS_PUBLIC: 'jobs:public',               // workers sehen published jobs
  EMPLOYER_JOBS: (employerId: string) => `jobs:employer:${employerId}`,
  WORKER_ASSIGNMENT: (workerId: string) => `assignments:worker:${workerId}`,
  EMPLOYER_ASSIGNMENT: (employerId: string) => `assignments:employer:${employerId}`,
  CONTRACT_PARTIES: (contractId: string) => `contracts:${contractId}`,
};
