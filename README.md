# RPG Maestro 3D

Aplicativo para mestres de RPG com **mapa 3D** em primeira pessoa, importação de cenários FBX, tokens, interações, ficha Ordem Paranormal e suporte a multiplayer.

**Versão:** 1.1.0 · Branch de desenvolvimento: `feature/visao-grande` · [Repositório](https://github.com/Yuyaexe/Jefferson)

## Recursos

- **Mapa 3D** — cenário com Three.js / React Three Fiber
- **Ambiente FBX/GLB** — importe o mapa da mesa; props extras e portas
- **Câmera em 1ª pessoa** — WASD + Espaço/Ctrl, Q/E para inclinar
- **Modo editor (mestre)** — tecla `B`, gizmo de mover/escalar/rotar
- **Tokens** — sprites (inclui GIF), pastas/camadas
- **Interações** — portas e documentos
- **Locais (waypoints)** — salve pontos da câmera
- **Clima / atmosfera** — céu, luz e clima da cena
- **Cenas** — salvar e carregar estados da mesa
- **Ficha Ordem Paranormal** — biblioteca multi-ficha + combate
- **Chat e rolagens** — `/roll` e mensagens na sala
- **Convite + multiplayer** — Socket.IO com salas no servidor
- **Campanhas** — persistência em `server-data/campaigns`

## Começando

```bash
npm install
npm run server   # terminal 1 — http://localhost:4000
npm run dev      # terminal 2 — http://localhost:3000
```

### Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Cliente Vite (porta **3000**) |
| `npm run server` | Backend Express + Socket.IO (porta **4000**) |
| `npm run build` | Build de produção |
| `npm run preview` | Preview do build |
| `npm run test` | Testes (Vitest) |
| `npm run lint` | ESLint em `src` |

### Variáveis (`.env`)

Copie `.env.example`:

```env
VITE_SERVER_URL=http://localhost:4000
VITE_WS_URL=http://localhost:4000
```

Sem servidor, a partida segue **local** (só neste navegador).

### Voltar ao Stable

As mudanças desta atualização ficam em `feature/visao-grande`. Para voltar:

```bash
git checkout master
```

## Como usar

1. Suba `npm run server` e `npm run dev`
2. Informe seu nome na tela inicial
3. **Nova partida** (mestre) ou **Entrar** com o código de convite
4. Importe o ambiente FBX em **Mapa**
5. Use **Tokens**, **Camadas**, **Locais**, **Clima**, **Cenas**, **Ficha** e **Combate**
6. `B` ativa o editor; `F` interage com portas e papéis
7. Compartilhe o código de convite (válido enquanto o servidor estiver rodando)

## Estrutura

```
src/
├── App.jsx
├── entry-client.jsx
├── config/           # jogo e servidor
├── components/       # mapa 3D, UI, editor, ficha, combate, chat
├── services/         # sala, assets, multiplayer, GIF, cenas
├── stores/           # Zustand (gameStore)
├── data/             # Ordem Paranormal (ficha, regras, combate)
├── utils/
├── views/            # GameView
└── tests/
server-data/          # assets e campanhas (gitignored)
```

## Stack

- React 18 + Vite
- Three.js + React Three Fiber + Drei
- Zustand
- Express + Socket.IO
- Vitest

## Licença

ISC
