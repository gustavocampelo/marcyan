import type Phaser from 'phaser';
import {
  SHIPS,
  STAGES,
  STAGE_COUNT,
  equippedShip,
  DIFFICULTY,
  type ShipId,
  type StageId,
} from '../config/game';
import { runtime, persist } from '../systems/runtime';
import {
  unlockedShips,
  availableStages,
  completeStage,
  defaults,
  finalUnlocked,
} from '../systems/save';
const num = (n: number) => String(n).padStart(2, '0');
const icon = (name: string, alt = '') =>
  `<img class="pixel-icon" src="${import.meta.env.BASE_URL}ui/${name}.png" alt="${alt}">`;
export class AppUI {
  root = document.querySelector<HTMLElement>('#ui')!;
  page = 'menu';
  private briefingIndex = 0;
  private chooseMode: 'menu' | 'campaign' | 'next' = 'menu';
  private abort = new AbortController();
  private toastTimer = 0;
  constructor(private game: Phaser.Game) {
    this.game.scale.on('resize', () => requestAnimationFrame(() => this.layoutBattle()));
    runtime.onReady = () => this.menu();
    runtime.onResult = (won) => this.result(won);
    runtime.onPause = () => this.pause();
    runtime.onBoss = () => this.bossAlert();
    this.root.addEventListener(
      'click',
      (e) => {
        const button = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
        if (!button || button.hasAttribute('disabled')) return;
        void runtime.audio.unlock();
        runtime.audio.play('ui');
        this.action(button.dataset.action!, button.dataset.value);
      },
      { signal: this.abort.signal },
    );
    this.root.addEventListener(
      'input',
      (e) => {
        const input = e.target as HTMLInputElement,
          key = input.dataset.setting;
        if (key === 'master' || key === 'music' || key === 'effects' || key === 'sensitivity') {
          runtime.save.settings[key] = Number(input.value) / 100;
          const output = document.getElementById(`${key}-value`);
          if (output) output.textContent = `${input.value}%`;
          this.save();
        }
      },
      { signal: this.abort.signal },
    );
    window.addEventListener('blur', () => this.background(), { signal: this.abort.signal });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.background();
      },
      { signal: this.abort.signal },
    );
    window.addEventListener(
      'resize',
      () => {
        runtime.controls.clear();
        requestAnimationFrame(() => {
          this.game.scale.refresh();
          this.layoutBattle();
        });
      },
      { signal: this.abort.signal },
    );
  }
  private save() {
    if (!persist()) this.toast('O navegador não permitiu salvar. A sessão continua funcionando.');
  }
  private layoutBattle() {
    const box = document.querySelector('#game canvas')?.getBoundingClientRect();
    if (!box) return;
    const root = document.documentElement;
    root.style.setProperty('--field-left', `${box.left}px`);
    root.style.setProperty('--field-top', `${box.top}px`);
    root.style.setProperty('--field-width', `${box.width}px`);
    root.style.setProperty('--field-height', `${box.height}px`);
    root.style.setProperty('--field-scale', String(box.width / 480));
  }
  private shell(content: string, active = '') {
    document.body.classList.remove('in-battle');
    this.root.className = '';
    this.root.innerHTML = `<div class="shell"><header><button class="brand" data-action="menu" aria-label="MARCYAN, menu principal">${icon('badge')}<span>MARCYAN<small>COMANDO ESTELAR</small></span></button><nav aria-label="Navegação principal"><button class="${active === 'menu' ? 'active' : ''}" data-action="menu">CENTRAL</button><button class="${active === 'hangar' ? 'active' : ''}" data-action="hangar">HANGAR</button><button class="${active === 'progress' ? 'active' : ''}" data-action="progress">MISSÕES</button></nav><button class="icon-button" data-action="settings" aria-label="Configurações">${icon('settings')}</button></header>${content}<footer><span id="offline-label">${runtime.offline ? 'DISPONÍVEL OFFLINE' : 'PREPARANDO SISTEMAS'}</span><button data-action="install">INSTALAR JOGO</button>${runtime.updateAvailable ? '<button data-action="update">ATUALIZAR VERSÃO</button>' : ''}<span>FEITO PARA IR ALÉM.</span></footer></div>`;
  }
  menu() {
    this.stopBattle();
    this.page = 'menu';
    const ship = equippedShip(runtime.save.selected, runtime.save.finalEquipped);
    const next = STAGES[Math.min(runtime.save.completed.length + 1, 15) as StageId];
    this.shell(
      `<section class="home"><div class="hero-copy"><span class="eyebrow">EDIÇÃO ARCADE / 15 SETORES</span><h1>O CÉU NÃO<br>VAI SE SALVAR<br><em>SOZINHO.</em></h1><p class="lead">Aperte o cinto. Ligue os canhões.<br>Tem uma galáxia esperando por você.</p><div class="hero-actions"><button class="primary" data-action="new">INICIAR CAMPANHA</button><button class="secondary" data-action="progress">ESCOLHER MISSÃO</button></div><div class="hero-stats"><span><b>03</b> NAVES</span><span><b>15</b> CHEFES</span><span><b>EX</b> EVOLUÇÃO FINAL</span></div></div><div class="hero-art"><div class="art-top"><span>FROTA MARCYAN</span><span>PRONTA PARA DECOLAR</span></div><div class="hero-space"><div class="pixel-planet"></div><img src="${import.meta.env.BASE_URL}assets/nave-${ship.id}-hero.png" alt="Nave ${ship.name}" class="hero-ship"><span class="ascii-decor" aria-hidden="true">+ . : . +<br>. &nbsp; * &nbsp; .</span></div><div class="ship-caption"><div><span class="tiny">${ship.className}</span><h2>${ship.name}</h2></div>${icon('badge')}</div></div></section><section class="home-bottom"><article class="commander-card"><div class="portrait-mini"><img src="${import.meta.env.BASE_URL}assets/pose-1.png" alt="Comandante Ni-Pawdo"></div><div><span class="eyebrow">NI-PAWDO NA ESCUTA</span><p>“Quinze setores. Um céu inteiro.<br>Eu vou com você até o fim, piloto.”</p></div></article><button class="mission-card" data-action="progress">${icon('medal')}<div><span class="tiny">PRÓXIMO DESTINO · ${num(next.id)}/15</span><h3>${next.name}</h3><p>${runtime.save.completed.length} setores conquistados</p></div></button></section><section class="upgrade-road"><span>CONQUISTE SEU ARSENAL</span><span>${icon('missile')} FASE 05 · VERDANT</span><span>${icon('laser')} FASE 10 · RUBRA</span><span>${icon('badge')} FASE 14 · RUBRA EX</span></section>`,
      'menu',
    );
  }
  hangar(mode: 'menu' | 'campaign' | 'next' = 'menu') {
    this.page = 'hangar';
    this.chooseMode = mode;
    const unlocked = unlockedShips(runtime.save);
    this.shell(
      `<section class="page-title"><div><span class="eyebrow">HANGAR / FROTA MARCYAN</span><h1>ESCOLHA SUA <em>NAVE.</em></h1></div><p>${mode === 'next' ? `Missão ${num(runtime.campaign.stage)} · ${runtime.campaign.lives} vidas restantes` : 'Três cascos. Quatro níveis de poder.'}</p></section><section class="ship-grid">${Object.values(
        SHIPS,
      )
        .map((base) => {
          const s = equippedShip(base.id, runtime.save.finalEquipped),
            open = unlocked.includes(s.id),
            selected = runtime.save.selected === s.id;
          return `<article class="ship-card ${open ? '' : 'locked'} ${selected ? 'selected' : ''}" style="--ship-color:${s.color}"><div class="ship-top"><span>${s.className}</span>${icon(open ? 'badge' : 'lock')}<b>${open ? (selected ? 'EQUIPADA' : 'DISPONÍVEL') : 'BLOQUEADA'}</b></div><div class="rack"><img src="${import.meta.env.BASE_URL}assets/nave-${s.id}-hero.png" alt="${s.name}"></div><h2>${s.name}</h2><p>${s.description}</p><dl><div><dt>Poder de fogo</dt><dd class="power-blocks">${'▰'.repeat(s.power)}<span>${'▱'.repeat(5 - s.power)}</span></dd></div><div><dt>Velocidade</dt><dd>${s.speed}</dd></div><div><dt>Blindagem</dt><dd>${s.health} PV</dd></div></dl><div class="armaments">${icon('power')}${s.spread} ${s.spread === 1 ? 'canhão' : 'canhões'} ${s.missiles ? `${icon('missile')}${s.missiles} mísseis` : ''} ${s.laserDuration ? `${icon('laser')}Laser ${s.laserDuration}s` : ''}</div><button class="${selected ? 'primary' : 'secondary'}" data-action="select" data-value="${s.id}" ${open ? '' : 'disabled'}>${open ? (selected ? 'NAVE EQUIPADA' : 'EQUIPAR NAVE') : `VENÇA A FASE ${s.id === 2 ? '05' : '10'}`}</button></article>`;
        })
        .join(
          '',
        )}</section><section class="ex-module ${finalUnlocked(runtime.save) ? 'unlocked' : ''}">${icon(finalUnlocked(runtime.save) ? 'badge' : 'lock')}<div><h3>RUBRA EX / MÓDULO FINAL</h3><p>6 mísseis · recarga 3,5s · laser 3,2s e +31% de dano. Mesmo sprite, nova potência.</p></div><button class="secondary" data-action="evolve" ${finalUnlocked(runtime.save) ? '' : 'disabled'}>${finalUnlocked(runtime.save) ? (runtime.save.finalEquipped ? 'DESATIVAR EX' : 'EQUIPAR EVOLUÇÃO') : 'VENÇA A FASE 14'}</button></section><div class="page-actions"><button class="text-button" data-action="menu">VOLTAR À CENTRAL</button><button class="primary" data-action="${mode === 'menu' ? 'new' : 'briefing'}">${mode === 'menu' ? 'INICIAR CAMPANHA' : 'PREPARAR DECOLAGEM'}</button></div>`,
      'hangar',
    );
  }
  briefing(reset = true) {
    if (reset) this.briefingIndex = 0;
    this.page = 'briefing';
    const stage = STAGES[runtime.campaign.stage];
    this.shell(
      `<section class="dialog-layout"><div class="portrait-wrap"><div class="portrait-label">CANAL 01 / TRANSMISSÃO</div><img src="${import.meta.env.BASE_URL}assets/pose-1.png" alt="Ni-Pawdo apresenta a missão"><div class="portrait-name"><span>COMANDANTE</span><h2>NI-PAWDO</h2></div></div><div class="dialog-content"><span class="eyebrow">BRIEFING / MISSÃO ${num(stage.id)}</span><h1>${stage.name.toUpperCase()}</h1><p class="sector">${stage.location} · ${stage.subtitle}</p><blockquote>${stage.briefing[this.briefingIndex]}</blockquote><div class="briefing-dots">${stage.briefing.map((_, i) => `<i class="${i === this.briefingIndex ? 'active' : ''}"></i>`).join('')}</div><p class="quiet">${runtime.campaign.lives} vidas · ${equippedShip(runtime.save.selected, runtime.save.finalEquipped).name} · ${runtime.campaign.score.toLocaleString('pt-BR')} pontos<br>Blindagem restaurada entre missões; vidas mantidas.</p><div class="hero-actions"><button class="primary" data-action="dialog-next">${this.briefingIndex === stage.briefing.length - 1 ? 'DECOLAR' : 'CONTINUAR'}</button><button class="text-button" data-action="launch">PULAR BRIEFING</button></div></div></section>`,
    );
  }
  private launch() {
    runtime.campaign.ship = unlockedShips(runtime.save).includes(runtime.save.selected)
      ? runtime.save.selected
      : 1;
    runtime.campaign.finalEquipped =
      runtime.campaign.ship === 3 && finalUnlocked(runtime.save) && runtime.save.finalEquipped;
    runtime.campaign.mode = runtime.controls.chooseMode(runtime.save.settings);
    if (runtime.campaign.mode === 'touch' && !runtime.save.tutorialSeen) {
      this.root.insertAdjacentHTML(
        'beforeend',
        `<div class="modal-backdrop" id="touch-tutorial"><section class="pause-panel"><span class="eyebrow">PRIMEIRO VOO / CONTROLE POR DEDO</span><h2>ARRASTE DE LADO.<br>VOE PARA CIMA E PARA BAIXO.</h2><div class="gesture-demo"><span>ESQUERDA<br><b>SOBE</b></span><i></i><span>DIREITA<br><b>DESCE</b></span></div><p>Arraste na faixa inferior. A nave acompanha a distância horizontal do dedo, sem saltar até o toque.</p><p>O disparo é automático. Mísseis e laser têm botões próprios. Perfil <b>Arcade +</b>: ataques 14% mais frequentes e uma escolta extra em hordas alternadas.</p><button class="primary" data-action="touch-ready">ENTENDI. VAMOS VOAR!</button></section></div>`,
      );
      return;
    }
    runtime.controls.beginMission(runtime.campaign.mode, runtime.save.settings.sensitivity);
    this.page = 'game';
    this.root.className = 'playing';
    document.body.classList.add('in-battle');
    const stage = STAGES[runtime.campaign.stage],
      ship = equippedShip(runtime.campaign.ship, runtime.campaign.finalEquipped);
    this.root.innerHTML = `<div class="game-ui"><div class="hud"><div class="hud-heading"><span>MISSÃO ${num(stage.id)} / 15</span><span id="hud-profile">${DIFFICULTY[runtime.campaign.mode].name}</span><button class="pause-button" data-action="pause" aria-label="Pausar">${icon('pause')}</button></div><div class="hud-title"><strong>${stage.name}</strong><span id="hud-score">${String(runtime.campaign.score).padStart(6, '0')}</span></div><div class="health"><span>BLINDAGEM</span><div class="meter"><i id="health-fill"></i></div><b id="hud-health">${ship.health}</b><span id="hud-lives">◆ ◆ ◆</span></div><div class="hud-status"><span id="hud-wave">HORDA 1</span><span id="hud-power"></span><span id="hud-boost"></span></div></div><div id="boss-hud" hidden><span id="boss-name"></span><div class="meter"><i id="boss-fill"></i></div></div><div class="bottom-hud"><div><b>${ship.name}</b><span id="hud-missile">${ship.missiles ? 'Q: MÍSSEIS' : 'CANHÃO DE PULSO'}</span><span id="hud-laser">${ship.laserDuration ? 'E: LASER' : ''}</span></div><p>${runtime.campaign.mode === 'touch' ? 'ARRASTE NA FAIXA ABAIXO' : 'W / ↑ SOBE · S / ↓ DESCE<br>ESPAÇO ATIRA · Q MÍSSEIS · E LASER · P PAUSA'}</p></div><div id="boss-message"></div></div><aside class="side-info left-info"><div class="side-brand">MARCYAN</div>${icon('badge')}<h2>QUINZE SETORES.<br>UMA MISSÃO.</h2><p>Subir · W / ↑<br>Descer · S / ↓<br>Disparar · Espaço<br>Mísseis · Q<br>Laser · E</p></aside><aside class="side-info right-info"><img src="${import.meta.env.BASE_URL}assets/pose-1.png" alt="Ni-Pawdo"><span>NI-PAWDO NA ESCUTA</span><p>“Leia o aviso.<br>Encontre a abertura.<br>Volte pra casa.”</p></aside><div id="overlay"></div>`;
    this.game.scene.start('battle');
    requestAnimationFrame(() => this.layoutBattle());
  }
  pause() {
    if (!runtime.battleActive || runtime.paused || runtime.battle?.ended) return;
    runtime.paused = true;
    runtime.controls.show(false, runtime.campaign.ship);
    this.game.scene.pause('battle');
    runtime.audio.suspend();
    this.root.querySelector('#overlay')!.innerHTML =
      `<div class="modal-backdrop"><section class="pause-panel"><span class="eyebrow">PAUSA / SISTEMAS EM ESPERA</span><h1>RESPIRE,<br><em>PILOTO.</em></h1><p>Seu próximo movimento pode esperar.</p><button class="primary" data-action="resume">RETOMAR VOO</button><button class="secondary" data-action="restart">REINICIAR CAMPANHA</button><button class="text-button" data-action="quit">VOLTAR À CENTRAL</button><p class="quiet">Sair encerra a campanha atual. Conquistas e recordes permanecem.</p></section></div>`;
  }
  private resume() {
    runtime.controls.clear();
    runtime.paused = false;
    this.root.querySelector('#overlay')!.innerHTML = '';
    this.game.scene.resume('battle');
    runtime.controls.show(true, runtime.campaign.ship);
    void runtime.audio.unlock();
  }
  private background() {
    if (runtime.battleActive) this.pause();
    runtime.controls.clear();
    runtime.audio.suspend();
  }
  private stopBattle() {
    if (runtime.battleActive) {
      this.game.scene.stop('battle');
      runtime.battleActive = false;
      runtime.paused = false;
    }
    runtime.controls.show(false, 1);
    document.body.classList.remove('in-battle');
  }
  result(won: boolean) {
    this.stopBattle();
    const stage = runtime.campaign.stage,
      firstWin = !runtime.save.completed.includes(stage);
    this.page = won ? 'result' : 'gameover';
    if (won) runtime.save = completeStage(runtime.save, stage, runtime.campaign.score);
    else runtime.save.best = Math.max(runtime.save.best, runtime.campaign.score);
    this.save();
    const final = won && stage === STAGE_COUNT,
      upgrade = won && firstWin && [5, 10, 14].includes(stage);
    const upgradeShip = stage === 5 ? 2 : 3;
    const reward = stage === 5 ? 'VERDANT' : stage === 10 ? 'RUBRA' : 'RUBRA EX';
    const description =
      stage === 5
        ? 'Canhões duplos, dois mísseis e blindagem reforçada.'
        : stage === 10
          ? 'Canhões triplos, quatro mísseis e laser exclusivo.'
          : 'Seis mísseis, laser de 3,2s, +31% de dano no feixe e recargas menores.';
    if (upgrade) runtime.audio.play('power');
    this.shell(
      `<section class="dialog-layout result"><div class="portrait-wrap"><div class="portrait-label">${won ? 'TRANSMISSÃO / MISSÃO CUMPRIDA' : 'TRANSMISSÃO / REAGRUPAR'}</div><img src="${import.meta.env.BASE_URL}assets/pose-${won ? 2 : 1}.png" alt="Comandante Ni-Pawdo"><div class="portrait-name"><span>COMANDANTE</span><h2>NI-PAWDO</h2></div></div><div class="dialog-content"><span class="eyebrow">${final ? '15 / 15 · CAMPANHA CONCLUÍDA' : won ? `MISSÃO ${num(stage)} CONCLUÍDA` : 'FIM DE CAMPANHA'}</span><h1>${final ? 'O CÉU É' : won ? 'ÓRBITA' : 'AINDA HÁ'}<br><em>${final ? 'NOSSO.' : won ? 'LIVRE.' : 'ESTRELAS.'}</em></h1><blockquote>${final ? 'Quinze setores livres. O Arconte caiu. Você trouxe o céu de volta, piloto. Agora, cada estrela conta essa história.' : upgrade ? `Você conquistou a ${reward}! ${description} Passe no hangar para equipar antes da próxima missão.` : won ? `Mais um setor livre. Próxima parada: ${STAGES[(stage + 1) as StageId].name}. Ótimo voo, piloto. Vamos continuar.` : 'Perdemos o sinal, mas não a coragem. Ajuste a rota e tente de novo. Eu estarei no rádio.'}</blockquote><div class="result-stats"><div><strong>${runtime.campaign.score.toLocaleString('pt-BR')}</strong><span>PONTUAÇÃO</span></div><div><strong>${runtime.campaign.lives}</strong><span>VIDAS</span></div></div>${upgrade ? `<div class="unlock"><span class="unlock-ascii" aria-hidden="true">+ * + = + * +</span>${icon('medal')}<img src="${import.meta.env.BASE_URL}assets/nave-${upgradeShip}-hero.png" alt="${reward}"><div><span>UPGRADE CONQUISTADO</span><h3>${reward}</h3><p>${description}</p></div></div><button class="primary equip-reward" data-action="equip-reward" data-value="${stage}">EQUIPAR ${reward} E CONTINUAR</button>` : ''}<div class="hero-actions"><button class="${upgrade ? 'secondary' : 'primary'}" data-action="${won && !final ? 'next' : 'new'}">${won && !final ? 'IR AO HANGAR' : 'NOVA CAMPANHA'}</button><button class="text-button" data-action="menu">VOLTAR À CENTRAL</button></div></div></section>`,
    );
  }
  progress() {
    this.page = 'progress';
    const available = availableStages(runtime.save);
    this.shell(
      `<section class="page-title"><div><span class="eyebrow">MAPA DA CAMPANHA</span><h1>QUINZE MOTIVOS<br>PARA <em>CONTINUAR.</em></h1></div><div class="progress-count"><b>${num(runtime.save.completed.length)} / 15</b><span>SETORES CONQUISTADOS</span></div></section><div class="progress-summary"><span>RECORDE <b>${runtime.save.best.toLocaleString('pt-BR')}</b></span><span>${unlockedShips(runtime.save).length}/3 NAVES</span><span>EVOLUÇÃO EX: ${finalUnlocked(runtime.save) ? 'LIBERADA' : 'VENÇA A FASE 14'}</span></div>${[
        0, 1, 2,
      ]
        .map(
          (block) =>
            `<section class="chapter"><h2>${['I / PRIMEIRO CONTATO', 'II / ALÉM DA NEBULOSA', 'III / O ÚLTIMO HORIZONTE'][block]}</h2><div class="mission-grid">${Object.values(
              STAGES,
            )
              .filter((s) => Math.floor((s.id - 1) / 5) === block)
              .map(
                (s) =>
                  `<article class="${runtime.save.completed.includes(s.id) ? 'completed' : available.includes(s.id) ? 'available' : 'locked'}"><div class="mission-top"><span class="mission-number">${num(s.id)}</span>${icon(runtime.save.completed.includes(s.id) ? 'medal' : available.includes(s.id) ? 'badge' : 'lock')}</div><span class="tiny">${s.location}</span><h3>${s.name}</h3><p>${s.subtitle}</p><span class="mission-state">${runtime.save.completed.includes(s.id) ? 'SETOR CONQUISTADO' : available.includes(s.id) ? 'PRONTO PARA VOAR' : `VENÇA A FASE ${num(s.id - 1)}`}</span>${[5, 10, 14].includes(s.id) ? `<span class="milestone">UPGRADE: ${s.id === 5 ? 'VERDANT' : s.id === 10 ? 'RUBRA' : 'RUBRA EX'}</span>` : ''}<button class="secondary" data-action="replay" data-value="${s.id}" ${available.includes(s.id) ? '' : 'disabled'}>${runtime.save.completed.includes(s.id) ? 'REPETIR MISSÃO' : 'JOGAR MISSÃO'}</button></article>`,
              )
              .join('')}</div></section>`,
        )
        .join(
          '',
        )}<p class="quiet">Repetir uma missão inicia uma campanha a partir dela com 3 vidas e zero pontos. O progresso é permanente; batalhas em andamento não são salvas.</p><div class="page-actions"><button class="text-button" data-action="menu">VOLTAR À CENTRAL</button><button class="danger-link" data-action="reset-confirm">APAGAR PROGRESSO</button></div>`,
      'progress',
    );
  }
  settings() {
    this.page = 'settings';
    const settings = runtime.save.settings;
    this.shell(
      `<section class="page-title"><div><span class="eyebrow">PAINEL DE SISTEMAS</span><h1>DO SEU <em>JEITO.</em></h1></div></section><section class="settings-grid"><article><h2>Áudio</h2><p>Trilha e efeitos originais de bordo.</p>${(['master', 'music', 'effects'] as const).map((key, i) => this.slider(key, ['Volume geral', 'Música', 'Efeitos'][i], settings[key], 0, 100)).join('')}<button class="secondary" data-action="mute">${settings.muted ? 'ATIVAR ÁUDIO' : 'SILENCIAR ÁUDIO'}</button></article><article><h2>Controles</h2><div class="key-row"><span><kbd>W</kbd> / <kbd>↑</kbd> / <kbd>A</kbd></span><span>Subir</span></div><div class="key-row"><span><kbd>S</kbd> / <kbd>↓</kbd> / <kbd>D</kbd></span><span>Descer</span></div><div class="key-row"><kbd>ESPAÇO</kbd><span>Disparo contínuo</span></div><div class="key-row"><kbd>Q / E</kbd><span>Mísseis / laser</span></div><div class="key-row"><kbd>ESC / P</kbd><span>Pausa</span></div><button class="secondary" data-action="touch">ENTRADA: ${settings.inputMode === 'auto' ? 'AUTOMÁTICA' : settings.inputMode === 'touch' ? 'TOUCH' : 'TECLADO'}</button>${this.slider('sensitivity', 'Sensibilidade do arraste', settings.sensitivity, 50, 200)}<p>No touch, arraste para a <b>esquerda para subir</b> e para a <b>direita para descer</b>. Tiro automático. Habilidades manuais.</p><p class="quiet">Touch usa Arcade +: intervalo de ataque 14% menor e +1 inimigo em hordas alternadas. O perfil fica fixo até o fim da missão, mesmo ao redimensionar.</p></article></section><div class="page-actions"><button class="text-button" data-action="menu">VOLTAR À CENTRAL</button><span class="quiet">Configurações salvas automaticamente.</span></div>`,
    );
  }
  private slider(key: string, label: string, value: number, min: number, max: number) {
    return `<label class="volume"><span>${label}<b id="${key}-value">${Math.round(value * 100)}%</b></span><input type="range" min="${min}" max="${max}" value="${Math.round(value * 100)}" data-setting="${key}" aria-label="${label}"></label>`;
  }
  private bossAlert() {
    const el = this.root.querySelector<HTMLElement>('#boss-message');
    if (!el) return;
    el.innerHTML = `<img src="${import.meta.env.BASE_URL}assets/pose-1.png" alt="Ni-Pawdo"><div><span>NI-PAWDO / ${STAGES[runtime.campaign.stage].bossName}</span><p>Leia o aviso. Encontre a abertura.</p></div><button data-action="dismiss-boss" aria-label="Fechar transmissão">×</button>`;
    el.className = 'boss-message';
  }
  toast(message: string) {
    const el = document.querySelector<HTMLElement>('#toast')!;
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => el.classList.remove('visible'), 4500);
  }
  private action(action: string, value?: string) {
    switch (action) {
      case 'menu':
        this.menu();
        break;
      case 'hangar':
        this.hangar();
        break;
      case 'new':
        this.stopBattle();
        runtime.campaign.start(1, runtime.save.selected);
        this.hangar('campaign');
        break;
      case 'select': {
        const id = Number(value) as ShipId;
        if (unlockedShips(runtime.save).includes(id)) {
          runtime.save.selected = id;
          runtime.campaign.ship = id;
          this.save();
          this.hangar(this.chooseMode);
        }
        break;
      }
      case 'evolve':
        if (finalUnlocked(runtime.save)) {
          runtime.save.finalEquipped = !runtime.save.finalEquipped;
          if (runtime.save.finalEquipped) runtime.save.selected = 3;
          this.save();
          this.hangar(this.chooseMode);
        }
        break;
      case 'equip-reward': {
        const stage = Number(value);
        if (stage === 5 && runtime.save.completed.includes(5)) runtime.save.selected = 2;
        else if (stage === 10 && runtime.save.completed.includes(10)) runtime.save.selected = 3;
        else if (stage === 14 && finalUnlocked(runtime.save)) {
          runtime.save.selected = 3;
          runtime.save.finalEquipped = true;
        }
        this.save();
        runtime.campaign.next();
        this.hangar('next');
        break;
      }
      case 'briefing':
        this.briefing();
        break;
      case 'dialog-next':
        if (this.briefingIndex < STAGES[runtime.campaign.stage].briefing.length - 1) {
          this.briefingIndex++;
          this.briefing(false);
        } else this.launch();
        break;
      case 'launch':
        this.launch();
        break;
      case 'touch-ready':
        runtime.save.tutorialSeen = true;
        this.save();
        this.launch();
        break;
      case 'pause':
        this.pause();
        break;
      case 'resume':
        this.resume();
        break;
      case 'restart':
        this.stopBattle();
        runtime.campaign.start(1, runtime.save.selected);
        this.briefing();
        break;
      case 'quit':
        this.menu();
        break;
      case 'next':
        runtime.campaign.next();
        this.hangar('next');
        break;
      case 'progress':
        this.progress();
        break;
      case 'settings':
        this.settings();
        break;
      case 'replay': {
        const id = Number(value) as StageId;
        if (availableStages(runtime.save).includes(id)) {
          runtime.campaign.start(id, runtime.save.selected);
          this.hangar('campaign');
        }
        break;
      }
      case 'mute':
        runtime.save.settings.muted = !runtime.save.settings.muted;
        this.save();
        this.settings();
        break;
      case 'touch': {
        const modes = ['auto', 'touch', 'keyboard'] as const;
        runtime.save.settings.inputMode =
          modes[(modes.indexOf(runtime.save.settings.inputMode) + 1) % 3];
        runtime.save.settings.touch = false;
        this.save();
        this.settings();
        break;
      }
      case 'reset-confirm':
        this.root.insertAdjacentHTML(
          'beforeend',
          '<div class="modal-backdrop" id="reset-dialog"><section class="pause-panel"><h2>Apagar o registro de voo?</h2><p>Isso apaga as 15 missões, naves, evolução EX, recorde e configurações neste navegador.</p><button class="primary" data-action="cancel-reset">MANTER PROGRESSO</button><button class="danger-link" data-action="reset">SIM, APAGAR TUDO</button></section></div>',
        );
        break;
      case 'cancel-reset':
        document.querySelector('#reset-dialog')?.remove();
        break;
      case 'reset':
        runtime.save = defaults();
        this.save();
        this.progress();
        break;
      case 'install':
        window.dispatchEvent(new Event('marcyan-install'));
        break;
      case 'update':
        window.dispatchEvent(new Event('marcyan-update'));
        break;
      case 'dismiss-boss': {
        const el = this.root.querySelector('#boss-message');
        if (el) {
          el.innerHTML = '';
          el.className = '';
        }
        break;
      }
    }
  }
}
