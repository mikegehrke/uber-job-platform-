export function validateInputs(input: Record<string, unknown>) {
  const allowed = [
    'jobTitle','jobDescription','location','hourlyRate',
    'employerName','workerName','startDate'
  ];
  for (const k of Object.keys(input)) {
    if (!allowed.includes(k)) {
      throw new Error('Invalid AI input');
    }
  }
}
