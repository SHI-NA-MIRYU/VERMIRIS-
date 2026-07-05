const introScreen = document.getElementById('intro-screen');
const bootScreen = document.getElementById('boot-screen');
const terminalScreen = document.getElementById('terminal-screen');
const startButton = document.getElementById('start-button');
const bootLines = document.getElementById('boot-lines');
const progressBar = document.getElementById('progress-bar');
const terminalOutput = document.getElementById('terminal-output');
const terminalForm = document.getElementById('terminal-form');
const terminalInput = document.getElementById('terminal-input');
const terminalPanel = document.getElementById('terminal-panel');

const bootMessages = [
  'VERMIRIS SYSTEM v1.0',
  'Inicializando núcleo de acesso...',
  'Restaurando arquivos apagados...',
  'Conectando ao servidor espelho...',
  'Descriptografando banco de dados...',
  'Protocolo OPHAKEL localizado.',
  'Autorização necessária.'
];

const state = {
  level: localStorage.getItem('vermiris_level') || '0',
  title: localStorage.getItem('vermiris_title') || 'DESCONHECIDO',
  lastName: localStorage.getItem('vermiris_last_name') || 'NENHUM',
  unlocked: JSON.parse(localStorage.getItem('vermiris_unlocked') || '["001"]'),
  attempts: Number(localStorage.getItem('vermiris_attempts') || '0')
};

const archives = {
  '001': {
    title: 'FUNDAÇÃO',
    level: '0',
    content: [
      'ARQUIVO 001 — FUNDAÇÃO',
      'Classificação: VERMELHA',
      '',
      'A primeira referência ao nome VERMIRIS não aparece em livros de história.',
      'Ela aparece em margens, em notas riscadas, em símbolos repetidos antes de grandes conflitos.',
      '',
      'Dois nomes sobrevivem aos apagamentos: Shinami e Ryu.',
      'Um via. O outro copiava.',
      '',
      'Dica registrada: quando o olho vê demais, ele deixa de ser humano.'
    ]
  },
  '002': {
    title: 'SHINAMI',
    level: '1',
    content: [
      'ARQUIVO 002 — SHINAMI',
      'Classificação: OBSERVADOR',
      '',
      'Título atribuído: O OLHO QUE TUDO VÊ.',
      'Último registro: removido do arquivo central.',
      '',
      'Shinami não comandava exércitos. Ele apenas colocava a pessoa certa diante da decisão errada.',
      '',
      'Senha interna encontrada: RYU.'
    ]
  },
  '003': {
    title: 'RYU',
    level: '1',
    content: [
      'ARQUIVO 003 — RYU',
      'Classificação: ESPELHO',
      '',
      'Título atribuído: O OLHO QUE TUDO COPIA.',
      'Ryu não criava métodos. Ele observava, reproduzia e aperfeiçoava.',
      '',
      'O sistema detectou duplicações impossíveis em registros separados por séculos.',
      '',
      'Pista: PATO sabe inverter a ordem.'
    ]
  },
  '004': {
    title: 'OPHAKEL',
    level: '2',
    content: [
      'ARQUIVO 004 — OPHAKEL',
      'Classificação: PROIBIDA',
      '',
      'O nome não deve ser pronunciado dentro do sistema.',
      'A entidade não era adorada. Era obedecida.',
      '',
      'O ritual final falhou antes da última abertura.',
      'Os dois olhos morreram olhando para algo que não deixou registro.'
    ]
  },
  '005': {
    title: 'RITUAL FINAL',
    level: '3',
    content: [
      'ARQUIVO 005 — RITUAL FINAL',
      'Classificação: RAIZ',
      '',
      'O ritual exigia três coisas: um nome, um espelho e uma ausência.',
      'A ausência nunca foi encontrada.',
      '',
      'RENATO foi marcado como ameaça à continuidade do protocolo.'
    ]
  }
};

const levelRank = {
  '0': 0,
  '1': 1,
  '2': 2,
  '3': 3,
  'Ω': 4
};

let audioContext;
let masterGain;
let inputHistory = [];
let historyIndex = -1;
let randomGlitchTimer;

