import { redirect } from 'next/navigation'

export default async function PlanRedirect({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  redirect(`/forfaits#${handle}`)
}
