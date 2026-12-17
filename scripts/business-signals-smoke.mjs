function derive(answers) {
  const systems = answers.systems || [];
  const hasCrm = systems.includes('crm') || answers.crm_usage === 'crm' || answers.lead_tracking === 'crm';
  const hasErp = systems.includes('erp') || answers.crm_usage === 'erp';
  const leadTracking = answers.lead_tracking === 'crm' ? 'high' : answers.lead_tracking === 'mixed' ? 'medium' : ['spreadsheet', 'messengers', 'paper'].includes(answers.lead_tracking) ? 'low' : 'none';
  const customer = hasCrm || hasErp ? 'high' : ['spreadsheet', 'mixed'].includes(answers.crm_usage) ? 'medium' : answers.crm_usage === 'messengers' ? 'low' : 'none';
  const automation = answers.automation_level === 'highly_automated' ? 'advanced' : answers.automation_level === 'many_integrations' ? 'integrated' : answers.automation_level === 'some_automation' ? 'basic' : 'manual';
  const ai = answers.ai_usage === 'integrated_automation' ? 'integrated' : answers.ai_usage === 'regular_workflows' ? 'workflow' : answers.ai_usage === 'individual_employees' ? 'team_usage' : answers.ai_usage === 'personal_experiments' ? 'experimental' : 'none';
  const size = answers.employeeRangeKey === 'solo' ? 'solo' : answers.employeeRangeKey === '2_5' ? 'micro' : ['6_15', '16_50'].includes(answers.employeeRangeKey) ? 'small' : answers.employeeRangeKey === '51_200' ? 'medium' : 'large';
  return { has_crm: hasCrm, has_erp: hasErp, uses_1c: systems.includes('1c'), has_analytics: systems.includes('analytics'), lead_tracking_maturity: leadTracking, customer_management_maturity: customer, automation_maturity: automation, ai_maturity: ai, business_size: size };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const a = derive({ systems: [], lead_tracking: 'spreadsheet', crm_usage: 'not_systematic', automation_level: 'mostly_manual', ai_usage: 'personal_experiments', employeeRangeKey: 'solo' });
assert(a.has_crm === false, 'Case A has_crm=false');
assert(a.lead_tracking_maturity === 'low', 'Case A spreadsheet leads are low maturity');

const b = derive({ systems: ['crm', 'analytics', '1c'], lead_tracking: 'crm', crm_usage: 'crm', automation_level: 'many_integrations', ai_usage: 'regular_workflows', employeeRangeKey: '16_50' });
assert(b.customer_management_maturity === 'high', 'Case B customer maturity high');
assert(b.automation_maturity === 'integrated', 'Case B automation integrated');
assert(b.has_analytics === true, 'Case B analytics true');

const c = derive({ systems: [], lead_tracking: 'not_systematic', crm_usage: 'not_systematic', automation_level: 'mostly_manual', ai_usage: 'not_used', employeeRangeKey: '2_5' });
assert(c.ai_maturity === 'none', 'Case C AI none');

const d = derive({ systems: ['crm'], lead_tracking: 'crm', crm_usage: 'crm', automation_level: 'some_automation', ai_usage: 'regular_workflows', employeeRangeKey: '6_15' });
assert(d.ai_maturity === 'workflow', 'Case D AI workflow');
assert(d.business_size === 'small', 'Case E 6_15 small');

console.log(JSON.stringify({ ok: true, cases: 5 }, null, 2));