function saveState() {
  localStorage.setItem('vermiris_level', state.level);
  localStorage.setItem('vermiris_title', state.title);
  localStorage.setItem('vermiris_last_name', state.lastName);
  localStorage.setItem('vermiris_unlocked', JSON.stringify(state.unlocked));
  localStorage.setItem('vermiris_attempts', String(state.attempts));
}

function ensureAudio() {
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioCtx();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.035;
    masterGain.connect(audioContext.destination);
  }

  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
}

function playTone(frequency, duration, type = 'sine', volume = 0.03, delay = 0) {
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime + delay);
  gain.gain.setValueAtTime(0.0001, audioContext.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(volume, audioContext.currentTime + delay + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + delay + duration);
  oscillator.connect(gain);
  gain.connect(masterGain);
  oscillator.start(audioContext.currentTime + delay);
  oscillator.stop(audioContext.currentTime + delay + duration + 0.02);
}

function playBootAudio() {
  playTone(220, 0.12, 'sawtooth', 0.03, 0);
  playTone(330, 0.12, 'square', 0.021, 0.08);
  playTone(440, 0.16, 'triangle', 0.025, 0.16);
}

function playKeystroke() {
  playTone(680 + Math.random() * 140, 0.035, 'square', 0.009, 0);
}

function playDeniedAudio() {
  playTone(160, 0.12, 'sawtooth', 0.03, 0);
  playTone(120, 0.18, 'triangle', 0.025, 0.12);
}

function playAccessAudio() {
  playTone(260, 0.12, 'triangle', 0.024, 0);
  playTone(390, 0.15, 'sine', 0.022, 0.12);
  playTone(520, 0.2, 'sine', 0.018, 0.27);
}

function setProgress(value) {
  progressBar.style.width = `${value}%`;
}

function typeInto(element, text, speed = 24, onComplete) {
  element.textContent = '';
  let index = 0;

  const tick = () => {
    element.textContent = text.slice(0, index);
    index += 1;

    if (index <= text.length) {
      window.setTimeout(tick, speed);
    } else if (onComplete) {
      onComplete();
    }
  };

  tick();
}

function writeBootLine(text, onComplete) {
  const line = document.createElement('div');
  line.className = 'boot-line';
  bootLines.appendChild(line);
  typeInto(line, text, 28, onComplete);
}

function appendTerminalLine(text = '', type = '') {
  const line = document.createElement('div');
  line.className = `line${type ? ` ${type}` : ''}`;
  line.textContent = text;
  terminalOutput.appendChild(line);
  terminalOutput.scrollTop = terminalOutput.scrollHeight;
  return line;
}

function appendBlock(lines, type = '') {
  lines.forEach((line) => appendTerminalLine(line, type));
}

function resetToIntro() {
  introScreen.classList.remove('hidden');
  introScreen.classList.add('active');
  bootScreen.classList.remove('active');
  bootScreen.classList.add('hidden');
  terminalScreen.classList.remove('active');
  terminalScreen.classList.add('hidden');
  terminalPanel.classList.remove('shake', 'authenticating', 'glitch', 'flash', 'redout');
  bootLines.innerHTML = '';
  terminalOutput.innerHTML = '';
  terminalInput.value = '';
  terminalInput.disabled = false;
  setProgress(0);
  startButton.disabled = false;
  stopRandomGlitches();
}

function showInitialTerminal() {
  terminalOutput.innerHTML = '';
  appendBlock([
    'VERMIRIS DATABASE',
    'Sistema Online.',
    '',
    'Digite sua identificação ou use um comando.',
    'Comando inicial sugerido: help',
    ''
  ]);
  terminalInput.value = '';
  terminalInput.disabled = false;
  terminalInput.focus();
  startRandomGlitches();
}

