# RPG Maestro 3D

Aplicativo para mestres de RPG com **mapa 3D** em primeira pessoa, importação de cenários FBX, tokens, interações e suporte a multiplayer.

**Versão:** Stable 0.1.0 · [Repositório](https://github.com/Yuyaexe/Jefferson)

## Recursos

- **Mapa 3D** — cenário com Three.js / React Three Fiber
- **Ambiente FBX** — importe o mapa da mesa; props extras e portas no mesmo fluxo
- **Câmera em 1ª pessoa** — WASD + Espaço/Ctrl, Q/E para inclinar, R para zerar roll, scroll para velocidade
- **Modo editor (mestre)** — tecla `B`, gizmo de mover/escalar/rotar no mapa
- **Tokens** — sprites (inclui GIF animado), pastas/camadas, colocar e andar no mapa
- **Interações** — portas (abrir/arrastar) e documentos (papel voa até a câmera / overlay da ficha)
- **Locais (waypoints)** — salve pontos da câmera e volte a eles
- **Clima / atmosfera** — painel de céu, luz e clima da cena
- **Cenas** — salvar e carregar estados da mesa (mestre)
- **Convite** — código para outros jogadores entrarem
- **Multiplayer** — Socket.IO quando houver servidor; senão roda em modo local

## Começando

```bash
npm install
npm run dev
```

Abra o endereço que o Vite mostrar (em geral `http://localhost:5173`).

### Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run preview` | Preview do build |
| `npm run test` | Testes (Vitest) |
| `npm run lint` | ESLint em `src` |

### Multiplayer (opcional)

Por padrão o cliente tenta `http://localhost:4000`. Sem servidor, a partida segue **local**.

Variáveis opcionais (`.env`):

```env
VITE_SERVER_URL=http://localhost:4000
VITE_WS_URL=http://localhost:4000
```

## Como usar

1. Informe seu nome na tela inicial
2. **Nova partida** (mestre) ou **Entrar** com o código de convite
3. Importe o ambiente FBX em **Mapa**
4. Use **Tokens**, **Camadas**, **Locais**, **Clima** e **Cenas** na barra lateral
5. `B` ativa o editor com gizmo; fora do editor, `F` / clique interage com portas e papéis
6. Compartilhe o código de convite com os jogadores

## Estrutura

```
src/
├── App.jsx
├── entry-client.jsx
├── config/           # jogo e servidor
├── components/       # mapa 3D, UI, editor, interações
├── services/         # sala, assets, multiplayer, GIF, cenas
├── stores/           # Zustand (gameStore)
├── utils/
├── views/            # GameView
└── tests/
```

## Stack

- React 18 + Vite
- Three.js + React Three Fiber + Drei
- Zustand
- Socket.IO client
- Vitest

## Licença

ISC
