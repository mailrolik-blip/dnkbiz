'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import type { DiagnosticAnswers, DiagnosticQuestion } from '@/lib/business-diagnostic/types';
import { calculateCompletionPercent } from '@/lib/business-diagnostic/validation';

type DiagnosticPayload = {
  schemaVersion: number;
  questions: DiagnosticQuestion[];
  diagnostic: {
    id: number;
    answers: DiagnosticAnswers;
    completionPercent: number;
    status: string;
    updatedAt: string;
  };
};

type Props = {
  initialPayload: DiagnosticPayload;
};

export default function BusinessDiagnosticClient({ initialPayload }: Props) {
  const router = useRouter();
  const questions = useMemo(
    () => initialPayload.questions.filter((question) => question.key !== 'industryOther' || initialPayload.diagnostic.answers.industryKey === 'other'),
    [initialPayload.questions, initialPayload.diagnostic.answers.industryKey]
  );
  const [answers, setAnswers] = useState<DiagnosticAnswers>(initialPayload.diagnostic.answers ?? {});
  const [step, setStep] = useState(() => Math.min(firstIncompleteIndex(questions, initialPayload.diagnostic.answers), questions.length - 1));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const visibleQuestions = useMemo(
    () => initialPayload.questions.filter((question) => question.key !== 'industryOther' || answers.industryKey === 'other'),
    [initialPayload.questions, answers.industryKey]
  );
  const question = visibleQuestions[Math.min(step, visibleQuestions.length - 1)];
  const answeredPercent = calculateCompletionPercent(answers);
  const progress = Math.min(99, answeredPercent);

  function setAnswer(key: string, value: string | string[]) {
    setAnswers((current) => ({ ...current, [key]: value }));
  }

  async function save(nextAnswers = answers) {
    setPending(true);
    setError(null);
    const response = await fetch('/api/business/diagnostic', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: nextAnswers }),
    });
    setPending(false);
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { errors?: string[]; error?: string } | null;
      throw new Error(payload?.errors?.join('\n') || payload?.error || 'Не удалось сохранить ответы.');
    }
  }

  async function goNext() {
    try {
      await save();
      if (step < visibleQuestions.length - 1) setStep((current) => current + 1);
      else await complete();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Не удалось сохранить ответы.');
    }
  }

  async function complete() {
    setPending(true);
    const response = await fetch('/api/business/diagnostic/complete', { method: 'POST' });
    setPending(false);
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { errors?: string[]; error?: string } | null;
      setError(payload?.errors?.join('\n') || payload?.error || 'Заполните обязательные ответы.');
      return;
    }
    router.push('/lk/business');
    router.refresh();
  }

  return (
    <section className="business-diagnostic-shell">
      <header className="business-diagnostic-head">
        <span className="eyebrow">Профиль бизнеса</span>
        <h1>Расскажите о вашем бизнесе</h1>
        <p>DNK использует ответы, чтобы понять текущее состояние компании и позже предложить подходящие улучшения.</p>
        <div className="business-progress">
          <div className="business-progress__meta">
            <span>Шаг {Math.min(step, visibleQuestions.length - 1) + 1} из {visibleQuestions.length}</span>
            <span>{answeredPercent === 100 ? 'Ответы заполнены · осталось отправить' : `${progress}% заполнено`}</span>
          </div>
          <div className="progress-line">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </header>

      <article className="panel business-question-card">
        <span className="eyebrow">{sectionLabel(question.section)}</span>
        <h2>{question.title}</h2>
        {question.description ? <p className="panel-copy">{question.description}</p> : null}
        <QuestionControl answers={answers} question={question} setAnswer={setAnswer} />
      </article>

      {error ? <p className="feedback feedback-error business-feedback">{error}</p> : null}

      <div className="business-diagnostic-actions">
        <button className="secondary-button" disabled={pending || step === 0} onClick={() => setStep((current) => Math.max(0, current - 1))} type="button">
          Назад
        </button>
        <button className="primary-button" disabled={pending} onClick={goNext} type="button">
          {step >= visibleQuestions.length - 1 ? 'Сформировать профиль бизнеса' : pending ? 'Сохраняем...' : 'Продолжить'}
        </button>
      </div>
    </section>
  );
}

function QuestionControl({ answers, question, setAnswer }: { answers: DiagnosticAnswers; question: DiagnosticQuestion; setAnswer: (key: string, value: string | string[]) => void }) {
  const value = answers[question.key];
  if (question.type === 'short_text' || question.type === 'optional_url') {
    return (
      <input
        className="business-input"
        maxLength={question.maxLength ?? 240}
        onChange={(event) => setAnswer(question.key, event.target.value)}
        placeholder={question.type === 'optional_url' ? 'https://example.ru' : 'Короткий ответ'}
        type={question.type === 'optional_url' ? 'url' : 'text'}
        value={typeof value === 'string' ? value : ''}
      />
    );
  }
  if (question.type === 'multi_select') {
    const selected = Array.isArray(value) ? value : [];
    return (
      <div className="business-option-grid">
        {question.options?.map((option) => {
          const checked = selected.includes(option.key);
          return (
            <button
              aria-pressed={checked}
              className={`business-option ${checked ? 'business-option--selected' : ''}`}
              key={option.key}
              onClick={() => {
                const next = checked ? selected.filter((item) => item !== option.key) : [...selected, option.key];
                setAnswer(question.key, question.maxSelected ? next.slice(0, question.maxSelected) : next);
              }}
              type="button"
            >
              {option.label}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="business-option-grid">
      {question.options?.map((option) => (
        <button
          aria-pressed={value === option.key}
          className={`business-option ${value === option.key ? 'business-option--selected' : ''}`}
          key={option.key}
          onClick={() => setAnswer(question.key, option.key)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function firstIncompleteIndex(questions: DiagnosticQuestion[], answers: DiagnosticAnswers) {
  const index = questions.findIndex((question) => question.required && !answers[question.key]);
  return index === -1 ? 0 : index;
}

function sectionLabel(section: string) {
  const labels: Record<string, string> = {
    company: 'Компания',
    customers: 'Клиенты и заявки',
    systems: 'Системы и процессы',
    management: 'Управление',
    ai: 'AI',
    priorities: 'Приоритет',
  };
  return labels[section] || section;
}

