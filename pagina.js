const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

function reveal(element) {
  if (reduced.matches) return;
  element.getAnimations().forEach(animation => animation.cancel());
  element.animate([{opacity: .5}, {opacity: 1}], {
    duration: 200,
    easing: 'cubic-bezier(.23,1,.32,1)'
  });
}

const menuButton = document.querySelector('#toggle');
const menu = document.querySelector('#menu');
function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('open', open);
}
window.matchMedia('(max-width: 800px)').addEventListener('change', () => setMenu(false));
menuButton.addEventListener('click', () => {
  const open = !menu.classList.contains('open');
  setMenu(open);
  if (open) menu.querySelector('a').focus();
});
document.addEventListener('click', event => {
  if (!menuButton.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) setMenu(false);
});

const stories = [...document.querySelectorAll('.stories figure')];
const gallery = document.querySelector('.stories');
const photoToggle = document.querySelector('#photo-toggle');
let paused = false;
let storyIndex = 0;
let storyTimer;

const storyBarsWrap = document.querySelector('.story-bars');
const storyBars = [...document.querySelectorAll('.story-bars button')];

function showStory(nextIndex) {
  stories[storyIndex].setAttribute('aria-hidden', 'true');
  if (storyBars[storyIndex]) storyBars[storyIndex].removeAttribute('aria-current');
  storyIndex = (nextIndex + stories.length) % stories.length;
  stories[storyIndex].removeAttribute('aria-hidden');
  if (storyBars[storyIndex]) storyBars[storyIndex].setAttribute('aria-current', 'true');
}

function changeStory(direction = 1) {
  showStory(storyIndex + direction);
}

function updateMotion() {
  clearInterval(storyTimer);
  const playing = !paused && !reduced.matches && !document.hidden;
  gallery.classList.toggle('moving', playing);
  if (playing) storyTimer = setInterval(changeStory, 6000);

  const label = paused ? 'Retomar apresentação' : 'Pausar apresentação';
  photoToggle.title = reduced.matches ? 'Próxima foto' : label;
  photoToggle.querySelector('span').textContent = photoToggle.title;
}

photoToggle.hidden = false;
if (storyBarsWrap) {
  storyBarsWrap.hidden = false;
  storyBars.forEach((bar, i) => {
    bar.addEventListener('click', () => {
      showStory(i);
      updateMotion();
    });
  });
}
photoToggle.addEventListener('click', () => {
  if (reduced.matches) return changeStory();
  paused = !paused;
  updateMotion();
});
photoToggle.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  changeStory(event.key === 'ArrowLeft' ? -1 : 1);
  updateMotion();
});
reduced.addEventListener('change', updateMotion);
document.addEventListener('visibilitychange', updateMotion);
updateMotion();

const steps = [...document.querySelectorAll('[data-view]')];
const screens = document.querySelectorAll('#phone img');
let current = 0;
function showStep(index) {
  current = (index + steps.length) % steps.length;
  steps.forEach((step, i) => {
    const active = current === i;
    step.setAttribute('aria-expanded', String(active));
    step.setAttribute('aria-disabled', String(active));
    step.nextElementSibling.hidden = !active;
    screens[i].hidden = !active;
  });
  document.querySelector('.demo strong').textContent =
    (current + 1) + ' de ' + steps.length + ' · ' + steps[current].textContent.trim();
  document.querySelector('#phone').scrollTop = 0;
  reveal(screens[current]);
}

steps.forEach((step, index) => {
  step.addEventListener('click', () => {
    if (current !== index) showStep(index);
  });
});
document.querySelector('#prev').addEventListener('click', () => showStep(current - 1));
document.querySelector('#next').addEventListener('click', () => showStep(current + 1));

const dialog = document.querySelector('dialog');
document.querySelector('#show-menu').addEventListener('click', () => {
  dialog.showModal();
  dialog.scrollTop = 0;
  reveal(dialog);
});

const pair = document.querySelector('.pair');
const swap = document.querySelector('#swap');
swap.addEventListener('click', () => {
  const swapped = pair.classList.toggle('swapped');
  document.querySelector('.status').textContent = swapped
    ? 'Você fica com a luminária e a outra pessoa com a câmera.'
    : 'Você oferece a câmera e recebe a luminária.';
  swap.querySelector('span').textContent = 'Trocar';
});

