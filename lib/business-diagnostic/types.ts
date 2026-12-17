export type DiagnosticQuestionType = 'single_select' | 'multi_select' | 'short_text' | 'optional_url';

export type DiagnosticSectionKey =
  | 'company'
  | 'customers'
  | 'systems'
  | 'management'
  | 'ai'
  | 'priorities';

export type DiagnosticOption = {
  key: string;
  label: string;
  description?: string;
};

export type DiagnosticQuestion = {
  key: string;
  section: DiagnosticSectionKey;
  type: DiagnosticQuestionType;
  title: string;
  description?: string;
  required: boolean;
  options?: DiagnosticOption[];
  maxSelected?: number;
  maxLength?: number;
};

export type DiagnosticAnswers = Record<string, string | string[] | null | undefined>;

export type BusinessProfilePatch = {
  companyName?: string | null;
  industryKey?: string | null;
  industryOther?: string | null;
  businessModelKey?: string | null;
  employeeRangeKey?: string | null;
  customerTypeKey?: string | null;
  geographyScopeKey?: string | null;
  city?: string | null;
  website?: string | null;
};

export type MaturityLevel = 'none' | 'low' | 'medium' | 'high';
export type AutomationMaturity = 'manual' | 'basic' | 'integrated' | 'advanced';
export type ManagementReportingMaturity = 'none' | 'basic' | 'regular' | 'dashboard';
export type AiMaturity = 'none' | 'experimental' | 'team_usage' | 'workflow' | 'integrated';
export type BusinessSize = 'solo' | 'micro' | 'small' | 'medium' | 'large';

export type SignalMeta = {
  key: string;
  value: unknown;
  sourceQuestionKeys: string[];
};

export type BusinessSignals = {
  has_crm: boolean;
  has_erp: boolean;
  uses_1c: boolean;
  has_task_manager: boolean;
  has_cloud_storage: boolean;
  has_corporate_email: boolean;
  has_telegram_bot: boolean;
  has_website_cms: boolean;
  has_online_payments: boolean;
  has_analytics: boolean;
  has_knowledge_base: boolean;
  lead_sources_count: number;
  has_multiple_lead_channels: boolean;
  lead_tracking_maturity: MaturityLevel;
  customer_management_maturity: MaturityLevel;
  automation_maturity: AutomationMaturity;
  management_reporting_maturity: ManagementReportingMaturity;
  ai_maturity: AiMaturity;
  business_size: BusinessSize;
  priority_keys: string[];
  metadata: SignalMeta[];
};

