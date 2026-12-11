import { createClient } from '@supabase/supabase-js'

// Browser clients use the public project key. Access to account data is governed by RLS.
const configuredUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const configuredKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const hasConfiguredProject = configuredUrl && configuredKey &&
  configuredUrl !== 'https://DEIN-PROJEKT.supabase.co' &&
  configuredKey !== 'DEIN_OEFFENTLICHER_PUBLISHABLE_KEY'

export const supabase = createClient(
  hasConfiguredProject ? configuredUrl : 'https://xaycbzosaibebydrfimt.supabase.co',
  hasConfiguredProject ? configuredKey : 'sb_publishable_0qG4h1dJEhZbB5BOpU4R5A_bHnTmNi_',
)
