const WORKER_URL = 'https://hexbot.bautilongo10.workers.dev';

// Language management
const TRANSLATIONS = {
    es: {
        'later': 'Después',
        'convert': 'Convertir',
        'invalid_url': 'URL inválida!',
        'empty_input': 'Por favor ingresá una URL',
        'converting': 'Converting...'
    },
    en: {
        'later': 'Later',
        'convert': 'Convert',
        'invalid_url': 'Invalid URL!',
        'empty_input': 'Please enter a URL',
        'converting': 'Converting...'
    }
};

let currentLang = localStorage.getItem('hexbot-lang') || 'es';

function setLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('hexbot-lang', lang);
    
    // Update all elements with data attributes
    document.querySelectorAll('[data-en][data-es]').forEach(el => {
        const textOnly = lang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-es');
        // Preserve any child nodes (like SVGs)
        const childNodes = Array.from(el.childNodes).filter(node => node.nodeType !== 3);
        el.textContent = textOnly;
        childNodes.forEach(child => el.appendChild(child));
    });
    
    // Update button text
    document.getElementById('convertBtn').setAttribute('data-convert', TRANSLATIONS[lang]['convert']);
    document.getElementById('modalDismiss').setAttribute('data-dismiss', TRANSLATIONS[lang]['later']);
    
    // Update placeholder
    const placeholder = lang === 'en' 
        ? 'https://steamcommunity.com/profiles/...' 
        : 'https://steamcommunity.com/profiles/...';
    document.getElementById('steamInput').placeholder = placeholder;
    
    // Update language toggle button
    const toggleBtn = document.getElementById('langToggle');
    toggleBtn.textContent = lang === 'es' ? '🇬🇧 EN' : '🇪🇸 ES';
}

// Initialize language on page load
document.addEventListener('DOMContentLoaded', function() {
    setLanguage(currentLang);
    
    const hasVisited = localStorage.getItem('hexbot-visited');
    if (!hasVisited) {
        document.getElementById('welcomeModal').classList.add('show');
        localStorage.setItem('hexbot-visited', 'true');
    }
});

// Language toggle button
document.getElementById('langToggle').addEventListener('click', function() {
    const newLang = currentLang === 'es' ? 'en' : 'es';
    setLanguage(newLang);
});

document.getElementById('modalDismiss').addEventListener('click', function() {
    document.getElementById('welcomeModal').classList.remove('show');
});

document.getElementById('modalPrimary').addEventListener('click', function(e) {
    document.getElementById('welcomeModal').classList.remove('show');
});

async function steamUrlToHex(steamUrl) {
  const cleanUrl = steamUrl.trim().split('?')[0].replace(/\/+$/, '');
  const match = cleanUrl.match(/https:\/\/steamcommunity\.com\/(profiles|id)\/([\w\d_-]+)/);

  if (!match) {
    return null;
  }

  const [, urlType, identifier] = match;

  if (urlType === 'profiles') {
    return convertSteamIdToHex(identifier);
  }

  if (urlType === 'id') {
    const steamId = await getSteamIdFromVanity(identifier);
    return steamId ? convertSteamIdToHex(steamId) : null;
  }

  return null;
}

function convertSteamIdToHex(steamId) {
  const digits = steamId.match(/\d+/);
  if (!digits) {
    return null;
  }
  return BigInt(digits[0]).toString(16).toLowerCase();
}

async function getSteamIdFromVanity(vanityUrl) {
  try {
    const response = await fetch(`${WORKER_URL}/?vanity=${encodeURIComponent(vanityUrl)}`);
    if (!response.ok) return null;

    const data = await response.json();
    return data?.response?.success === 1 ? data.response.steamid : null;
  } catch {
    return null;
  }
}

document.getElementById('convertBtn').addEventListener('click', async function (event) {
  event.preventDefault();
  
  const input = document.getElementById('steamInput');
  const result = document.getElementById('result');
  const resultValue = document.getElementById('resultValue');
  const errorMessage = document.getElementById('errorMessage');
  
  // Reset error states
  input.classList.remove('error-shake');
  errorMessage.classList.remove('show');
  result.classList.remove('show', 'error');
  
  if (!input.value.trim()) {
    input.classList.add('error-shake');
    errorMessage.textContent = TRANSLATIONS[currentLang]['empty_input'];
    errorMessage.classList.add('show');
    return;
  }

  resultValue.textContent = TRANSLATIONS[currentLang]['converting'];
  result.classList.add('show');

  const hex = await steamUrlToHex(input.value);
  
  if (hex) {
    resultValue.textContent = `steam:${hex}`;
    result.classList.remove('error');
    input.classList.remove('error-shake');
  } else {
    input.classList.add('error-shake');
    errorMessage.textContent = TRANSLATIONS[currentLang]['invalid_url'];
    errorMessage.classList.add('show');
    result.classList.add('error');
    result.classList.remove('show');
  }
});

// Allow Enter key to convert
document.getElementById('steamInput').addEventListener('keypress', function (e) {
  if (e.key === 'Enter') {
    document.getElementById('convertBtn').click();
  }
});