/**
 * Avaliação Garden Gold - Mecânica da Aplicação Web para Tablet Android
 * Com suporte a Banco de Dados na Nuvem (Supabase) + Painel de Relatórios
 */

(function () {
  'use strict';

  // --- Estado da Aplicação ---
  let questions = [];
  let currentIndex = 0;
  let userAnswers = {}; // { [qIndex]: { selectedIndex: number, isCorrect: boolean } }
  let mode = localStorage.getItem('garden_gold_mode') || 'exam'; // 'exam' (modo avaliação) ou 'study' (treino com feedback na hora)
  let soundEnabled = true;
  let candidateName = '';
  let examStartTime = null;
  let examTimerInterval = null;
  let examEndTimestamp = null;
  let examWarned60s = false;
  let isShowingResults = false;

  // Cliente do Banco em Nuvem (Supabase)
  let supabase = null;
  let allEvaluationsCache = [];

  // Tela de Bloqueio do App (Admin Pin Inicial)
  const appLockScreen = document.getElementById('app-lock-screen');
  const formUnlockApp = document.getElementById('form-unlock-app');
  const appUnlockPin = document.getElementById('app-unlock-pin');
  const unlockError = document.getElementById('unlock-error');
  const btnLockApp = document.getElementById('btn-lock-app');

  // --- Elementos do DOM ---
  const welcomeScreen = document.getElementById('welcome-screen');
  const studentNameInput = document.getElementById('student-name');
  const formStartQuiz = document.getElementById('form-start-quiz');
  const btnStartQuiz = document.getElementById('btn-start-quiz');
  const quizTotalCount = document.getElementById('quiz-total-count');
  const welcomeBlockName = document.getElementById('welcome-block-name');
  const welcomeQCount = document.getElementById('welcome-q-count');
  const displayStudentName = document.getElementById('display-student-name');
  const headerModeText = document.getElementById('header-mode-text');
  const resultModeBadge = document.getElementById('result-mode-badge');

  const quizTopBar = document.getElementById('quiz-top-bar');
  const quizArea = document.getElementById('quiz-area');
  const quizTimerBadge = document.getElementById('quiz-timer-badge');
  const quizTimerDisplay = document.getElementById('quiz-timer-display');
  const questionBadge = document.getElementById('question-badge');
  const progressFill = document.getElementById('progress-fill');
  const scoreCounter = document.getElementById('score-counter');
  const currentModeLabel = document.getElementById('current-mode-label');
  const questionText = document.getElementById('question-text');
  const imagesContainer = document.getElementById('images-container');
  const optionsList = document.getElementById('options-list');
  const feedbackBox = document.getElementById('feedback-box');
  const feedbackTitle = document.getElementById('feedback-title');
  const feedbackText = document.getElementById('feedback-text');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');

  // Tela de Resultados
  const resultScreen = document.getElementById('result-screen');
  const resultStudentName = document.getElementById('result-student-name');
  const resultDate = document.getElementById('result-date');
  const resultTimeoutBanner = document.getElementById('result-timeout-banner');
  const cloudSyncStatus = document.getElementById('cloud-sync-status');
  const btnNewParticipant = document.getElementById('btn-new-participant');
  const btnRestart = document.getElementById('btn-restart');

  // Painel de Relatórios / Admin
  const btnAdmin = document.getElementById('btn-admin');
  const adminModal = document.getElementById('admin-modal');
  const adminModalClose = document.getElementById('admin-modal-close');
  const adminTableBody = document.getElementById('admin-table-body');
  const adminSearch = document.getElementById('admin-search');
  const btnRefreshReports = document.getElementById('btn-refresh-reports');
  const btnExportCsv = document.getElementById('btn-export-csv');
  const btnExportPdf = document.getElementById('btn-export-pdf');
  const adminTotalParticipants = document.getElementById('admin-total-participants');
  const adminAverageScore = document.getElementById('admin-average-score');

  // Modal Detalhes do Aluno
  const detailModal = document.getElementById('detail-modal');
  const detailCandidateTitle = document.getElementById('detail-candidate-title');
  const detailBody = document.getElementById('detail-body');
  const detailModalClose = document.getElementById('detail-modal-close');
  const btnExportCandidatePdf = document.getElementById('btn-export-candidate-pdf');
  const btnExportResultPdf = document.getElementById('btn-export-result-pdf');
  let currentSelectedCandidate = null;

  // Modais e Controles Globais
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');
  const btnToggleMode = document.getElementById('btn-toggle-mode');
  const btnSound = document.getElementById('btn-sound');
  const btnTheme = document.getElementById('btn-theme');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnGoHome = document.getElementById('btn-go-home');
  const btnQuizHome = document.getElementById('btn-quiz-home');
  const brandHomeLink = document.getElementById('brand-home-link');
  const fileLoader = document.getElementById('file-loader');

  // Modal Gerenciador e Editor de Questões (Manual + Imagens + JSON)
  const btnImportJson = document.getElementById('btn-import-json');
  const importModal = document.getElementById('import-modal');
  const importModalClose = document.getElementById('import-modal-close');
  const importDropzone = document.getElementById('import-dropzone');
  const btnChooseJsonFile = document.getElementById('btn-choose-json-file');
  const jsonPasteInput = document.getElementById('json-paste-input');
  const btnImportPastedJson = document.getElementById('btn-import-pasted-json');
  const importStatusMsg = document.getElementById('import-status-msg');
  const btnDownloadTemplateJson = document.getElementById('btn-download-template-json');
  const btnRestoreDefaultQuestions = document.getElementById('btn-restore-default-questions');

  // Elementos do Editor Manual de Questões
  const qmTabs = document.querySelectorAll('.qm-tab');
  const qmPanels = document.querySelectorAll('.qm-panel');
  const qmTabEditor = document.getElementById('qm-tab-editor');
  const qmCountBadge = document.getElementById('qm-count-badge');
  const qmQuestionForm = document.getElementById('qm-question-form');
  const qmQuestionText = document.getElementById('qm-question-text');
  const btnQmAddImages = document.getElementById('btn-qm-add-images');
  const btnQmAddImageUrl = document.getElementById('btn-qm-add-image-url');
  const qmImageInput = document.getElementById('qm-image-input');
  const qmImagesPreview = document.getElementById('qm-images-preview');
  const btnQmAddOption = document.getElementById('btn-qm-add-option');
  const qmOptionsEditor = document.getElementById('qm-options-editor');
  const qmExplanation = document.getElementById('qm-explanation');
  const btnQmSaveQuestion = document.getElementById('btn-qm-save-question');
  const btnQmSaveSecondary = document.getElementById('btn-qm-save-secondary');
  const btnQmCancelEdit = document.getElementById('btn-qm-cancel-edit');
  const qmQuestionsList = document.getElementById('qm-questions-list');
  const btnQmNewFromList = document.getElementById('btn-qm-new-from-list');
  const btnQmExportAll = document.getElementById('btn-qm-export-all');
  const btnQmClearAll = document.getElementById('btn-qm-clear-all');
  const qmSyncPill = document.getElementById('qm-sync-pill');
  const qmEditorNavBar = document.getElementById('qm-editor-nav-bar');
  const btnQmPrevQ = document.getElementById('btn-qm-prev-q');
  const btnQmNextQ = document.getElementById('btn-qm-next-q');
  const qmJumpSelect = document.getElementById('qm-jump-select');
  const qmListSearch = document.getElementById('qm-list-search');
  const qmFilterChips = document.querySelectorAll('.qm-filter-chip');
  const qmBodyEl = document.querySelector('.qm-body');

  // Elementos de Blocos / Provas e Sorteio
  const qmActiveExamSelect = document.getElementById('qm-active-exam-select');
  const qmActiveLimit = document.getElementById('qm-active-limit');
  const qmActiveShuffle = document.getElementById('qm-active-shuffle');
  const qmActiveTimeLimit = document.getElementById('qm-active-time-limit');
  const qmTimerPresets = document.querySelectorAll('.qm-timer-preset');
  const qmActiveSummary = document.getElementById('qm-active-summary');
  const qmNewBlockName = document.getElementById('qm-new-block-name');
  const btnQmCreateBlock = document.getElementById('btn-qm-create-block');
  const qmBlocksList = document.getElementById('qm-blocks-list');
  const qmEditorBlockSelect = document.getElementById('qm-editor-block-select');
  const qmListBlockSelect = document.getElementById('qm-list-block-select');
  const qmJsonBlockSelect = document.getElementById('qm-json-block-select');
  const btnExportFullBackup = document.getElementById('btn-export-full-backup');

  // Estado dos Blocos de Provas e do Editor Manual
  const ALL_BLOCKS_ID = '__ALL__';
  const SYSTEM_BANK_MARKER = '__SYSTEM_QUIZ_BANK__';
  const SYSTEM_MEDIA_PREFIX = '__SYSTEM_MEDIA__:';
  const CLOUD_MEDIA_REF_PREFIX = 'cloud-media:';
  const MEDIA_CHUNK_SIZE = 320000;
  const blobUrlCache = new Map();
  let quizBank = {
    version: 2,
    activeBlockId: 'blk_default',
    mixLimit: 12,
    mixShuffle: true,
    mixTimeLimitMinutes: 0,
    blocks: []
  };
  let qmSelectedBlockId = 'blk_default';
  let isUsingCustomBank = false;
  let qmEditingIndex = null;
  let qmDraftImages = [];
  let qmDraftOptions = ['', '', '', ''];
  let qmDraftCorrectIndex = 0;
  let qmListFilter = 'all';
  let qmLastHighlightedIndex = null;
  let cloudSyncInFlight = false;
  let cloudSyncPending = false;

  // Letras das alternativas
  const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  // --- Efeitos Sonoros com Web Audio API ---
  const audioCtx = (window.AudioContext || window.webkitAudioContext) ? new (window.AudioContext || window.webkitAudioContext)() : null;

  function playTone(freq, duration, type = 'sine') {
    if (!soundEnabled || !audioCtx) return;
    try {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      console.warn('Erro ao reproduzir áudio:', e);
    }
  }

  function playSuccessSound() {
    playTone(523.25, 0.12);
    setTimeout(() => playTone(659.25, 0.15), 100);
    setTimeout(() => playTone(783.99, 0.25), 200);
  }

  function playErrorSound() {
    playTone(220, 0.15, 'sawtooth');
    setTimeout(() => playTone(180, 0.25, 'sawtooth'), 120);
  }

  function playClickSound() {
    playTone(400, 0.04);
  }

  // --- Indicador Centralizado de Modo (Avaliação vs Estudo) ---
  function updateModeDisplay() {
    const isExam = (mode === 'exam');

    // Botão / Pílula do Cabeçalho
    if (headerModeText) {
      headerModeText.textContent = isExam ? 'Modo: Avaliação' : 'Modo: Estudo';
    }
    if (btnToggleMode) {
      btnToggleMode.className = `mode-pill-btn ${isExam ? 'mode-exam' : 'mode-study'}`;
      btnToggleMode.title = `Modo atual: ${isExam ? 'Avaliação (Gabarito no final)' : 'Estudo (Feedback imediato)'}. Toque para alternar (Exige Senha)`;
    }

    if (btnStartQuiz) {
      btnStartQuiz.textContent = isExam ? 'Iniciar Avaliação →' : 'Iniciar Treino de Estudo →';
    }

    // Barra Superior do Quiz (Durante o Teste)
    if (currentModeLabel) {
      currentModeLabel.textContent = isExam ? 'Avaliação' : 'Estudo';
      currentModeLabel.className = `stat-val badge-mode ${isExam ? 'badge-exam' : 'badge-study'}`;
    }

    // Tela de Resultados Finais
    if (resultModeBadge) {
      resultModeBadge.textContent = isExam ? 'Modo Avaliação' : 'Modo Estudo';
      resultModeBadge.className = `badge-mode ${isExam ? 'badge-exam' : 'badge-study'}`;
    }

    localStorage.setItem('garden_gold_mode', mode);
  }

  // --- Inicialização ---
  async function initApp() {
    initSupabase();
    setupEventListeners();
    checkLockStatus();
    updateModeDisplay();
    await loadQuestions();
  }

  function checkLockStatus() {
    const isUnlocked = sessionStorage.getItem('garden_gold_unlocked') === 'true';
    if (isUnlocked) {
      appLockScreen.classList.add('unlocked');
    } else {
      appLockScreen.classList.remove('unlocked');
      setTimeout(() => appUnlockPin.focus(), 250);
    }
  }

  function initSupabase() {
    if (window.supabase && window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.url) {
      if (!window.SUPABASE_CONFIG.url.includes('SEU-PROJETO')) {
        try {
          const cleanUrl = window.SUPABASE_CONFIG.url.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
          supabase = window.supabase.createClient(cleanUrl, window.SUPABASE_CONFIG.anonKey);
          console.log('✓ Supabase conectado com sucesso em:', cleanUrl);
        } catch (e) {
          console.warn('Não foi possível conectar ao Supabase:', e);
        }
      }
    }
  }

  // --- Armazenamento Persistente de Alta Capacidade (IndexedDB v2: settings + media cache) ---
  const QuestionDB = {
    dbName: 'GardenGoldQuizDB',
    storeName: 'settings',
    mediaStoreName: 'media',
    keyV2: 'quiz_blocks_state',
    keyLegacy: 'custom_questions',
    open() {
      return new Promise((resolve, reject) => {
        if (!window.indexedDB) return reject(new Error('IndexedDB indisponível'));
        const req = indexedDB.open(this.dbName, 2);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(this.storeName)) {
            db.createObjectStore(this.storeName);
          }
          if (!db.objectStoreNames.contains(this.mediaStoreName)) {
            db.createObjectStore(this.mediaStoreName);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    },
    async saveMedia(mediaId, dataUrl) {
      try {
        const db = await this.open();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(this.mediaStoreName, 'readwrite');
          tx.objectStore(this.mediaStoreName).put(dataUrl, mediaId);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      } catch (e) {
        console.warn('IndexedDB saveMedia warning:', e);
      }
    },
    async getMedia(mediaId) {
      try {
        const db = await this.open();
        const val = await new Promise((resolve, reject) => {
          const tx = db.transaction(this.mediaStoreName, 'readonly');
          const req = tx.objectStore(this.mediaStoreName).get(mediaId);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        db.close();
        return typeof val === 'string' ? val : null;
      } catch (e) {
        return null;
      }
    },
    async saveBank(bankObj) {
      try {
        const db = await this.open();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(this.storeName, 'readwrite');
          tx.objectStore(this.storeName).put(bankObj, this.keyV2);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      } catch (e) {
        console.warn('IndexedDB save fallback:', e);
      }
      try {
        localStorage.setItem('garden_gold_quiz_bank_v2', JSON.stringify(bankObj));
      } catch (e) {
        try { localStorage.removeItem('garden_gold_quiz_bank_v2'); } catch (_) {}
      }
    },
    async loadBank() {
      // 1. Tenta carregar v2 do IndexedDB
      try {
        const db = await this.open();
        const dataV2 = await new Promise((resolve, reject) => {
          const tx = db.transaction(this.storeName, 'readonly');
          const req = tx.objectStore(this.storeName).get(this.keyV2);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        if (dataV2 && Array.isArray(dataV2.blocks) && dataV2.blocks.length > 0) {
          db.close();
          return dataV2;
        }
        // 2. Migração automática do formato v1 (array simples) no IndexedDB
        const legacyData = await new Promise((resolve, reject) => {
          const tx = db.transaction(this.storeName, 'readonly');
          const req = tx.objectStore(this.storeName).get(this.keyLegacy);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        db.close();
        if (Array.isArray(legacyData)) {
          return {
            version: 2,
            activeBlockId: 'blk_default',
            mixLimit: 12,
            mixShuffle: true,
            blocks: [{
              id: 'blk_default',
              name: 'Avaliação Inicial',
              questionLimit: 12,
              shuffleQuestions: true,
              questions: legacyData
            }]
          };
        }
      } catch (e) {
        console.warn('IndexedDB load fallback:', e);
      }
      // 3. Fallback localStorage v2
      try {
        const savedV2 = localStorage.getItem('garden_gold_quiz_bank_v2');
        if (savedV2) {
          const parsed = JSON.parse(savedV2);
          if (parsed && Array.isArray(parsed.blocks) && parsed.blocks.length > 0) return parsed;
        }
      } catch (e) {
        localStorage.removeItem('garden_gold_quiz_bank_v2');
      }
      // 4. Fallback localStorage legado v1
      try {
        const savedLegacy = localStorage.getItem('garden_gold_custom_questions');
        if (savedLegacy) {
          const parsed = JSON.parse(savedLegacy);
          if (Array.isArray(parsed)) {
            return {
              version: 2,
              activeBlockId: 'blk_default',
              mixLimit: 12,
              mixShuffle: true,
              blocks: [{
                id: 'blk_default',
                name: 'Avaliação Inicial',
                questionLimit: 12,
                shuffleQuestions: true,
                questions: parsed
              }]
            };
          }
        }
      } catch (e) {
        localStorage.removeItem('garden_gold_custom_questions');
      }
      return null;
    },
    async clear() {
      try {
        const db = await this.open();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(this.storeName, 'readwrite');
          tx.objectStore(this.storeName).delete(this.keyV2);
          tx.objectStore(this.storeName).delete(this.keyLegacy);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      } catch (e) {
        console.warn('IndexedDB clear error:', e);
      }
      try {
        localStorage.removeItem('garden_gold_quiz_bank_v2');
        localStorage.removeItem('garden_gold_custom_questions');
      } catch (_) {}
    }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function shuffleArrayFisherYates(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function getBlockById(id) {
    return quizBank.blocks.find(b => b.id === id) || quizBank.blocks[0] || null;
  }

  function getSelectedBlock() {
    let blk = quizBank.blocks.find(b => b.id === qmSelectedBlockId);
    if (!blk && quizBank.blocks.length > 0) {
      blk = quizBank.blocks[0];
      qmSelectedBlockId = blk.id;
    }
    return blk || null;
  }

  function getActiveExamConfig() {
    if (quizBank.activeBlockId === ALL_BLOCKS_ID) {
      const allPool = [];
      quizBank.blocks.forEach(b => {
        if (Array.isArray(b.questions)) {
          b.questions.forEach(q => allPool.push(q));
        }
      });
      const limit = Math.max(0, parseInt(quizBank.mixLimit, 10) || 0);
      const shuffle = quizBank.mixShuffle !== false;
      const timeLimitMinutes = Math.max(0, parseInt(quizBank.mixTimeLimitMinutes, 10) || 0);
      const drawCount = limit > 0 ? Math.min(limit, allPool.length) : allPool.length;
      return {
        isMix: true,
        name: 'Mistura Geral (Todos os Blocos)',
        pool: allPool,
        limit,
        shuffle,
        timeLimitMinutes,
        drawCount
      };
    }

    const activeBlk = getBlockById(quizBank.activeBlockId);
    if (!activeBlk) {
      return { isMix: false, name: 'Sem bloco', pool: [], limit: 0, shuffle: true, timeLimitMinutes: 0, drawCount: 0 };
    }
    const pool = Array.isArray(activeBlk.questions) ? activeBlk.questions : [];
    const limit = Math.max(0, parseInt(activeBlk.questionLimit, 10) || 0);
    const shuffle = activeBlk.shuffleQuestions !== false;
    const timeLimitMinutes = Math.max(0, parseInt(activeBlk.timeLimitMinutes, 10) || 0);
    const drawCount = limit > 0 ? Math.min(limit, pool.length) : pool.length;
    return {
      isMix: false,
      block: activeBlk,
      name: activeBlk.name,
      pool,
      limit,
      shuffle,
      timeLimitMinutes,
      drawCount
    };
  }

  function buildExamSessionQuestions() {
    const cfg = getActiveExamConfig();
    if (!cfg.pool || cfg.pool.length === 0) {
      questions = [];
      return questions;
    }
    const ordered = cfg.shuffle ? shuffleArrayFisherYates(cfg.pool) : [...cfg.pool];
    questions = (cfg.limit > 0 && cfg.limit < ordered.length)
      ? ordered.slice(0, cfg.limit)
      : ordered;
    return questions;
  }

  function updateQuestionsCountUI(isCustom = isUsingCustomBank) {
    isUsingCustomBank = isCustom;
    const cfg = getActiveExamConfig();
    const selectedBlk = getSelectedBlock();

    const timerSuffix = cfg.timeLimitMinutes > 0 ? ` • ⏱️ ${cfg.timeLimitMinutes} min` : '';

    if (cfg.pool.length === 0) {
      quizTotalCount.textContent = `Bloco "${cfg.name}" está vazio. Use o botão ✏️ no topo para adicionar questões.`;
      quizTotalCount.style.color = 'var(--warning)';
    } else {
      quizTotalCount.textContent = `${cfg.name} • ${cfg.drawCount} ${cfg.drawCount === 1 ? 'questão' : 'questões'}${timerSuffix}`;
      quizTotalCount.style.color = 'var(--text-muted)';
    }

    if (welcomeBlockName) {
      welcomeBlockName.textContent = cfg.name;
    }
    if (welcomeQCount) {
      welcomeQCount.textContent = cfg.pool.length === 0
        ? 'Sem questões'
        : `${cfg.drawCount} ${cfg.drawCount === 1 ? 'questão' : 'questões'}${timerSuffix}`;
    }

    if (qmCountBadge) {
      qmCountBadge.textContent = String(selectedBlk && selectedBlk.questions ? selectedBlk.questions.length : 0);
    }
    if (btnRestoreDefaultQuestions) {
      btnRestoreDefaultQuestions.style.display = isCustom ? 'inline-flex' : 'none';
    }
  }

  // --- Utilitários de Mídia (Hash + Blob URL nativo para GIFs fluidos no Celular/Tablet) ---
  function computeMediaId(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    const step = Math.max(1, Math.floor(str.length / 4000));
    for (let i = 0; i < str.length; i += step) {
      const c = str.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + i;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return `m_${str.length}_${(h1 >>> 0).toString(36)}_${(h2 >>> 0).toString(36)}`;
  }

  function getRenderableMediaUrl(src) {
    if (typeof src !== 'string') return '';
    if (!src.startsWith('data:')) return src;
    // Converte GIFs/WebPs/mídias grandes para Blob URL nativo (evita congelamento em celulares e tablets Android/iOS)
    const shouldUseBlob = isGifSource(src) || /^data:image\/webp/i.test(src) || src.length > 120000;
    if (!shouldUseBlob) return src;

    if (blobUrlCache.has(src)) {
      return blobUrlCache.get(src);
    }

    try {
      const commaIdx = src.indexOf(',');
      if (commaIdx === -1) return src;
      const header = src.slice(5, commaIdx);
      const mime = header.split(';')[0] || 'image/gif';
      const b64 = src.slice(commaIdx + 1);
      const binStr = atob(b64);
      const len = binStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binStr.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      blobUrlCache.set(src, blobUrl);
      return blobUrl;
    } catch (err) {
      console.warn('Fallback para Data URL:', err);
      return src;
    }
  }

  // --- Sincronização do Banco de Questões, Blocos e Mídias (em partes) na Nuvem (Supabase) ---
  const CloudQuizSync = {
    async uploadMediaIfNeeded(dataUrl, onProgress) {
      const mediaId = computeMediaId(dataUrl);
      await QuestionDB.saveMedia(mediaId, dataUrl);

      if (!supabase) return dataUrl;

      // Verifica se a mídia já existe na nuvem (evita reenviar fotos/GIFs repetidos)
      const firstKey = `${SYSTEM_MEDIA_PREFIX}${mediaId}:0`;
      const { data: existing, error: checkErr } = await supabase
        .from('avaliacoes')
        .select('id, total')
        .eq('candidate_name', firstKey)
        .limit(1);

      if (!checkErr && existing && existing.length > 0) {
        return `${CLOUD_MEDIA_REF_PREFIX}${mediaId}`;
      }

      const totalChunks = Math.ceil(dataUrl.length / MEDIA_CHUNK_SIZE);
      const nowIso = new Date().toISOString();

      for (let idx = 0; idx < totalChunks; idx++) {
        if (onProgress && totalChunks > 1) {
          onProgress(`Enviando mídia/GIF para a nuvem (parte ${idx + 1} de ${totalChunks})...`);
        }
        const chunkStr = dataUrl.slice(idx * MEDIA_CHUNK_SIZE, (idx + 1) * MEDIA_CHUNK_SIZE);
        const { error: chunkErr } = await supabase
          .from('avaliacoes')
          .insert([{
            candidate_name: `${SYSTEM_MEDIA_PREFIX}${mediaId}:${idx}`,
            score: idx,
            total: totalChunks,
            percentage: 0,
            answers: { chunk: chunkStr },
            created_at: nowIso
          }]);
        if (chunkErr) throw chunkErr;
      }

      return `${CLOUD_MEDIA_REF_PREFIX}${mediaId}`;
    },

    async downloadMedia(mediaId, onProgress) {
      const cached = await QuestionDB.getMedia(mediaId);
      if (cached) return cached;
      if (!supabase) return null;

      try {
        // 1. Busca primeiro o bloco 0 (pequeno, ~320KB) para saber o total de partes sem sobrecarregar o celular
        const { data: firstRows, error: firstErr } = await supabase
          .from('avaliacoes')
          .select('score, total, answers')
          .eq('candidate_name', `${SYSTEM_MEDIA_PREFIX}${mediaId}:0`)
          .order('id', { ascending: false })
          .limit(1);

        if (firstErr || !firstRows || firstRows.length === 0) return null;
        const firstRow = firstRows[0];
        if (!firstRow.answers || typeof firstRow.answers.chunk !== 'string') return null;

        const expectedTotal = Math.max(1, parseInt(firstRow.total, 10) || 1);
        const chunkMap = new Map();
        chunkMap.set(0, firstRow.answers.chunk);

        // 2. Se houver mais partes (ex: GIF animado grande), baixa em lotes pequenos paralelos (4 por vez)
        if (expectedTotal > 1) {
          const remainingIndices = [];
          for (let i = 1; i < expectedTotal; i++) remainingIndices.push(i);

          const batchSize = 4;
          for (let b = 0; b < remainingIndices.length; b += batchSize) {
            const batch = remainingIndices.slice(b, b + batchSize);
            if (onProgress) {
              const doneSoFar = Math.min(expectedTotal, chunkMap.size);
              onProgress(`Baixando mídia/GIF (${doneSoFar}/${expectedTotal})...`);
            }
            const batchResults = await Promise.all(batch.map(async (idx) => {
              const { data: rows, error: err } = await supabase
                .from('avaliacoes')
                .select('score, answers')
                .eq('candidate_name', `${SYSTEM_MEDIA_PREFIX}${mediaId}:${idx}`)
                .order('id', { ascending: false })
                .limit(1);
              if (!err && rows && rows.length > 0 && rows[0].answers && typeof rows[0].answers.chunk === 'string') {
                return { idx, chunk: rows[0].answers.chunk };
              }
              return null;
            }));
            batchResults.forEach(res => {
              if (res) chunkMap.set(res.idx, res.chunk);
            });
          }
        }

        let fullStr = '';
        for (let i = 0; i < expectedTotal; i++) {
          if (!chunkMap.has(i)) return null;
          fullStr += chunkMap.get(i);
        }

        if (fullStr) {
          await QuestionDB.saveMedia(mediaId, fullStr);
          return fullStr;
        }
      } catch (err) {
        console.warn('Erro ao baixar mídia da nuvem:', mediaId, err);
      }
      return null;
    },

    async hydrateBankMedia(bankObj, options = {}) {
      if (!bankObj || !Array.isArray(bankObj.blocks)) return bankObj;
      const { onlyActiveBlock = false, onProgress = null } = options;

      // Seleciona quais blocos hidratar agora (no carregamento inicial prioriza só o bloco ativo para ser instantâneo)
      const targetBlocks = (onlyActiveBlock && bankObj.activeBlockId !== ALL_BLOCKS_ID)
        ? bankObj.blocks.filter(b => b.id === bankObj.activeBlockId)
        : bankObj.blocks;

      const mediaIds = new Set();
      targetBlocks.forEach(blk => {
        (blk.questions || []).forEach(q => {
          (q.images || []).forEach(img => {
            const s = typeof img === 'string' ? img : (img && img.src);
            if (typeof s === 'string' && s.startsWith(CLOUD_MEDIA_REF_PREFIX)) {
              mediaIds.add(s.slice(CLOUD_MEDIA_REF_PREFIX.length));
            }
          });
        });
      });

      const idList = Array.from(mediaIds);
      if (idList.length === 0) return bankObj;

      const resolvedMap = new Map();
      const batchSize = 3;
      for (let i = 0; i < idList.length; i += batchSize) {
        const batch = idList.slice(i, i + batchSize);
        const results = await Promise.all(batch.map(id => this.downloadMedia(id, onProgress)));
        batch.forEach((id, idx) => {
          if (results[idx]) resolvedMap.set(id, results[idx]);
        });
      }

      // Substitui cada referência cloud-media:<id> pelo Data URL real hidratado
      bankObj.blocks.forEach(blk => {
        (blk.questions || []).forEach(q => {
          if (!Array.isArray(q.images)) return;
          q.images = q.images.map(img => {
            if (typeof img === 'string' && img.startsWith(CLOUD_MEDIA_REF_PREFIX)) {
              const id = img.slice(CLOUD_MEDIA_REF_PREFIX.length);
              return resolvedMap.get(id) || img;
            }
            if (img && typeof img === 'object' && typeof img.src === 'string' && img.src.startsWith(CLOUD_MEDIA_REF_PREFIX)) {
              const id = img.src.slice(CLOUD_MEDIA_REF_PREFIX.length);
              return { ...img, src: resolvedMap.get(id) || img.src };
            }
            return img;
          });
        });
      });

      return bankObj;
    },

    async saveBank(bankObj, onProgress) {
      if (!supabase) return { ok: false, reason: 'Banco em nuvem não configurado' };
      try {
        // Cria uma cópia leve do banco trocando mídias grandes por referências em partes (suporta GIFs de vários MB!)
        const cloudBankCopy = JSON.parse(JSON.stringify(bankObj));
        const uploadedThisRun = new Map();

        for (const blk of (cloudBankCopy.blocks || [])) {
          for (const q of (blk.questions || [])) {
            if (!Array.isArray(q.images)) continue;
            for (let j = 0; j < q.images.length; j++) {
              const imgObj = q.images[j];
              const rawSrc = typeof imgObj === 'string' ? imgObj : (imgObj && imgObj.src);
              if (typeof rawSrc === 'string' && rawSrc.startsWith('data:') && rawSrc.length > 40000) {
                let ref = uploadedThisRun.get(rawSrc);
                if (!ref) {
                  ref = await this.uploadMediaIfNeeded(rawSrc, onProgress);
                  uploadedThisRun.set(rawSrc, ref);
                }
                if (typeof imgObj === 'string') {
                  q.images[j] = ref;
                } else {
                  imgObj.src = ref;
                }
              }
            }
          }
        }

        const payload = {
          candidate_name: SYSTEM_BANK_MARKER,
          score: -1,
          total: -1,
          percentage: -1,
          answers: cloudBankCopy,
          created_at: new Date().toISOString()
        };
        const { data, error } = await supabase
          .from('avaliacoes')
          .insert([payload])
          .select('id');

        if (error) throw error;

        if (data && data[0] && data[0].id !== undefined) {
          await supabase
            .from('avaliacoes')
            .delete()
            .eq('candidate_name', SYSTEM_BANK_MARKER)
            .neq('id', data[0].id);
        }
        return { ok: true };
      } catch (err) {
        console.warn('Falha ao sincronizar banco de questões no Supabase:', err);
        return { ok: false, reason: err.message || 'Erro de conexão' };
      }
    },

    async loadBank(options = {}) {
      if (!supabase) return null;
      try {
        const { data, error } = await supabase
          .from('avaliacoes')
          .select('answers, created_at')
          .eq('candidate_name', SYSTEM_BANK_MARKER)
          .order('created_at', { ascending: false })
          .limit(1);

        if (error) throw error;
        if (data && data.length > 0 && data[0].answers && Array.isArray(data[0].answers.blocks) && data[0].answers.blocks.length > 0) {
          return await this.hydrateBankMedia(data[0].answers, options);
        }
      } catch (err) {
        console.warn('Falha ao carregar banco de questões da nuvem:', err);
      }
      return null;
    },

    async clearBank() {
      if (!supabase) return;
      try {
        await supabase
          .from('avaliacoes')
          .delete()
          .eq('candidate_name', SYSTEM_BANK_MARKER);
      } catch (err) {
        console.warn('Falha ao limpar banco na nuvem:', err);
      }
    }
  };

  async function loadQuestions(ignoreCustom = false) {
    if (!ignoreCustom) {
      if (btnStartQuiz) {
        btnStartQuiz.disabled = true;
        btnStartQuiz.textContent = 'Sincronizando prova...';
      }
      if (quizTotalCount) {
        quizTotalCount.textContent = '☁️ Sincronizando provas e mídias da nuvem...';
      }

      // 1. Busca sempre a versão mais recente da nuvem (hidratando primeiro o bloco ativo)
      const cloudBank = await CloudQuizSync.loadBank({
        onlyActiveBlock: true,
        onProgress: (txt) => {
          if (quizTotalCount) quizTotalCount.textContent = `☁️ ${txt}`;
        }
      });

      if (btnStartQuiz) {
        btnStartQuiz.disabled = false;
        updateModeDisplay();
      }

      if (cloudBank && Array.isArray(cloudBank.blocks) && cloudBank.blocks.length > 0) {
        quizBank = cloudBank;
        if (quizBank.activeBlockId !== ALL_BLOCKS_ID && !quizBank.blocks.some(b => b.id === quizBank.activeBlockId)) {
          quizBank.activeBlockId = quizBank.blocks[0].id;
        }
        qmSelectedBlockId = quizBank.activeBlockId === ALL_BLOCKS_ID ? quizBank.blocks[0].id : quizBank.activeBlockId;
        await QuestionDB.saveBank(quizBank);
        buildExamSessionQuestions();
        updateQuestionsCountUI(true);
        // Hidrata os demais blocos silenciosamente em segundo plano para cache offline
        CloudQuizSync.hydrateBankMedia(quizBank, { onlyActiveBlock: false }).then(() => {
          QuestionDB.saveBank(quizBank);
        }).catch(() => {});
        return;
      }

      // 2. Fallback offline: carrega do IndexedDB / localStorage local
      const savedBank = await QuestionDB.loadBank();
      if (savedBank && Array.isArray(savedBank.blocks) && savedBank.blocks.length > 0) {
        quizBank = savedBank;
        if (quizBank.activeBlockId !== ALL_BLOCKS_ID && !quizBank.blocks.some(b => b.id === quizBank.activeBlockId)) {
          quizBank.activeBlockId = quizBank.blocks[0].id;
        }
        qmSelectedBlockId = quizBank.activeBlockId === ALL_BLOCKS_ID ? quizBank.blocks[0].id : quizBank.activeBlockId;
        buildExamSessionQuestions();
        updateQuestionsCountUI(true);
        return;
      }
    }

    let defaultQuestions = [];
    try {
      const response = await fetch('questions.json?t=' + Date.now());
      if (!response.ok) throw new Error('Falha ao carregar JSON');
      const data = await response.json();
      if (Array.isArray(data)) {
        defaultQuestions = data;
      }
    } catch (err) {
      console.warn('Usando fallback window.QUIZ_QUESTIONS:', err);
      if (window.QUIZ_QUESTIONS && Array.isArray(window.QUIZ_QUESTIONS)) {
        defaultQuestions = window.QUIZ_QUESTIONS;
      }
    }

    quizBank = {
      version: 2,
      activeBlockId: 'blk_default',
      mixLimit: 12,
      mixShuffle: true,
      blocks: [
        {
          id: 'blk_default',
          name: 'Avaliação Padrão (Anatomia)',
          questionLimit: 12,
          shuffleQuestions: true,
          questions: defaultQuestions
        }
      ]
    };
    qmSelectedBlockId = 'blk_default';
    buildExamSessionQuestions();
    updateQuestionsCountUI(false);
  }

  // --- Parser Inteligente e Normalizador de Questões JSON ---
  function parseAndNormalizeQuestions(rawText) {
    if (!rawText || !rawText.trim()) {
      throw new Error('O conteúdo está vazio.');
    }

    // Remove UTF-8 BOM e cercas de código markdown (```json ... ```)
    let cleaned = rawText.replace(/^\uFEFF/, '').trim();
    const fenceMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (fenceMatch) {
      cleaned = fenceMatch[1].trim();
    }

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      throw new Error(`JSON inválido (erro de sintaxe): ${err.message}`);
    }

    // Aceita tanto array direto quanto objeto contendo array de questões
    let rawList = null;
    if (Array.isArray(parsed)) {
      rawList = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const candidateKeys = ['questions', 'questoes', 'questões', 'perguntas', 'items', 'data', 'avaliacao', 'avaliação', 'quiz'];
      for (const key of candidateKeys) {
        if (Array.isArray(parsed[key])) {
          rawList = parsed[key];
          break;
        }
      }
      if (!rawList) {
        // Procura qualquer propriedade que seja um array de objetos
        const firstArray = Object.values(parsed).find(v => Array.isArray(v) && v.length > 0 && typeof v[0] === 'object');
        if (firstArray) {
          rawList = firstArray;
        } else if (parsed.question || parsed.enunciado || parsed.pergunta) {
          // Objeto único de questão
          rawList = [parsed];
        }
      }
    }

    if (!Array.isArray(rawList) || rawList.length === 0) {
      throw new Error('Não foi encontrada uma lista de questões no JSON. Envie um array [...] ou um objeto com a chave "questions" ou "questoes".');
    }

    const normalized = [];
    rawList.forEach((item, idx) => {
      if (!item || typeof item !== 'object') return;

      const qText = item.question || item.enunciado || item.pergunta || item.texto || item.title || item.titulo || item.título;
      if (!qText || typeof qText !== 'string' || !qText.trim()) return;

      // Extrai alternativas (aceita array de strings, array de objetos ou objeto { A: "...", B: "..." })
      const rawOptions = item.options || item.alternativas || item.opcoes || item.opções || item.respostas || item.choices;
      let options = [];
      let optionKeys = null;

      if (Array.isArray(rawOptions)) {
        options = rawOptions
          .map(opt => {
            if (typeof opt === 'string') return opt.trim();
            if (opt && typeof opt === 'object') {
              return String(opt.text || opt.texto || opt.label || opt.valor || opt.value || opt.descricao || opt.descrição || '').trim();
            }
            return String(opt || '').trim();
          })
          .filter(Boolean);
      } else if (rawOptions && typeof rawOptions === 'object') {
        optionKeys = Object.keys(rawOptions);
        options = optionKeys.map(k => String(rawOptions[k] || '').trim()).filter(Boolean);
      }

      if (options.length < 2) return;

      // Resolve o índice da resposta correta (aceita número 0-based, letra A/B/C/D ou texto da alternativa)
      const rawCorrect =
        item.correctIndex !== undefined ? item.correctIndex :
        item.correct_index !== undefined ? item.correct_index :
        item.indiceCorreto !== undefined ? item.indiceCorreto :
        item.indice_correto !== undefined ? item.indice_correto :
        item.correta !== undefined ? item.correta :
        item.gabarito !== undefined ? item.gabarito :
        item.respostaCorreta !== undefined ? item.respostaCorreta :
        item.resposta_correta !== undefined ? item.resposta_correta :
        item.correctAnswer !== undefined ? item.correctAnswer :
        item.correct !== undefined ? item.correct :
        item.answer !== undefined ? item.answer :
        item.resposta;

      let correctIndex = 0;
      if (typeof rawCorrect === 'number' && Number.isFinite(rawCorrect)) {
        correctIndex = rawCorrect;
      } else if (typeof rawCorrect === 'string') {
        const cleanAns = rawCorrect.trim();
        if (/^\d+$/.test(cleanAns)) {
          correctIndex = parseInt(cleanAns, 10);
        } else {
          // Tenta letra (A, B, C, D, etc. ou "A)", "Letra B")
          const letterMatch = cleanAns.match(/^(?:letra\s+)?([A-Fa-f])(?:\)|\.|\s|$)/i);
          if (letterMatch) {
            const letterUpper = letterMatch[1].toUpperCase();
            if (optionKeys) {
              const keyIdx = optionKeys.findIndex(k => k.trim().toUpperCase() === letterUpper);
              correctIndex = keyIdx >= 0 ? keyIdx : (letterUpper.charCodeAt(0) - 65);
            } else {
              correctIndex = letterUpper.charCodeAt(0) - 65;
            }
          } else {
            // Tenta encontrar pelo texto exato da alternativa
            const textIdx = options.findIndex(o => o.toLowerCase() === cleanAns.toLowerCase());
            if (textIdx >= 0) correctIndex = textIdx;
          }
        }
      }

      if (correctIndex < 0 || correctIndex >= options.length) {
        correctIndex = 0;
      }

      // Normaliza imagens (opcional)
      const rawImages = item.images || item.imagens || item.image || item.imagem || item.img || item.fotos || item.foto;
      let images = [];
      if (Array.isArray(rawImages)) {
        images = rawImages
          .map((img, i) => {
            if (typeof img === 'string' && img.trim()) {
              return { src: img.trim(), caption: `Imagem ${i + 1}` };
            }
            if (img && typeof img === 'object' && (img.src || img.url)) {
              return {
                src: String(img.src || img.url).trim(),
                caption: img.caption || img.legenda || `Imagem ${i + 1}`
              };
            }
            return null;
          })
          .filter(Boolean);
      } else if (typeof rawImages === 'string' && rawImages.trim()) {
        images = [{ src: rawImages.trim(), caption: 'Imagem 1' }];
      } else if (rawImages && typeof rawImages === 'object' && (rawImages.src || rawImages.url)) {
        images = [{ src: String(rawImages.src || rawImages.url).trim(), caption: rawImages.caption || rawImages.legenda || 'Imagem 1' }];
      }

      const explanation = item.explanation || item.explicacao || item.explicação || item.justificativa || item.comentario || item.comentário || item.feedback || '';

      normalized.push({
        id: item.id !== undefined ? item.id : (idx + 1),
        question: qText.trim(),
        images,
        options,
        correctIndex,
        explanation: typeof explanation === 'string' ? explanation.trim() : ''
      });
    });

    if (normalized.length === 0) {
      throw new Error('Nenhuma questão válida encontrada. Cada questão precisa ter um enunciado ("question" ou "pergunta") e pelo menos 2 alternativas ("options" ou "alternativas").');
    }

    return normalized;
  }

  function showImportStatus(message, isError = false) {
    if (!importStatusMsg) return;
    importStatusMsg.textContent = message;
    importStatusMsg.className = `import-status ${isError ? 'error' : 'success'}`;
  }

  function setSyncPillState(state, text) {
    if (!qmSyncPill) return;
    qmSyncPill.className = `qm-sync-pill ${state}`;
    qmSyncPill.textContent = text;
  }

  async function queueCloudSync() {
    if (cloudSyncInFlight) {
      cloudSyncPending = true;
      return;
    }
    cloudSyncInFlight = true;
    setSyncPillState('syncing', '⏳ Sincronizando na nuvem...');

    try {
      do {
        cloudSyncPending = false;
        const cloudRes = await CloudQuizSync.saveBank(quizBank, (progressTxt) => {
          setSyncPillState('syncing', `⏳ ${progressTxt}`);
        });
        if (cloudRes.ok) {
          setSyncPillState('synced', '☁️ Sincronizado na nuvem');
        } else {
          setSyncPillState('error', '⚠️ Erro na nuvem (Tentar)');
          showImportStatus(`⚠️ Salvo localmente, mas falhou ao enviar para a nuvem: ${cloudRes.reason}`, true);
        }
      } while (cloudSyncPending);
    } finally {
      cloudSyncInFlight = false;
    }
  }

  async function persistBankAndRefresh(statusMessage, shouldResetParticipant = false) {
    const savedScrollTop = qmBodyEl ? qmBodyEl.scrollTop : 0;

    await QuestionDB.saveBank(quizBank);
    buildExamSessionQuestions();
    updateQuestionsCountUI(true);
    renderQmBlocksUI();
    renderQmQuestionsList();
    renderQmEditorNavBar();

    // Preserva a posição exata da rolagem para nunca voltar ao topo/questão #1
    if (qmBodyEl) {
      qmBodyEl.scrollTop = savedScrollTop;
    }

    // Só limpa a tela de quiz se explicitamente pedido e sem roubar foco quando o modal está aberto
    if (shouldResetParticipant && (!importModal || !importModal.classList.contains('active'))) {
      resetForNewParticipant();
    }

    if (statusMessage) {
      showImportStatus(statusMessage, false);
    }

    // Sincroniza na nuvem em segundo plano sem travar o editor
    queueCloudSync();
  }

  function renderBlockSelectOptions(selectEl, includeAllMix = false, selectedValue = null) {
    if (!selectEl) return;
    selectEl.innerHTML = '';

    quizBank.blocks.forEach(blk => {
      const opt = document.createElement('option');
      opt.value = blk.id;
      const count = Array.isArray(blk.questions) ? blk.questions.length : 0;
      opt.textContent = `${blk.name} (${count} ${count === 1 ? 'questão' : 'questões'})`;
      selectEl.appendChild(opt);
    });

    if (includeAllMix) {
      const totalAll = quizBank.blocks.reduce((sum, b) => sum + (b.questions ? b.questions.length : 0), 0);
      const mixOpt = document.createElement('option');
      mixOpt.value = ALL_BLOCKS_ID;
      mixOpt.textContent = `🔀 Misturar Todos os Blocos (${totalAll} questões no total)`;
      selectEl.appendChild(mixOpt);
    }

    if (selectedValue !== null) {
      selectEl.value = selectedValue;
    }
  }

  function renderQmBlocksUI() {
    const selectedBlk = getSelectedBlock();
    const selectedId = selectedBlk ? selectedBlk.id : '';

    // Atualiza todos os dropdowns de bloco
    renderBlockSelectOptions(qmActiveExamSelect, true, quizBank.activeBlockId);
    renderBlockSelectOptions(qmEditorBlockSelect, false, selectedId);
    renderBlockSelectOptions(qmListBlockSelect, false, selectedId);
    renderBlockSelectOptions(qmJsonBlockSelect, false, selectedId);

    // Sincroniza controles de limite, sorteio e timer da prova ativa
    const cfg = getActiveExamConfig();
    if (qmActiveLimit) qmActiveLimit.value = String(cfg.limit);
    if (qmActiveShuffle) qmActiveShuffle.checked = cfg.shuffle;
    if (qmActiveTimeLimit) qmActiveTimeLimit.value = String(cfg.timeLimitMinutes);
    qmTimerPresets.forEach(btn => {
      const presetMin = parseInt(btn.dataset.minutes, 10) || 0;
      btn.classList.toggle('active', presetMin === cfg.timeLimitMinutes);
    });

    if (qmActiveSummary) {
      if (cfg.pool.length === 0) {
        qmActiveSummary.style.background = 'rgba(245, 158, 11, 0.12)';
        qmActiveSummary.style.borderColor = 'rgba(245, 158, 11, 0.4)';
        qmActiveSummary.style.color = 'var(--warning)';
        qmActiveSummary.textContent = `⚠️ "${cfg.name}" ainda não tem questões cadastradas. Adicione questões na aba "➕ Nova Questão".`;
      } else {
        qmActiveSummary.style.background = 'rgba(16, 185, 129, 0.12)';
        qmActiveSummary.style.borderColor = 'rgba(16, 185, 129, 0.35)';
        qmActiveSummary.style.color = 'var(--success)';
        const orderTxt = cfg.shuffle ? 'em ordem aleatória (sem repetir para o mesmo aluno)' : 'em ordem fixa';
        const limitTxt = (cfg.limit > 0 && cfg.limit < cfg.pool.length)
          ? `sorteando ${cfg.drawCount} de ${cfg.pool.length} questões`
          : `aplicando todas as ${cfg.pool.length} questões disponíveis`;
        const timerTxt = cfg.timeLimitMinutes > 0
          ? ` • ⏱️ Timer: ${cfg.timeLimitMinutes} min`
          : ' • Sem limite de tempo';
        qmActiveSummary.textContent = `✅ Ativo no tablet: ${cfg.name} — ${limitTxt} ${orderTxt}${timerTxt}.`;
      }
    }

    // Renderiza lista de blocos cadastrados
    if (!qmBlocksList) return;
    qmBlocksList.innerHTML = '';

    quizBank.blocks.forEach(blk => {
      const isActive = quizBank.activeBlockId === blk.id;
      const qCount = Array.isArray(blk.questions) ? blk.questions.length : 0;
      const limitLabel = blk.questionLimit > 0 ? `Limite: ${blk.questionLimit}` : 'Sem limite (todas)';
      const orderLabel = blk.shuffleQuestions !== false ? 'Aleatório' : 'Ordem fixa';
      const blkTimer = Math.max(0, parseInt(blk.timeLimitMinutes, 10) || 0);
      const timerLabel = blkTimer > 0 ? `<span>• ⏱️ ${blkTimer} min</span>` : '';

      const card = document.createElement('div');
      card.className = `qm-block-card ${isActive ? 'is-active' : ''}`;
      card.innerHTML = `
        <div class="qm-question-card-info">
          <div class="qm-question-card-title">
            📁 ${escapeHtml(blk.name)}
            ${isActive ? '<span class="qm-block-badge">Ativa no Tablet</span>' : ''}
          </div>
          <div class="qm-question-card-meta">
            <span><strong>${qCount}</strong> ${qCount === 1 ? 'questão' : 'questões'}</span>
            <span>• ${limitLabel}</span>
            <span>• ${orderLabel}</span>
            ${timerLabel}
          </div>
        </div>
        <div class="qm-question-card-actions">
          ${!isActive ? '<button type="button" class="btn btn-primary btn-sm qm-blk-activate">✓ Ativar</button>' : ''}
          <button type="button" class="btn btn-secondary btn-sm qm-blk-add">➕ Questões</button>
          <button type="button" class="btn btn-secondary btn-sm qm-blk-rename" title="Renomear bloco">✏️</button>
          ${quizBank.blocks.length > 1 ? '<button type="button" class="btn btn-secondary btn-sm qm-blk-delete" title="Excluir bloco" style="color: var(--danger); border-color: rgba(239, 68, 68, 0.35);">🗑️</button>' : ''}
        </div>
      `;

      const activateBtn = card.querySelector('.qm-blk-activate');
      if (activateBtn) {
        activateBtn.addEventListener('click', async () => {
          quizBank.activeBlockId = blk.id;
          qmSelectedBlockId = blk.id;
          playSuccessSound();
          await persistBankAndRefresh(`✓ Prova ativa alterada para "${blk.name}".`);
        });
      }

      card.querySelector('.qm-blk-add').addEventListener('click', () => {
        qmSelectedBlockId = blk.id;
        resetQmEditorForm();
        renderQmBlocksUI();
        renderQmQuestionsList();
        updateQuestionsCountUI(isUsingCustomBank);
        switchQmTab('editor');
      });

      card.querySelector('.qm-blk-rename').addEventListener('click', async () => {
        const newName = prompt('Novo nome para este bloco:', blk.name);
        if (!newName || !newName.trim()) return;
        blk.name = newName.trim();
        playSuccessSound();
        await persistBankAndRefresh(`✓ Bloco renomeado para "${blk.name}".`, false);
      });

      const deleteBtn = card.querySelector('.qm-blk-delete');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', async () => {
          if (!confirm(`Excluir o bloco "${blk.name}" e todas as suas ${qCount} questões?`)) return;
          quizBank.blocks = quizBank.blocks.filter(b => b.id !== blk.id);
          if (quizBank.activeBlockId === blk.id) {
            quizBank.activeBlockId = quizBank.blocks[0].id;
          }
          if (qmSelectedBlockId === blk.id) {
            qmSelectedBlockId = quizBank.blocks[0].id;
            resetQmEditorForm();
          }
          playClickSound();
          await persistBankAndRefresh(`✓ Bloco "${blk.name}" excluído.`);
        });
      }

      qmBlocksList.appendChild(card);
    });
  }

  function switchQmTab(tabName) {
    qmTabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));
    qmPanels.forEach(p => p.classList.toggle('active', p.id === `qm-panel-${tabName}`));
    if (tabName === 'blocks') {
      renderQmBlocksUI();
    } else if (tabName === 'list') {
      renderQmQuestionsList();
    }
  }

  function isGifSource(src) {
    return typeof src === 'string' && (/^data:image\/gif/i.test(src) || src.includes(';base64,R0lGOD') || /\.gif(\?|#|$)/i.test(src));
  }

  // --- Compressão Inteligente de Imagens (preserva 100% da animação de GIFs e WebPs) ---
  function compressImageFile(file, maxDimension = 850, quality = 0.74) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target.result;
        const fileName = (file.name || '').toLowerCase();
        const isAnimatedOrVector =
          file.type === 'image/gif' ||
          file.type === 'image/webp' ||
          file.type === 'image/svg+xml' ||
          fileName.endsWith('.gif') ||
          fileName.endsWith('.webp') ||
          fileName.endsWith('.svg') ||
          isGifSource(dataUrl) ||
          dataUrl.includes(';base64,UklGR');

        // GIFs, WebPs e SVGs mantêm o arquivo original intacto (zero congelamento)
        if (isAnimatedOrVector) {
          resolve(dataUrl);
          return;
        }
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          try {
            // JPEG garante tamanho super compacto (~35-80KB) para sincronizar fotos estáticas rapidamente na nuvem
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch (_) {
            resolve(dataUrl);
          }
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      };
      reader.onerror = () => reject(new Error('Falha ao ler imagem'));
      reader.readAsDataURL(file);
    });
  }

  function renderQmImagesPreview() {
    if (!qmImagesPreview) return;
    qmImagesPreview.innerHTML = '';

    if (qmDraftImages.length === 0) {
      qmImagesPreview.innerHTML = '<div class="qm-empty-hint">Nenhuma mídia anexada. Clique em <strong>Adicionar Imagem / GIF</strong>, <strong>arraste arquivos aqui</strong> ou pressione <strong>Ctrl+V</strong> para colar uma imagem.</div>';
      return;
    }

    qmDraftImages.forEach((imgObj, idx) => {
      const card = document.createElement('div');
      card.className = 'qm-image-item';
      const isCloudRef = typeof imgObj.src === 'string' && imgObj.src.startsWith(CLOUD_MEDIA_REF_PREFIX);
      const gifTag = !isCloudRef && isGifSource(imgObj.src) ? '<span class="gif-badge">GIF</span>' : '';
      const displaySrc = isCloudRef ? '' : getRenderableMediaUrl(imgObj.src);
      card.innerHTML = `
        ${gifTag}
        <img src="${displaySrc}" alt="Prévia ${idx + 1}" class="qm-image-thumb">
        <button type="button" class="qm-image-remove" title="Remover mídia">✕</button>
        <input type="text" class="qm-image-caption-input" placeholder="Legenda opcional..." value="${escapeHtml(imgObj.caption || '')}">
      `;

      if (isCloudRef) {
        const mediaId = imgObj.src.slice(CLOUD_MEDIA_REF_PREFIX.length);
        const thumbEl = card.querySelector('.qm-image-thumb');
        CloudQuizSync.downloadMedia(mediaId).then(dataUrl => {
          if (dataUrl && thumbEl) {
            thumbEl.src = getRenderableMediaUrl(dataUrl);
            if (isGifSource(dataUrl) && !card.querySelector('.gif-badge')) {
              const badge = document.createElement('span');
              badge.className = 'gif-badge';
              badge.textContent = 'GIF';
              card.insertBefore(badge, card.firstChild);
            }
          }
        });
      }

      card.querySelector('.qm-image-remove').addEventListener('click', () => {
        qmDraftImages.splice(idx, 1);
        renderQmImagesPreview();
      });

      card.querySelector('.qm-image-caption-input').addEventListener('input', (e) => {
        qmDraftImages[idx].caption = e.target.value;
      });

      qmImagesPreview.appendChild(card);
    });
  }

  function syncDraftOptionsFromDom() {
    if (!qmOptionsEditor) return;
    const inputs = qmOptionsEditor.querySelectorAll('.qm-option-input');
    if (inputs.length > 0) {
      qmDraftOptions = Array.from(inputs).map(inp => inp.value);
    }
  }

  function renderQmOptionsEditor() {
    if (!qmOptionsEditor) return;
    qmOptionsEditor.innerHTML = '';

    qmDraftOptions.forEach((optVal, idx) => {
      const letter = OPTION_LETTERS[idx] || String.fromCharCode(65 + idx);
      const isCorrect = idx === qmDraftCorrectIndex;

      const row = document.createElement('div');
      row.className = `qm-option-row ${isCorrect ? 'is-correct' : ''}`;
      row.innerHTML = `
        <button type="button" class="qm-option-correct-btn" title="Marcar alternativa ${letter} como correta">
          ${isCorrect ? `✓ ${letter} Correta` : `${letter} Marcar`}
        </button>
        <input type="text" class="qm-option-input" placeholder="Texto da alternativa ${letter}..." value="${escapeHtml(optVal)}">
        ${qmDraftOptions.length > 2 ? '<button type="button" class="qm-option-remove" title="Remover alternativa">✕</button>' : ''}
      `;

      row.querySelector('.qm-option-correct-btn').addEventListener('click', () => {
        syncDraftOptionsFromDom();
        qmDraftCorrectIndex = idx;
        renderQmOptionsEditor();
      });

      row.querySelector('.qm-option-input').addEventListener('input', (e) => {
        qmDraftOptions[idx] = e.target.value;
      });

      const removeBtn = row.querySelector('.qm-option-remove');
      if (removeBtn) {
        removeBtn.addEventListener('click', () => {
          syncDraftOptionsFromDom();
          qmDraftOptions.splice(idx, 1);
          if (qmDraftCorrectIndex >= qmDraftOptions.length) {
            qmDraftCorrectIndex = qmDraftOptions.length - 1;
          } else if (qmDraftCorrectIndex > idx) {
            qmDraftCorrectIndex--;
          }
          renderQmOptionsEditor();
        });
      }

      qmOptionsEditor.appendChild(row);
    });

    if (btnQmAddOption) {
      btnQmAddOption.disabled = qmDraftOptions.length >= 6;
    }
  }

  function renderQmEditorNavBar() {
    if (!qmEditorNavBar || !qmJumpSelect) return;
    const blk = getSelectedBlock();
    const list = blk && Array.isArray(blk.questions) ? blk.questions : [];

    qmJumpSelect.innerHTML = '';
    const newOpt = document.createElement('option');
    newOpt.value = '__NEW__';
    newOpt.textContent = `➕ Nova Questão (será a #${list.length + 1})`;
    qmJumpSelect.appendChild(newOpt);

    list.forEach((q, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      const shortQ = String(q.question || '').replace(/\s+/g, ' ').trim().slice(0, 52);
      const hasMedia = Array.isArray(q.images) && q.images.length > 0;
      opt.textContent = `#${idx + 1}${hasMedia ? ' 🖼️' : ' ⚠️'} — ${shortQ}${shortQ.length >= 52 ? '...' : ''}`;
      qmJumpSelect.appendChild(opt);
    });

    qmJumpSelect.value = qmEditingIndex !== null ? String(qmEditingIndex) : '__NEW__';

    if (btnQmPrevQ) {
      btnQmPrevQ.disabled = list.length === 0 || (qmEditingIndex === 0);
    }
    if (btnQmNextQ) {
      btnQmNextQ.disabled = list.length === 0 || (qmEditingIndex === null);
    }
  }

  function updateQmEditorButtons() {
    const blk = getSelectedBlock();
    const total = blk && Array.isArray(blk.questions) ? blk.questions.length : 0;

    if (qmEditingIndex !== null) {
      const num = qmEditingIndex + 1;
      const hasNext = qmEditingIndex < total - 1;
      if (qmTabEditor) qmTabEditor.textContent = `✏️ Editando #${num}`;
      if (btnQmSaveQuestion) btnQmSaveQuestion.textContent = hasNext
        ? `💾 Salvar e Ir p/ #${num + 1} →`
        : `💾 Salvar e Nova Questão →`;
      if (btnQmSaveSecondary) btnQmSaveSecondary.textContent = `💾 Salvar e Voltar à Lista`;
      if (btnQmCancelEdit) btnQmCancelEdit.style.display = 'inline-flex';
    } else {
      if (qmTabEditor) qmTabEditor.textContent = '➕ Nova Questão';
      if (btnQmSaveQuestion) btnQmSaveQuestion.textContent = '💾 Salvar e Cadastrar Próxima →';
      if (btnQmSaveSecondary) btnQmSaveSecondary.textContent = '💾 Salvar e Ver Lista';
      if (btnQmCancelEdit) btnQmCancelEdit.style.display = 'none';
    }
    renderQmEditorNavBar();
  }

  function scrollToQuestionInList(index) {
    qmLastHighlightedIndex = index;
    switchQmTab('list');
    requestAnimationFrame(() => {
      if (!qmQuestionsList) return;
      const targetCard = qmQuestionsList.querySelector(`.qm-question-card[data-q-index="${index}"]`);
      if (targetCard) {
        targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetCard.classList.add('just-edited');
        setTimeout(() => targetCard.classList.remove('just-edited'), 2200);
      }
    });
  }

  function resetQmEditorForm() {
    qmEditingIndex = null;
    qmDraftImages = [];
    qmDraftOptions = ['', '', '', ''];
    qmDraftCorrectIndex = 0;

    if (qmQuestionText) qmQuestionText.value = '';
    if (qmExplanation) qmExplanation.value = '';

    renderQmImagesPreview();
    renderQmOptionsEditor();
    updateQmEditorButtons();
  }

  function loadQuestionIntoEditor(index, keepStatus = false) {
    const blk = getSelectedBlock();
    if (!blk || !blk.questions || !blk.questions[index]) return;
    const q = blk.questions[index];

    qmEditingIndex = index;
    qmDraftImages = Array.isArray(q.images)
      ? q.images.map((img, i) => (typeof img === 'string'
          ? { src: img, caption: `Imagem ${i + 1}` }
          : { src: img.src, caption: img.caption || '' }))
      : [];
    qmDraftOptions = Array.isArray(q.options) && q.options.length >= 2
      ? [...q.options]
      : ['', '', '', ''];
    qmDraftCorrectIndex = typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < qmDraftOptions.length
      ? q.correctIndex
      : 0;

    if (qmQuestionText) qmQuestionText.value = q.question || '';
    if (qmExplanation) qmExplanation.value = q.explanation || '';

    renderQmImagesPreview();
    renderQmOptionsEditor();
    updateQmEditorButtons();
    switchQmTab('editor');
    if (qmBodyEl) qmBodyEl.scrollTop = 0;
    if (!keepStatus && importStatusMsg) {
      importStatusMsg.className = 'import-status';
      importStatusMsg.textContent = '';
    }
  }

  function renderQmQuestionsList() {
    if (!qmQuestionsList) return;
    qmQuestionsList.innerHTML = '';

    const blk = getSelectedBlock();
    const list = blk && Array.isArray(blk.questions) ? blk.questions : [];

    if (qmCountBadge) {
      qmCountBadge.textContent = String(list.length);
    }

    if (list.length === 0) {
      qmQuestionsList.innerHTML = `<div class="qm-empty-hint" style="padding: 28px;">Nenhuma questão cadastrada no bloco "${escapeHtml(blk ? blk.name : '')}". Clique em "Nova Questão" para começar.</div>`;
      return;
    }

    const searchQuery = qmListSearch ? qmListSearch.value.trim().toLowerCase() : '';
    const indexedEntries = list
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => {
        const hasMedia = Array.isArray(q.images) && q.images.length > 0;
        if (qmListFilter === 'with-media' && !hasMedia) return false;
        if (qmListFilter === 'no-media' && hasMedia) return false;
        if (searchQuery) {
          const haystack = `${q.question || ''} ${(q.options || []).join(' ')}`.toLowerCase();
          if (!haystack.includes(searchQuery)) return false;
        }
        return true;
      });

    if (indexedEntries.length === 0) {
      qmQuestionsList.innerHTML = `<div class="qm-empty-hint" style="padding: 24px;">Nenhuma questão encontrada para esse filtro ou busca.</div>`;
      return;
    }

    indexedEntries.forEach(({ q, idx }) => {
      const card = document.createElement('div');
      card.className = 'qm-question-card';
      card.dataset.qIndex = String(idx);
      const correctLetter = OPTION_LETTERS[q.correctIndex] || 'A';
      const imgCount = Array.isArray(q.images) ? q.images.length : 0;

      const thumbsHtml = imgCount > 0
        ? `<div class="qm-mini-thumbs">${q.images.slice(0, 4).map(img => {
            const rawSrc = typeof img === 'string' ? img : img.src;
            const isCloudRef = typeof rawSrc === 'string' && rawSrc.startsWith(CLOUD_MEDIA_REF_PREFIX);
            const displaySrc = isCloudRef ? '' : getRenderableMediaUrl(rawSrc);
            return `<img src="${displaySrc}" ${isCloudRef ? `data-cloud-ref="${rawSrc}"` : ''} alt="Miniatura">`;
          }).join('')}</div>`
        : '';

      card.innerHTML = `
        <div class="qm-question-card-info clickable" title="Toque para editar esta questão">
          <div class="qm-question-card-title">#${idx + 1} — ${escapeHtml(q.question)}</div>
          <div class="qm-question-card-meta">
            <span>Gabarito: <strong style="color: var(--success);">${correctLetter}</strong></span>
            <span>• ${q.options ? q.options.length : 0} alternativas</span>
            <span>• ${imgCount > 0 ? `🖼️ ${imgCount} mídia(s)` : '<span style="color: var(--warning);">⚠️ Sem mídia</span>'}</span>
          </div>
          ${thumbsHtml}
        </div>
        <div class="qm-question-card-actions">
          <button type="button" class="btn btn-secondary btn-sm qm-btn-up" title="Mover para cima" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn btn-secondary btn-sm qm-btn-down" title="Mover para baixo" ${idx === list.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn btn-secondary btn-sm qm-btn-dup" title="Duplicar questão">📋</button>
          <button type="button" class="btn btn-secondary btn-sm qm-btn-edit">✏️ Editar</button>
          <button type="button" class="btn btn-secondary btn-sm qm-btn-delete" style="color: var(--danger); border-color: rgba(239, 68, 68, 0.35);">🗑️</button>
        </div>
      `;

      // Hidrata miniaturas cloud-media caso ainda não estejam em memória
      card.querySelectorAll('img[data-cloud-ref]').forEach(imgEl => {
        const ref = imgEl.getAttribute('data-cloud-ref');
        if (ref && ref.startsWith(CLOUD_MEDIA_REF_PREFIX)) {
          CloudQuizSync.downloadMedia(ref.slice(CLOUD_MEDIA_REF_PREFIX.length)).then(dataUrl => {
            if (dataUrl) imgEl.src = getRenderableMediaUrl(dataUrl);
          });
        }
      });

      card.querySelector('.qm-question-card-info').addEventListener('click', () => {
        loadQuestionIntoEditor(idx);
      });

      card.querySelector('.qm-btn-up').addEventListener('click', async () => {
        if (idx <= 0) return;
        const temp = list[idx - 1];
        list[idx - 1] = list[idx];
        list[idx] = temp;
        await persistBankAndRefresh(null, false);
      });

      card.querySelector('.qm-btn-down').addEventListener('click', async () => {
        if (idx >= list.length - 1) return;
        const temp = list[idx + 1];
        list[idx + 1] = list[idx];
        list[idx] = temp;
        await persistBankAndRefresh(null, false);
      });

      card.querySelector('.qm-btn-dup').addEventListener('click', async () => {
        const clone = JSON.parse(JSON.stringify(q));
        clone.id = Date.now();
        list.splice(idx + 1, 0, clone);
        playSuccessSound();
        await persistBankAndRefresh(`✓ Questão #${idx + 1} duplicada como #${idx + 2}!`, false);
        loadQuestionIntoEditor(idx + 1, true);
      });

      card.querySelector('.qm-btn-edit').addEventListener('click', () => {
        loadQuestionIntoEditor(idx);
      });

      card.querySelector('.qm-btn-delete').addEventListener('click', async () => {
        if (!confirm(`Deseja realmente excluir a questão #${idx + 1} do bloco "${blk.name}"?`)) return;
        list.splice(idx, 1);
        if (qmEditingIndex === idx) resetQmEditorForm();
        else if (qmEditingIndex !== null && qmEditingIndex > idx) qmEditingIndex--;
        playClickSound();
        await persistBankAndRefresh(`✓ Questão #${idx + 1} excluída de "${blk.name}". Total no bloco: ${list.length}.`, false);
      });

      qmQuestionsList.appendChild(card);
    });
  }

  async function handleSaveManualQuestion(afterSaveAction = 'next') {
    syncDraftOptionsFromDom();
    const blk = getSelectedBlock();
    if (!blk) return;

    const qText = (qmQuestionText.value || '').trim();
    const cleanOptions = qmDraftOptions.map(o => o.trim());

    if (!qText) {
      playErrorSound();
      showImportStatus('✕ Digite o enunciado da pergunta.', true);
      qmQuestionText.focus();
      return;
    }

    if (cleanOptions.some(o => !o)) {
      playErrorSound();
      showImportStatus('✕ Preencha todas as alternativas (ou remova as que estiverem vazias).', true);
      return;
    }

    if (cleanOptions.length < 2) {
      playErrorSound();
      showImportStatus('✕ A questão precisa ter pelo menos 2 alternativas.', true);
      return;
    }

    const wasEditing = qmEditingIndex !== null;
    const savedIndex = wasEditing ? qmEditingIndex : blk.questions.length;

    const questionObj = {
      id: wasEditing && blk.questions[qmEditingIndex] ? blk.questions[qmEditingIndex].id : Date.now(),
      question: qText,
      images: qmDraftImages.map((img, i) => ({
        src: img.src,
        caption: (img.caption || '').trim() || `Figura ${i + 1}`
      })),
      options: cleanOptions,
      correctIndex: qmDraftCorrectIndex,
      explanation: (qmExplanation.value || '').trim()
    };

    if (wasEditing) {
      blk.questions[qmEditingIndex] = questionObj;
    } else {
      blk.questions.push(questionObj);
    }

    playSuccessSound();
    const msg = wasEditing
      ? `✓ Questão #${savedIndex + 1} salva em "${blk.name}"!`
      : `✓ Questão #${savedIndex + 1} cadastrada em "${blk.name}"!`;

    await persistBankAndRefresh(msg, false);

    if (afterSaveAction === 'list') {
      resetQmEditorForm();
      scrollToQuestionInList(savedIndex);
    } else if (wasEditing && savedIndex + 1 < blk.questions.length) {
      // Avança imediatamente para a próxima questão do bloco (sem perder tempo voltando à lista!)
      loadQuestionIntoEditor(savedIndex + 1, true);
    } else {
      // Pronto para cadastrar a próxima questão nova
      resetQmEditorForm();
      if (qmBodyEl) qmBodyEl.scrollTop = 0;
      setTimeout(() => qmQuestionText && qmQuestionText.focus(), 60);
    }
  }

  async function handleImportRawText(rawText) {
    try {
      // Verifica primeiro se é um Backup Completo de Todos os Blocos (v2)
      const trimmed = (rawText || '').replace(/^\uFEFF/, '').trim();
      let maybeBackup = null;
      try {
        maybeBackup = JSON.parse(trimmed);
      } catch (_) {}

      if (maybeBackup && !Array.isArray(maybeBackup) && Array.isArray(maybeBackup.blocks) && maybeBackup.blocks.length > 0) {
        const validBlocks = maybeBackup.blocks
          .filter(b => b && typeof b === 'object' && b.name && Array.isArray(b.questions))
          .map((b, idx) => ({
            id: b.id || `blk_${Date.now()}_${idx}`,
            name: String(b.name).trim(),
            questionLimit: Math.max(0, parseInt(b.questionLimit, 10) || 0),
            shuffleQuestions: b.shuffleQuestions !== false,
            timeLimitMinutes: Math.max(0, parseInt(b.timeLimitMinutes, 10) || 0),
            questions: b.questions
          }));

        if (validBlocks.length > 0) {
          quizBank = {
            version: 2,
            activeBlockId: maybeBackup.activeBlockId || validBlocks[0].id,
            mixLimit: Math.max(0, parseInt(maybeBackup.mixLimit, 10) || 12),
            mixShuffle: maybeBackup.mixShuffle !== false,
            mixTimeLimitMinutes: Math.max(0, parseInt(maybeBackup.mixTimeLimitMinutes, 10) || 0),
            blocks: validBlocks
          };
          qmSelectedBlockId = validBlocks[0].id;
          playSuccessSound();
          await persistBankAndRefresh(`✓ Backup completo restaurado com ${validBlocks.length} bloco(s)!`);
          if (jsonPasteInput) jsonPasteInput.value = '';
          return;
        }
      }

      // Caso contrário, importa lista de questões para o bloco selecionado
      const blk = getSelectedBlock();
      if (!blk) throw new Error('Nenhum bloco selecionado.');

      const normalized = parseAndNormalizeQuestions(rawText);
      const selectedModeEl = document.querySelector('input[name="qm-import-mode"]:checked');
      const importMode = selectedModeEl ? selectedModeEl.value : 'replace';

      if (importMode === 'append') {
        blk.questions = blk.questions.concat(normalized);
      } else {
        blk.questions = normalized;
      }

      playSuccessSound();
      const actionLabel = importMode === 'append' ? 'adicionada(s)' : 'importada(s)';
      await persistBankAndRefresh(`✓ ${normalized.length} questão(ões) ${actionLabel} no bloco "${blk.name}"! Total no bloco: ${blk.questions.length}.`);
      if (jsonPasteInput) jsonPasteInput.value = '';
    } catch (err) {
      playErrorSound();
      showImportStatus(`✕ ${err.message}`, true);
    }
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      handleImportRawText(event.target.result);
    };
    reader.onerror = () => {
      playErrorSound();
      showImportStatus('✕ Não foi possível ler o arquivo selecionado. Tente novamente ou cole o texto JSON.', true);
    };
    reader.readAsText(file, 'UTF-8');
  }

  function downloadTemplateJson() {
    const blk = getSelectedBlock();
    const list = blk && Array.isArray(blk.questions) && blk.questions.length > 0 ? blk.questions : [
      {
        id: 1,
        question: "Exemplo de pergunta aqui?",
        images: [],
        options: [
          "Alternativa A",
          "Alternativa B",
          "Alternativa C",
          "Alternativa D"
        ],
        correctIndex: 0,
        explanation: "Explicação opcional sobre a resposta correta."
      }
    ];
    const safeBlockName = (blk ? blk.name : 'modelo').toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `questoes_${safeBlockName}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function downloadFullBackupJson() {
    const blob = new Blob([JSON.stringify(quizBank, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `backup_completo_blocos_garden_gold_${Date.now()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    playSuccessSound();
    showImportStatus(`✓ Backup completo exportado (${quizBank.blocks.length} bloco(s) com imagens e configurações).`, false);
  }

  function tryEnableFullscreen() {
    try {
      if (!document.fullscreenElement) {
        const el = document.documentElement;
        if (el.requestFullscreen) {
          el.requestFullscreen().catch(() => {});
        } else if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen();
        }
      }
    } catch (e) {
      // Ignora restrições do navegador se houver
    }
  }

  // --- Controle do Timer da Avaliação ---
  function formatCountdown(totalSeconds) {
    const safeSec = Math.max(0, Math.ceil(totalSeconds));
    const hrs = Math.floor(safeSec / 3600);
    const mins = Math.floor((safeSec % 3600) / 60);
    const secs = safeSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  function formatElapsedDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    if (mins === 0) return `${secs}s`;
    return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }

  function stopExamTimer() {
    if (examTimerInterval) {
      clearInterval(examTimerInterval);
      examTimerInterval = null;
    }
    examEndTimestamp = null;
    examWarned60s = false;
    if (quizTimerBadge) {
      quizTimerBadge.style.display = 'none';
      quizTimerBadge.classList.remove('warning', 'critical');
    }
  }

  function startExamTimer(minutes) {
    stopExamTimer();
    const mins = Math.max(0, parseInt(minutes, 10) || 0);
    if (mins <= 0 || !quizTimerBadge || !quizTimerDisplay) return;

    const totalMs = mins * 60 * 1000;
    const warningThresholdSec = Math.max(60, Math.min(180, Math.round(mins * 60 * 0.2)));
    examEndTimestamp = Date.now() + totalMs;
    examWarned60s = false;
    let lastBeepSecond = -1;

    quizTimerBadge.style.display = 'inline-flex';

    const tick = () => {
      if (!examEndTimestamp) return;
      const remainingMs = examEndTimestamp - Date.now();
      const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));

      quizTimerDisplay.textContent = formatCountdown(remainingSec);

      quizTimerBadge.classList.remove('warning', 'critical');
      if (remainingSec <= 60) {
        quizTimerBadge.classList.add('critical');
        if (!examWarned60s && remainingSec > 0) {
          examWarned60s = true;
          playTone(660, 0.14);
          setTimeout(() => playTone(660, 0.14), 180);
        }
        if (remainingSec > 0 && remainingSec <= 5 && remainingSec !== lastBeepSecond) {
          lastBeepSecond = remainingSec;
          playTone(880, 0.08);
        }
      } else if (remainingSec <= warningThresholdSec) {
        quizTimerBadge.classList.add('warning');
      }

      if (remainingMs <= 0) {
        stopExamTimer();
        playErrorSound();
        showResults(true);
      }
    };

    tick();
    examTimerInterval = setInterval(tick, 250);
  }

  // --- Iniciar Avaliação com o Nome Completo ---
  function handleStartQuiz() {
    const name = studentNameInput.value.trim();
    if (!name) {
      alert('Por favor, informe seu nome completo antes de iniciar.');
      studentNameInput.focus();
      return;
    }

    // Realiza um sorteio novo (sem repetir questões) respeitando o bloco ativo e o limite configurado
    buildExamSessionQuestions();

    if (questions.length === 0) {
      alert('Ainda não há questões cadastradas no bloco ativo. Use o botão ✏️ no topo para adicionar questões!');
      return;
    }

    tryEnableFullscreen();

    const cfg = getActiveExamConfig();
    isShowingResults = false;
    candidateName = name;
    displayStudentName.textContent = candidateName;
    examStartTime = new Date();
    currentIndex = 0;
    userAnswers = {};

    welcomeScreen.style.display = 'none';
    resultScreen.classList.remove('active');
    quizTopBar.style.display = 'flex';
    quizArea.style.display = 'grid';

    playClickSound();
    renderQuestion(currentIndex);
    updateScoreDisplay();
    startExamTimer(cfg.timeLimitMinutes);
  }

  // --- Renderização da Questão ---
  function renderQuestion(index) {
    if (!questions || questions.length === 0) return;
    const q = questions[index];
    const cfg = getActiveExamConfig();

    questionBadge.textContent = `Questão ${index + 1} de ${questions.length}`;
    const progressPercent = ((index + 1) / questions.length) * 100;
    progressFill.style.width = `${progressPercent}%`;

    // Se estiver em modo aleatório, remove numeração fixa antiga do início do enunciado (ex: "7. ") para não confundir o aluno
    const displayQuestionText = cfg.shuffle
      ? String(q.question || '').replace(/^\s*\d+[\.\)\-]\s+/, '')
      : String(q.question || '');
    questionText.textContent = displayQuestionText;

    renderImages(q.images);
    renderOptions(q, index);
    updateFeedbackBox(index);

    btnPrev.disabled = index === 0;
    btnNext.disabled = userAnswers[index] === undefined;
    btnNext.textContent = (index === questions.length - 1) ? 'Finalizar e Entregar ✓' : 'Próxima Questão →';
  }

  // --- Renderizador de Imagens Múltiplas ---
  function renderImages(images) {
    imagesContainer.innerHTML = '';

    if (!images || images.length === 0) {
      imagesContainer.style.display = 'none';
      return;
    }

    imagesContainer.style.display = 'grid';
    const count = images.length;
    imagesContainer.className = `images-container count-${Math.min(count, 4)}`;

    images.forEach((imgItem, idx) => {
      const src = typeof imgItem === 'string' ? imgItem : imgItem.src;
      const caption = typeof imgItem === 'object' && imgItem.caption ? imgItem.caption : `Imagem ${idx + 1}`;
      const isCloudRef = typeof src === 'string' && src.startsWith(CLOUD_MEDIA_REF_PREFIX);
      const isGif = isGifSource(src);
      const displaySrc = isCloudRef ? '' : getRenderableMediaUrl(src);

      const card = document.createElement('div');
      card.className = 'image-card';
      card.title = 'Toque para ver em tela cheia';

      card.innerHTML = `
        <div class="image-wrapper">
          ${isGif ? '<span class="gif-badge">GIF</span>' : ''}
          <img src="${displaySrc}" alt="${caption}" loading="eager" decoding="async">
          <div class="zoom-hint">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
            Ampliar
          </div>
        </div>
        ${caption ? `<div class="image-caption">${caption}</div>` : ''}
      `;

      const imgEl = card.querySelector('img');
      const wrapperEl = card.querySelector('.image-wrapper');
      let activeLightboxSrc = displaySrc;

      if (isCloudRef) {
        const mediaId = src.slice(CLOUD_MEDIA_REF_PREFIX.length);
        CloudQuizSync.downloadMedia(mediaId).then(resolvedDataUrl => {
          if (resolvedDataUrl && imgEl) {
            const resolvedUrl = getRenderableMediaUrl(resolvedDataUrl);
            imgEl.src = resolvedUrl;
            activeLightboxSrc = resolvedUrl;
            if (isGifSource(resolvedDataUrl) && wrapperEl && !wrapperEl.querySelector('.gif-badge')) {
              const badge = document.createElement('span');
              badge.className = 'gif-badge';
              badge.textContent = 'GIF';
              wrapperEl.insertBefore(badge, imgEl);
            }
          }
        });
      }

      card.addEventListener('click', () => {
        if (activeLightboxSrc) openLightbox(activeLightboxSrc, caption);
      });
      imagesContainer.appendChild(card);
    });
  }

  // --- Renderizador de Alternativas ---
  function renderOptions(q, qIndex) {
    optionsList.innerHTML = '';
    const answerInfo = userAnswers[qIndex];
    const isAnswered = answerInfo !== undefined;

    q.options.forEach((optText, optIdx) => {
      const btn = document.createElement('button');
      btn.className = 'option-button';
      const letter = OPTION_LETTERS[optIdx] || String.fromCharCode(65 + optIdx);

      btn.innerHTML = `
        <div class="option-letter">${letter}</div>
        <div class="option-text">${optText}</div>
      `;

      if (isAnswered) {
        if (optIdx === answerInfo.selectedIndex) {
          btn.classList.add('selected');
        }

        if (mode === 'study') {
          btn.disabled = true;
          if (optIdx === q.correctIndex) {
            btn.classList.add('correct');
          } else if (optIdx === answerInfo.selectedIndex && !answerInfo.isCorrect) {
            btn.classList.add('wrong');
          }
        }
      }

      btn.addEventListener('click', () => handleSelectOption(qIndex, optIdx));
      optionsList.appendChild(btn);
    });
  }

  // --- Manipulação da Resposta ---
  function handleSelectOption(qIndex, selectedIndex) {
    const q = questions[qIndex];
    const isCorrect = selectedIndex === q.correctIndex;

    userAnswers[qIndex] = {
      selectedIndex,
      isCorrect
    };

    if (mode === 'study') {
      if (isCorrect) playSuccessSound();
      else playErrorSound();
      renderQuestion(qIndex);
      updateScoreDisplay();
    } else {
      playClickSound();
      renderQuestion(qIndex);
    }
  }

  // --- Feedback Box (Modo Estudo) ---
  function updateFeedbackBox(qIndex) {
    const answerInfo = userAnswers[qIndex];
    const q = questions[qIndex];

    if (mode !== 'study' || !answerInfo) {
      feedbackBox.className = 'feedback-box';
      feedbackBox.style.display = 'none';
      return;
    }

    feedbackBox.style.display = 'block';
    if (answerInfo.isCorrect) {
      feedbackBox.className = 'feedback-box active correct';
      feedbackTitle.innerHTML = '✓ Resposta Correta!';
    } else {
      feedbackBox.className = 'feedback-box active wrong';
      const correctLetter = OPTION_LETTERS[q.correctIndex] || (q.correctIndex + 1);
      feedbackTitle.innerHTML = `✕ Alternativa correta: (${correctLetter})`;
    }

    feedbackText.textContent = q.explanation || 'Sem explicação adicional.';
  }

  function updateScoreDisplay() {
    let score = 0;
    Object.values(userAnswers).forEach(ans => {
      if (ans.isCorrect) score++;
    });
    scoreCounter.textContent = score;
  }

  // --- Finalização e Envio para Banco de Dados ---
  async function showResults(timedOut = false) {
    if (isShowingResults) return;
    isShowingResults = true;
    stopExamTimer();

    quizArea.style.display = 'none';
    quizTopBar.style.display = 'none';
    resultScreen.classList.add('active');

    resultStudentName.textContent = candidateName || 'Não identificado';
    const now = new Date();
    const elapsedText = examStartTime ? ` • Tempo: ${formatElapsedDuration(now - examStartTime)}` : '';
    resultDate.textContent = `Realizado em: ${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR')}${elapsedText}`;
    if (resultTimeoutBanner) {
      resultTimeoutBanner.style.display = timedOut ? 'inline-flex' : 'none';
    }
    if (resultModeBadge) {
      resultModeBadge.textContent = (mode === 'exam') ? 'Modo Avaliação' : 'Modo Estudo';
      resultModeBadge.className = `badge-mode ${mode === 'exam' ? 'badge-exam' : 'badge-study'}`;
    }

    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (userAnswers[idx] && userAnswers[idx].isCorrect) {
        correctCount++;
      }
    });

    const total = questions.length;
    const wrongCount = total - correctCount;
    const percentage = Math.round((correctCount / total) * 100);

    document.getElementById('result-score').textContent = `${correctCount} / ${total}`;
    document.getElementById('result-percentage').textContent = `${percentage}% de Aproveitamento`;
    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-correct').textContent = correctCount;
    document.getElementById('stat-wrong').textContent = wrongCount;

    const emojiEl = document.getElementById('result-emoji');
    if (percentage >= 80) emojiEl.textContent = '🏆';
    else if (percentage >= 60) emojiEl.textContent = '👍';
    else emojiEl.textContent = '📝';

    // Salva o relatório no banco de dados
    await saveEvaluationToDatabase({
      candidate_name: candidateName,
      score: correctCount,
      total: total,
      percentage: percentage,
      created_at: now.toISOString(),
      answers: questions.map((q, idx) => ({
        q_num: idx + 1,
        question: q.question,
        selected: userAnswers[idx] ? q.options[userAnswers[idx].selectedIndex] : 'Não respondida',
        correct: q.options[q.correctIndex],
        is_correct: userAnswers[idx] ? userAnswers[idx].isCorrect : false
      }))
    });

    // Revisão das Questões na Tela
    const reviewList = document.getElementById('result-review-list');
    reviewList.innerHTML = '<h3 style="font-size:16px; margin-bottom:12px; font-weight:700;">Revisão das Questões:</h3>';

    questions.forEach((q, idx) => {
      const userAns = userAnswers[idx];
      const isRight = userAns && userAns.isCorrect;
      const userChoiceText = userAns ? q.options[userAns.selectedIndex] : 'Não respondida';
      const correctChoiceText = q.options[q.correctIndex];

      const item = document.createElement('div');
      item.className = `review-item ${isRight ? 'correct' : 'wrong'}`;
      item.innerHTML = `
        <div class="review-q">#${idx + 1}: ${q.question}</div>
        <div class="review-ans">Resposta informada: <strong>${userChoiceText}</strong> ${isRight ? '✓' : '✕'}</div>
        ${!isRight ? `<div class="review-ans" style="color:var(--success);">Gabarito: <strong>${correctChoiceText}</strong></div>` : ''}
        ${q.explanation ? `<div class="review-ans" style="margin-top:4px; font-style:italic;">Explicação: ${q.explanation}</div>` : ''}
      `;
      reviewList.appendChild(item);
    });

    if (percentage >= 60) playSuccessSound();
  }

  // --- Função de Salvamento no Banco (Supabase + LocalStorage de Backup) ---
  async function saveEvaluationToDatabase(record) {
    // 1. Sempre salva no LocalStorage do Tablet como garantia offline
    try {
      const localData = JSON.parse(localStorage.getItem('garden_gold_evaluations') || '[]');
      localData.unshift(record);
      localStorage.setItem('garden_gold_evaluations', JSON.stringify(localData));
    } catch (e) {
      console.warn('Erro ao salvar localmente:', e);
    }

    // 2. Se o Supabase estiver conectado, envia para a Nuvem
    if (supabase) {
      cloudSyncStatus.textContent = 'Enviando avaliação para o banco de dados em nuvem...';
      try {
        const { error } = await supabase.from('avaliacoes').insert([{
          candidate_name: record.candidate_name,
          score: record.score,
          total: record.total,
          percentage: record.percentage,
          answers: record.answers,
          created_at: record.created_at
        }]);

        if (error) throw error;
        cloudSyncStatus.textContent = '✓ Avaliação gravada no Banco de Dados em Nuvem (Supabase)!';
        cloudSyncStatus.style.color = 'var(--success)';
      } catch (err) {
        console.error('Erro ao enviar para Supabase:', err);
        cloudSyncStatus.textContent = '⚠️ Gravado no tablet (offline). Não foi possível conectar ao banco em nuvem.';
        cloudSyncStatus.style.color = 'var(--warning)';
      }
    } else {
      cloudSyncStatus.textContent = 'ℹ️ Gravado no tablet. (Para sincronizar com a nuvem, configure o Supabase em config.js).';
      cloudSyncStatus.style.color = 'var(--text-dim)';
    }
  }

  // --- Painel de Relatórios do Administrador ---
  async function openAdminPanel() {
    const pin = prompt('Digite a senha de Administrador para acessar os relatórios:');
    const expectedPin = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.adminPin) ? window.SUPABASE_CONFIG.adminPin : '951233';

    if (pin !== expectedPin) {
      if (pin !== null) alert('Senha incorreta.');
      return;
    }

    adminModal.classList.add('active');
    await loadReportsData();
  }

  async function loadReportsData() {
    adminTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 24px;">Carregando registros...</td></tr>';
    let data = [];

    // Tenta buscar da nuvem primeiro (filtrando todos os registros internos __SYSTEM_*)
    if (supabase) {
      try {
        const { data: cloudData, error } = await supabase
          .from('avaliacoes')
          .select('*')
          .not('candidate_name', 'like', '__SYSTEM_%')
          .order('created_at', { ascending: false });

        if (!error && cloudData) {
          data = cloudData.filter(item => !String(item.candidate_name || '').startsWith('__SYSTEM_'));
        }
      } catch (e) {
        console.warn('Falha ao carregar do Supabase:', e);
      }
    }

    // Se a nuvem falhou ou não está configurada, usa o histórico local do tablet
    if (!data || data.length === 0) {
      data = JSON.parse(localStorage.getItem('garden_gold_evaluations') || '[]')
        .filter(item => !String(item.candidate_name || '').startsWith('__SYSTEM_'));
    }

    allEvaluationsCache = data;
    renderAdminTable(allEvaluationsCache);
  }

  function renderAdminTable(list) {
    adminTableBody.innerHTML = '';

    if (!list || list.length === 0) {
      adminTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 24px; color: var(--text-dim);">Nenhuma avaliação registrada até o momento.</td></tr>';
      adminTotalParticipants.textContent = '0';
      adminAverageScore.textContent = '0%';
      return;
    }

    adminTotalParticipants.textContent = list.length;
    const avg = Math.round(list.reduce((acc, curr) => acc + (curr.percentage || 0), 0) / list.length);
    adminAverageScore.textContent = `${avg}%`;

    list.forEach((item, index) => {
      const tr = document.createElement('tr');
      const dateStr = item.created_at ? new Date(item.created_at).toLocaleString('pt-BR') : '-';

      tr.innerHTML = `
        <td style="color: var(--text-muted); font-size: 13px;">${dateStr}</td>
        <td><strong>${item.candidate_name || 'Anônimo'}</strong></td>
        <td><span style="color: var(--primary); font-weight:700;">${item.score} / ${item.total}</span></td>
        <td>
          <span style="color: ${item.percentage >= 60 ? 'var(--success)' : 'var(--danger)'}; font-weight:700;">
            ${item.percentage}%
          </span>
        </td>
        <td>
          <button class="btn btn-secondary btn-sm" data-idx="${index}">
            🔍 Ver Questões
          </button>
        </td>
      `;

      tr.querySelector('button').addEventListener('click', () => openCandidateDetail(item));
      adminTableBody.appendChild(tr);
    });
  }

  // --- Visualizar Detalhes das Respostas do Candidato ---
  function openCandidateDetail(candidate) {
    currentSelectedCandidate = candidate;
    detailCandidateTitle.textContent = `Avaliação de: ${candidate.candidate_name}`;
    detailBody.innerHTML = `
      <div style="margin-bottom: 16px; padding: 12px; background: var(--bg-card-alt); border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
        <div><strong>Acertos:</strong> ${candidate.score} de ${candidate.total} (${candidate.percentage}%)</div>
        <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">Data: ${new Date(candidate.created_at).toLocaleString('pt-BR')}</div>
      </div>
      <h4 style="font-size: 14px; margin-bottom: 12px; font-weight:700;">Detalhamento Questão por Questão:</h4>
    `;

    if (candidate.answers && Array.isArray(candidate.answers)) {
      candidate.answers.forEach(ans => {
        const item = document.createElement('div');
        item.className = `review-item ${ans.is_correct ? 'correct' : 'wrong'}`;
        item.innerHTML = `
          <div class="review-q">Questão #${ans.q_num}: ${ans.question}</div>
          <div class="review-ans">Resposta marcada: <strong>${ans.selected}</strong> ${ans.is_correct ? '✓' : '✕'}</div>
          ${!ans.is_correct ? `<div class="review-ans" style="color:var(--success);">Gabarito correto: <strong>${ans.correct}</strong></div>` : ''}
        `;
        detailBody.appendChild(item);
      });
    } else {
      detailBody.innerHTML += '<div style="color: var(--text-dim);">Respostas detalhadas não disponíveis para este registro.</div>';
    }

    detailModal.classList.add('active');
  }

  // --- Exportar Relatório Geral Consolidado para PDF ---
  function exportGeneralReportsPdf() {
    if (!allEvaluationsCache || allEvaluationsCache.length === 0) {
      alert('Não há avaliações registradas para exportar.');
      return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
      window.print();
      return;
    }

    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const now = new Date();
      const dateStr = now.toLocaleDateString('pt-BR');
      const timeStr = now.toLocaleTimeString('pt-BR');

      // Cabeçalho Navy Garden Gold
      doc.setFillColor(15, 23, 42); // #0f172a
      doc.rect(0, 0, 210, 36, 'F');

      // Título Dourado Oficial
      doc.setTextColor(250, 204, 21); // #facc15
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('AVALIAÇÃO GARDEN GOLD', 14, 16);

      // Subtítulo
      doc.setTextColor(226, 232, 240);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('Relatório Consolidado de Desempenho e Avaliações de Alunos', 14, 24);

      // Metadados
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(8.5);
      doc.text(`Emitido em: ${dateStr} às ${timeStr} | Total: ${allEvaluationsCache.length} participante(s)`, 14, 31);

      // Cards Resumo de Estatísticas
      const total = allEvaluationsCache.length;
      const avg = Math.round(allEvaluationsCache.reduce((acc, curr) => acc + (curr.percentage || 0), 0) / total);
      const approvedCount = allEvaluationsCache.filter(item => (item.percentage || 0) >= 70).length;
      const approvedRate = Math.round((approvedCount / total) * 100);

      // Card 1: Total
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(14, 42, 58, 18, 2, 2, 'F');
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text('TOTAL DE AVALIAÇÕES', 18, 48);
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(String(total), 18, 56);

      // Card 2: Média
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(76, 42, 58, 18, 2, 2, 'F');
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text('MÉDIA GERAL', 80, 48);
      doc.setTextColor(202, 138, 4);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(`${avg}%`, 80, 56);

      // Card 3: Taxa de Aprovação (>= 70%)
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(138, 42, 58, 18, 2, 2, 'F');
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text('APROVAÇÃO (>= 70%)', 142, 48);
      doc.setTextColor(16, 185, 129);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(`${approvedCount} (${approvedRate}%)`, 142, 56);

      // Tabela de Dados
      const tableData = allEvaluationsCache.map((item, idx) => {
        const itemDate = item.created_at ? new Date(item.created_at).toLocaleString('pt-BR') : '-';
        const pct = item.percentage !== undefined ? item.percentage : Math.round(((item.score || 0) / (item.total || 1)) * 100);
        const status = pct >= 70 ? 'APROVADO' : 'EM ANÁLISE';
        const modeLabel = item.mode === 'study' ? 'Estudo' : 'Avaliação';
        return [
          String(idx + 1),
          itemDate,
          item.candidate_name || 'Anônimo',
          modeLabel,
          `${item.score} / ${item.total}`,
          `${pct}%`,
          status
        ];
      });

      doc.autoTable({
        startY: 66,
        head: [['#', 'Data / Hora', 'Nome do Candidato', 'Modo', 'Acertos', 'Aprov.', 'Situação']],
        body: tableData,
        theme: 'striped',
        styles: {
          font: 'helvetica',
          fontSize: 8.5,
          cellPadding: 3,
          overflow: 'linebreak'
        },
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [250, 204, 21],
          fontStyle: 'bold',
          halign: 'left'
        },
        columnStyles: {
          0: { cellWidth: 8, halign: 'center' },
          1: { cellWidth: 34 },
          2: { cellWidth: 54 },
          3: { cellWidth: 20 },
          4: { cellWidth: 20, halign: 'center' },
          5: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
          6: { cellWidth: 26, halign: 'center', fontStyle: 'bold' }
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        didParseCell: function(data) {
          if (data.section === 'body' && data.column.index === 6) {
            if (data.cell.raw === 'APROVADO') {
              data.cell.styles.textColor = [16, 185, 129];
            } else {
              data.cell.styles.textColor = [239, 68, 68];
            }
          }
        },
        margin: { left: 14, right: 14 }
      });

      // Rodapé
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Garden Gold Academia • Sistema de Gestão de Desempenho • Página ${i} de ${pageCount}`,
          14,
          290
        );
      }

      doc.save(`relatorio_geral_garden_gold_${Date.now()}.pdf`);
      playSuccessSound();
    } catch (err) {
      console.error('Erro ao gerar PDF geral:', err);
      alert('Houve um erro ao gerar o arquivo PDF. Tente novamente.');
    }
  }

  // --- Exportar Relatório Individual do Candidato para PDF ---
  function exportCandidatePdf(candidate) {
    if (!candidate) {
      alert('Nenhum candidato selecionado para exportação.');
      return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
      window.print();
      return;
    }

    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const candName = candidate.candidate_name || 'Candidato';
      const dateStr = candidate.created_at ? new Date(candidate.created_at).toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR');
      const pct = candidate.percentage !== undefined ? candidate.percentage : Math.round(((candidate.score || 0) / (candidate.total || 1)) * 100);
      const isApproved = pct >= 70;
      const statusText = isApproved ? 'APROVADO' : 'NÃO ATINGIU A MÉDIA MÍNIMA (70%)';

      // Top Banner
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, 210, 36, 'F');

      doc.setTextColor(250, 204, 21);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(17);
      doc.text('AVALIAÇÃO GARDEN GOLD', 14, 15);

      doc.setTextColor(226, 232, 240);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('Boletim Individual de Desempenho do Aluno / Candidato', 14, 23);

      doc.setTextColor(148, 163, 184);
      doc.setFontSize(8.5);
      doc.text(`Registro Oficial de Avaliação • Emitido em: ${new Date().toLocaleString('pt-BR')}`, 14, 30);

      // Box do Candidato
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(14, 42, 182, 30, 2, 2, 'F');
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(14, 42, 182, 30, 2, 2, 'S');

      // Nome do Candidato
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(`Candidato: ${candName}`, 20, 52);

      // Detalhes da Prova
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Data do Teste: ${dateStr}`, 20, 60);
      doc.text(`Modo Realizado: ${candidate.mode === 'study' ? 'Treino (Estudo)' : 'Avaliação Oficial'}`, 20, 66);

      // Pontuação em Destaque no Box
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(isApproved ? 16 : 225, isApproved ? 185 : 29, isApproved ? 129 : 72);
      doc.text(`${candidate.score} / ${candidate.total} (${pct}%)`, 130, 54);

      doc.setFontSize(8.5);
      doc.text(`Situação: ${statusText}`, 130, 63);

      // Tabela Detalhada de Respostas Questão por Questão
      const tableRows = [];
      if (candidate.answers && Array.isArray(candidate.answers) && candidate.answers.length > 0) {
        candidate.answers.forEach(ans => {
          tableRows.push([
            String(ans.q_num),
            ans.question || '',
            ans.selected || '',
            ans.correct || '',
            ans.is_correct ? 'CORRETO' : 'INCORRETO'
          ]);
        });
      }

      if (tableRows.length > 0) {
        doc.autoTable({
          startY: 78,
          head: [['#', 'Enunciado da Questão', 'Resposta Marcada', 'Gabarito Oficial', 'Resultado']],
          body: tableRows,
          theme: 'grid',
          styles: {
            font: 'helvetica',
            fontSize: 7.5,
            cellPadding: 2.5,
            overflow: 'linebreak'
          },
          headStyles: {
            fillColor: [15, 23, 42],
            textColor: [250, 204, 21],
            fontStyle: 'bold',
            halign: 'left'
          },
          columnStyles: {
            0: { cellWidth: 8, halign: 'center' },
            1: { cellWidth: 70 },
            2: { cellWidth: 42 },
            3: { cellWidth: 42 },
            4: { cellWidth: 20, halign: 'center', fontStyle: 'bold' }
          },
          didParseCell: function(data) {
            if (data.section === 'body' && data.column.index === 4) {
              if (data.cell.raw === 'CORRETO') {
                data.cell.styles.textColor = [16, 185, 129];
              } else {
                data.cell.styles.textColor = [239, 68, 68];
              }
            }
          },
          margin: { left: 14, right: 14 }
        });
      } else {
        doc.setFontSize(10);
        doc.setTextColor(148, 163, 184);
        doc.text('Detalhamento questão por questão não disponível para esta avaliação.', 14, 85);
      }

      // Rodapé
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Garden Gold Academia • Avaliação Oficial de Anatomia e Cinesiologia • Página ${i} de ${pageCount}`,
          14,
          290
        );
      }

      const safeName = candName.toLowerCase().replace(/[^a-z0-9]/g, '_');
      doc.save(`avaliacao_garden_gold_${safeName}.pdf`);
      playSuccessSound();
    } catch (err) {
      console.error('Erro ao gerar PDF do candidato:', err);
      alert('Erro ao gerar o PDF individual do aluno.');
    }
  }

  // --- Exportar Relatório do Candidato Atual da Tela de Resultados ---
  function exportCurrentCandidateResultPdf() {
    const candidateAnswers = [];
    questions.forEach((q, idx) => {
      const uAns = userAnswers[idx];
      candidateAnswers.push({
        q_num: idx + 1,
        question: q.question,
        selected: uAns !== undefined && uAns.selectedIndex !== undefined ? q.options[uAns.selectedIndex] : 'Em branco',
        correct: q.options[q.correctIndex],
        is_correct: uAns ? uAns.isCorrect : false
      });
    });

    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (userAnswers[idx] && userAnswers[idx].isCorrect) correctCount++;
    });

    const currentEval = {
      candidate_name: candidateName || 'Candidato',
      created_at: examStartTime ? examStartTime.toISOString() : new Date().toISOString(),
      score: correctCount,
      total: questions.length,
      percentage: Math.round((correctCount / questions.length) * 100),
      mode: mode,
      answers: candidateAnswers
    };

    exportCandidatePdf(currentEval);
  }

  // --- Exportar para Planilha Excel (CSV) ---
  function exportToCsv() {
    if (!allEvaluationsCache || allEvaluationsCache.length === 0) {
      alert('Não há dados para exportar.');
      return;
    }

    let csvContent = '\uFEFF'; // BOM para garantir acentos corretos no Excel brasileiro
    csvContent += 'Data;Nome do Candidato;Acertos;Total;Porcentagem\n';

    allEvaluationsCache.forEach(item => {
      const dateStr = item.created_at ? new Date(item.created_at).toLocaleString('pt-BR') : '';
      const name = (item.candidate_name || '').replace(/;/g, ' ');
      csvContent += `"${dateStr}";"${name}";"${item.score}";"${item.total}";"${item.percentage}%"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio_participantes_garden_gold_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // --- Voltar para a Tela Inicial com Segurança ---
  function goToHomeScreen() {
    const isQuizInProgress = quizArea && quizArea.style.display !== 'none';
    if (isQuizInProgress) {
      if (!confirm('Deseja sair da avaliação em andamento e voltar para a tela inicial? O progresso atual não será salvo.')) {
        return;
      }
    }

    if (adminModal) adminModal.classList.remove('active');
    if (detailModal) detailModal.classList.remove('active');
    if (importModal) importModal.classList.remove('active');
    if (lightbox) lightbox.classList.remove('active');

    playClickSound();
    resetForNewParticipant();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- Reiniciar para Novo Participante ---
  function resetForNewParticipant() {
    stopExamTimer();
    isShowingResults = false;
    candidateName = '';
    studentNameInput.value = '';
    currentIndex = 0;
    userAnswers = {};

    resultScreen.classList.remove('active');
    if (resultTimeoutBanner) resultTimeoutBanner.style.display = 'none';
    quizArea.style.display = 'none';
    quizTopBar.style.display = 'none';
    welcomeScreen.style.display = 'flex';

    setTimeout(() => studentNameInput.focus(), 200);
  }

  function restartCurrentQuiz() {
    const cfg = getActiveExamConfig();
    buildExamSessionQuestions();
    isShowingResults = false;
    examStartTime = new Date();
    currentIndex = 0;
    userAnswers = {};
    resultScreen.classList.remove('active');
    if (resultTimeoutBanner) resultTimeoutBanner.style.display = 'none';
    quizArea.style.display = 'grid';
    quizTopBar.style.display = 'flex';
    renderQuestion(currentIndex);
    updateScoreDisplay();
    startExamTimer(cfg.timeLimitMinutes);
  }

  // --- Lightbox Modal ---
  function openLightbox(src, caption) {
    lightboxImg.src = getRenderableMediaUrl(src);
    lightboxCaption.textContent = caption || 'Visualização da Imagem';
    lightbox.classList.add('active');
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    lightboxImg.src = '';
  }

  // --- Event Listeners ---
  function setupEventListeners() {
    formStartQuiz.addEventListener('submit', (e) => {
      e.preventDefault();
      handleStartQuiz();
    });

    btnPrev.addEventListener('click', () => {
      if (currentIndex > 0) {
        currentIndex--;
        renderQuestion(currentIndex);
        playClickSound();
      }
    });

    btnNext.addEventListener('click', () => {
      if (currentIndex < questions.length - 1) {
        currentIndex++;
        renderQuestion(currentIndex);
        playClickSound();
      } else {
        showResults();
      }
    });

    btnNewParticipant.addEventListener('click', resetForNewParticipant);
    btnRestart.addEventListener('click', restartCurrentQuiz);

    // Desbloqueio e Bloqueio do Aplicativo (Admin PIN)
    function handleUnlock() {
      const enteredPin = (appUnlockPin.value || '').trim();
      const expectedPin = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.adminPin) ? String(window.SUPABASE_CONFIG.adminPin).trim() : '951233';

      if (enteredPin === expectedPin) {
        sessionStorage.setItem('garden_gold_unlocked', 'true');
        appLockScreen.classList.add('unlocked');
        unlockError.style.display = 'none';
        appUnlockPin.value = '';
        playSuccessSound();
        tryEnableFullscreen();
        setTimeout(() => {
          if (studentNameInput) studentNameInput.focus();
        }, 250);
      } else {
        playErrorSound();
        unlockError.style.display = 'block';
        appUnlockPin.value = '';
        setTimeout(() => appUnlockPin.focus(), 100);
      }
    }

    const btnUnlockApp = document.getElementById('btn-unlock-app');
    if (btnUnlockApp) {
      btnUnlockApp.addEventListener('click', (e) => {
        e.preventDefault();
        handleUnlock();
      });
      btnUnlockApp.addEventListener('touchend', (e) => {
        e.preventDefault();
        handleUnlock();
      });
    }

    if (formUnlockApp) {
      formUnlockApp.addEventListener('submit', (e) => {
        e.preventDefault();
        handleUnlock();
      });
    }

    if (appUnlockPin) {
      appUnlockPin.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleUnlock();
        }
      });
    }

    btnLockApp.addEventListener('click', () => {
      stopExamTimer();
      sessionStorage.removeItem('garden_gold_unlocked');
      appLockScreen.classList.remove('unlocked');
      appUnlockPin.value = '';
      setTimeout(() => appUnlockPin.focus(), 250);
    });

    // Admin & Relatórios
    btnAdmin.addEventListener('click', openAdminPanel);
    adminModalClose.addEventListener('click', () => adminModal.classList.remove('active'));
    detailModalClose.addEventListener('click', () => detailModal.classList.remove('active'));
    btnRefreshReports.addEventListener('click', loadReportsData);
    btnExportCsv.addEventListener('click', exportToCsv);
    if (btnExportPdf) btnExportPdf.addEventListener('click', exportGeneralReportsPdf);
    if (btnExportCandidatePdf) {
      btnExportCandidatePdf.addEventListener('click', () => {
        if (currentSelectedCandidate) exportCandidatePdf(currentSelectedCandidate);
        else alert('Selecione um candidato para exportar.');
      });
    }
    if (btnExportResultPdf) {
      btnExportResultPdf.addEventListener('click', exportCurrentCandidateResultPdf);
    }

    adminSearch.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase().trim();
      const filtered = allEvaluationsCache.filter(item => 
        (item.candidate_name || '').toLowerCase().includes(query)
      );
      renderAdminTable(filtered);
    });

    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target === document.getElementById('lightbox-content')) {
        closeLightbox();
      }
    });

    btnToggleMode.addEventListener('click', () => {
      const pin = prompt('Digite a senha de administrador (951233) para alterar o modo:');
      const expectedPin = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.adminPin) ? window.SUPABASE_CONFIG.adminPin : '951233';

      if (pin !== expectedPin) {
        if (pin !== null && pin !== '') {
          playErrorSound();
          alert('Senha incorreta. Alteração de modo bloqueada.');
        }
        return;
      }

      mode = (mode === 'exam') ? 'study' : 'exam';
      updateModeDisplay();
      if (welcomeScreen.style.display === 'none') {
        renderQuestion(currentIndex);
      }
      playSuccessSound();
      alert(`Modo alterado com sucesso para: ${mode === 'exam' ? 'Modo Avaliação (resultado no final)' : 'Modo Estudo (feedback imediato)'}`);
    });

    btnSound.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      btnSound.style.opacity = soundEnabled ? '1' : '0.4';
      if (soundEnabled) playSuccessSound();
    });

    btnTheme.addEventListener('click', () => {
      document.body.classList.toggle('light-theme');
      localStorage.setItem('quiz_theme', document.body.classList.contains('light-theme') ? 'light' : 'dark');
    });

    if (localStorage.getItem('quiz_theme') === 'light') {
      document.body.classList.add('light-theme');
    }

    btnFullscreen.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      }
    });

    // Botões Voltar para a Tela Inicial
    if (btnGoHome) btnGoHome.addEventListener('click', goToHomeScreen);
    if (btnQuizHome) btnQuizHome.addEventListener('click', goToHomeScreen);
    if (brandHomeLink) brandHomeLink.addEventListener('click', goToHomeScreen);

    // Gerenciador de Blocos, Provas e Questões (Manual + Imagens + JSON + Nuvem)
    if (btnImportJson && importModal) {
      btnImportJson.addEventListener('click', async () => {
        const pin = prompt('Digite a senha de Administrador para gerenciar as provas e questões:');
        const expectedPin = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.adminPin) ? window.SUPABASE_CONFIG.adminPin : '951233';
        if (pin !== expectedPin) {
          if (pin !== null && pin !== '') {
            playErrorSound();
            alert('Senha incorreta. Acesso ao gerenciador de questões bloqueado.');
          }
          return;
        }

        if (importStatusMsg) {
          importStatusMsg.className = 'import-status';
          importStatusMsg.textContent = '';
        }
        if (jsonPasteInput) jsonPasteInput.value = '';
        importModal.classList.add('active');

        // Atualiza da nuvem ao abrir para garantir sincronização entre PC e tablets
        const latestCloud = await CloudQuizSync.loadBank();
        if (latestCloud && Array.isArray(latestCloud.blocks) && latestCloud.blocks.length > 0) {
          quizBank = latestCloud;
          if (quizBank.activeBlockId !== ALL_BLOCKS_ID && !quizBank.blocks.some(b => b.id === quizBank.activeBlockId)) {
            quizBank.activeBlockId = quizBank.blocks[0].id;
          }
          if (!quizBank.blocks.some(b => b.id === qmSelectedBlockId)) {
            qmSelectedBlockId = quizBank.activeBlockId === ALL_BLOCKS_ID ? quizBank.blocks[0].id : quizBank.activeBlockId;
          }
          await QuestionDB.saveBank(quizBank);
          buildExamSessionQuestions();
          updateQuestionsCountUI(true);
        }

        if (qmEditingIndex === null) {
          renderQmImagesPreview();
          renderQmOptionsEditor();
        }
        if (!cloudSyncInFlight) {
          setSyncPillState('synced', '☁️ Sincronizado');
        }
        renderQmBlocksUI();
        renderQmQuestionsList();
        updateQmEditorButtons();
        switchQmTab('blocks');
      });
    }

    // Controles de Blocos / Prova Ativa / Limite / Ordem Aleatória
    if (qmActiveExamSelect) {
      qmActiveExamSelect.addEventListener('change', async (e) => {
        quizBank.activeBlockId = e.target.value;
        if (quizBank.activeBlockId !== ALL_BLOCKS_ID) {
          qmSelectedBlockId = quizBank.activeBlockId;
        }
        playClickSound();
        const cfg = getActiveExamConfig();
        await persistBankAndRefresh(`✓ Prova ativa alterada para "${cfg.name}".`);
      });
    }

    if (qmActiveLimit) {
      qmActiveLimit.addEventListener('change', async (e) => {
        const val = Math.max(0, parseInt(e.target.value, 10) || 0);
        e.target.value = String(val);
        if (quizBank.activeBlockId === ALL_BLOCKS_ID) {
          quizBank.mixLimit = val;
        } else {
          const activeBlk = getBlockById(quizBank.activeBlockId);
          if (activeBlk) activeBlk.questionLimit = val;
        }
        playClickSound();
        await persistBankAndRefresh(`✓ Limite atualizado para ${val === 0 ? 'todas as questões' : val + ' questões por aluno'}.`);
      });
    }

    if (qmActiveShuffle) {
      qmActiveShuffle.addEventListener('change', async (e) => {
        const checked = !!e.target.checked;
        if (quizBank.activeBlockId === ALL_BLOCKS_ID) {
          quizBank.mixShuffle = checked;
        } else {
          const activeBlk = getBlockById(quizBank.activeBlockId);
          if (activeBlk) activeBlk.shuffleQuestions = checked;
        }
        playClickSound();
        await persistBankAndRefresh(`✓ Ordem das questões: ${checked ? 'Aleatória (sem repetição)' : 'Fixa'}.`);
      });
    }

    async function applyActiveTimeLimit(minutesVal) {
      const val = Math.max(0, Math.min(240, parseInt(minutesVal, 10) || 0));
      if (qmActiveTimeLimit) qmActiveTimeLimit.value = String(val);
      if (quizBank.activeBlockId === ALL_BLOCKS_ID) {
        quizBank.mixTimeLimitMinutes = val;
      } else {
        const activeBlk = getBlockById(quizBank.activeBlockId);
        if (activeBlk) activeBlk.timeLimitMinutes = val;
      }
      playClickSound();
      const msg = val === 0
        ? '✓ Timer desativado (prova sem limite de tempo).'
        : `✓ Timer configurado para ${val} minuto${val === 1 ? '' : 's'} (entrega automática ao encerrar).`;
      await persistBankAndRefresh(msg);
    }

    if (qmActiveTimeLimit) {
      qmActiveTimeLimit.addEventListener('change', (e) => {
        applyActiveTimeLimit(e.target.value);
      });
    }

    qmTimerPresets.forEach(btn => {
      btn.addEventListener('click', () => {
        applyActiveTimeLimit(btn.dataset.minutes);
      });
    });

    if (btnQmCreateBlock && qmNewBlockName) {
      const createNewBlock = async () => {
        const name = (qmNewBlockName.value || '').trim();
        if (!name) {
          playErrorSound();
          showImportStatus('✕ Digite o nome do novo bloco (ex: Avaliação de Dezembro).', true);
          qmNewBlockName.focus();
          return;
        }
        const newId = `blk_${Date.now()}`;
        quizBank.blocks.push({
          id: newId,
          name,
          questionLimit: 12,
          shuffleQuestions: true,
          timeLimitMinutes: 0,
          questions: []
        });
        qmSelectedBlockId = newId;
        qmNewBlockName.value = '';
        resetQmEditorForm();
        playSuccessSound();
        await persistBankAndRefresh(`✓ Bloco "${name}" criado! Clique em "➕ Questões" para cadastrar as perguntas dele.`, false);
      };

      btnQmCreateBlock.addEventListener('click', createNewBlock);
      qmNewBlockName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          createNewBlock();
        }
      });
    }

    // Sincronização dos seletores de bloco nas abas Editor, Lista e JSON
    function handleSelectBlockChange(newBlockId) {
      qmSelectedBlockId = newBlockId;
      if (qmListSearch) qmListSearch.value = '';
      qmListFilter = 'all';
      qmFilterChips.forEach(c => c.classList.toggle('active', c.dataset.filter === 'all'));
      resetQmEditorForm();
      renderQmBlocksUI();
      renderQmQuestionsList();
      updateQuestionsCountUI(isUsingCustomBank);
    }

    if (qmEditorBlockSelect) {
      qmEditorBlockSelect.addEventListener('change', (e) => handleSelectBlockChange(e.target.value));
    }
    if (qmListBlockSelect) {
      qmListBlockSelect.addEventListener('change', (e) => handleSelectBlockChange(e.target.value));
    }
    if (qmJsonBlockSelect) {
      qmJsonBlockSelect.addEventListener('change', (e) => handleSelectBlockChange(e.target.value));
    }

    if (btnExportFullBackup) {
      btnExportFullBackup.addEventListener('click', downloadFullBackupJson);
    }

    qmTabs.forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        switchQmTab(tabBtn.dataset.tab);
      });
    });

    // Helper para anexar arquivos de imagem/GIF (usado por clique, arrastar e soltar, e Ctrl+V)
    async function attachMediaFiles(fileList) {
      const files = Array.from(fileList || []).filter(f => f && (f.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(f.name || '')));
      if (files.length === 0) return;

      showImportStatus(`Processando ${files.length} mídia(s)...`, false);
      let gifCount = 0;
      let imgCount = 0;
      for (const file of files) {
        try {
          const processedDataUrl = await compressImageFile(file);
          if (isGifSource(processedDataUrl)) gifCount++;
          else imgCount++;
          qmDraftImages.push({ src: processedDataUrl, caption: '' });
        } catch (err) {
          console.warn('Erro ao processar imagem/GIF:', err);
        }
      }
      renderQmImagesPreview();
      const parts = [];
      if (gifCount > 0) parts.push(`${gifCount} GIF(s) animado(s)`);
      if (imgCount > 0) parts.push(`${imgCount} imagem(ns)`);
      playSuccessSound();
      showImportStatus(`✓ Anexado: ${parts.join(' e ')}. Clique em Salvar para gravar.`, false);
    }

    if (btnQmAddImages && qmImageInput) {
      btnQmAddImages.addEventListener('click', () => {
        qmImageInput.value = '';
        qmImageInput.click();
      });

      qmImageInput.addEventListener('change', async (e) => {
        await attachMediaFiles(e.target.files);
        qmImageInput.value = '';
      });
    }

    // Arrastar e soltar imagens/GIFs direto na área de prévia do editor
    if (qmImagesPreview) {
      qmImagesPreview.addEventListener('dragover', (e) => {
        e.preventDefault();
        qmImagesPreview.classList.add('dragover');
      });
      qmImagesPreview.addEventListener('dragleave', () => {
        qmImagesPreview.classList.remove('dragover');
      });
      qmImagesPreview.addEventListener('drop', async (e) => {
        e.preventDefault();
        qmImagesPreview.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          await attachMediaFiles(e.dataTransfer.files);
        }
      });
    }

    // Colar print / imagem direto com Ctrl+V quando estiver no editor de questões
    document.addEventListener('paste', async (e) => {
      const editorPanel = document.getElementById('qm-panel-editor');
      if (!importModal || !importModal.classList.contains('active') || !editorPanel || !editorPanel.classList.contains('active')) {
        return;
      }
      const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
      const imageFiles = items
        .filter(item => item.kind === 'file' && item.type.startsWith('image/'))
        .map(item => item.getAsFile())
        .filter(Boolean);
      if (imageFiles.length > 0) {
        e.preventDefault();
        await attachMediaFiles(imageFiles);
      }
    });

    // Barra rápida de navegação no editor (Anterior / Pular para / Próxima)
    if (btnQmPrevQ) {
      btnQmPrevQ.addEventListener('click', () => {
        const blk = getSelectedBlock();
        if (!blk || !blk.questions || blk.questions.length === 0) return;
        if (qmEditingIndex === null) {
          loadQuestionIntoEditor(blk.questions.length - 1);
        } else if (qmEditingIndex > 0) {
          loadQuestionIntoEditor(qmEditingIndex - 1);
        }
      });
    }

    if (btnQmNextQ) {
      btnQmNextQ.addEventListener('click', () => {
        const blk = getSelectedBlock();
        if (!blk || !blk.questions || blk.questions.length === 0) return;
        if (qmEditingIndex !== null && qmEditingIndex < blk.questions.length - 1) {
          loadQuestionIntoEditor(qmEditingIndex + 1);
        } else {
          resetQmEditorForm();
          setTimeout(() => qmQuestionText && qmQuestionText.focus(), 60);
        }
      });
    }

    if (qmJumpSelect) {
      qmJumpSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === '__NEW__') {
          resetQmEditorForm();
          setTimeout(() => qmQuestionText && qmQuestionText.focus(), 60);
        } else {
          const idx = parseInt(val, 10);
          if (!isNaN(idx)) loadQuestionIntoEditor(idx);
        }
      });
    }

    // Busca rápida e filtros na aba Cadastradas
    if (qmListSearch) {
      qmListSearch.addEventListener('input', () => {
        renderQmQuestionsList();
      });
    }

    qmFilterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        qmListFilter = chip.dataset.filter || 'all';
        qmFilterChips.forEach(c => c.classList.toggle('active', c === chip));
        renderQmQuestionsList();
      });
    });

    // Tentar sincronizar novamente clicando na pílula se houver erro
    if (qmSyncPill) {
      qmSyncPill.addEventListener('click', () => {
        if (qmSyncPill.classList.contains('error')) {
          queueCloudSync();
        }
      });
    }

    if (btnQmAddImageUrl) {
      btnQmAddImageUrl.addEventListener('click', () => {
        const url = prompt('Cole o link direto da imagem ou GIF (ex: https://.../exercicio.gif):');
        if (!url || !url.trim()) return;
        const cleanUrl = url.trim();
        if (!/^https?:\/\//i.test(cleanUrl) && !/^data:image\//i.test(cleanUrl) && !/^images\//i.test(cleanUrl)) {
          playErrorSound();
          showImportStatus('✕ Link inválido. Cole um endereço começando com https:// ou http://.', true);
          return;
        }
        qmDraftImages.push({ src: cleanUrl, caption: '' });
        renderQmImagesPreview();
        playSuccessSound();
        showImportStatus('✓ Mídia adicionada por link com sucesso!', false);
      });
    }

    if (btnQmAddOption) {
      btnQmAddOption.addEventListener('click', () => {
        syncDraftOptionsFromDom();
        if (qmDraftOptions.length < 6) {
          qmDraftOptions.push('');
          renderQmOptionsEditor();
        }
      });
    }

    if (qmQuestionForm) {
      qmQuestionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleSaveManualQuestion('next');
      });
    }

    if (btnQmSaveSecondary) {
      btnQmSaveSecondary.addEventListener('click', () => {
        handleSaveManualQuestion('list');
      });
    }

    if (btnQmCancelEdit) {
      btnQmCancelEdit.addEventListener('click', () => {
        const prevIdx = qmEditingIndex;
        resetQmEditorForm();
        if (importStatusMsg) {
          importStatusMsg.className = 'import-status';
          importStatusMsg.textContent = '';
        }
        if (prevIdx !== null) {
          scrollToQuestionInList(prevIdx);
        }
      });
    }

    if (btnQmNewFromList) {
      btnQmNewFromList.addEventListener('click', () => {
        resetQmEditorForm();
        switchQmTab('editor');
        setTimeout(() => qmQuestionText && qmQuestionText.focus(), 100);
      });
    }

    if (btnQmExportAll) {
      btnQmExportAll.addEventListener('click', downloadTemplateJson);
    }

    if (btnQmClearAll) {
      btnQmClearAll.addEventListener('click', async () => {
        const blk = getSelectedBlock();
        if (!blk) return;
        if (!confirm(`Tem certeza que deseja apagar TODAS as questões do bloco "${blk.name}"?`)) return;
        blk.questions = [];
        resetQmEditorForm();
        playClickSound();
        await persistBankAndRefresh(`✓ Bloco "${blk.name}" limpo! Agora você pode adicionar suas novas questões.`);
      });
    }

    const tryCloseImportModal = () => {
      if (cloudSyncInFlight) {
        if (!confirm('A sincronização com a nuvem ainda está enviando seus arquivos (ex: GIF grande). Deseja fechar a janela mesmo assim? O envio continuará em segundo plano.')) {
          return;
        }
      }
      importModal.classList.remove('active');
    };

    if (importModalClose && importModal) {
      importModalClose.addEventListener('click', tryCloseImportModal);
      importModal.addEventListener('click', (e) => {
        if (e.target === importModal) tryCloseImportModal();
      });
    }

    if (importDropzone && fileLoader) {
      importDropzone.addEventListener('click', (e) => {
        if (e.target !== btnChooseJsonFile) {
          fileLoader.value = '';
          fileLoader.click();
        }
      });

      importDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        importDropzone.classList.add('dragover');
      });

      importDropzone.addEventListener('dragleave', () => {
        importDropzone.classList.remove('dragover');
      });

      importDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        importDropzone.classList.remove('dragover');
        const file = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files[0] : null;
        if (file) handleImportFile(file);
      });
    }

    if (btnChooseJsonFile && fileLoader) {
      btnChooseJsonFile.addEventListener('click', (e) => {
        e.stopPropagation();
        fileLoader.value = '';
        fileLoader.click();
      });
    }

    if (fileLoader) {
      fileLoader.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        handleImportFile(file);
        fileLoader.value = '';
      });
    }

    if (btnImportPastedJson && jsonPasteInput) {
      btnImportPastedJson.addEventListener('click', () => {
        handleImportRawText(jsonPasteInput.value);
      });
    }

    if (btnDownloadTemplateJson) {
      btnDownloadTemplateJson.addEventListener('click', downloadTemplateJson);
    }

    if (btnRestoreDefaultQuestions) {
      btnRestoreDefaultQuestions.addEventListener('click', async () => {
        if (!confirm('Restaurar as 12 questões padrão de Anatomia e Cinesiologia em todos os aparelhos?')) return;
        await CloudQuizSync.clearBank();
        await QuestionDB.clear();
        await loadQuestions(true);
        resetQmEditorForm();
        renderQmBlocksUI();
        renderQmQuestionsList();
        resetForNewParticipant();
        playSuccessSound();
        showImportStatus(`✓ Questões padrão restauradas na nuvem e neste aparelho (${questions.length} questões).`, false);
      });
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