function beginBootSequence() {
  introScreen.classList.remove('active');
  introScreen.classList.add('hidden');
  bootScreen.classList.remove('hidden');
  bootScreen.classList.add('active');
  startButton.disabled = true;

  let progress = 0;
  const progressLoop = () => {
    progress = Math.min(progress + Math.random() * 11 + 8, 100);
    setProgress(progress);

    if (progress < 100) {
      window.setTimeout(progressLoop, 120);
    }
  };
  progressLoop();

  playBootAudio();

  const runNextLine = (index = 0) => {
    if (index >= bootMessages.length) {
      window.setTimeout(() => {
        bootScreen.classList.remove('active');
        bootScreen.classList.add('hidden');
        terminalScreen.classList.remove('hidden');
        terminalScreen.classList.add('active');
        showInitialTerminal();
      }, 700);
      return;
    }

    writeBootLine(bootMessages[index], () => {
      window.setTimeout(() => runNextLine(index + 1), 220);
    });
  };

  runNextLine();
}

function typeSequence(lines, onComplete) {
  let index = 0;

  const renderNext = () => {
    if (index >= lines.length) {
      onComplete?.();
      return;
    }

    const line = appendTerminalLine('');
    typeInto(line, lines[index], 24, () => {
      playKeystroke();
      window.setTimeout(() => {
        index += 1;
        renderNext();
      }, 180);
    });
  };

  renderNext();
}

function unlockArchive(id) {
  if (!state.unlocked.includes(id)) {
    state.unlocked.push(id);
    saveState();
  }
}

function grantAccess(level, title, lastName) {
  if (levelRank[level] > levelRank[state.level]) {
    state.level = level;
  }

  state.title = title;
  state.lastName = lastName;
  saveState();
}

function beginAuthentication() {
  terminalPanel.classList.add('authenticating', 'glitch');
  terminalInput.disabled = true;
  playAccessAudio();

  const ghostLine = Math.random() < 0.08
    ? appendTerminalLine('"...você voltou..."', 'glitch')
    : null;

  if (ghostLine) {
    window.setTimeout(() => ghostLine.remove(), 700);
  }

  window.setTimeout(() => {
    const sequence = [
      'IDENTIFICAÇÃO LOCALIZADA...',
      'Recuperando registros...',
      'Cargo:',
      'O OLHO QUE TUDO VÊ',
      'Nível de acesso: Ω',
      'Autorização concedida.'
    ];

    typeSequence(sequence, () => {
      grantAccess('Ω', 'OBSERVADOR ABSOLUTO', 'SHINAMI');
      unlockArchive('002');
      unlockArchive('003');
      unlockArchive('004');
      appendTerminalLine('[████████████████████] 100%');
      appendTerminalLine('Redirecionando para o Arquivo 01...');
      window.setTimeout(() => {
        window.location.href = 'archive1.html';
      }, 1200);
    });
  }, ghostLine ? 900 : 200);
}

function handleSpecialName(normalized) {
  if (normalized === 'SHINAMI') {
    beginAuthentication();
    return true;
  }

  if (normalized === 'RYU') {
    grantAccess('1', 'ESPELHO PARCIAL', 'RYU');
    unlockArchive('003');
    appendBlock([
      'IDENTIFICAÇÃO RECONHECIDA.',
      'NOME: RYU',
      'TÍTULO: O OLHO QUE TUDO COPIA',
      'Acesso parcial liberado.',
      'Arquivo 003 desbloqueado.'
    ]);
    if (Math.random() < 0.45) {
      appendTerminalLine('Alguém está copiando seus movimentos...', 'error');
    }
    return true;
  }

  if (normalized === 'KYATSU') {
    grantAccess('1', 'PESQUISADOR REGISTRADO', 'KYATSU');
    unlockArchive('002');
    appendBlock([
      'IDENTIFICAÇÃO ENCONTRADA.',
      'NOME: KYATSU',
      'STATUS: PESQUISADOR REGISTRADO',
      'O pesquisador desapareceu após localizar o padrão vermelho.',
      'Arquivo 002 desbloqueado.',
      'Continue a investigação.'
    ]);
    return true;
  }

  if (normalized === 'PATO') {
    grantAccess('1', 'PESQUISADOR INSTÁVEL', 'PATO');
    appendBlock([
      'IDENTIFICAÇÃO ENCONTRADA.',
      'NOME: PATO',
      'STATUS: ARQUIVOS INCOMPLETOS',
      'Você está mais próximo do que imagina.',
      'DICA: o enigma se abre quando a ordem é invertida.',
      'Tente: files'
    ]);
    return true;
  }

  if (normalized === 'OPHAKEL') {
    terminalPanel.classList.add('flash', 'glitch');
    playDeniedAudio();
    appendBlock([
      'ALERTA DE PROTOCOLO.',
      'NOME PROIBIDO DETECTADO.',
      'Não pronuncie esse nome dentro do sistema.',
      'Conexão interrompida.'
    ], 'error');
    terminalInput.disabled = true;
    window.setTimeout(() => {
      terminalPanel.classList.remove('flash', 'glitch');
      resetToIntro();
    }, 3200);
    return true;
  }

  if (normalized === 'RENATO') {
    terminalPanel.classList.add('redout');
    playDeniedAudio();
    appendTerminalLine('RENATO', 'error');
    appendTerminalLine('O MAL QUE DEVE SER CORTADO PELA RAIZ.', 'error');
    terminalInput.disabled = true;
    window.setTimeout(() => {
      resetToIntro();
    }, 3200);
    return true;
  }

  return false;
}

