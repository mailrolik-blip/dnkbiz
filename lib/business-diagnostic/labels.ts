import { diagnosticQuestions } from './schema';
import type { AiMaturity, AutomationMaturity, BusinessSize, ManagementReportingMaturity, MaturityLevel } from './types';

export function optionLabel(questionKey: string, value?: string | null) {
  if (!value) return 'Не указано';
  const question = diagnosticQuestions.find((item) => item.key === questionKey);
  return question?.options?.find((option) => option.key === value)?.label ?? value;
}

export function businessSizeLabel(value?: BusinessSize | string | null) {
  const labels: Record<string, string> = {
    solo: 'Один специалист',
    micro: 'Микробизнес',
    small: 'Малый бизнес',
    medium: 'Средний бизнес',
    large: 'Крупная команда',
  };
  return labels[value || ''] || 'Не определено';
}

export function maturityLabel(kind: 'lead' | 'customer', value?: MaturityLevel | string | null) {
  const labels: Record<string, string> = {
    none: kind === 'lead' ? 'Заявки системно не фиксируются' : 'Клиенты системно не ведутся',
    low: 'Ведётся вручную или в чатах',
    medium: 'Есть таблицы или смешанная схема',
    high: 'Ведётся в CRM/учётной системе',
  };
  return labels[value || ''] || 'Не определено';
}

export function automationLabel(value?: AutomationMaturity | string | null) {
  const labels: Record<string, string> = {
    manual: 'Большинство процессов вручную',
    basic: 'Есть отдельные автоматизации',
    integrated: 'Многие системы связаны',
    advanced: 'Ключевые процессы хорошо автоматизированы',
  };
  return labels[value || ''] || 'Не определено';
}

export function reportingLabel(value?: ManagementReportingMaturity | string | null) {
  const labels: Record<string, string> = {
    none: 'В основном по ощущениям',
    basic: 'Есть базовая регулярность',
    regular: 'Есть регулярные отчёты',
    dashboard: 'Есть дашборд',
  };
  return labels[value || ''] || 'Не определено';
}

export function aiMaturityLabel(value?: AiMaturity | string | null) {
  const labels: Record<string, string> = {
    none: 'AI не используется',
    experimental: 'Личные эксперименты',
    team_usage: 'Пробуют отдельные сотрудники',
    workflow: 'Есть регулярные рабочие сценарии',
    integrated: 'AI встроен в автоматизацию',
  };
  return labels[value || ''] || 'Не определено';
}

