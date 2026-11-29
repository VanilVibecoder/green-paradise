import { initConsultation } from './consultation';

function initMenu() {
  const header = document.querySelector<HTMLElement>('.header');
  const toggle = header?.querySelector<HTMLButtonElement>('.menu-toggle');
  const navigation = header?.querySelector<HTMLElement>('#navigation');
  if (!header || !toggle || !navigation) return;
  const close = () => {
    toggle.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
  };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('is-open', open);
  });
  navigation.addEventListener('click', event => { if ((event.target as Element).closest('a')) close(); });
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { close(); toggle.focus(); }
  });
  matchMedia('(min-width: 801px)').addEventListener('change', close);
  header.classList.add('is-enhanced');
  toggle.hidden = false;
}

function initGalleries() {
  const dialog = document.querySelector<HTMLDialogElement>('.lightbox');
  const dialogImage = dialog?.querySelector<HTMLImageElement>('.lightbox-image');
  const dialogTitle = dialog?.querySelector<HTMLElement>('#lightbox-title');
  const dialogCaption = dialog?.querySelector<HTMLElement>('.lightbox-caption');
  const closeButton = dialog?.querySelector<HTMLButtonElement>('.lightbox-close');
  let opener: HTMLButtonElement | null = null;
  if (dialog && closeButton) {
    const close = () => {
      dialog.close();
      document.body.classList.remove('dialog-open');
      opener?.focus();
    };
    closeButton.addEventListener('click', close);
    dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    // Native close already restores focus. A delayed close event must not
    // steal it back after the visitor has moved to another control.
    dialog.addEventListener('close', () => { document.body.classList.remove('dialog-open'); });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Tab') { event.preventDefault(); closeButton.focus(); }
    });
  }
  for (const gallery of document.querySelectorAll<HTMLElement>('[data-gallery]')) {
    const slides = [...gallery.querySelectorAll<HTMLElement>('[data-slide]')];
    const tools = gallery.querySelector<HTMLElement>('.gallery-tools');
    const count = gallery.querySelector<HTMLElement>('.gallery-count');
    const enlarge = gallery.querySelector<HTMLButtonElement>('.gallery-enlarge');
    if (slides.length < 2 || !tools || !count || !enlarge) continue;
    const pins = gallery.querySelector<HTMLElement>('.plant-pins');
    const project = gallery.closest('article')!;
    const descriptions = [...project.querySelectorAll<HTMLElement>('[data-plant-description]')];
    const hint = project.querySelector<HTMLElement>('.plant-hint');
    const pinButtons = [...gallery.querySelectorAll<HTMLButtonElement>('[data-plant]')];
    let current = 0;
    const resetPlants = () => {
      descriptions.forEach(description => { description.hidden = true; });
      pinButtons.forEach(button => button.setAttribute('aria-expanded', 'false'));
    };
    const show = (next: number) => {
      current = (next + slides.length) % slides.length;
      slides.forEach((slide, index) => { slide.hidden = index !== current; });
      count.textContent = `${current + 1} / ${slides.length}`;
      if (pins) pins.hidden = current !== 0;
      resetPlants();
    };
    gallery.querySelector('.gallery-prev')?.addEventListener('click', () => show(current - 1));
    gallery.querySelector('.gallery-next')?.addEventListener('click', () => show(current + 1));
    enlarge.addEventListener('click', () => {
      const image = slides[current].querySelector('img');
      if (!image || !dialog || !dialogImage || !dialogTitle || !dialogCaption) return;
      opener = enlarge;
      dialogTitle.textContent = gallery.dataset.title || 'Сад';
      dialogImage.src = image.src.replace(/-(640|960|1600)\.webp$/, '-1600.webp');
      dialogImage.alt = image.alt;
      dialogCaption.textContent = slides[current].querySelector('figcaption')?.textContent || '';
      document.body.classList.add('dialog-open');
      dialog.showModal();
      closeButton?.focus();
    });
    pinButtons.forEach((button, index) => button.addEventListener('click', () => {
      const wasOpen = button.getAttribute('aria-expanded') === 'true';
      resetPlants();
      if (!wasOpen) { button.setAttribute('aria-expanded', 'true'); descriptions[index].hidden = false; }
    }));
    if (hint) hint.hidden = false;
    show(0);
    gallery.classList.add('is-enhanced');
    tools.hidden = false;
  }
}

function initSteps() {
  const tablist = document.querySelector<HTMLElement>('.process-tabs');
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-step]')];
  const panels = [...document.querySelectorAll<HTMLElement>('[data-step-panel]')];
  if (!tablist || tabs.length !== panels.length || !tabs.length) return;
  const select = (selected: number, focus = false) => {
    tabs.forEach((tab, index) => {
      tab.setAttribute('aria-selected', String(index === selected));
      tab.tabIndex = index === selected ? 0 : -1;
      panels[index].hidden = index !== selected;
      panels[index].setAttribute('role', 'tabpanel');
      panels[index].setAttribute('aria-labelledby', tab.id);
      panels[index].tabIndex = 0;
    });
    if (focus) tabs[selected].focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      const targets: Record<string, number> = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (event.key in targets) { event.preventDefault(); select(targets[event.key], true); }
    });
  });
  select(0);
  tablist.hidden = false;
}

function initHeroMotion() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const toggle = hero?.querySelector<HTMLButtonElement>('.motion-toggle');
  const label = toggle?.querySelector('span');
  if (!hero || !toggle || !label) return;
  const media = matchMedia('(min-width: 801px) and (prefers-reduced-motion: no-preference)');
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  let pausedByUser = false;
  let visible = true;
  const update = () => {
    const eligible = media.matches && !connection?.saveData;
    hero.classList.toggle('is-moving', eligible);
    hero.classList.toggle('is-paused', pausedByUser || !visible || document.hidden);
    toggle.hidden = !eligible;
    toggle.setAttribute('aria-pressed', String(pausedByUser));
    toggle.setAttribute('aria-label', pausedByUser ? 'Продолжить движение изображения' : 'Пауза: остановить движение изображения');
    label.textContent = pausedByUser ? 'Продолжить' : 'Пауза';
  };
  toggle.addEventListener('click', () => { pausedByUser = !pausedByUser; update(); });
  media.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update(); }).observe(hero);
  update();
}

initMenu();
initGalleries();
initSteps();
initHeroMotion();
initConsultation();
