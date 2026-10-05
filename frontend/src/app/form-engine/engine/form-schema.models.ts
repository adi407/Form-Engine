// ── Form Schema Interfaces ────────────────────────────────────────────────

export type FieldType =
  | 'text' | 'email' | 'password' | 'number' | 'textarea'
  | 'select' | 'multi-select' | 'radio' | 'checkbox' | 'checkbox-group'
  | 'date' | 'date-range' | 'time' | 'date-time' | 'file' | 'image'
  | 'slider' | 'rating' | 'otp' | 'phone' | 'rich-text'
  | 'signature' | 'color-picker' | 'toggle' | 'calculated'
  | 'instruction' | 'divider' | 'address' | 'map'
  | 'repeater' | 'group' | 'hidden';

export type LayoutType = 'single-page' | 'wizard' | 'tabs' | 'accordion';

/** Field types that present a fixed set of choices (and therefore support static/options config). */
export const CHOICE_FIELD_TYPES: ReadonlySet<FieldType> = new Set<FieldType>([
  'select', 'multi-select', 'radio', 'checkbox-group'
]);

export type DependencyOperator =
  | 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than'
  | 'in' | 'not_in' | 'is_empty' | 'is_not_empty';

export type DependencyEffect =
  | 'show' | 'hide' | 'enable' | 'disable' | 'require' | 'set_value' | 'readonly';

export type DependencyLogic = 'AND' | 'OR';

export interface DependsOnRule {
  field: string;
  operator: DependencyOperator;
  value?: unknown;
  effect: DependencyEffect;
  logic?: DependencyLogic;
}

export interface FieldOption {
  label: string;
  value: string | number | boolean;
}

export interface OptionsSource {
  type: 'api' | 'static' | 'dependent';
  url?: string;
  labelKey?: string;
  valueKey?: string;
  parentFieldId?: string;
}

export interface FieldLayout {
  column?: 1 | 2 | 3 | 'full';
  order?: number;
}

export interface CustomValidation {
  type: 'api';
  url: string;
  method: 'POST' | 'GET';
  debounceMs?: number;
  errorMessage: string;
}

export interface CrossFieldValidation {
  type: 'match' | 'not_match' | 'greater_than' | 'less_than';
  targetField: string;
  errorMessage: string;
}

export interface FieldValidations {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  email?: boolean;
  url?: boolean;
  fileTypes?: string[];
  maxFileSizeMB?: number;
  custom?: CustomValidation;
  crossField?: CrossFieldValidation;
}

export interface RepeaterConfig {
  minRows?: number;
  maxRows?: number;
  addLabel?: string;
  fields?: FormField[];
}

export interface GroupConfig {
  collapsible?: boolean;
  fields?: FormField[];
}

export interface CalculatedConfig {
  expression: string;
  dependsOnFields: string[];
  format?: 'number' | 'currency' | 'percent';
}

export interface InstructionConfig {
  content: string;
  contentType?: 'text' | 'html' | 'markdown';
}

export interface SliderConfig {
  min?: number;
  max?: number;
  step?: number;
  showValue?: boolean;
}

/**
 * Auto-fill config — when this field reaches `triggerLength` characters,
 * calls `url` (with {{value}} replaced) and maps response keys onto other fields.
 *
 * Example: pincode → fetch state + district → set stateCode, districtCode
 */
export interface AutoFillConfig {
  /** URL to call; use {{value}} as placeholder for the field's current value */
  url: string;
  /** Minimum length before triggering the lookup (default 6) */
  triggerLength?: number;
  /** Debounce in ms (default 500) */
  debounceMs?: number;
  /**
   * Map of { targetFieldId: responseJsonKey }
   * e.g. { "stateCode": "refStateCode", "districtCode": "refDistrictCode" }
   * Supports dot-notation for nested keys: "address.state"
   */
  fields: Record<string, string>;
}

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  hint?: string;
  defaultValue?: unknown;
  disabled?: boolean | DependsOnRule[];
  readonly?: boolean;
  hidden?: boolean | DependsOnRule[];
  /** Each inner array is an AND group; outer array is OR between groups.
   *  Field is visible when ANY group is fully satisfied.  */
  visibleWhenGroups?: DependsOnRule[][];
  layout?: FieldLayout;
  options?: FieldOption[];
  optionsSource?: OptionsSource;
  dependsOn?: DependsOnRule[];
  validations?: FieldValidations;
  repeater?: RepeaterConfig;
  group?: GroupConfig;
  calculated?: CalculatedConfig;
  instruction?: InstructionConfig;
  slider?: SliderConfig;
  autoFill?: AutoFillConfig;
}

export interface WizardStep {
  id: string;
  title: string;
  fields: string[];
}

export interface SubmitHeader {
  key: string;
  value: string;
}

export interface SubmitConfig {
  label?: string;
  successMessage?: string;
  redirectUrl?: string;
  apiEndpoint?: string;
  method?: 'POST' | 'PUT' | 'PATCH';
  headers?: SubmitHeader[];
  includeFormId?: boolean;
  resetAfterSubmit?: boolean;
}

export interface FormSchema {
  id?: string;
  version?: string;
  layout: LayoutType;
  steps?: WizardStep[];
  fields: FormField[];
  submitConfig?: SubmitConfig;
  name?: string;
  description?: string;
}

// ── Runtime State Models ─────────────────────────────────────────────────

export interface FieldError {
  fieldId: string;
  message: string;
  type: string;
}

export interface FieldState {
  visible: boolean;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  loading: boolean;
  options: FieldOption[];
  error: FieldError | null;
}

export interface FormState {
  values: Record<string, unknown>;
  fieldStates: Record<string, FieldState>;
  touched: Record<string, boolean>;
  dirty: Record<string, boolean>;
  isSubmitting: boolean;
  currentStep: number;
}