function printHelp() {
  appendBlock([
    'COMANDOS CONHECIDOS',
    '',
    'help        mostra comandos básicos',
    'status      mostra seu nível de acesso',
    'files       lista arquivos do banco de dados',
    'open 001    abre um arquivo pelo número',
    'whoami      mostra sua identificação atual',
    'clear       limpa o terminal',
    'reset       apaga seu progresso local',
    '',
    'O sistema também reconhece nomes.'
  ]);
}

function printStatus() {
  appendBlock([
    'STATUS DO SISTEMA',
    '',
    `Conexão ............. ONLINE`,
    `Usuário ............. ${state.lastName}`,
    `Título .............. ${state.title}`,
    `Nível de acesso ..... ${state.level}`,
    `Arquivos liberados .. ${state.unlocked.length}/${Object.keys(archives).length}`,
    `Tentativas .......... ${state.attempts}`
  ]);
}

function printFiles() {
  appendTerminalLine('ARQUIVOS DO BANCO VERMIRIS');
  appendTerminalLine('');

  Object.entries(archives).forEach(([id, archive]) => {
    const needed = levelRank[archive.level];
    const current = levelRank[state.level];
    const unlocked = state.unlocked.includes(id) || current >= needed;
    const label = unlocked ? `${id} — ${archive.title}` : `${id} — █████████████`;
    appendTerminalLine(label + (unlocked ? '' : '   [BLOQUEADO]'));
  });

  appendTerminalLine('');
  appendTerminalLine('Use: open 001');
}

function openArchive(id) {
  const archive = archives[id];

  if (!archive) {
    appendTerminalLine('Arquivo inexistente.', 'error');
    return;
  }

  const hasAccess = state.unlocked.includes(id) || levelRank[state.level] >= levelRank[archive.level];

  if (!hasAccess) {
    appendTerminalLine(`ACESSO NEGADO AO ARQUIVO ${id}.`, 'error');
    appendTerminalLine(`Nível mínimo necessário: ${archive.level}`, 'error');
    return;
  }

  appendBlock(archive.content);
}

