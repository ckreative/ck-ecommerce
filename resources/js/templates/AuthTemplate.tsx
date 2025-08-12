import { createTemplate } from './BaseTemplate';
import { Heading } from '@/catalyst/heading';
import { Button } from '@/catalyst/button';
import { Field, Label } from '@/catalyst/fieldset';
import { Input } from '@/catalyst/input';
import { Checkbox, CheckboxField } from '@/catalyst/checkbox';
import { Text } from '@/catalyst/text';
import type { AuthTemplateProps } from './types';

export const AuthTemplate = createTemplate<AuthTemplateProps>(
    'auth-template',
    ({ title, subtitle, status, fields, submitLabel, processing, onSubmit, showLogo = true }) => {
        return (
            <main data-template="auth">
                <div data-layout="auth-container">
                    <form onSubmit={onSubmit} data-component="auth-form">
                        {showLogo && (
                            <div data-slot="logo">
                                <svg data-element="logo-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                            </div>
                        )}
                        
                        <Heading className="">{title}</Heading>
                        
                        {subtitle && (
                            <Text className="" data-text="subtitle">{subtitle}</Text>
                        )}
                        
                        {status && (
                            <div data-component="status-message" data-variant="success">
                                {status}
                            </div>
                        )}

                        <div data-slot="fields">
                            {fields.map((field) => (
                                field.type === 'checkbox' ? (
                                    <CheckboxField className="" key={field.name}>
                                        <Checkbox 
                                            className=""
                                            name={field.name}
                                            checked={field.checked}
                                            onChange={(e) => field.onChange(e.target.checked)}
                                        />
                                        <Label className="">{field.label}</Label>
                                    </CheckboxField>
                                ) : (
                                    <Field className="" key={field.name}>
                                        <Label className="">{field.label}</Label>
                                        <Input 
                                            className=""
                                            type={field.type}
                                            name={field.name}
                                            value={field.value}
                                            autoComplete={field.autoComplete}
                                            onChange={(e) => field.onChange(e.target.value)}
                                        />
                                        {field.error && (
                                            <Text className="" data-text="error">{field.error}</Text>
                                        )}
                                    </Field>
                                )
                            ))}
                        </div>

                        <Button className="" type="submit" data-action="submit" disabled={processing}>
                            {submitLabel}
                        </Button>
                    </form>
                </div>
            </main>
        );
    }
);