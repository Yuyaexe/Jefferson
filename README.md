# RPG Maestro 3D 🎲

Aplicativo para mestres de RPG com **mapa 3D** e **multiplayer** em tempo real.

## ✨ Recursos Principais

- **Mapa 3D**: Visualize seu cenário usando Three.js
- **Multiplayer**: Jogue com outros jogadores em tempo real
- **Editor de Sala**: Crie e edite mapas com ferramentas intuitivas
- **Controle de Jogadores**: Movimente avatars, adicione obstáculos
- **Dados e Chat**: Role dados e converse com os jogadores
- **Folha de Personagem**: Gestão de HP, MP e atributos

## 🚀 Começando

### Instalação

```bash
npm install
```

### Desenvolvimento

```bash
npm run dev
```

### Build

```bash
npm run build
```

## 📁 Estrutura do Projeto

```
src/
├── App.jsx           # Componente principal
├── index.jsx         # Entry point
├── config/           # Configurações
├── components/       # Componentes React
│   ├── Map3D.jsx     # Renderizador 3D do mapa
│   ├── RoomEditor.jsx # Editor de sala
│   ├── PlayerList.jsx # Lista de jogadores
│   ├── Chat.jsx      # Chat em tempo real
│   ├── DiceRoller.jsx # Rolagem de dados
│   └── CharacterSheet.jsx # Folha de personagem
├── services/         # Serviços API
│   ├── multiplayerService.js
│   ├── roomService.js
│   └── chatService.js
├── stores/           # Zustand stores
│   └── gameStore.js
├── utils/            # Utilitários
│   ├── roomRenderer.js
│   └── diceUtils.js
└── views/            # Views
    └── GameView.jsx
```

## 🎮 Como Usar

1. Clique em "Novo Jogo" e dê um nome para o seu personagem
2. Como mestre, clique em "✏️ Editar Sala" para criar seu mapa
3. Use as ferramentas para adicionar paredes, portas, degraus e móveis
4. Compartilhe o código de convite com seus jogadores
5. Os jogadores entram usando o código e se conectam automaticamente

## 🛠️ Tecnologias

- **React 18** + Vite
- **Three.js** + React Three Fiber para renderização 3D
- **Zustand** para gerenciamento de estado
- **Socket.IO** para multiplayer
- **Vitest** para testes

## 📖 Comandos Úteis

- `npm run dev` - Inicia o servidor de desenvolvimento
- `npm run build` - Build para produção
- `npm run preview` - Visualiza o build
- `npm run test` - Executa os testes

## 🤝 Contribuindo

1. Fork o repositório
2. Crie uma branch para sua feature (`git checkout -b feature/nova-funcionalidade`)
3. Commits suem (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

## 📄 Licença

MIT