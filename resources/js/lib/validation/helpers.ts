import { z } from 'zod';
import { zodResolver as hookFormZodResolver } from '@hookform/resolvers/zod';

/**
 * Toast notification options
 */
export interface ToastOptions {
  title?: string;
  duration?: number;
  type?: 'success' | 'error' | 'warning' | 'info';
}

/**
 * Parse data with Zod schema and show toast on error
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @param options - Optional toast configuration
 * @returns Safe parse result
 */
export function parseOrToast<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  options?: ToastOptions
): z.SafeParseReturnType<unknown, T> {
  const result = schema.safeParse(data);
  
  if (!result.success) {
    const firstError = result.error.issues[0];
    const message = firstError.message || 'Validation error';
    
    // Show toast notification (integrate with your toast library)
    showToast({
      title: options?.title || 'Validation Error',
      message,
      type: options?.type || 'error',
      duration: options?.duration || 5000,
    });
  }
  
  return result;
}

/**
 * Zod resolver for React Hook Form
 * Re-exported from @hookform/resolvers for convenience
 */
export const zodResolver = hookFormZodResolver;

/**
 * Map Laravel validation errors to form field errors
 * @param errors - Laravel error response
 * @returns Mapped errors for form fields
 */
export function mapLaravelErrors(
  errors: Record<string, string | string[]>
): Record<string, string> {
  const mapped: Record<string, string> = {};
  
  for (const [field, messages] of Object.entries(errors)) {
    // Convert nested field names (e.g., 'address.city') to form field names
    const formField = field.replace(/\./g, '_');
    
    // Take first error message if array
    const message = Array.isArray(messages) ? messages[0] : messages;
    
    mapped[formField] = message;
  }
  
  return mapped;
}

/**
 * Focus the first field with an error
 * @param errors - Form field errors
 */
export function focusFirstError(errors: Record<string, string>): void {
  const firstErrorField = Object.keys(errors)[0];
  
  if (firstErrorField) {
    // Try different selectors to find the field
    const selectors = [
      `[name="${firstErrorField}"]`,
      `[id="${firstErrorField}"]`,
      `[data-field="${firstErrorField}"]`,
    ];
    
    for (const selector of selectors) {
      const element = document.querySelector<HTMLElement>(selector);
      if (element) {
        element.focus();
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        break;
      }
    }
  }
}

/**
 * Get accessibility props for form fields with errors
 * @param fieldName - Name of the form field
 * @param errors - Form errors object
 * @returns Accessibility attributes
 */
export function getFieldErrorProps(
  fieldName: string,
  errors: Record<string, string | undefined>
): {
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
  'aria-errormessage': string | undefined;
} {
  const hasError = !!errors[fieldName];
  const errorId = hasError ? `${fieldName}-error` : undefined;
  
  return {
    'aria-invalid': hasError,
    'aria-describedby': errorId,
    'aria-errormessage': errorId,
  };
}

/**
 * Get loading/disabled props for form submission
 * @param processing - Whether form is being processed
 * @returns Props for submit button
 */
export function getSubmitButtonProps(processing: boolean): {
  disabled: boolean;
  'aria-busy': boolean;
  'aria-disabled': boolean;
} {
  return {
    disabled: processing,
    'aria-busy': processing,
    'aria-disabled': processing,
  };
}

/**
 * Format Zod errors for display
 * @param error - Zod error object
 * @returns Formatted error messages by field
 */
export function formatZodErrors(
  error: z.ZodError
): Record<string, string> {
  const formatted: Record<string, string> = {};
  
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    formatted[path] = issue.message;
  }
  
  return formatted;
}

/**
 * Merge server and client validation errors
 * @param clientErrors - Client-side validation errors
 * @param serverErrors - Server-side validation errors
 * @returns Merged error object
 */
export function mergeErrors(
  clientErrors: Record<string, string>,
  serverErrors: Record<string, string>
): Record<string, string> {
  return {
    ...serverErrors,
    ...clientErrors, // Client errors take precedence
  };
}

/**
 * Check if form has any errors
 * @param errors - Error object
 * @returns True if there are any errors
 */
export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(error => !!error);
}

/**
 * Clear specific field error
 * @param errors - Current errors object
 * @param field - Field name to clear
 * @returns New errors object without the specified field
 */
export function clearFieldError(
  errors: Record<string, string>,
  field: string
): Record<string, string> {
  const { [field]: _, ...rest } = errors;
  return rest;
}

/**
 * Toast notification helper (implement based on your toast library)
 * This is a placeholder - integrate with your actual toast library
 */
function showToast(options: {
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration: number;
}): void {
  // Placeholder for toast notification
  // Replace with your actual toast implementation
  console.log(`[${options.type.toUpperCase()}] ${options.title}: ${options.message}`);
  
  // Example integration with a toast library:
  // toast[options.type]({
  //   title: options.title,
  //   description: options.message,
  //   duration: options.duration,
  // });
}

/**
 * Validate a single field
 * @param schema - Zod schema for the field
 * @param value - Value to validate
 * @returns Error message or undefined
 */
export function validateField<T>(
  schema: z.ZodSchema<T>,
  value: unknown
): string | undefined {
  const result = schema.safeParse(value);
  
  if (!result.success) {
    return result.error.issues[0]?.message;
  }
  
  return undefined;
}

/**
 * Create a debounced validator for real-time validation
 * @param schema - Zod schema to validate against
 * @param delay - Debounce delay in milliseconds
 * @returns Debounced validation function
 */
export function createDebouncedValidator<T>(
  schema: z.ZodSchema<T>,
  delay: number = 300
): (value: unknown) => Promise<string | undefined> {
  let timeoutId: NodeJS.Timeout;
  
  return (value: unknown): Promise<string | undefined> => {
    return new Promise((resolve) => {
      clearTimeout(timeoutId);
      
      timeoutId = setTimeout(() => {
        const error = validateField(schema, value);
        resolve(error);
      }, delay);
    });
  };
}