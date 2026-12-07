const API_BASE = 'http://localhost:8080/darija-translator/api/translator';

const SPEECH_LANGS = {
  '': 'en-US',
  English: 'en-US',
  French: 'fr-FR',
  Spanish: 'es-ES',
};

// Views & auth elements
const micNotice = document.getElementById('micNotice');
const loginView = document.getElementById('loginView');
const appView = document.getElementById('appView');
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('usernameInput');
const passwordInput = document.getElementById('passwordInput');
const loginBtn = document.getElementById('loginBtn');
const loginError = document.getElementById('loginError');
const userLabel = document.getElementById('userLabel');
const logoutBtn = document.getElementById('logoutBtn');

// Translator elements
const inputText = document.getElementById('inputText');
const translateBtn = document.getElementById('translateBtn');
const micBtn = document.getElementById('micBtn');
const resultCard = document.getElementById('resultCard');
const resultText = document.getElementById('resultText');
const speakBtn = document.getElementById('speakBtn');
const copyBtn = document.getElementById('copyBtn');
const errorBox = document.getElementById('error');
const pills = document.querySelectorAll('.pill');

let authHeader = null;
let authUser = '';
let sourceLang = '';
let recognition = null;
let isListening = false;

// --- 1. One-time mic permission helper (Chrome blocks mic popups inside Side Panel) ---
if (new URLSearchParams(location.search).get('grantMic') === '1') {
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then((stream) => {
      stream.getTracks().forEach((t) => t.stop());
      micNotice.textContent = 'Microphone enabled! Close this tab and use the Side Panel.';
      micNotice.classList.remove('hidden');
    })
    .catch(() => {
      micNotice.textContent = 'Microphone permission was denied.';
      micNotice.classList.remove('hidden');
    });
}

// --- 2. Authentication (WildFly Basic Auth + chrome.storage.session) ---
function showLoginView(message = '') {
  appView.classList.add('hidden');
  loginView.classList.remove('hidden');
  if (message) {
    loginError.textContent = message;
    loginError.classList.remove('hidden');
  } else {
    loginError.classList.add('hidden');
  }
  usernameInput.focus();
}

function showAppView() {
  userLabel.textContent = authUser;
  loginView.classList.add('hidden');
  appView.classList.remove('hidden');
  checkPendingTranslation();
}

// Restore existing session when Side Panel opens
chrome.storage.session.get(['authHeader', 'authUser'], (stored) => {
  if (stored.authHeader && stored.authUser) {
    authHeader = stored.authHeader;
    authUser = stored.authUser;
    showAppView();
  } else {
    showLoginView();
  }
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = usernameInput.value.trim();
  const pass = passwordInput.value;

  if (!user || !pass) {
    showLoginView('Please enter both username and password.');
    return;
  }

  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in...';
  loginError.classList.add('hidden');

  try {
    const header = 'Basic ' + btoa(`${user}:${pass}`);
    const res = await fetch(`${API_BASE}/health`, {
      method: 'GET',
      headers: { Authorization: header },
    });

    if (res.status === 401) {
      showLoginView('Invalid username or password.');
      return;
    }
    if (!res.ok) {
      showLoginView(`Authentication failed (HTTP ${res.status}).`);
      return;
    }

    authHeader = header;
    authUser = user;
    passwordInput.value = '';
    await chrome.storage.session.set({ authHeader: header, authUser: user });
    showAppView();
  } catch (err) {
    showLoginView('Could not connect to WildFly server.');
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Sign In';
  }
});

async function handleLogout(expiredMessage = '') {
  stopSpeaking();
  if (isListening && recognition) recognition.stop();
  authHeader = null;
  authUser = '';
  passwordInput.value = '';
  hideMessages();
  await chrome.storage.session.remove(['authHeader', 'authUser']);
  showLoginView(expiredMessage);
}

logoutBtn.addEventListener('click', () => handleLogout());

// --- 3. Language pills ---
pills.forEach((pill) => {
  pill.addEventListener('click', () => {
    pills.forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    sourceLang = pill.dataset.lang;
  });
});

translateBtn.addEventListener('click', () => handleTranslate(false));

