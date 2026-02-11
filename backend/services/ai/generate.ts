import { validateInputs } from './guardrails.ts';

export async function generateContractText(
  vars: Record<string, unknown>
): Promise<string> {
  validateInputs(vars);
  // Hier später Anbieter anbinden (OpenAI/Claude/local)
  // Rückgabe: reiner Textbaustein
  return `Tätigkeit: ${vars.jobTitle}\nOrt: ${vars.location}`;
}
