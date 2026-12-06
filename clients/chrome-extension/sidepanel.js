const API_URL = 'http://localhost:8080/darija-translator/api/translator/translate';
const AUTH = 'Basic ' + btoa('wisd:wisd2026');

const SPEECH_LANGS = {
  '': 'en-US',
  English: 'en-US',
  French: 'fr-FR',
  Spanish: 'es-ES',
};

const inputText = document.getElementById('inputText');
const translateBtn = document.getElementById('translateBtn');
const micBtn = document.getElementById('micBtn');
const resultCard = document.getElementById('resultCard');
const resultText = document.getElementById('resultText');
const speakBtn = document.getElementById('speakBtn');
const copyBtn = document.getElementById('copyBtn');
const errorBox = document.getElementById('error');
const pills = document.querySelectorAll('.pill');

let sourceLang = '';
let recognition = null;
let isListening = false;

// --- 1. One-time mic permission helper (Chrome blocks mic popups inside Side Panel) ---
if (new URLSearchParams(location.search).get('grantMic') === '1') {
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then((stream) => {
      stream.getTracks().forEach((t) => t.stop());
      resultText.textContent = 'Microphone enabled! Close this tab and use the Side Panel.';
      resultText.style.direction = 'ltr';
      resultText.style.textAlign = 'left';
      resultCard.style.display = 'block';
    })
    .catch(() => showError('Microphone permission was denied.'));
}

// --- 2. Language pills ---
pills.forEach((pill) => {
  pill.addEventListener('click', () => {
    pills.forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    sourceLang = pill.dataset.lang;
  });
});

translateBtn.addEventListener('click', () => handleTranslate(false));

// --- 3. Translation (WildFly REST API) ---
async function handleTranslate(autoSpeak = false) {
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

    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: AUTH,
      },
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
      showError('401 Unauthorized: Check username and password.');
      return;
    }

    const data = await res.json();
    if (!res.ok) {
      showError(data.message || `Error ${res.status}`);
      return;
    }

    resultText.textContent = data.translatedText;
    resultCard.style.display = 'block';

    // Voice-to-voice: read the Darija translation aloud automatically
    if (autoSpeak) speakText(data.translatedText);
  } catch (err) {
    showError('Could not connect to WildFly. Make sure the server is running.');
  } finally {
    translateBtn.disabled = false;
    translateBtn.textContent = 'Translate';
  }
}

// --- 4. Speech-to-Text (Microphone -> Translate -> Speak) ---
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
    handleTranslate(true); // autoSpeak = true for voice-to-voice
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

// --- 5. Read Aloud (Text-to-Speech) & Copy ---
// --- 5. Read Aloud (Text-to-Speech) & Copy ---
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

  // 1. Use a native Arabic voice if the OS/browser provides one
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

  // 2. Portable fallback: fetch Arabic MP3 audio directly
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

// --- 6. Right-click selection from background.js ---
function applyIncomingText(data) {
  if (!data || !data.text) return;
  inputText.value = data.text;
  chrome.storage.local.remove('pendingTranslation');
  handleTranslate(false);
}

chrome.storage.local.get('pendingTranslation', ({ pendingTranslation }) => {
  applyIncomingText(pendingTranslation);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.pendingTranslation?.newValue) {
    applyIncomingText(changes.pendingTranslation.newValue);
  }
});

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.style.display = 'block';
}

function hideMessages() {
  speechSynthesis.cancel();
  speakBtn.textContent = '🔊 Read Aloud';
  errorBox.style.display = 'none';
  resultCard.style.display = 'none';
}