function runCommand(rawValue) {
  const value = rawValue.trim();
  const normalized = value.toUpperCase();
  const [command, argument] = normalized.split(/\s+/);

  if (!value) {
    appendTerminalLine('Entrada vazia. O silêncio também é registrado.', 'error');
    return;
  }

  appendTerminalLine(`> ${value}`);
  state.attempts += 1;
  saveState();

  if (handleSpecialName(normalized)) {
    return;
  }

  switch (command) {
    case 'HELP':
      printHelp();
      break;
    case 'STATUS':
      printStatus();
      break;
    case 'FILES':
    case 'ARQUIVOS':
      printFiles();
      break;
    case 'OPEN':
    case 'ABRIR':
      openArchive(argument || '');
      break;
    case 'WHOAMI':
      appendTerminalLine(state.lastName === 'NENHUM' ? 'Você ainda não possui um nome.' : `Você está registrado como ${state.lastName}.`);
      break;
    case 'CLEAR':
    case 'LIMPAR':
      terminalOutput.innerHTML = '';
      break;
    case 'RESET':
      localStorage.removeItem('vermiris_level');
      localStorage.removeItem('vermiris_title');
      localStorage.removeItem('vermiris_last_name');
      localStorage.removeItem('vermiris_unlocked');
      localStorage.removeItem('vermiris_attempts');
      state.level = '0';
      state.title = 'DESCONHECIDO';
      state.lastName = 'NENHUM';
      state.unlocked = ['001'];
      state.attempts = 0;
      appendTerminalLine('Progresso local apagado.');
      break;
    case 'VERMIRIS':
      appendBlock([
        'VERMIRIS não é uma organização.',
        'É uma cicatriz deixada na História.',
        'Toda cicatriz aponta para uma ferida anterior.'
      ]);
      break;
    case 'DECRYPT':
    case 'DECIFRAR':
      appendTerminalLine('Fragmento recuperado: B IREZRYUB RFPBEEREN AB ZHAQB');
      appendTerminalLine('Método sugerido: César treze vezes.');
      break;
    case 'SCAN':
      terminalPanel.classList.add('authenticating');
      typeSequence(['Escaneando sessão...', 'Eco vermelho detectado.', 'Nada aqui está vazio.'], () => {
        terminalPanel.classList.remove('authenticating');
      });
      break;
    default:
      appendTerminalLine('IDENTIFICAÇÃO DESCONHECIDA.', 'error');
      appendTerminalLine('Não há registros deste indivíduo.', 'error');
      appendTerminalLine('A conexão será monitorada.', 'error');
      break;
  }
}

function startRandomGlitches() {
  stopRandomGlitches();

  const schedule = () => {
    randomGlitchTimer = window.setTimeout(() => {
      if (!terminalScreen.classList.contains('active')) return;
      if (Math.random() < 0.34) {
        const messages = [
          '...alguém acessou antes de você...',
          'O olho não pisca.',
          'Registro duplicado detectado.',
          'A raiz ainda respira.',
          'Não confie no primeiro arquivo.'
        ];
        const line = appendTerminalLine(messages[Math.floor(Math.random() * messages.length)], 'glitch');
        terminalPanel.classList.add('glitch');
        window.setTimeout(() => {
          terminalPanel.classList.remove('glitch');
          if (Math.random() < 0.5) line.remove();
        }, 900);
      }
      schedule();
    }, 9000 + Math.random() * 13000);
  };

  schedule();
}

function stopRandomGlitches() {
  if (randomGlitchTimer) {
    window.clearTimeout(randomGlitchTimer);
    randomGlitchTimer = null;
  }
}

function maybeRareIntroEvent() {
  if (Math.random() > 0.05) return;

  const rare = document.createElement('div');
  rare.className = 'rare-event';
  rare.innerHTML = '<span>VOCÊ NÃO NOS ENCONTROU.</span><span>NÓS ENCONTRAMOS VOCÊ.</span>';
  document.body.appendChild(rare);

  window.setTimeout(() => rare.classList.add('visible'), 120);
  window.setTimeout(() => rare.classList.remove('visible'), 2500);
  window.setTimeout(() => rare.remove(), 3500);
}

startButton.addEventListener('click', () => {
  ensureAudio();
  beginBootSequence();
});

terminalForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = terminalInput.value.trim();
  if (value) {
    inputHistory.push(value);
    historyIndex = inputHistory.length;
  }
  terminalInput.value = '';
  runCommand(value);
  terminalInput.disabled = terminalInput.disabled || false;
  if (!terminalInput.disabled) terminalInput.focus();
});

terminalInput.addEventListener('input', () => {
  playKeystroke();
});

terminalInput.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    if (inputHistory.length === 0) return;
    historyIndex = Math.max(0, historyIndex - 1);
    terminalInput.value = inputHistory[historyIndex];
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (inputHistory.length === 0) return;
    historyIndex = Math.min(inputHistory.length, historyIndex + 1);
    terminalInput.value = inputHistory[historyIndex] || '';
  }
});

window.addEventListener('load', maybeRareIntroEvent);