const config = window.scambo ?? {};
function httpsUrl(address) {
  try {
    const url = new URL(address);
    if (url.protocol === 'https:' && !url.username && !url.password) return url;
  } catch {
    // Pending configuration can leave the link empty.
  }
  return null;
}

function addLink(id, address, label) {
  const url = httpsUrl(address);
  if (!url) return;
  const link = document.createElement('a');
  link.href = url.href;
  link.textContent = label;
  document.getElementById(id).replaceWith(link);
}

function showStore(id, address, isOfficialListing) {
  const url = httpsUrl(address);
  if (!url || !isOfficialListing(url)) return false;
  const badge = document.getElementById(id);
  badge.href = url.href;
  badge.hidden = false;
  return true;
}

addLink('contact', config.contato, 'Falar com o suporte');
addLink('terms', config.termos, 'Termos de uso');
addLink('privacy', config.privacidade, 'Política de privacidade');


function bindStoreBadges(storeKey, rawUrl, matcher) {
  const url = httpsUrl(rawUrl);
  const valid = Boolean(url && matcher(url));
  document.querySelectorAll(`[data-store="${storeKey}"]`).forEach(badge => {
    if (valid) {
      badge.href = url.href;
      badge.target = '_blank';
      badge.rel = 'noopener noreferrer';
      badge.removeAttribute('aria-disabled');
    } else {
      badge.removeAttribute('href');
      badge.setAttribute('aria-disabled', 'true');
    }
  });
  return valid;
}

const android = bindStoreBadges('android', config.android, url =>
  url.host === 'play.google.com' && url.pathname === '/store/apps/details' && Boolean(url.searchParams.get('id'))
);
const ios = bindStoreBadges('ios', config.ios, url =>
  url.host === 'apps.apple.com' && /^\/(?:[a-z]{2}\/)?app\/(?:[^/]+\/)?id\d+\/?$/i.test(url.pathname)
);
if (android || ios) {
  document.querySelector('#availability').textContent = 'Baixe o ScambO e encontre sua próxima oportunidade na sua cidade.';
  document.querySelectorAll('[data-cta]').forEach(cta => {
    cta.textContent = 'Baixar o ScambO';
    cta.closest('a').href = '#aviso';
  });
}

// Preencha as URLs das redes sociais em config.js para ativar os ícones.
document.querySelectorAll('[data-social]').forEach(link => {
  const url = httpsUrl(config[link.dataset.social]);
  if (!url) return;
  link.href = url.href;
  link.removeAttribute('aria-disabled');
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
});

// Dados institucionais opcionais, preenchidos exclusivamente pela empresa.
function showCompanyText(id, value, prefix = '') {
  if (typeof value !== 'string' || !value.trim()) return;
  const element = document.getElementById(id);
  element.textContent = prefix + value.trim();
  element.hidden = false;
}
showCompanyText('company-name', config.razaoSocial);
showCompanyText('company-cnpj', config.cnpj, 'CNPJ ');
showCompanyText('offer-disclaimer', config.avisoOferta);
showCompanyText('support-email', config.emailSuporte);
showCompanyText('support-phone', config.telefone);
if (config.emailSuporte?.trim()) {
  document.getElementById('support-email').href = 'mailto:' + encodeURIComponent(config.emailSuporte.trim());
}
if (config.telefone?.trim()) {
  document.getElementById('support-phone').href = 'tel:' + config.telefone.replace(/[^+0-9]/g, '');
}

const cookieBubble = document.querySelector('#cookie-bubble');
const cookieBackdrop = document.querySelector('#cookie-backdrop');
const cookieNoticeKey = 'scambo.cookie-notice.v1';
let cookieAlreadyAnswered = false;
try {
  const savedChoice = localStorage.getItem(cookieNoticeKey);
  cookieAlreadyAnswered = savedChoice === 'accepted' || savedChoice === 'rejected' || savedChoice === 'read';
} catch {
  cookieAlreadyAnswered = false;
}
cookieBubble.hidden = cookieAlreadyAnswered;
if (cookieBackdrop) cookieBackdrop.hidden = cookieAlreadyAnswered;
document.body.classList.toggle('cookie-lock', !cookieAlreadyAnswered);

