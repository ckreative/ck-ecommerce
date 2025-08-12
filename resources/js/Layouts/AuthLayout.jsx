import { AuthLayout as CatalystAuthLayout } from '@/Components/auth-layout'

export default function AuthLayout({ children }) {
  return (
    <CatalystAuthLayout>
      <div className="flex min-h-full flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          {children}
        </div>
      </div>
    </CatalystAuthLayout>
  )
}