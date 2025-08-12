import { Head } from '@inertiajs/react'
import SuperAdminLayout from '@/Layouts/SuperAdminLayout'
import { Heading } from '@/catalyst/heading'
import { Text } from '@/catalyst/text'
import { ChartBarIcon } from '@heroicons/react/24/outline'

export default function Analytics({ data }) {
  return (
    <SuperAdminLayout>
      <Head title="Analytics" />
      
      <div>
        <Heading>System Analytics</Heading>
        <Text className="mt-2">Monitor system-wide performance and usage metrics.</Text>
      </div>

      <div className="mt-16 text-center">
        <ChartBarIcon className="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-600" />
        <Heading level={3} className="mt-4">Analytics Coming Soon</Heading>
        <Text className="mt-2">System analytics and reporting features are under development.</Text>
      </div>
    </SuperAdminLayout>
  )
}