function dismissCookieBubble(choice) {
  try {
    localStorage.setItem(cookieNoticeKey, choice);
  } catch {
    // O aviso pode ser fechado mesmo com o armazenamento bloqueado.
  }
  document.body.classList.remove('cookie-lock');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    cookieBubble.hidden = true;
    if (cookieBackdrop) cookieBackdrop.hidden = true;
  } else {
    cookieBubble.classList.add('is-leaving');
    if (cookieBackdrop) cookieBackdrop.classList.add('is-leaving');
    window.setTimeout(() => {
      cookieBubble.hidden = true;
      cookieBubble.classList.remove('is-leaving');
      if (cookieBackdrop) {
        cookieBackdrop.hidden = true;
        cookieBackdrop.classList.remove('is-leaving');
      }
    }, 240);
  }
  document.querySelector('.top .brand').focus({preventScroll: true});
}
document.querySelector('#cookie-accept')?.addEventListener('click', () => dismissCookieBubble('accepted'));
document.querySelector('#cookie-reject')?.addEventListener('click', () => dismissCookieBubble('rejected'));
cookieBackdrop?.addEventListener('click', () => dismissCookieBubble('accepted'));

const infoDialog = document.querySelector('#info-dialog');
const infoTitle = document.querySelector('#info-dialog-title');
const infoText = document.querySelector('#info-dialog-text');
const modalContent = {
  terms: {
    title: 'Termos de uso',
    text: 'O ScambO conecta pessoas da mesma cidade para trocar, comprar, vender produtos e oferecer serviços.\n\nToda negociação é combinada diretamente entre os participantes pelo chat do aplicativo. Para sua segurança, prefira encontros em locais públicos e confirme a troca usando o Aperto de Mão Digital.'
  },
  privacy: {
    title: 'Política de privacidade',
    text: 'Coletamos apenas os dados necessários para criar sua conta, exibir anúncios na sua cidade e manter a segurança das conversas e trocas, em conformidade com a LGPD.\n\nVocê pode solicitar a revisão ou exclusão dos seus dados a qualquer momento pelo suporte do ScambO.'
  },
  cookies: {
    title: 'Aviso de cookies',
    text: 'Usamos cookies essenciais e de medição para entender como a página é utilizada e melhorar sua experiência. Você pode gerenciar sua preferência a qualquer momento no aviso de cookies.'
  },
  android: {
    title: 'ScambO no Google Play',
    text: 'O aplicativo ScambO para Android está em preparação para lançamento na Google Play Store. Em breve você poderá baixar diretamente no seu celular.'
  },
  ios: {
    title: 'ScambO na App Store',
    text: 'O aplicativo ScambO para iPhone está em preparação para lançamento na App Store. Em breve você poderá baixar diretamente no seu iOS.'
  },
  instagram: {
    title: 'Instagram do ScambO',
    text: 'Nosso perfil oficial no Instagram está sendo preparado com novidades, bastidores e histórias de trocas reais. Em breve no ar!'
  },
  tiktok: {
    title: 'TikTok do ScambO',
    text: 'Nosso perfil oficial no TikTok está em preparação com vídeos rápidos de trocas e achados locais. Em breve no ar!'
  },
  twitter: {
    title: 'Twitter / X do ScambO',
    text: 'Nosso perfil oficial no Twitter / X está em preparação para novidades e atualizações do app. Em breve no ar!'
  },
  linkedin: {
    title: 'LinkedIn do ScambO',
    text: 'Nossa página oficial no LinkedIn está em preparação com atualizações da Flertz Co. e do ScambO. Em breve no ar!'
  }
};

if (infoDialog) {
  document.querySelectorAll('[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = modalContent[btn.dataset.modal];
      if (!item) return;
      infoTitle.textContent = item.title;
      infoText.textContent = item.text;
      infoDialog.showModal();
    });
  });
  document.querySelector('#info-dialog-close')?.addEventListener('click', () => infoDialog.close());
  document.querySelector('#info-dialog-ok')?.addEventListener('click', () => infoDialog.close());
  infoDialog.addEventListener('click', event => {
    if (event.target === infoDialog) infoDialog.close();
  });
}
