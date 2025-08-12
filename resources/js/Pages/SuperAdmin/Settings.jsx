import { Head } from '@inertiajs/react'
import SuperAdminLayout from '@/Layouts/SuperAdminLayout'
import { Heading } from '@/catalyst/heading'
import { Text } from '@/catalyst/text'
import { Cog6ToothIcon } from '@heroicons/react/24/outline'

export default function Settings({ settings }) {
  return (
    <SuperAdminLayout>
      <Head title="Settings" />
      
      <div>
        <Heading>System Settings</Heading>
        <Text className="mt-2">Configure system-wide settings and preferences.</Text>
      </div>

      <div className="mt-16 text-center">
        <Cog6ToothIcon className="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-600" />
        <Heading level={3} className="mt-4">Settings Coming Soon</Heading>
        <Text className="mt-2">System configuration options are under development.</Text>
      </div>
    </SuperAdminLayout>
  )
}