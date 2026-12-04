<div align="center">

# MARCYAN

### Além da última estrela

Um arcade espacial sobre enfrentar o desconhecido — e levar consigo quem importa.

**[Jogar agora](https://gustavocampelo.github.io/marcyan/)** · [Como executar](#executar-localmente)

</div>

---

## Sinopse

Quinze setores separam sua nave do coração de uma ameaça que tomou as rotas estelares. No rádio, o comandante **Ni-Pawdo** acompanha cada decolagem: uma voz amiga em meio ao fogo cruzado, lembrando que nenhum piloto precisa atravessar o desconhecido sozinho.

Comece a bordo da Aurora, conquiste novas naves e aprenda a encontrar uma saída entre formações inimigas, salvas de projéteis e chefes que mudam de estratégia. A cada vitória, o caminho se torna mais exigente. A missão é recuperar o céu, setor por setor, até a última estrela.

## Demonstração

<div align="center">
  <img src="docs/media/marcyan-gameplay.gif" alt="Gameplay de MARCYAN: a nave Rubra desvia de inimigos e dispara canhões, mísseis e laser em um campo vertical." width="360" />
  <p><sub>Captura do jogo em execução. O GIF não inclui áudio.</sub></p>
</div>

## A história por trás do jogo

Desenvolvi o **MARCYAN** como um projeto pessoal de aprendizado em desenvolvimento de jogos por meio da programação. Quis transformar estudos de lógica, interação e sistemas de combate em uma experiência que pudesse ser jogada, testada e compartilhada — com uma identidade que também contasse um pouco de mim.

O jogo é uma homenagem ao meu melhor amigo, **Nidalbo**, representado no universo do MARCYAN pelo comandante **Ni-Pawdo**. Sua presença acompanha o jogador ao longo da campanha, trazendo para essa aventura a ideia de amizade e companhia.

A inspiração para criar um jogo de nave veio da minha mãe, que sempre foi fã desse tipo de jogo. O próprio nome **MARCYAN** faz alusão ao nome dela. Assim, o projeto reúne duas coisas que têm muito valor para mim: a vontade de aprender e o carinho por pessoas que amo.

— **[Gustavo Campelo](https://github.com/gustavocampelo)**

## A experiência

- **15 missões com progressão:** formações, ritmos de combate, briefings e uma batalha de chefe ao final de cada setor.
- **Três naves e uma evolução final:** Aurora, Verdant e Rubra, com melhorias conquistadas pelas vitórias da campanha.
- **Combate arcade:** canhões, laser, mísseis teleguiados e um boost temporário disponível para todas as naves.
- **Pixel art e efeitos ASCII:** interface inspirada nos fliperamas, com rastros, impactos e partículas renderizados no Phaser.
- **Teclado e toque:** campo de batalha vertical em desktop, tablet e celular, com controles adaptados a cada entrada.
- **Progresso local e modo offline:** conquistas e preferências salvas no navegador, com instalação como PWA e cache após o primeiro carregamento completo.

### Progressão das naves

| Conquista          | Recurso liberado                                      |
| ------------------ | ----------------------------------------------------- |
| Início da campanha | **Aurora** — mobilidade e canhão simples              |
| Vitória na fase 5  | **Verdant** — canhões duplos e mísseis                |
| Vitória na fase 10 | **Rubra** — canhões triplos e laser                   |
| Vitória na fase 14 | **Rubra EX** — evolução da Rubra para o desafio final |

## Como jogar

O campo de batalha é vertical, enquanto a nave avança e dispara para a direita. Sua movimentação acontece para cima e para baixo.

| Teclado                | Ação                               |
| ---------------------- | ---------------------------------- |
| `W` / `↑` ou `A` / `←` | Subir                              |
| `S` / `↓` ou `D` / `→` | Descer                             |
| `Espaço` segurado      | Disparar                           |
| `Q`                    | Ativar mísseis, quando disponíveis |
| `E`                    | Ativar laser, quando disponível    |
| `Esc` ou `P`           | Pausar                             |

**No celular ou tablet:** arraste o dedo **para a esquerda para subir** e **para a direita para descer** na faixa inferior. O disparo principal é automático; as habilidades têm botões próprios. A sensibilidade pode ser ajustada nas configurações, e o primeiro uso apresenta um tutorial.

## Tecnologia e aprendizado

O projeto utiliza **TypeScript**, **Phaser 3** e **Vite**, com **Workbox** para os recursos de PWA. Não depende de backend ou de uma conta para jogar.

Durante o desenvolvimento, trabalhei com:

- Organização de cenas, entidades e estados de jogo.
- Movimento, colisões, dano e habilidades com recarga.
- Configuração de fases e balanceamento orientados a dados.
- Aquisição de alvos e curvas de mísseis teleguiados.
- Entrada por teclado, Pointer Events e multitouch.
- Reutilização de partículas, persistência versionada e atualização de cache.
- Testes de regras, jornadas de gameplay e publicação contínua no GitHub Pages.

## Executar localmente

**Requisitos:** Node.js 22.12 ou superior e npm.

```sh
git clone https://github.com/gustavocampelo/marcyan.git
cd marcyan
npm ci
npm run dev
```

Abra o endereço `localhost` informado pelo Vite. Para gerar e visualizar a versão de produção:

```sh
npm run build
npm run preview
```

### Verificações

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

Os testes de navegador exigem um build de produção prévio. O workflow de publicação executa as verificações antes do deploy.

> Os testes de toque foram realizados em Chromium com emulação. Desempenho, instalação e comportamento em aparelhos físicos ainda podem variar.

## Créditos

**Concepção e desenvolvimento:** Gustavo Campelo.

**Dedicado a Nidalbo e à minha mãe**, que deram a este projeto sua inspiração e seu significado pessoal.

Sprites, retratos, fontes e dependências mantêm os direitos de seus respectivos titulares. Consulte os [créditos e licenças](NOTICES.txt) para os detalhes disponíveis.
