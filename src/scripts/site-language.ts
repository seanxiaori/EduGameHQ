export function setupLanguage(control: HTMLElement) {
  const select = control.querySelector('select')!;
  const trigger = control.querySelector<HTMLButtonElement>('.locale-trigger')!;
  const panel = control.querySelector('dialog')!;
  const close = panel.querySelector<HTMLButtonElement>('.locale-close')!;
  const options = panel.querySelector<HTMLElement>('.locale-options')!;
  const warning = panel.querySelector<HTMLElement>('.locale-confirm');
  const choices = [...panel.querySelectorAll<HTMLButtonElement>('[data-locale]')];
  const current = () => choices[select.selectedIndex]!;

  if (select.id === 'locale') {
    select.addEventListener('change', () => {
      const code = current().dataset.locale!;
      try {
        localStorage.setItem('edugamehq.siteLanguage', code.toLowerCase());
      } catch {}
      const next = new URL(select.value, location.origin);
      next.search = location.search;
      if (!next.hash) next.hash = location.hash;
      location.assign(next);
    });
    window.addEventListener('pageshow', () => {
      select.selectedIndex = Array.from(select.options).findIndex((o) => o.defaultSelected);
    });
  }
  // Keep the native picker as a fallback and as the existing game page's change event source.
  if (!panel.showModal) return;
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  control.classList.add('enhanced');

  function sync() {
    const active = current();
    const lang = active.dataset.locale!;
    const names =
      typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames([lang], { type: 'language' }) : null;
    trigger.querySelector('.locale-label')!.textContent =
      lang === 'zh' ? active.dataset.title! : active.dataset.labelText!;
    trigger.querySelector('.locale-code')!.textContent =
      lang === 'zh' ? '中文' : lang.split('-')[0]!.toUpperCase();
    trigger.querySelector('bdi')!.textContent = active.querySelector('bdi')!.textContent;
    trigger.setAttribute(
      'aria-label',
      active.dataset.title + ' · ' + active.querySelector('bdi')!.textContent,
    );
    panel.querySelector('h2')!.textContent = active.dataset.title!;
    close.setAttribute('aria-label', active.dataset.close!);
    for (const item of choices) {
      const code = item.dataset.locale!;
      const translated = names?.of(code) || '';
      item.setAttribute('aria-pressed', String(item === active));
      item.querySelector('.locale-translation')!.textContent =
        item === active || translated === item.querySelector('bdi')!.textContent ? '' : translated;
    }
  }

  // Three game pages can switch language in place, including on history navigation.
  new MutationObserver(sync).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  window.addEventListener('pageshow', sync);
  sync();

  function position() {
    if (!panel.open) return;
    const rect = trigger.getBoundingClientRect();
    const edge = getComputedStyle(trigger).direction === 'rtl' ? rect.left : rect.right - panel.offsetWidth;
    panel.style.setProperty(
      '--panel-x',
      Math.max(12, Math.min(edge, innerWidth - panel.offsetWidth - 12)) + 'px',
    );
    panel.style.setProperty('--panel-y', Math.max(8, rect.bottom + 10) + 'px');
  }

  function openPanel(event: MouseEvent, fromFooter = false) {
    panel.classList.toggle('from-footer', fromFooter);
    panel.classList.toggle('by-pointer', event.detail > 0);
    panel.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    position();
    current().focus({ preventScroll: true });
    current().scrollIntoView({ block: 'nearest' });
    window.addEventListener('resize', position);
  }
  trigger.addEventListener('click', (event) => openPanel(event));
  // The game player swaps the footer when the locale changes in place.
  document.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('.footer-language')) openPanel(event, true);
  });
  panel.addEventListener('close', () => {
    options.hidden = false;
    if (warning) warning.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    window.removeEventListener('resize', position);
  });
  close.addEventListener('click', () => panel.close());
  panel.addEventListener('click', (event) => {
    if (event.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      panel.close();
  });
  panel.addEventListener('keydown', (event) => {
    const index = choices.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    const forward = getComputedStyle(panel).direction === 'rtl' ? -1 : 1;
    const targets: Record<string, number> = {
      ArrowDown: index + 2,
      ArrowUp: index - 2,
      ArrowRight: index + forward,
      ArrowLeft: index - forward,
      Home: 0,
      End: choices.length - 1,
    };
    if (Object.hasOwn(targets, event.key)) {
      event.preventDefault();
      choices[targets[event.key]!]?.focus();
    }
  });
  function choose(index: number) {
    panel.close();
    if (index === select.selectedIndex) return;
    select.selectedIndex = index;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const resume = warning?.querySelector<HTMLButtonElement>('.locale-resume');
  resume?.addEventListener('click', () => panel.close());
  choices.forEach((item, index) => {
    item.addEventListener('click', () => {
      if (
        index !== select.selectedIndex &&
        warning &&
        select.dataset.reloadGame &&
        document.querySelector('#player iframe[src]')
      ) {
        const apply = warning.querySelector<HTMLButtonElement>('.locale-apply')!;
        apply.querySelector('bdi')!.textContent = item.querySelector('bdi')!.textContent;
        apply.onclick = () => choose(index);
        options.hidden = true;
        warning.hidden = false;
        resume?.focus();
        return;
      }
      choose(index);
    });
  });
}
