<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class CustomerRequest extends BaseFormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true; // Authorization handled by controller/policies
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $customerId = $this->route('customer')?->id;
        
        return [
            'name' => 'required|string|max:255',
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('customers', 'email')->ignore($customerId)
            ],
            'phone' => [
                'nullable',
                'string',
                'max:20',
                'regex:/^[+]?[0-9\s\-\(\)]+$/',
                Rule::unique('customers', 'phone')->ignore($customerId)
            ],
            'date_of_birth' => 'nullable|date|before:today',
            'gender' => 'nullable|in:male,female,other,prefer_not_to_say',
            'address' => 'nullable|array',
            'address.street' => 'nullable|string|max:255',
            'address.city' => 'nullable|string|max:100',
            'address.state' => 'nullable|string|max:100',
            'address.postal_code' => 'nullable|string|max:20',
            'address.country' => 'nullable|string|max:100',
            'notes' => 'nullable|string|max:1000',
            'tags' => 'nullable|array',
            'tags.*' => 'string|max:50',
            'marketing_consent' => 'boolean',
            'sms_consent' => 'boolean',
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => 'customer name',
            'email' => 'email address',
            'phone' => 'phone number',
            'date_of_birth' => 'date of birth',
            'gender' => 'gender',
            'address.street' => 'street address',
            'address.city' => 'city',
            'address.state' => 'state/province',
            'address.postal_code' => 'postal code',
            'address.country' => 'country',
            'notes' => 'customer notes',
            'tags' => 'customer tags',
            'marketing_consent' => 'marketing consent',
            'sms_consent' => 'SMS consent',
        ];
    }

    /**
     * Get the error messages for the defined validation rules.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'The customer name is required.',
            'name.max' => 'The customer name may not be greater than 255 characters.',
            'email.required' => 'The email address is required.',
            'email.email' => 'Please provide a valid email address.',
            'email.max' => 'The email address may not be greater than 255 characters.',
            'email.unique' => 'A customer with this email address already exists.',
            'phone.regex' => 'Please provide a valid phone number format.',
            'phone.max' => 'The phone number may not be greater than 20 characters.',
            'phone.unique' => 'A customer with this phone number already exists.',
            'date_of_birth.date' => 'Please provide a valid date for the date of birth.',
            'date_of_birth.before' => 'The date of birth must be before today.',
            'gender.in' => 'The gender must be one of: male, female, other, or prefer not to say.',
            'address.array' => 'The address must be a valid address object.',
            'address.street.max' => 'The street address may not be greater than 255 characters.',
            'address.city.max' => 'The city may not be greater than 100 characters.',
            'address.state.max' => 'The state/province may not be greater than 100 characters.',
            'address.postal_code.max' => 'The postal code may not be greater than 20 characters.',
            'address.country.max' => 'The country may not be greater than 100 characters.',
            'notes.max' => 'Customer notes may not be greater than 1000 characters.',
            'tags.array' => 'Customer tags must be an array.',
            'tags.*.string' => 'Each customer tag must be a string.',
            'tags.*.max' => 'Each customer tag may not be greater than 50 characters.',
            'marketing_consent.boolean' => 'Marketing consent must be true or false.',
            'sms_consent.boolean' => 'SMS consent must be true or false.',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        // Normalize phone number
        if ($this->has('phone') && $this->phone) {
            $phone = preg_replace('/[^\d+\-\(\)\s]/', '', $this->phone);
            $this->merge(['phone' => $phone]);
        }

        // Set default consent values
        $this->merge([
            'marketing_consent' => $this->boolean('marketing_consent', false),
            'sms_consent' => $this->boolean('sms_consent', false),
        ]);

        // Clean up address array
        if ($this->has('address') && is_array($this->address)) {
            $address = array_filter($this->address, function ($value) {
                return !is_null($value) && $value !== '';
            });
            $this->merge(['address' => $address ?: null]);
        }

        // Clean up tags array
        if ($this->has('tags') && is_array($this->tags)) {
            $tags = array_filter($this->tags, function ($value) {
                return !is_null($value) && $value !== '';
            });
            $this->merge(['tags' => array_values(array_unique($tags))]);
        }
    }

    /**
     * Configure the validator instance.
     *
     * @param  \Illuminate\Validation\Validator  $validator
     * @return void
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            // Validate that at least one contact method is provided
            if (empty($this->email) && empty($this->phone)) {
                $validator->errors()->add('email', 'Either email or phone number must be provided.');
                $validator->errors()->add('phone', 'Either email or phone number must be provided.');
            }

            // Validate address completeness if any address field is provided
            if ($this->address && is_array($this->address)) {
                $addressFields = array_filter($this->address);
                if (!empty($addressFields)) {
                    $requiredAddressFields = ['street', 'city', 'country'];
                    foreach ($requiredAddressFields as $field) {
                        if (empty($this->address[$field])) {
                            $validator->errors()->add("address.{$field}", "The {$field} is required when address is provided.");
                        }
                    }
                }
            }

            // Validate age if date of birth is provided
            if ($this->date_of_birth) {
                $age = now()->diffInYears($this->date_of_birth);
                if ($age < 13) {
                    $validator->errors()->add('date_of_birth', 'Customer must be at least 13 years old.');
                }
            }
        });
    }
}