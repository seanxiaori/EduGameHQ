import { rememberGame } from '../utils/recent-games';
import type { IndexGame } from '../data/game-index';

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
type Searchable = Pick<IndexGame, 'group' | 'topic' | 'mode' | 'stages' | 'min' | 'max' | 'text'> &
  Partial<Pick<IndexGame, 'languages'>>;
type Selection = {
  matches: (game: Searchable) => boolean;
  filtered: boolean;
  query: string;
  params: URLSearchParams;
};
export function setupFinder(
  search: HTMLInputElement,
  render: (selection: Selection, restore: boolean) => void,
) {
  const get = (id: string) => document.getElementById(id) as HTMLSelectElement;
  const age = get('age'),
    mode = get('mode'),
    subject = get('subject'),
    topic = get('topic');
  const fields = [...document.querySelectorAll<HTMLSelectElement>('.fields select')];
  const language = fields.find((el) => el.id === 'gameLanguage');
  const parents = [...topic.querySelectorAll('optgroup')];
  const topics = [...document.querySelectorAll<HTMLButtonElement>('[data-topic]')];
  const subjects = [...document.querySelectorAll<HTMLButtonElement>('[data-subject]')];
  const bands = [...document.querySelectorAll<HTMLButtonElement>('[data-band]')];
  const ageNote = document.querySelector<HTMLElement>('.finder .age-note')!;
  const shortcuts = [...ageNote.querySelectorAll('button')];
  const styles = [...document.querySelectorAll<HTMLButtonElement>('[data-style]')];
  const upcoming = document.querySelector<HTMLElement>('.finder .upcoming')!;
  const toggle = document.getElementById('show-modes');
  const panel = document.getElementById('play-modes');
  if (toggle && panel) {
    toggle.onclick = () => {
      panel.hidden = !panel.hidden;
      toggle.setAttribute('aria-expanded', String(!panel.hidden));
    };
  }
  const reset = document.getElementById('reset')!;
  function refresh(restore = false) {
    if (topic.value) subject.value = topic.selectedOptions[0]!.parentElement!.dataset.parent!;
    // Rebuild the options because some mobile pickers display hidden optgroups.
    const current = topic.value;
    topic.replaceChildren(
      topic.options[0]!,
      ...parents.filter((p) => !subject.value || p.dataset.parent === subject.value),
    );
    topic.value = current;
    topic.parentElement!.querySelector('bdi')!.textContent = String(topic.options.length - 1);
    for (const el of fields) {
      const label = el.parentElement!;
      const text = label.querySelector('span')!;
      text.dataset.default ??= text.textContent!;
      text.textContent = el.value
        ? el.selectedOptions[0]!.dataset.name || el.selectedOptions[0]!.text
        : text.dataset.default;
      label.classList.toggle('chosen', !!el.value);
    }
    const press = (b: HTMLButtonElement, on: boolean) => b.setAttribute('aria-pressed', String(on));
    bands.forEach((b) => press(b, b.dataset.band === age.value));
    styles.forEach((b) => press(b, b.dataset.style === mode.value));
    subjects.forEach((b) => press(b, b.dataset.subject === subject.value));
    topics.forEach((b) => {
      b.hidden = b.dataset.group !== subject.value;
      press(b, b.dataset.topic === topic.value);
    });
    document.querySelector<HTMLElement>('.subtopics')!.hidden = !subject.value;
    const waiting = [topic, subject, mode].find(
      (field) => field.value && field.selectedOptions[0]?.hasAttribute('data-soon'),
    );
    upcoming.hidden = !waiting;
    if (waiting) {
      const attr = waiting === topic ? 'topic' : waiting === subject ? 'subject' : 'style';
      const img = document.querySelector<HTMLImageElement>(
        '[data-' + attr + '="' + waiting.value + '"] img',
      )!;
      upcoming.querySelector('img')!.src = img.src;
      const guide = upcoming.querySelector('p')!;
      guide.textContent = img.parentElement!.dataset.guide || '';
      guide.hidden = !guide.textContent;
      upcoming.querySelector('strong')!.textContent = waiting.selectedOptions[0]!.dataset.name!;
    }
    const query = search.value.trim();
    const params = new URLSearchParams();
    for (const field of fields) if (field.value) params.set(field.id, field.value);
    if (query) params.set('q', query);
    const filtered = !!params.size;
    reset.parentElement!.hidden = !filtered;
    document.getElementById('summary')!.textContent = [
      ...fields.filter((f) => f.value).map((f) => f.parentElement!.querySelector('span')!.textContent),
      query,
    ]
      .filter(Boolean)
      .join(' · ');
    const url = new URL(location.href);
    for (const key of [...fields.map((f) => f.id), 'q', 'category']) url.searchParams.delete(key);
    params.forEach((v, k) => url.searchParams.set(k, v));
    if (!restore) url.searchParams.delete('page');
    if (url.href !== location.href) history.replaceState(null, '', url);
    const year = age.value.startsWith('y') ? Number(age.value.slice(1)) : null;
    const stage = year === null ? age.value : '';
    ageNote.hidden = !stage;
    if (stage) {
      const [from, to] = bands[+stage]!.dataset.range!.split(',').map(Number);
      for (const button of shortcuts) {
        const n = Number(button.value.slice(1));
        button.hidden = n < from! || n > to!;
      }
    }
    const words = normalize(query).split(/\s+/);
    const matches = (g: Searchable) =>
      (!stage || g.stages.includes(stage)) &&
      (year === null || (g.min <= year && g.max >= year)) &&
      (!subject.value || g.group === subject.value) &&
      (!topic.value || g.topic === topic.value) &&
      (!mode.value || g.mode === mode.value) &&
      (!language?.value || !!g.languages?.some((code) => code === language.value)) &&
      (!query || words.every((w) => normalize(g.text).includes(w)));
    render({ matches, filtered, query, params }, restore);
    if (waiting) document.querySelector<HTMLElement>('.empty, #empty')!.hidden = true;
  }
  function read() {
    const params = new URLSearchParams(location.search);
    topic.replaceChildren(topic.options[0]!, ...parents);
    for (const field of fields) {
      field.value = params.get(field.id) || '';
      if (field.selectedIndex < 0 || field.selectedOptions[0]?.disabled) field.selectedIndex = 0;
    }
    search.value = params.get('q') || '';
    refresh(true);
  }
  function reveal() {
    const games = document.getElementById('games')!;
    const fieldsTop = document.querySelector('.fields')!.getBoundingClientRect().top;
    if (innerWidth < 620 && fieldsTop > innerHeight * 0.48) {
      window.scrollBy({ top: fieldsTop - innerHeight * 0.23 });
      return;
    }
    const top = games.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight - 260) games.scrollIntoView({ block: 'start' });
  }
  fields.forEach(
    (field) =>
      (field.onchange = () => {
        if (field === subject) topic.value = '';
        refresh();
      }),
  );
  subjects.forEach(
    (b) =>
      (b.onclick = () => {
        subject.value = b.dataset.subject!;
        topic.value = '';
        refresh();
        reveal();
      }),
  );
  for (const [buttons, control, key] of [
    [topics, topic, 'topic'],
    [bands, age, 'band'],
    [styles, mode, 'style'],
  ] as const) {
    buttons.forEach(
      (b) =>
        (b.onclick = () => {
          control.value = control.value === b.dataset[key] ? '' : b.dataset[key]!;
          refresh();
          if (key === 'style') {
            if (toggle && panel) {
              panel.hidden = true;
              toggle.setAttribute('aria-expanded', 'false');
              toggle.focus({ preventScroll: true });
            } else reveal();
          }
        }),
    );
  }
  for (const button of shortcuts) {
    button.onclick = () => {
      age.value = button.value;
      refresh();
      age.focus({ preventScroll: true });
    };
  }
  reset.onclick = () => {
    fields.forEach((f) => (f.value = ''));
    search.value = '';
    refresh();
    bands[0]?.focus({ preventScroll: true });
  };
  search.oninput = () => refresh();
  read();
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) read();
  });
  window.addEventListener('popstate', read);
}
export function drawResults(target: HTMLElement, games: IndexGame[]) {
  const template = document.querySelector<HTMLTemplateElement>('#result')!;
  target.replaceChildren(
    ...games.map((g) => {
      const el = template.content.querySelector('article')!.cloneNode(true) as HTMLElement;
      if (g.group) el.classList.add('group-' + g.group);
      el.querySelector('a')!.href = g.path;
      el.querySelector('h3')!.textContent = g.title;
      el.querySelector('.age')!.textContent = g.age;
      el.querySelector('.skill')!.textContent = g.skill;
      el.querySelector('.trail')!.textContent = g.detail;
      const launch = el.querySelector<HTMLAnchorElement>('.quick-play')!;
      if (g.destination) {
        launch.href = g.destination;
        launch.setAttribute('aria-label', launch.title + ' · ' + g.title);
        launch.onclick = () => rememberGame(g.path.split('/').at(-2)!);
      } else launch.remove();
      const img = el.querySelector('img')!;
      img.onerror = () => {
        img.onerror = null;
        const art = ['books', 'abacus', 'microscope', 'compass', 'artist_palette', 'brain', 'red_heart'];
        img.src = '/learn/icons/' + (g.group ? art[Number(g.group)] || 'books' : 'video_game') + '.webp';
        img.parentElement!.classList.add('placeholder-art');
      };
      img.src = g.image;
      return el;
    }),
  );
}
