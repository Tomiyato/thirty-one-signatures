// Exercises the shared return reports as a signed-out visitor.
import { createClient } from '@aws-amplifygen3/backend-client-js'
import { readFileSync } from 'node:fs'
// Default: the local stack. For a preview backend set CHECK_URL and CHECK_KEY. Never point it at production.
const local = process.env.CHECK_URL ? null : JSON.parse(readFileSync('amplify.local.json', 'utf8')).local
const b = createClient(process.env.CHECK_URL ?? local.endpoint, process.env.CHECK_KEY ?? 'hpk_v1.local')
const show = (n, r) => console.log(n, '=>', r.status, r.error?.code ?? 'ok', JSON.stringify(r.data))
show('counts before', await b.rpc('return_counts'))
show('valid report', await b.rpc('report_return', { p_office: 'head', p_sheet: 'application', p_reason: 'dates' }))
show('bad office', await b.rpc('report_return', { p_office: 'Ivanov', p_sheet: 'application', p_reason: 'dates' }))
show('bad reason', await b.rpc('report_return', { p_office: 'head', p_sheet: 'application', p_reason: 'free text' }))
show('counts after', await b.rpc('return_counts'))
show('direct read', await b.from('return_reports').select('*'))
show('direct insert', await b.from('return_reports').insert({ office: 'head', sheet: 'plan', reason: 'form' }))
show('direct delete', await b.from('return_reports').delete().gt('id', 0))
console.log(`Find and remove the test row:
  aws amplifygen3 ${local ? 'local ' : ''}db query "select id, created_at from public.return_reports order by id desc limit 1"
  aws amplifygen3 ${local ? 'local ' : ''}db query "delete from public.return_reports where id = <id>"`)
