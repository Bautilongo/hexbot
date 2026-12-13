const WORKER_URL = 'https://hexbot.bautilongo10.workers.dev';

// Welcome modal logic
document.addEventListener('DOMContentLoaded', function() {
    const hasVisited = localStorage.getItem('hexbot-visited');
    if (!hasVisited) {
        document.getElementById('welcomeModal').classList.add('show');
        localStorage.setItem('hexbot-visited', 'true');
    }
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
    errorMessage.textContent = 'Por favor ingresá una URL';
    errorMessage.classList.add('show');
    return;
  }

  resultValue.textContent = 'Converting...';
  result.classList.add('show');

  const hex = await steamUrlToHex(input.value);
  
  if (hex) {
    resultValue.textContent = `steam:${hex}`;
    result.classList.remove('error');
    input.classList.remove('error-shake');
  } else {
    input.classList.add('error-shake');
    errorMessage.textContent = 'URL inválida!';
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