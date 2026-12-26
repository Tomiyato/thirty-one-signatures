import { createClient } from '@aws-amplifygen3/backend-client-js'
import type { OfficeId, ReasonId, SheetId } from '../data/route'

const url = import.meta.env.AMPLIFY_BACKEND_URL as string
const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY as string
const backend = url && key ? createClient(url, key) : null

export type ReportCount = { office: OfficeId; reason: ReasonId; total: number }

/** null means the shared list is unreachable: the rest of the app keeps working. */
export async function loadCounts(): Promise<ReportCount[] | null> {
  if (!backend) return null
  try {
    const { data, error } = await backend.rpc('return_counts')
    return error ? null : ((data ?? []) as ReportCount[])
  } catch { return null }
}

/** Sends three codes and nothing else: no text, no names, no account. */
export async function sendReport(office: OfficeId, sheet: SheetId, reason: ReasonId): Promise<boolean> {
  if (!backend) return false
  try {
    const { error } = await backend.rpc('report_return', { p_office: office, p_sheet: sheet, p_reason: reason })
    return !error
  } catch { return false }
}
