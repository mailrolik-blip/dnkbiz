import { diagnosticQuestions } from './schema';
import type { DiagnosticAnswers } from './types';

export type ValidationResult = {
  ok: boolean;
  errors: string[];
  answers: DiagnosticAnswers;
  completionPercent: number;
};

const URL_RE = /^https?:\/\/[^\s.]+\.[^\s]+$/i;

export function validateDiagnosticAnswers(input: unknown, mode: 'partial' | 'complete'): ValidationResult {
  const errors: string[] = [];
  const answers: DiagnosticAnswers = {};
  const source = isRecord(input) ? input : {};
  const knownKeys = new Set(diagnosticQuestions.map((question) => question.key));

  for (const key of Object.keys(source)) {
    if (!knownKeys.has(key)) {
      errors.push(`Unknown diagnostic answer key: ${key}`);
    }
  }

  for (const question of diagnosticQuestions) {
    const raw = source[question.key];
    if (raw === undefined || raw === null || raw === '') {
      if (mode === 'complete' && question.required) errors.push(`Required answer is missing: ${question.key}`);
      continue;
    }

    if (question.type === 'single_select') {
      if (typeof raw !== 'string') {
        errors.push(`Answer ${question.key} must be a string`);
        continue;
      }
      if (!question.options?.some((option) => option.key === raw)) {
        errors.push(`Answer ${question.key} has unsupported option: ${raw}`);
        continue;
      }
      answers[question.key] = raw;
    } else if (question.type === 'multi_select') {
      if (!Array.isArray(raw) || raw.some((item) => typeof item !== 'string')) {
        errors.push(`Answer ${question.key} must be a string array`);
        continue;
      }
      const unique = [...new Set(raw)];
      const allowed = new Set(question.options?.map((option) => option.key) ?? []);
      const invalid = unique.filter((item) => !allowed.has(item));
      if (invalid.length) {
        errors.push(`Answer ${question.key} has unsupported options: ${invalid.join(',')}`);
        continue;
      }
      if (question.maxSelected && unique.length > question.maxSelected) {
        errors.push(`Answer ${question.key} allows max ${question.maxSelected} options`);
        continue;
      }
      if (mode === 'complete' && question.required && unique.length === 0) {
        errors.push(`Required answer is missing: ${question.key}`);
        continue;
      }
      answers[question.key] = unique;
    } else if (question.type === 'short_text') {
      if (typeof raw !== 'string') {
        errors.push(`Answer ${question.key} must be a string`);
        continue;
      }
      const value = raw.trim().slice(0, question.maxLength ?? 240);
      if (value) answers[question.key] = value;
    } else if (question.type === 'optional_url') {
      if (typeof raw !== 'string') {
        errors.push(`Answer ${question.key} must be a URL string`);
        continue;
      }
      const value = raw.trim();
      if (value && !URL_RE.test(value)) {
        errors.push(`Answer ${question.key} must be a valid http(s) URL`);
        continue;
      }
      if (value) answers[question.key] = value.slice(0, 240);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    answers,
    completionPercent: calculateCompletionPercent(answers),
  };
}

export function calculateCompletionPercent(answers: DiagnosticAnswers): number {
  const required = diagnosticQuestions.filter((question) => question.required);
  const completed = required.filter((question) => {
    const value = answers[question.key];
    return Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim().length > 0;
  }).length;
  return Math.round((completed / required.length) * 100);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

