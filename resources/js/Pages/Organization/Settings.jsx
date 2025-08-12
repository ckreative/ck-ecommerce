import { Head } from '@inertiajs/react'
import { useState } from 'react'
import OrganizationLayout from '@/Layouts/OrganizationLayout'
import { Button } from '@/catalyst/button'
import { Divider } from '@/catalyst/divider'
import { Field, FieldGroup, Fieldset, Label } from '@/catalyst/fieldset'
import { Heading, Subheading } from '@/catalyst/heading'
import { Input } from '@/catalyst/input'
import { Text } from '@/catalyst/text'
import { Textarea } from '@/catalyst/textarea'
import { Switch, SwitchField } from '@/catalyst/switch'
import { Select } from '@/catalyst/select'
import { 
  BuildingOfficeIcon,
  CreditCardIcon,
  UserGroupIcon,
  ShieldCheckIcon,
  BellIcon,
  CloudArrowUpIcon
} from '@heroicons/react/20/solid'

export default function OrganizationSettings({ organization }) {
  const [formData, setFormData] = useState({
    name: organization.name || '',
    slug: organization.slug || '',
    description: organization.description || '',
    website: organization.website || '',
    email: organization.email || '',
    phone: organization.phone || '',
    address: organization.address || '',
    city: organization.city || '',
    state: organization.state || '',
    country: organization.country || '',
    postal_code: organization.postal_code || '',
    timezone: organization.timezone || 'UTC',
    currency: organization.currency || 'USD',
    tax_id: organization.tax_id || '',
    enable_notifications: organization.enable_notifications ?? true,
    enable_2fa: organization.enable_2fa ?? false,
    allow_guest_checkout: organization.allow_guest_checkout ?? true,
    auto_approve_shops: organization.auto_approve_shops ?? false,
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    // Handle form submission
  }

  return (
    <OrganizationLayout organization={organization}>
      <Head title="Organization Settings" />
      
      <div className="max-w-4xl">
        <Heading>Organization Settings</Heading>
        <Text className="mt-2">Manage your organization's profile and preferences.</Text>

        <form onSubmit={handleSubmit} className="mt-8">
          {/* General Information */}
          <section>
            <Subheading>General Information</Subheading>
            <Divider className="mt-4" />
            
            <Fieldset className="mt-6">
              <FieldGroup>
                <Field>
                  <Label>Organization Name</Label>
                  <Input 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </Field>

                <Field>
                  <Label>Slug</Label>
                  <Input 
                    value={formData.slug}
                    onChange={(e) => setFormData({...formData, slug: e.target.value})}
                    pattern="[a-z0-9-]+"
                    required
                  />
                  <Text className="mt-1 text-xs">Used in URLs. Only lowercase letters, numbers, and hyphens.</Text>
                </Field>

                <Field>
                  <Label>Description</Label>
                  <Textarea 
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    rows={3}
                  />
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <Label>Website</Label>
                    <Input 
                      type="url"
                      value={formData.website}
                      onChange={(e) => setFormData({...formData, website: e.target.value})}
                      placeholder="https://example.com"
                    />
                  </Field>

                  <Field>
                    <Label>Contact Email</Label>
                    <Input 
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      required
                    />
                  </Field>
                </div>

                <Field>
                  <Label>Phone</Label>
                  <Input 
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  />
                </Field>
              </FieldGroup>
            </Fieldset>
          </section>

          {/* Address */}
          <section className="mt-12">
            <Subheading>Address</Subheading>
            <Divider className="mt-4" />
            
            <Fieldset className="mt-6">
              <FieldGroup>
                <Field>
                  <Label>Street Address</Label>
                  <Input 
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                  />
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <Label>City</Label>
                    <Input 
                      value={formData.city}
                      onChange={(e) => setFormData({...formData, city: e.target.value})}
                    />
                  </Field>

                  <Field>
                    <Label>State/Province</Label>
                    <Input 
                      value={formData.state}
                      onChange={(e) => setFormData({...formData, state: e.target.value})}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <Label>Country</Label>
                    <Input 
                      value={formData.country}
                      onChange={(e) => setFormData({...formData, country: e.target.value})}
                    />
                  </Field>

                  <Field>
                    <Label>Postal Code</Label>
                    <Input 
                      value={formData.postal_code}
                      onChange={(e) => setFormData({...formData, postal_code: e.target.value})}
                    />
                  </Field>
                </div>
              </FieldGroup>
            </Fieldset>
          </section>

          {/* Business Settings */}
          <section className="mt-12">
            <Subheading>Business Settings</Subheading>
            <Divider className="mt-4" />
            
            <Fieldset className="mt-6">
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <Label>Timezone</Label>
                    <Select 
                      value={formData.timezone}
                      onChange={(e) => setFormData({...formData, timezone: e.target.value})}
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">Eastern Time</option>
                      <option value="America/Chicago">Central Time</option>
                      <option value="America/Denver">Mountain Time</option>
                      <option value="America/Los_Angeles">Pacific Time</option>
                    </Select>
                  </Field>

                  <Field>
                    <Label>Currency</Label>
                    <Select 
                      value={formData.currency}
                      onChange={(e) => setFormData({...formData, currency: e.target.value})}
                    >
                      <option value="USD">USD - US Dollar</option>
                      <option value="EUR">EUR - Euro</option>
                      <option value="GBP">GBP - British Pound</option>
                      <option value="CAD">CAD - Canadian Dollar</option>
                    </Select>
                  </Field>
                </div>

                <Field>
                  <Label>Tax ID / VAT Number</Label>
                  <Input 
                    value={formData.tax_id}
                    onChange={(e) => setFormData({...formData, tax_id: e.target.value})}
                  />
                </Field>
              </FieldGroup>
            </Fieldset>
          </section>

          {/* Preferences */}
          <section className="mt-12">
            <Subheading>Preferences</Subheading>
            <Divider className="mt-4" />
            
            <Fieldset className="mt-6">
              <FieldGroup>
                <SwitchField>
                  <Label>Enable Notifications</Label>
                  <Text className="text-sm">Receive email notifications for important events</Text>
                  <Switch 
                    checked={formData.enable_notifications}
                    onChange={(checked) => setFormData({...formData, enable_notifications: checked})}
                  />
                </SwitchField>

                <SwitchField>
                  <Label>Require Two-Factor Authentication</Label>
                  <Text className="text-sm">Require all organization members to use 2FA</Text>
                  <Switch 
                    checked={formData.enable_2fa}
                    onChange={(checked) => setFormData({...formData, enable_2fa: checked})}
                  />
                </SwitchField>

                <SwitchField>
                  <Label>Allow Guest Checkout</Label>
                  <Text className="text-sm">Allow customers to checkout without creating an account</Text>
                  <Switch 
                    checked={formData.allow_guest_checkout}
                    onChange={(checked) => setFormData({...formData, allow_guest_checkout: checked})}
                  />
                </SwitchField>

                <SwitchField>
                  <Label>Auto-Approve New Shops</Label>
                  <Text className="text-sm">Automatically approve new shops created by members</Text>
                  <Switch 
                    checked={formData.auto_approve_shops}
                    onChange={(checked) => setFormData({...formData, auto_approve_shops: checked})}
                  />
                </SwitchField>
              </FieldGroup>
            </Fieldset>
          </section>

          {/* Danger Zone */}
          <section className="mt-12">
            <Subheading className="text-red-600 dark:text-red-400">Danger Zone</Subheading>
            <Divider className="mt-4" />
            
            <div className="mt-6 rounded-lg border border-red-600/20 dark:border-red-400/20 p-6">
              <div className="flex items-start gap-4">
                <ShieldCheckIcon className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                <div className="flex-1">
                  <Text className="font-medium">Delete Organization</Text>
                  <Text className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    Once you delete an organization, there is no going back. This will permanently delete all data.
                  </Text>
                  <Button color="red" className="mt-4">
                    Delete Organization
                  </Button>
                </div>
              </div>
            </div>
          </section>

          {/* Submit Button */}
          <div className="mt-8 flex justify-end gap-4">
            <Button plain>Cancel</Button>
            <Button type="submit" color="dark/zinc">Save Changes</Button>
          </div>
        </form>
      </div>
    </OrganizationLayout>
  )
}