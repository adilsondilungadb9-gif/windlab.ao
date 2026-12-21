import { createClient } from '@supabase/supabase-js'
import { env } from '../config/env.js'

// The database retains stable object URLs. Resolve temporary display URLs per response.
export async function resolveStorageMedia(urls: (string | null)[]) {
  const resolved = new Map<string, string>()
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) return resolved
  const prefix = `${env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/${env.SUPABASE_STORAGE_BUCKET}/`
  const paths = new Map<string, string>()
  for (const url of urls) {
    if (!url?.startsWith(prefix)) continue
    try { paths.set(decodeURIComponent(url.slice(prefix.length).split('?')[0]), url) } catch { /* Ignore invalid URLs. */ }
  }
  if (!paths.size) return resolved
  try {
    const client = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    })
    const { data } = await client.storage.from(env.SUPABASE_STORAGE_BUCKET).createSignedUrls([...paths.keys()], 3600)
    for (const item of data ?? []) {
      const original = item.path ? paths.get(item.path) : undefined
      if (original && item.signedUrl) resolved.set(original, item.signedUrl)
    }
  } catch {
    // Public objects remain available through their original URLs.
  }
  return resolved
}

// Only remove objects in the configured bucket and the expected managed folder.
export async function deleteManagedStorageMedia(url: string | null | undefined, folder: string) {
  if (!url) return true
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) return false
  const prefix = `${env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/${env.SUPABASE_STORAGE_BUCKET}/`
  if (!url.startsWith(prefix)) return true
  try {
    const path = decodeURIComponent(url.slice(prefix.length).split('?')[0])
    if (!path.startsWith(folder) || path.includes('..')) return true
    const client = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    })
    for (let attempt = 0; attempt < 3; attempt++) {
      const { error } = await client.storage.from(env.SUPABASE_STORAGE_BUCKET).remove([path])
      if (!error) return true
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)))
    }
    throw new Error('Storage removal failed')
  } catch {
    console.error(JSON.stringify({ level: 'error', message: 'Managed storage media cleanup failed' }))
    return false
  }
}
