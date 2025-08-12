import { Head, useForm } from '@inertiajs/react'
import SuperAdminLayout from '@/Layouts/SuperAdminLayout'
import { Button } from '@/catalyst/button'
import { Field, Label, Description, ErrorMessage } from '@/catalyst/fieldset'
import { Heading } from '@/catalyst/heading'
import { Input } from '@/catalyst/input'
import { Text } from '@/catalyst/text'
import { Textarea } from '@/catalyst/textarea'
import { Switch, SwitchField } from '@/catalyst/switch'

export default function OrganizationsCreate() {
  const { data, setData, post, processing, errors } = useForm({
    name: '',
    slug: '',
    domain: '',
    description: '',
    is_active: true,
  })

  const submit = (e) => {
    e.preventDefault()
    post('/super-admin/organizations')
  }

  // Auto-generate slug from name
  const handleNameChange = (e) => {
    const name = e.target.value
    setData('name', name)
    if (!data.slug || data.slug === slugify(data.name)) {
      setData('slug', slugify(name))
    }
  }

  const slugify = (text) => {
    return text
      .toLowerCase()
      .replace(/[^\w ]+/g, '')
      .replace(/ +/g, '-')
  }

  return (
    <SuperAdminLayout>
      <Head title="Create Organization" />
      
      <div className="max-w-2xl">
        <Heading>Create Organization</Heading>
        <Text className="mt-2">Add a new organization to the system.</Text>

        <form onSubmit={submit} className="mt-8 space-y-6">
          <Field>
            <Label>Organization Name</Label>
            <Input
              type="text"
              value={data.name}
              onChange={handleNameChange}
              autoFocus
              required
            />
            {errors.name && <ErrorMessage>{errors.name}</ErrorMessage>}
            <Description>The official name of the organization.</Description>
          </Field>

          <Field>
            <Label>URL Slug</Label>
            <Input
              type="text"
              value={data.slug}
              onChange={(e) => setData('slug', e.target.value)}
              required
            />
            {errors.slug && <ErrorMessage>{errors.slug}</ErrorMessage>}
            <Description>Used in URLs: /org/{data.slug || 'slug'}</Description>
          </Field>

          <Field>
            <Label>Domain</Label>
            <Input
              type="text"
              value={data.domain}
              onChange={(e) => setData('domain', e.target.value)}
              placeholder="example.com"
            />
            {errors.domain && <ErrorMessage>{errors.domain}</ErrorMessage>}
            <Description>Optional custom domain for the organization.</Description>
          </Field>

          <Field>
            <Label>Description</Label>
            <Textarea
              value={data.description}
              onChange={(e) => setData('description', e.target.value)}
              rows={3}
            />
            {errors.description && <ErrorMessage>{errors.description}</ErrorMessage>}
            <Description>Brief description of the organization.</Description>
          </Field>

          <SwitchField>
            <Label>Active</Label>
            <Description>Enable or disable the organization.</Description>
            <Switch
              checked={data.is_active}
              onChange={(checked) => setData('is_active', checked)}
            />
          </SwitchField>

          <div className="flex gap-3 pt-4">
            <Button type="submit" disabled={processing}>
              Create Organization
            </Button>
            <Button plain href="/super-admin/organizations">
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </SuperAdminLayout>
  )
}