/**
 * Shared types for validation system
 */

/**
 * Form field state
 */
export interface FieldState {
  value: any;
  error?: string;
  touched: boolean;
  dirty: boolean;
  validating: boolean;
}

/**
 * Form state
 */
export interface FormState<T = any> {
  values: T;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  dirty: boolean;
  isSubmitting: boolean;
  isValidating: boolean;
  isValid: boolean;
  submitCount: number;
}

/**
 * Form field metadata
 */
export interface FieldMeta {
  name: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  helpText?: string;
  autoComplete?: string;
  inputMode?: 'text' | 'email' | 'tel' | 'url' | 'numeric' | 'decimal' | 'search';
}

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  warnings?: Record<string, string>;
}

/**
 * Form submission result
 */
export interface SubmissionResult<T = any> {
  success: boolean;
  data?: T;
  errors?: Record<string, string>;
  message?: string;
}

/**
 * Async validator function
 */
export type AsyncValidator<T = any> = (
  value: T,
  context?: any
) => Promise<string | undefined>;

/**
 * Sync validator function
 */
export type SyncValidator<T = any> = (
  value: T,
  context?: any
) => string | undefined;

/**
 * Validator function (sync or async)
 */
export type Validator<T = any> = SyncValidator<T> | AsyncValidator<T>;

/**
 * Form field configuration
 */
export interface FieldConfig extends FieldMeta {
  validators?: Validator[];
  asyncValidators?: AsyncValidator[];
  validateOn?: 'change' | 'blur' | 'submit';
  debounceMs?: number;
}

/**
 * Form configuration
 */
export interface FormConfig<T = any> {
  fields: Record<keyof T, FieldConfig>;
  validateOn?: 'change' | 'blur' | 'submit';
  revalidateOn?: 'change' | 'blur' | 'submit';
  focusOnError?: boolean;
  scrollToError?: boolean;
  persistState?: boolean;
  resetOnSubmit?: boolean;
}

/**
 * Optimistic update configuration
 */
export interface OptimisticUpdateConfig<T = any> {
  optimisticData: T;
  rollbackData: T;
  updateFn: (data: T) => Promise<T>;
  onSuccess?: (data: T) => void;
  onError?: (error: any, rollbackData: T) => void;
}

/**
 * Form accessibility configuration
 */
export interface A11yConfig {
  announceErrors?: boolean;
  focusOnError?: boolean;
  scrollToError?: boolean;
  errorSummaryId?: string;
  liveRegion?: 'polite' | 'assertive' | 'off';
}

/**
 * Error display configuration
 */
export interface ErrorDisplayConfig {
  showFieldErrors?: boolean;
  showErrorSummary?: boolean;
  errorSummaryPosition?: 'top' | 'bottom' | 'both';
  fieldErrorPosition?: 'below' | 'above' | 'inline';
  persistErrors?: boolean;
  clearErrorsOnFocus?: boolean;
}

/**
 * Server validation response
 */
export interface ServerValidationResponse {
  valid: boolean;
  errors?: Record<string, string[]>;
  warnings?: Record<string, string[]>;
  data?: any;
}

/**
 * Client validation response
 */
export interface ClientValidationResponse {
  valid: boolean;
  errors: Record<string, string>;
  values: any;
}

/**
 * Combined validation response
 */
export interface CombinedValidationResponse {
  valid: boolean;
  clientErrors: Record<string, string>;
  serverErrors: Record<string, string>;
  allErrors: Record<string, string>;
  hasClientErrors: boolean;
  hasServerErrors: boolean;
}

/**
 * Form submit handler
 */
export type FormSubmitHandler<T = any> = (
  values: T,
  formState: FormState<T>
) => void | Promise<void>;

/**
 * Form error handler
 */
export type FormErrorHandler = (
  errors: Record<string, string>,
  formState: FormState
) => void;

/**
 * Form success handler
 */
export type FormSuccessHandler<T = any> = (
  data: T,
  formState: FormState
) => void;

/**
 * Field change handler
 */
export type FieldChangeHandler<T = any> = (
  name: string,
  value: T,
  formState: FormState
) => void;

/**
 * Field blur handler
 */
export type FieldBlurHandler = (
  name: string,
  formState: FormState
) => void;

/**
 * Field focus handler
 */
export type FieldFocusHandler = (
  name: string,
  formState: FormState
) => void;

/**
 * Validation trigger
 */
export type ValidationTrigger = 'change' | 'blur' | 'submit' | 'manual';

/**
 * Validation mode
 */
export type ValidationMode = 'onChange' | 'onBlur' | 'onSubmit' | 'all';

/**
 * Validation strategy
 */
export type ValidationStrategy = 'eager' | 'lazy' | 'onDemand';

/**
 * Error message formatter
 */
export type ErrorFormatter = (
  field: string,
  rule: string,
  params?: any
) => string;

/**
 * Success message formatter
 */
export type SuccessFormatter = (
  message: string,
  data?: any
) => string;