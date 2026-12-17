import type { BusinessProfilePatch, BusinessSignals, DiagnosticAnswers } from './types';

export function mapDiagnosticAnswersToBusinessProfile(answers: DiagnosticAnswers): BusinessProfilePatch {
  const businessModelKey = stringAnswer(answers.businessModelKey);
  return {
    industryKey: stringAnswer(answers.industryKey),
    industryOther: stringAnswer(answers.industryOther),
    businessModelKey,
    employeeRangeKey: stringAnswer(answers.employeeRangeKey),
    customerTypeKey: deriveCustomerType(businessModelKey),
  };
}

export function deriveBusinessSignals(answers: DiagnosticAnswers, profile: BusinessProfilePatch = {}): BusinessSignals {
  const systems = arrayAnswer(answers.systems);
  const leadSources = arrayAnswer(answers.lead_sources);
  const leadTracking = stringAnswer(answers.lead_tracking);
  const crmUsage = stringAnswer(answers.crm_usage);
  const automationLevel = stringAnswer(answers.automation_level);
  const managementReporting = stringAnswer(answers.management_reporting);
  const aiUsage = stringAnswer(answers.ai_usage);
  const employeeRange = stringAnswer(answers.employeeRangeKey) || profile.employeeRangeKey || null;
  const priorityKeys = arrayAnswer(answers.priority_keys);
  const hasCrm = systems.includes('crm') || crmUsage === 'crm' || leadTracking === 'crm';
  const hasErp = systems.includes('erp') || crmUsage === 'erp';

  return {
    has_crm: hasCrm,
    has_erp: hasErp,
    uses_1c: systems.includes('1c'),
    has_task_manager: systems.includes('task_manager'),
    has_cloud_storage: systems.includes('cloud_storage'),
    has_corporate_email: systems.includes('corporate_email'),
    has_telegram_bot: systems.includes('telegram_bot'),
    has_website_cms: systems.includes('website_cms'),
    has_online_payments: systems.includes('online_payments'),
    has_analytics: systems.includes('analytics'),
    has_knowledge_base: systems.includes('knowledge_base'),
    lead_sources_count: leadSources.length,
    has_multiple_lead_channels: leadSources.length > 1,
    lead_tracking_maturity: leadTrackingMaturity(leadTracking),
    customer_management_maturity: customerManagementMaturity(crmUsage, hasCrm, hasErp),
    automation_maturity: automationMaturity(automationLevel),
    management_reporting_maturity: reportingMaturity(managementReporting),
    ai_maturity: aiMaturity(aiUsage),
    business_size: businessSize(employeeRange),
    priority_keys: priorityKeys,
    metadata: [
      { key: 'lead_sources_count', value: leadSources.length, sourceQuestionKeys: ['lead_sources'] },
      { key: 'lead_tracking_maturity', value: leadTrackingMaturity(leadTracking), sourceQuestionKeys: ['lead_tracking'] },
      { key: 'customer_management_maturity', value: customerManagementMaturity(crmUsage, hasCrm, hasErp), sourceQuestionKeys: ['crm_usage', 'systems'] },
      { key: 'automation_maturity', value: automationMaturity(automationLevel), sourceQuestionKeys: ['automation_level'] },
      { key: 'ai_maturity', value: aiMaturity(aiUsage), sourceQuestionKeys: ['ai_usage'] },
      { key: 'business_size', value: businessSize(employeeRange), sourceQuestionKeys: ['employeeRangeKey'] },
    ],
  };
}

function deriveCustomerType(model: string | null) {
  if (model === 'b2b') return 'business';
  if (model === 'b2c') return 'consumers';
  if (model === 'b2b_b2c') return 'mixed';
  return null;
}

function leadTrackingMaturity(value: string | null) {
  if (value === 'crm') return 'high';
  if (value === 'mixed') return 'medium';
  if (value === 'spreadsheet' || value === 'messengers' || value === 'paper') return 'low';
  return 'none';
}

function customerManagementMaturity(value: string | null, hasCrm: boolean, hasErp: boolean) {
  if (hasCrm || hasErp) return 'high';
  if (value === 'spreadsheet' || value === 'mixed') return 'medium';
  if (value === 'messengers') return 'low';
  return 'none';
}

function automationMaturity(value: string | null) {
  if (value === 'highly_automated') return 'advanced';
  if (value === 'many_integrations') return 'integrated';
  if (value === 'some_automation') return 'basic';
  return 'manual';
}

function reportingMaturity(value: string | null) {
  if (value === 'dashboard') return 'dashboard';
  if (value === 'regular_reports') return 'regular';
  if (value === 'spreadsheets' || value === 'messenger_reports' || value === 'meetings') return 'basic';
  return 'none';
}

function aiMaturity(value: string | null) {
  if (value === 'integrated_automation') return 'integrated';
  if (value === 'regular_workflows') return 'workflow';
  if (value === 'individual_employees') return 'team_usage';
  if (value === 'personal_experiments') return 'experimental';
  return 'none';
}

function businessSize(value: string | null | undefined) {
  if (value === 'solo') return 'solo';
  if (value === '2_5') return 'micro';
  if (value === '6_15' || value === '16_50') return 'small';
  if (value === '51_200') return 'medium';
  return 'large';
}

function stringAnswer(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function arrayAnswer(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}