// --- 4. Translation (WildFly REST API) ---
async function handleTranslate(autoSpeak = false) {
  if (!authHeader) {
    showLoginView();
    return;
  }

  const text = inputText.value.trim();
  if (!text) {
    showError('Type, speak, or select something to translate.');
    return;
  }

  translateBtn.disabled = true;
  translateBtn.textContent = 'Translating...';
  hideMessages();

  try {
    const payload = sourceLang ? { text, sourceLang } : { text };

    const res = await fetch(`${API_BASE}/translate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
      handleLogout('Session expired or invalid credentials. Please sign in again.');
      return;
    }

    const data = await res.json();
    if (!res.ok) {
      showError(data.message || `Error ${res.status}`);
      return;
    }

    resultText.textContent = data.translatedText;
    resultCard.classList.remove('hidden');

    // Voice-to-voice: read the Darija translation aloud automatically
    if (autoSpeak) speakText(data.translatedText);
  } catch (err) {
    showError('Could not connect to WildFly. Make sure the server is running.');
  } finally {
    translateBtn.disabled = false;
    translateBtn.textContent = 'Translate';
  }
}

// --- 5. Speech-to-Text (Microphone -> Translate -> Speak) ---
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

micBtn.addEventListener('click', () => {
  if (!SpeechRecognition) {
    showError('Speech recognition is not supported in this browser.');
    return;
  }

  if (isListening) {
    recognition.stop();
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = SPEECH_LANGS[sourceLang] || 'en-US';
  recognition.interimResults = false;

  recognition.onstart = () => {
    isListening = true;
    micBtn.classList.add('listening');
    micBtn.textContent = '⏹️ Stop';
    hideMessages();
  };

  recognition.onresult = (event) => {
    const spoken = event.results[0][0].transcript;
    inputText.value = spoken;
    handleTranslate(true);
  };

  recognition.onerror = (event) => {
    if (event.error === 'not-allowed') {
      chrome.tabs.create({ url: chrome.runtime.getURL('sidepanel.html?grantMic=1') });
      showError('Allow microphone access in the opened tab, then click Speak again.');
    } else if (event.error !== 'aborted') {
      showError(`Speech error: ${event.error}`);
    }
  };

  recognition.onend = () => {
    isListening = false;
    micBtn.classList.remove('listening');
    micBtn.textContent = '🎙️ Speak';
  };

  recognition.start();
});

// --- 6. Read Aloud (Text-to-Speech) & Copy ---
let currentAudio = null;
let stopRequested = false;

function stopSpeaking() {
  stopRequested = true;
  speechSynthesis.cancel();
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  speakBtn.textContent = '🔊 Read Aloud';
}

speakBtn.addEventListener('click', () => {
  if (speechSynthesis.speaking || currentAudio) {
    stopSpeaking();
    return;
  }
  speakText(resultText.textContent);
});

async function speakText(text) {
  if (!text) return;
  stopSpeaking();
  stopRequested = false;

  // Use a native Arabic voice if available
  const arabicVoice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('ar'));
  if (arabicVoice) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = arabicVoice;
    utterance.lang = arabicVoice.lang;
    utterance.onstart = () => (speakBtn.textContent = '⏹️ Stop');
    utterance.onend = () => (speakBtn.textContent = '🔊 Read Aloud');
    utterance.onerror = () => (speakBtn.textContent = '🔊 Read Aloud');
    speechSynthesis.speak(utterance);
    return;
  }

  // Fallback: fetch Arabic MP3 audio directly
  speakBtn.textContent = '⏹️ Stop';
  try {
    for (const chunk of splitText(text, 180)) {
      if (stopRequested) break;
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&q=${encodeURIComponent(chunk)}`;
      const res = await fetch(url, { referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const blobUrl = URL.createObjectURL(await res.blob());
      await playAudio(blobUrl);
      URL.revokeObjectURL(blobUrl);
    }
  } catch (err) {
    if (!stopRequested) showError('Could not play audio. Check your internet connection.');
  } finally {
    currentAudio = null;
    speakBtn.textContent = '🔊 Read Aloud';
  }
}

function playAudio(url) {
  return new Promise((resolve, reject) => {
    if (stopRequested) return resolve();
    const audio = new Audio(url);
    currentAudio = audio;
    audio.onended = resolve;
    audio.onpause = resolve;
    audio.onerror = reject;
    audio.play().catch(reject);
  });
}

function splitText(text, maxLen) {
  const chunks = [];
  let current = '';
  for (const word of text.split(/\s+/)) {
    if ((current + ' ' + word).trim().length > maxLen) {
      if (current) chunks.push(current);
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

copyBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(resultText.textContent);
  copyBtn.textContent = 'Copied!';
  setTimeout(() => (copyBtn.textContent = 'Copy'), 1200);
});

// --- 7. Right-click selection from background.js ---
function applyIncomingText(data) {
  if (!data || !data.text || !authHeader) return;
  inputText.value = data.text;
  chrome.storage.local.remove('pendingTranslation');
  handleTranslate(false);
}

function checkPendingTranslation() {
  chrome.storage.local.get('pendingTranslation', ({ pendingTranslation }) => {
    applyIncomingText(pendingTranslation);
  });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.pendingTranslation?.newValue) {
    applyIncomingText(changes.pendingTranslation.newValue);
  }
});

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('hidden');
}

function hideMessages() {
  stopSpeaking();
  errorBox.classList.add('hidden');
  resultCard.classList.add('hidden');
}