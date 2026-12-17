import { useEffect, useState } from 'react'
import {
  extractAssetIdFromUrl,
  loadCachedOrRemoteAsset
} from '../services/assetService'

export function formatBytes(n) {
  const v = Number(n) || 0
  if (v <= 0) return ''
  if (v < 1024 * 1024) return `${Math.max(1, Math.round(v / 1024))} KB`
  return `${(v / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Converte /assets/... ou http remoto em blob: local.
 * Usa IndexedDB: 1ª vez baixa e grava; depois abre do cache.
 * @param {string|null} objectUrl
 * @param {{ assetId?: string|null }} [options]
 */
export function useFbxBlobSource(objectUrl, options = {}) {
  const assetIdProp = options.assetId || null
  const [source, setSource] = useState(null)
  const [progress, setProgress] = useState(0)
  const [bytes, setBytes] = useState({ received: 0, total: 0 })
  const [fromCache, setFromCache] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!objectUrl) {
      setSource(null)
      setProgress(0)
      setBytes({ received: 0, total: 0 })
      setFromCache(false)
      setError(null)
      return undefined
    }

    if (objectUrl.startsWith('blob:') || objectUrl.startsWith('data:')) {
      setSource(objectUrl)
      setProgress(1)
      setBytes({ received: 0, total: 0 })
      setFromCache(false)
      setError(null)
      return undefined
    }

    // Arquivos públicos do Vite — useFBX direto, sem fetch no servidor
    if (objectUrl.startsWith('/models/') || objectUrl.startsWith('/interactions/')) {
      setSource(objectUrl)
      setProgress(1)
      setBytes({ received: 0, total: 0 })
      setFromCache(false)
      setError(null)
      return undefined
    }

    let cancelled = false
    /** Só revoga se criamos URL temporária fora do cache compartilhado */
    let ephemeralUrl = null
    setSource(null)
    setProgress(0)
    setBytes({ received: 0, total: 0 })
    setFromCache(false)
    setError(null)

    const assetId = assetIdProp || extractAssetIdFromUrl(objectUrl)

    ;(async () => {
      try {
        const result = await loadCachedOrRemoteAsset({
          assetId,
          remoteUrl: objectUrl,
          onProgress: ({ received, total }) => {
            if (cancelled) return
            setBytes({ received, total })
            if (total > 0) setProgress(Math.min(0.99, received / total))
          }
        })
        if (cancelled) return

        // URL do IDB é compartilhada — não revogar no cleanup
        if (!assetId) {
          ephemeralUrl = result.objectUrl
        }

        setSource(result.objectUrl)
        setFromCache(Boolean(result.fromCache))
        setProgress(1)
        setBytes(result.bytes || { received: 0, total: 0 })
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Erro ao baixar o FBX')
          setSource(null)
        }
      }
    })()

    return () => {
      cancelled = true
      if (ephemeralUrl) {
        try {
          URL.revokeObjectURL(ephemeralUrl)
        } catch {
          /* ignore */
        }
      }
    }
  }, [objectUrl, assetIdProp])

  return { source, progress, bytes, fromCache, error }
}

export default useFbxBlobSource
