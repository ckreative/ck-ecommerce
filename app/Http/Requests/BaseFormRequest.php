<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

abstract class BaseFormRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    abstract public function rules(): array;

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [];
    }

    /**
     * Get the error messages for the defined validation rules.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [];
    }

    /**
     * Prepare the data for validation.
     *
     * @return void
     */
    protected function prepareForValidation(): void
    {
        // Override in child classes if needed
    }

    /**
     * Configure the validator instance.
     *
     * @param  \Illuminate\Validation\Validator  $validator
     * @return void
     */
    public function withValidator($validator): void
    {
        // Override in child classes for custom validation logic
    }

    /**
     * Handle a failed validation attempt.
     *
     * @param  \Illuminate\Contracts\Validation\Validator  $validator
     * @return void
     *
     * @throws \Illuminate\Http\Exceptions\HttpResponseException
     */
    protected function failedValidation(Validator $validator)
    {
        if ($this->expectsJson()) {
            throw new HttpResponseException(
                response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors(),
                ], 422)
            );
        }

        parent::failedValidation($validator);
    }

    /**
     * Handle a failed authorization attempt.
     *
     * @return void
     *
     * @throws \Illuminate\Http\Exceptions\HttpResponseException
     */
    protected function failedAuthorization()
    {
        if ($this->expectsJson()) {
            throw new HttpResponseException(
                response()->json([
                    'success' => false,
                    'message' => 'This action is unauthorized.',
                ], 403)
            );
        }

        parent::failedAuthorization();
    }

    /**
     * Export validation rules for frontend consumption.
     *
     * @return array
     */
    public function exportRules(): array
    {
        $rules = $this->rules();
        $exported = [];

        foreach ($rules as $field => $fieldRules) {
            $exported[$field] = $this->parseRules($fieldRules);
        }

        return [
            'rules' => $exported,
            'messages' => $this->messages(),
            'attributes' => $this->attributes(),
        ];
    }

    /**
     * Parse validation rules into exportable format.
     *
     * @param  mixed  $rules
     * @return array
     */
    protected function parseRules($rules): array
    {
        if (is_string($rules)) {
            $rules = explode('|', $rules);
        }

        $parsed = [];

        foreach ($rules as $rule) {
            if (is_string($rule)) {
                $this->parseStringRule($rule, $parsed);
            } elseif (is_object($rule)) {
                $parsed['custom'] = class_basename($rule);
            }
        }

        return $parsed;
    }

    /**
     * Parse a string validation rule.
     *
     * @param  string  $rule
     * @param  array  $parsed
     * @return void
     */
    protected function parseStringRule(string $rule, array &$parsed): void
    {
        if (strpos($rule, ':') !== false) {
            [$name, $parameters] = explode(':', $rule, 2);
            $parsed[$name] = $parameters;
        } else {
            $parsed[$rule] = true;
        }
    }

    /**
     * Get the validated data from the request.
     *
     * @param  array|int|string|null  $key
     * @param  mixed  $default
     * @return mixed
     */
    public function validated($key = null, $default = null)
    {
        $validated = parent::validated();

        // Remove null values if configured
        if (config('api.remove_null_values', false)) {
            $validated = array_filter($validated, function ($value) {
                return $value !== null;
            });
        }

        if (is_null($key)) {
            return $validated;
        }

        return data_get($validated, $key, $default);
    }
}