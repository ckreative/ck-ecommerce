/**
 * Error mapping utilities for Laravel validation errors
 */

/**
 * Laravel validation error response structure
 */
export interface LaravelValidationError {
  message: string;
  errors: Record<string, string[]>;
}

/**
 * Inertia error structure
 */
export interface InertiaErrors {
  [key: string]: string;
}

/**
 * Map Laravel validation errors to Inertia form errors
 * @param laravelErrors - Laravel validation error response
 * @returns Mapped errors for Inertia forms
 */
export function mapLaravelToInertiaErrors(
  laravelErrors: LaravelValidationError | Record<string, string[]>
): InertiaErrors {
  const errors: InertiaErrors = {};
  
  // Handle both full error response and just the errors object
  const errorObj = 'errors' in laravelErrors ? laravelErrors.errors : laravelErrors;
  
  for (const [field, messages] of Object.entries(errorObj)) {
    // Take the first error message for each field
    errors[field] = Array.isArray(messages) ? messages[0] : messages;
  }
  
  return errors;
}

/**
 * Map nested Laravel errors to flat form errors
 * @param errors - Nested Laravel errors
 * @returns Flattened error object
 */
export function flattenLaravelErrors(
  errors: Record<string, string | string[]>
): Record<string, string> {
  const flattened: Record<string, string> = {};
  
  for (const [key, value] of Object.entries(errors)) {
    if (Array.isArray(value)) {
      flattened[key] = value[0];
    } else if (typeof value === 'string') {
      flattened[key] = value;
    } else if (typeof value === 'object' && value !== null) {
      // Handle nested errors (e.g., 'address.city')
      const nested = flattenLaravelErrors(value as Record<string, string | string[]>);
      for (const [nestedKey, nestedValue] of Object.entries(nested)) {
        flattened[`${key}.${nestedKey}`] = nestedValue;
      }
    }
  }
  
  return flattened;
}

/**
 * Convert dot notation field names to bracket notation
 * Useful for array fields (e.g., 'items.0.name' -> 'items[0][name]')
 * @param field - Field name with dot notation
 * @returns Field name with bracket notation
 */
export function dotToBracket(field: string): string {
  return field.replace(/\.(\d+)\./g, '[$1].').replace(/\.(\d+)$/, '[$1]');
}

/**
 * Convert bracket notation field names to dot notation
 * @param field - Field name with bracket notation
 * @returns Field name with dot notation
 */
export function bracketToDot(field: string): string {
  return field.replace(/\[(\d+)\]/g, '.$1').replace(/\[([^\]]+)\]/g, '.$1');
}

/**
 * Get error for a specific field, checking various formats
 * @param errors - Error object
 * @param field - Field name to check
 * @returns Error message or undefined
 */
export function getFieldError(
  errors: Record<string, string>,
  field: string
): string | undefined {
  // Direct match
  if (errors[field]) {
    return errors[field];
  }
  
  // Try dot notation if bracket notation was used
  const dotField = bracketToDot(field);
  if (dotField !== field && errors[dotField]) {
    return errors[dotField];
  }
  
  // Try bracket notation if dot notation was used
  const bracketField = dotToBracket(field);
  if (bracketField !== field && errors[bracketField]) {
    return errors[bracketField];
  }
  
  // Try with underscores instead of dots
  const underscoreField = field.replace(/\./g, '_');
  if (errors[underscoreField]) {
    return errors[underscoreField];
  }
  
  return undefined;
}

/**
 * Group errors by field prefix
 * Useful for displaying errors for array fields
 * @param errors - Error object
 * @param prefix - Field prefix to filter by
 * @returns Grouped errors
 */
export function groupErrorsByPrefix(
  errors: Record<string, string>,
  prefix: string
): Record<string, string> {
  const grouped: Record<string, string> = {};
  const prefixWithDot = prefix.endsWith('.') ? prefix : `${prefix}.`;
  
  for (const [field, message] of Object.entries(errors)) {
    if (field.startsWith(prefixWithDot)) {
      const subField = field.slice(prefixWithDot.length);
      grouped[subField] = message;
    }
  }
  
  return grouped;
}

/**
 * Check if any field in a group has errors
 * @param errors - Error object
 * @param prefix - Field prefix to check
 * @returns True if any field in the group has errors
 */
export function hasGroupErrors(
  errors: Record<string, string>,
  prefix: string
): boolean {
  const prefixWithDot = prefix.endsWith('.') ? prefix : `${prefix}.`;
  
  return Object.keys(errors).some(field => 
    field === prefix || field.startsWith(prefixWithDot)
  );
}

/**
 * Transform Laravel field names to user-friendly labels
 * @param field - Field name
 * @returns User-friendly label
 */
export function fieldToLabel(field: string): string {
  return field
    .split(/[._]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
    .replace(/Id$/, 'ID')
    .replace(/Url$/, 'URL')
    .replace(/Api$/, 'API');
}

/**
 * Create an error summary from multiple field errors
 * @param errors - Error object
 * @param maxErrors - Maximum number of errors to show
 * @returns Error summary string
 */
export function createErrorSummary(
  errors: Record<string, string>,
  maxErrors: number = 3
): string {
  const errorEntries = Object.entries(errors);
  
  if (errorEntries.length === 0) {
    return '';
  }
  
  if (errorEntries.length === 1) {
    return errorEntries[0][1];
  }
  
  const displayErrors = errorEntries.slice(0, maxErrors);
  const remainingCount = errorEntries.length - maxErrors;
  
  let summary = displayErrors
    .map(([field, message]) => `${fieldToLabel(field)}: ${message}`)
    .join(', ');
  
  if (remainingCount > 0) {
    summary += ` and ${remainingCount} more error${remainingCount > 1 ? 's' : ''}`;
  }
  
  return summary;
}

/**
 * Extract validation rules from error messages
 * Useful for understanding what validation failed
 * @param message - Error message
 * @returns Validation rule that failed
 */
export function extractValidationRule(message: string): string {
  // Common Laravel validation message patterns
  const patterns = [
    { pattern: /required/i, rule: 'required' },
    { pattern: /must be.*email/i, rule: 'email' },
    { pattern: /at least (\d+)/i, rule: 'min' },
    { pattern: /may not be greater than (\d+)/i, rule: 'max' },
    { pattern: /must be a number/i, rule: 'numeric' },
    { pattern: /must be a date/i, rule: 'date' },
    { pattern: /already been taken/i, rule: 'unique' },
    { pattern: /must be accepted/i, rule: 'accepted' },
    { pattern: /must be true/i, rule: 'boolean' },
    { pattern: /does not match/i, rule: 'confirmed' },
    { pattern: /format is invalid/i, rule: 'format' },
  ];
  
  for (const { pattern, rule } of patterns) {
    if (pattern.test(message)) {
      return rule;
    }
  }
  
  return 'validation';
}