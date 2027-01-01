// Design only. No generated client, credentials or network transport.
export const flags = Object.freeze({
  assistant: false, reportIntake: false, savedSearches: false, personalNotes: false
} as const);
type Citation = { publicationId: string; source: string; checked: string };
type Answer =
  | { label: 'AI-generated explanation'; text: string; citations: [Citation, ...Citation[]]; reportId: string }
  | { text: 'I could not verify this' };
export interface ReviewedServices {
  explain(input: { question: string; locale: string }): Promise<Answer>;
  report(input: { publicationId: string; reason: string }): Promise<void>;
  flagAnswer(input: { reportId: string; reason: string }): Promise<void>;
}
