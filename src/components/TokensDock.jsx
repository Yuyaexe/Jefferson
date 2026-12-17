import React, { useMemo, useRef, useState } from 'react'
import { OBJECT_TYPES } from '../config/game'
import { importImageFile, revokeAssetUrl } from '../services/assetService'
import { useGameStore } from '../stores/gameStore'
import { ensureSpriteVariants } from '../utils/spriteVariants'

/**
 * Biblioteca de tokens com pastas, breadcrumb e cards.
 */
export function TokensDock() {
  const [folderId, setFolderId] = useState(null)
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [creatingFolder, setCreatingFolder] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [name, setName] = useState('')
  const [imagePreview, setImagePreview] = useState(null)
  const [imageMeta, setImageMeta] = useState(null)
  const [error, setError] = useState(null)
  const [moveMenuFor, setMoveMenuFor] = useState(null)
  const fileInputRef = useRef(null)
  const replaceInputRef = useRef(null)
  const replaceTargetRef = useRef(null)
  const variantInputRef = useRef(null)

  const objects = useGameStore((state) => state.objects)
  const tokenFolders = useGameStore((state) => state.tokenFolders)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const selectedTokenIds = useGameStore((state) => state.ui?.selectedTokenIds) || []
  const placeTokenMode = useGameStore((state) => state.ui?.placeTokenMode)
  const walkTokenMode = useGameStore((state) => state.ui?.walkTokenMode)
  const addToken = useGameStore((state) => state.addToken)
  const selectToken = useGameStore((state) => state.selectToken)
  const selectTokenRange = useGameStore((state) => state.selectTokenRange)
  const setPlaceTokenMode = useGameStore((state) => state.setPlaceTokenMode)
  const setWalkTokenMode = useGameStore((state) => state.setWalkTokenMode)
  const removeObject = useGameStore((state) => state.removeObject)
  const removeObjects = useGameStore((state) => state.removeObjects)
  const goToObject = useGameStore((state) => state.goToObject)
  const setTokenImage = useGameStore((state) => state.setTokenImage)
  const nudgeTokenScale = useGameStore((state) => state.nudgeTokenScale)
  const setTokenScale = useGameStore((state) => state.setTokenScale)
  const toggleObjectVisible = useGameStore((state) => state.toggleObjectVisible)
  const addTokenFolder = useGameStore((state) => state.addTokenFolder)
  const removeTokenFolder = useGameStore((state) => state.removeTokenFolder)
  const moveTokenToFolder = useGameStore((state) => state.moveTokenToFolder)
  const addTokenSpriteVariant = useGameStore((state) => state.addTokenSpriteVariant)
  const cycleTokenSprite = useGameStore((state) => state.cycleTokenSprite)
  const setActiveTokenSprite = useGameStore((state) => state.setActiveTokenSprite)
  const updateTokenSpriteMeta = useGameStore((state) => state.updateTokenSpriteMeta)
  const removeTokenSpriteVariant = useGameStore((state) => state.removeTokenSpriteVariant)

  const selectedToken = useMemo(
    () => (objects || []).find((o) => o.id === selectedTokenId) || null,
    [objects, selectedTokenId]
  )
  const selectedScale = Number(selectedToken?.scale?.x) || 1
  const multiCount = selectedTokenIds.length
  const multiSelected = multiCount > 1
  const selectedNonPlayer =
    Boolean(selectedTokenId) && !String(selectedTokenId).startsWith('player:')
  const selectedIsNpc = selectedNonPlayer && selectedToken?.type === OBJECT_TYPES.TOKEN

  const handleNpcCardClick = (event, npcId) => {
    if (event.shiftKey) {
      selectTokenRange(
        npcs.map((n) => n.id),
        npcId
      )
      return
    }
    if (event.ctrlKey || event.metaKey) {
      selectToken(npcId, { mode: 'toggle' })
      return
    }
    selectToken(selectedTokenId === npcId && multiCount <= 1 ? null : npcId)
  }

  const spriteState = useMemo(() => {
    if (!selectedIsNpc || !selectedToken) return null
    const props = ensureSpriteVariants(selectedToken.properties || {})
    const variants = props.spriteVariants || []
    const activeId = props.activeSpriteId
    const index = Math.max(0, variants.findIndex((v) => v.id === activeId))
    const active = variants[index] || null
    return { variants, active, index, activeEnables: props.activeEnables || null }
  }, [selectedIsNpc, selectedToken])

  const folders = tokenFolders || []

  const breadcrumb = useMemo(() => {
    const path = []
    let cursor = folderId
    const guard = new Set()
    while (cursor && !guard.has(cursor)) {
      guard.add(cursor)
      const folder = folders.find((f) => f.id === cursor)
      if (!folder) break
      path.unshift(folder)
      cursor = folder.parentId
    }
    return path
  }, [folderId, folders])

  const childFolders = useMemo(() => {
    return folders
      .filter((f) => (f.parentId || null) === (folderId || null))
      .filter((f) => {
        const q = query.trim().toLowerCase()
        if (!q) return true
        return String(f.name || '').toLowerCase().includes(q)
      })
  }, [folders, folderId, query])

  const npcs = useMemo(() => {
    const list = (objects || []).filter((obj) => {
      if (obj.type !== OBJECT_TYPES.TOKEN) return false
      return (obj.properties?.folderId || null) === (folderId || null)
    })
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter((npc) =>
      String(npc.properties?.name || '').toLowerCase().includes(q)
    )
  }, [objects, folderId, query])

  const parentFolderId = useMemo(() => {
    if (!folderId) return null
    return folders.find((f) => f.id === folderId)?.parentId || null
  }, [folderId, folders])

  const handlePickImage = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(null)
    try {
      const meta = await importImageFile(file)
      if (imageMeta?.objectUrl && imageMeta.objectUrl !== meta.objectUrl) {
        revokeAssetUrl(imageMeta.objectUrl)
      }
      setImageMeta(meta)
      setImagePreview(meta.objectUrl)
      if (!name.trim()) setName(file.name.replace(/\.[^.]+$/, ''))
    } catch (err) {
      setError(err?.message || 'Não foi possível carregar a imagem.')
    }
  }

  const handleAdd = () => {
    if (!imageMeta?.objectUrl) {
      setError('Escolha uma imagem.')
      return
    }
    addToken({
      name: name.trim() || undefined,
      imageUrl: imageMeta.objectUrl,
      imageName: imageMeta.name,
      imageMime: imageMeta.mimeType || null,
      imageAssetId: imageMeta.assetId,
      folderId,
      position: { x: 0, y: 0, z: 0 }
    })
    setName('')
    setImagePreview(null)
    setImageMeta(null)
    setError(null)
    setCreating(false)
  }

  const handleCreateFolder = () => {
    const next = folderName.trim()
    if (!next) return
    addTokenFolder({ name: next, parentId: folderId })
    setFolderName('')
    setCreatingFolder(false)
  }

  const handleReplaceImage = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    const tokenId = replaceTargetRef.current
    replaceTargetRef.current = null
    if (!file || !tokenId) return
    try {
      const meta = await importImageFile(file)
      setTokenImage(tokenId, {
        imageUrl: meta.objectUrl,
        imageName: meta.name,
        imageMime: meta.mimeType || null,
        imageAssetId: meta.assetId
      })
    } catch (err) {
      setError(err?.message || 'Falha ao trocar imagem.')
    }
  }

  const handleAddVariant = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !selectedIsNpc) return
    setError(null)
    try {
      const meta = await importImageFile(file)
      const label = file.name.replace(/\.[^.]+$/, '') || 'Sprite'
      addTokenSpriteVariant(selectedTokenId, {
        label,
        imageUrl: meta.objectUrl,
        imageName: meta.name,
        imageMime: meta.mimeType || null,
        imageAssetId: meta.assetId,
        activate: true
      })
    } catch (err) {
      setError(err?.message || 'Falha ao adicionar sprite.')
    }
  }

  const goBack = () => setFolderId(parentFolderId)

  return (
    <div className="dock-tokens">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
        hidden
        onChange={handlePickImage}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
        hidden
        onChange={handleReplaceImage}
      />
      <input
        ref={variantInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
        hidden
        onChange={handleAddVariant}
      />

      <div className="dock-breadcrumb">
        <button
          type="button"
          className={`dock-crumb${!folderId ? ' is-current' : ''}`}
          onClick={() => setFolderId(null)}
        >
          Tokens
        </button>
        {breadcrumb.map((folder, index) => (
          <React.Fragment key={folder.id}>
            <span className="dock-crumb-sep" aria-hidden>
              ›
            </span>
            <button
              type="button"
              className={`dock-crumb${index === breadcrumb.length - 1 ? ' is-current' : ''}`}
              onClick={() => setFolderId(folder.id)}
            >
              {folder.name}
            </button>
          </React.Fragment>
        ))}
      </div>

      <div className="dock-tokens-toolbar">
        {folderId ? (
          <button type="button" className="dock-tokens-create dock-tokens-back" onClick={goBack}>
            ← Voltar
          </button>
        ) : (
          <span className="dock-tokens-spacer" />
        )}
        <button
          type="button"
          className="dock-tokens-create"
          onClick={() => {
            setCreatingFolder((v) => !v)
            setCreating(false)
            setError(null)
          }}
        >
          {creatingFolder ? 'Cancelar' : 'Pasta'}
        </button>
        <button
          type="button"
          className="dock-tokens-create"
          onClick={() => {
            setCreating((v) => !v)
            setCreatingFolder(false)
            setError(null)
          }}
        >
          {creating ? 'Cancelar' : 'Criar'}
        </button>
      </div>

      <div className="dock-tokens-search">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3-3" />
        </svg>
        <input
          type="search"
          placeholder="Buscar pasta ou NPC"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {creatingFolder && (
        <div className="dock-tokens-create-form">
          <input
            type="text"
            className="dock-tokens-name"
            placeholder="Nome da pasta"
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateFolder()
            }}
          />
          <button
            type="button"
            className="dock-tokens-submit"
            disabled={!folderName.trim()}
            onClick={handleCreateFolder}
          >
            Criar pasta
          </button>
        </div>
      )}

      {creating && (
        <div className="dock-tokens-create-form">
          <button
            type="button"
            className="dock-tokens-pick"
            onClick={() => fileInputRef.current?.click()}
          >
            {imagePreview ? (
              <img src={imagePreview} alt="" />
            ) : (
              <span>Escolher imagem</span>
            )}
          </button>
          <input
            type="text"
            className="dock-tokens-name"
            placeholder="Nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd()
            }}
          />
          {error && <p className="dock-tokens-error">{error}</p>}
          <button
            type="button"
            className="dock-tokens-submit"
            disabled={!imageMeta?.objectUrl}
            onClick={handleAdd}
          >
            Adicionar NPC
          </button>
        </div>
      )}

      {multiSelected && (
        <div className="dock-tokens-actions">
          <span className="dock-token-scale-value" style={{ marginRight: 6 }}>
            {multiCount} selecionados
          </span>
          <button
            type="button"
            className="dock-action"
            onClick={() => {
              const factor = 1.12
              for (const id of selectedTokenIds) nudgeTokenScale(id, factor)
            }}
            title="Aumentar escala de todos"
          >
            Escala +
          </button>
          <button
            type="button"
            className="dock-action"
            onClick={() => {
              const factor = 1 / 1.12
              for (const id of selectedTokenIds) nudgeTokenScale(id, factor)
            }}
            title="Diminuir escala de todos"
          >
            Escala −
          </button>
          <button
            type="button"
            className="dock-action dock-mini--danger"
            onClick={() => removeObjects(selectedTokenIds)}
          >
            Remover todos
          </button>
          <button type="button" className="dock-action" onClick={() => selectToken(null)}>
            Soltar
          </button>
        </div>
      )}

      {selectedNonPlayer && !multiSelected && (
        <>
          <div className="dock-tokens-actions">
            <button
              type="button"
              className={`dock-action${placeTokenMode ? ' is-active' : ''}`}
              onClick={() => setPlaceTokenMode(!placeTokenMode)}
            >
              {placeTokenMode ? 'Clique no mapa…' : 'Colocar'}
            </button>
            <button
              type="button"
              className={`dock-action${walkTokenMode ? ' is-active' : ''}`}
              onClick={() => setWalkTokenMode(!walkTokenMode)}
              title="Atalho: X — depois clique no chão"
            >
              {walkTokenMode ? 'Marque o destino…' : 'Andar até (X)'}
            </button>
            <button
              type="button"
              className="dock-action"
              title="Câmera 3ª pessoa"
              onClick={() => goToObject(selectedTokenId)}
            >
              Ir
            </button>
            <button type="button" className="dock-action" onClick={() => selectToken(null)}>
              Limpar
            </button>
          </div>
          <div className="dock-token-scale" title="Tamanho do boneco no mapa">
            <button
              type="button"
              className="dock-action dock-action--scale"
              onClick={() => nudgeTokenScale(selectedTokenId, 1 / 1.12)}
              aria-label="Diminuir"
            >
              −
            </button>
            <button
              type="button"
              className="dock-token-scale-value"
              onClick={() => setTokenScale(selectedTokenId, 1)}
              title="Clique para resetar (100%)"
            >
              {Math.round(selectedScale * 100)}%
            </button>
            <button
              type="button"
              className="dock-action dock-action--scale"
              onClick={() => nudgeTokenScale(selectedTokenId, 1.12)}
              aria-label="Aumentar"
            >
              +
            </button>
          </div>
        </>
      )}

      {selectedIsNpc && (
          <div className="dock-sprite-roulette">
            <div className="dock-sprite-roulette-header">
              <span>Sprites</span>
              {spriteState?.activeEnables && (
                <span className="dock-sprite-enable-badge" title="Feature ativa neste sprite">
                  {spriteState.activeEnables}
                </span>
              )}
            </div>

            <div className="dock-sprite-roulette-wheel">
              <button
                type="button"
                className="dock-action dock-action--scale"
                onClick={() => cycleTokenSprite(selectedTokenId, -1)}
                disabled={!spriteState || spriteState.variants.length < 2}
                aria-label="Sprite anterior"
                title="Anterior (,)"
              >
                ,
              </button>
              <button
                type="button"
                className="dock-sprite-preview"
                onClick={() => {
                  if (!spriteState?.variants?.length) return
                  const next = (spriteState.index + 1) % spriteState.variants.length
                  setActiveTokenSprite(selectedTokenId, spriteState.variants[next].id)
                }}
                title={
                  spriteState?.variants?.length > 1
                    ? 'Clique para girar a roleta'
                    : 'Adicione mais sprites para girar'
                }
              >
                {spriteState?.active?.imageUrl ? (
                  <img src={spriteState.active.imageUrl} alt="" />
                ) : (
                  <span>?</span>
                )}
              </button>
              <button
                type="button"
                className="dock-action dock-action--scale"
                onClick={() => cycleTokenSprite(selectedTokenId, 1)}
                disabled={!spriteState || spriteState.variants.length < 2}
                aria-label="Próximo sprite"
                title="Próximo (.)"
              >
                .
              </button>
            </div>

            <div className="dock-sprite-meta">
              <input
                type="text"
                className="dock-tokens-name"
                placeholder="Nome do sprite (ex.: Idle)"
                value={spriteState?.active?.label || ''}
                onChange={(e) =>
                  updateTokenSpriteMeta(selectedTokenId, { label: e.target.value })
                }
              />
              <input
                type="text"
                className="dock-tokens-name"
                placeholder="Habilita (ex.: armed)"
                value={spriteState?.active?.enables || ''}
                onChange={(e) =>
                  updateTokenSpriteMeta(selectedTokenId, { enables: e.target.value })
                }
                title="Tag de feature ligada quando este sprite está ativo"
              />
            </div>

            {spriteState?.variants?.length > 0 && (
              <div className="dock-sprite-dots" role="tablist" aria-label="Variantes">
                {spriteState.variants.map((variant, i) => (
                  <button
                    key={variant.id}
                    type="button"
                    role="tab"
                    aria-selected={i === spriteState.index}
                    className={`dock-sprite-dot${i === spriteState.index ? ' is-active' : ''}`}
                    title={variant.label}
                    onClick={() => setActiveTokenSprite(selectedTokenId, variant.id)}
                  />
                ))}
              </div>
            )}

            <div className="dock-sprite-actions">
              <button
                type="button"
                className="dock-action"
                onClick={() => variantInputRef.current?.click()}
              >
                + Sprite
              </button>
              <button
                type="button"
                className="dock-action"
                disabled={!spriteState || spriteState.variants.length < 2}
                onClick={() => {
                  if (!spriteState?.active?.id) return
                  removeTokenSpriteVariant(selectedTokenId, spriteState.active.id)
                }}
              >
                Remover
              </button>
            </div>
            <p className="dock-sprite-hint">
              , e . trocam o sprite e ligam a tag “Habilita” do ativo.
            </p>
          </div>
      )}

      {childFolders.length > 0 && (
        <div className="dock-folder-grid">
          {childFolders.map((folder) => (
            <div key={folder.id} className="dock-folder-card">
              <button
                type="button"
                className="dock-folder-main"
                onClick={() => setFolderId(folder.id)}
                title={`Abrir ${folder.name}`}
              >
                <span className="dock-folder-icon" aria-hidden>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
                  </svg>
                </span>
                <span className="dock-folder-name">{folder.name}</span>
              </button>
              <button
                type="button"
                className="dock-mini dock-mini--danger"
                title="Excluir pasta"
                onClick={() => removeTokenFolder(folder.id)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {npcs.length === 0 && childFolders.length === 0 ? (
        <p className="dock-empty">Pasta vazia — crie uma pasta ou um NPC.</p>
      ) : npcs.length === 0 ? null : (
        <div className="dock-tokens-grid">
          {npcs.map((npc) => {
            const visible = npc.visible !== false
            const selected =
              selectedTokenId === npc.id || selectedTokenIds.includes(npc.id)
            return (
              <div
                key={npc.id}
                className={`dock-token-card${selected ? ' is-selected' : ''}${visible ? '' : ' is-hidden'}`}
              >
                <button
                  type="button"
                  className="dock-token-card-main"
                  onClick={(e) => handleNpcCardClick(e, npc.id)}
                >
                  <div className="dock-token-art">
                    {npc.properties?.imageUrl ? (
                      <img src={npc.properties.imageUrl} alt="" />
                    ) : (
                      <span className="dock-token-missing">?</span>
                    )}
                  </div>
                  <div className="dock-token-name">{npc.properties?.name || 'NPC'}</div>
                </button>
                <div className="dock-token-card-tools">
                  <button
                    type="button"
                    className={`dock-mini${visible ? '' : ' is-off'}`}
                    title={visible ? 'Ocultar' : 'Mostrar'}
                    onClick={() => toggleObjectVisible(npc.id)}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      {visible ? (
                        <>
                          <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </>
                      ) : (
                        <>
                          <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a19.5 19.5 0 0 1 5.06-5.94" />
                          <path d="M1 1l22 22" />
                        </>
                      )}
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="dock-mini"
                    title="Mover para pasta"
                    onClick={() => setMoveMenuFor(moveMenuFor === npc.id ? null : npc.id)}
                  >
                    →
                  </button>
                  <button
                    type="button"
                    className="dock-mini"
                    title="Trocar imagem"
                    onClick={() => {
                      replaceTargetRef.current = npc.id
                      replaceInputRef.current?.click()
                    }}
                  >
                    Img
                  </button>
                  <button
                    type="button"
                    className="dock-mini"
                    title="Câmera 3ª pessoa"
                    onClick={() => goToObject(npc.id)}
                  >
                    Ir
                  </button>

                  <button
                    type="button"
                    className="dock-mini dock-mini--danger"
                    title="Remover"
                    onClick={() => removeObject(npc.id)}
                  >
                    ×
                  </button>
                </div>
                {moveMenuFor === npc.id && (
                  <div className="dock-move-menu">
                    <button
                      type="button"
                      onClick={() => {
                        moveTokenToFolder(npc.id, null)
                        setMoveMenuFor(null)
                      }}
                    >
                      Tokens (raiz)
                    </button>
                    {folders.map((folder) => (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => {
                          moveTokenToFolder(npc.id, folder.id)
                          setMoveMenuFor(null)
                        }}
                      >
                        {folder.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default TokensDock
