import { finder, groupNames } from './finder';
import taxonomy from './education-categories.json';
import { profiles } from './learning-profiles.js';
import catalog from './published-games';
import type { Locale } from './tideport';
import { copyFor } from './family';
import { existsSync } from 'node:fs';

// New releases not listed here sort before the initial group.

const first = [
  'valley-mail-bridge',
  'star-shell-abacus',
  'color-garden',
  'seed-voyage',
  'mirror-harbor',
  'lost-and-found-desk',
  'tideport-locks',
  'squirrel-winter-stash',
  'cloud-jam',
];
const library = profiles
  .map((p) => {
    const game = catalog.find((g) => g.slug === p.slug);
    const topic = taxonomy.topics.find((t) => t.id === p.topic);
    if (
      !game ||
      !topic ||
      !taxonomy.modes[p.mode] ||
      !game.minAge ||
      !game.maxAge ||
      game.minAge > game.maxAge
    )
      throw Error('Missing learning metadata for ' + p.slug);
    const image = '/learn/' + p.slug + '.webp';
    const small = '/learn/' + p.slug + '-sm.webp';
    const min = game.minAge;
    const max = game.maxAge;
    const stages = taxonomy.stages.flatMap((label, i) => {
      const [from, to] = label.match(/\d+/g)!.map(Number);
      // Touching a shared endpoint alone doesn't put a game in both school stages.
      // Single-age games at a boundary belong to the stage starting there.
      const overlaps =
        min === max
          ? min >= from! && (min < to! || (i === taxonomy.stages.length - 1 && min === to))
          : min < to! && max > from!;
      return overlaps ? [String(i)] : [];
    });
    return {
      game,
      topic,
      mode: p.mode,
      stages,
      group: groupNames.indexOf(topic.group),
      small: existsSync('public' + small) ? small : undefined,
      image: existsSync('public' + image) ? image : game.image,
    };
  })
  .sort((a, b) => first.indexOf(a.game.slug) - first.indexOf(b.game.slug));

const strings = {
  en: 'Games|My games|Search games or skills|Learn through |play.|Free educational games for kids. Choose a skill and start playing.|Daily challenge|Surprise me|Explore games|All ages|Play style|All games|No games match these filters.|Reset filters|Full game library|Ages |Family account|Continue playing|Reading,Math & logic,Science & STEM,Social studies,Art & creativity,Thinking skills,Life skills,Exam prep,Inclusion|Quiz,Versus,Role play,Adventure,Simulation,Creative play,Collecting,Puzzle,Movement,AR/VR,Teamwork',
  zh: '找游戏|我的游戏|搜索游戏或学习内容|边玩边学，|探索世界|免费原创教育游戏，选个主题就能开玩。|每日挑战|随机玩一款|探索游戏|全部年龄|全部玩法|全部游戏|暂时没有符合条件的游戏。|清除筛选|完整游戏库||家庭账号|继续玩|语言与阅读,数学与逻辑,科学与编程,人文社科,艺术与创造,思维与益智,生活与品格,考试备考,融合教育|闯关答题,竞技,角色扮演,探索冒险,模拟实验与经营,自由创作,收集养成,解谜,体感运动,AR/VR,多人协作',
  ja: 'ゲーム|マイゲーム|ゲーム・学習内容を検索|遊びながら|学ぼう！|無料の知育ゲーム。学びたいテーマを選んで始めよう。|今日のチャレンジ|おまかせ|ゲームを探す|全年齢|遊び方|すべて|該当するゲームはありません。|条件をクリア|全ゲーム一覧||家族アカウント|続きから|国語,算数と論理,科学と技術,社会,芸術と創造,思考力,生活,試験,共生|クイズ,対戦,役割遊び,冒険,シミュレーション,創作,収集,パズル,運動,AR/VR,協力',
  es: 'Juegos|Mis juegos|Buscar juegos o temas|Aprende |jugando.|Juegos educativos gratis. Elige qué practicar y empieza a jugar.|Reto diario|Sorpréndeme|Explorar juegos|Edades|Modo de juego|Todos|Sin coincidencias.|Borrar filtros|Catálogo completo|Edad |En familia|Seguir jugando|Lectura,Matemáticas,Ciencias,Sociedad,Arte,Ingenio,Vida,Exámenes,Inclusión|Preguntas,Duelo,Rol,Aventura,Simulación,Creación,Colección,Puzle,Movimiento,RA/RV,Equipo',
  fr: 'Jeux|Mes jeux|Rechercher un jeu ou un thème|Apprendre en |jouant.|Des jeux éducatifs gratuits. Choisis une compétence et joue !|Défi du jour|Au hasard|Explorer les jeux|Tous âges|Type de jeu|Tous|Aucun jeu trouvé.|Réinitialiser|Catalogue complet||Famille|Reprendre|Lecture,Maths et logique,Sciences,Société,Arts,Réflexion,Vie quotidienne,Examens,Inclusion|Quiz,Duel,Jeu de rôle,Aventure,Simulation,Création,Collection,Puzzle,Mouvement,RA/RV,Équipe',
  de: 'Spiele|Meine Spiele|Spiel oder Thema suchen|Spielend |lernen.|Kostenlose Lernspiele. Wähle ein Thema und leg los.|Tagesaufgabe|Zufallsspiel|Spiele entdecken|Alle Altersstufen|Spielart|Alle|Keine passenden Spiele.|Zurücksetzen|Alle Spiele anzeigen|Alter |Familie|Weiterspielen|Lesen,Mathe & Logik,MINT,Gesellschaft,Kunst,Denksport,Alltag,Prüfung,Inklusion|Quiz,Duell,Rollenspiel,Abenteuer,Simulation,Gestalten,Sammeln,Rätsel,Bewegung,AR/VR,Team',
  'pt-BR':
    'Jogos|Meus jogos|Buscar jogos ou temas|Aprenda |brincando.|Jogos educativos grátis. Escolha o que praticar e comece a jogar.|Desafio diário|Surpreenda-me|Explorar jogos|Idades|Modo de jogo|Todos|Nenhum jogo encontrado.|Limpar filtros|Catálogo completo|Idade |Família|Continuar|Leitura,Matemática,Ciências,Sociedade,Arte,Raciocínio,Vida,Provas,Inclusão|Quiz,Duelo,Interpretação,Aventura,Simulação,Criação,Coleção,Quebra-cabeça,Movimento,RA/RV,Equipe',
  ko: '게임|내 게임|게임 또는 주제 검색|놀면서 |배워요!|무료 교육 게임으로 원하는 주제를 연습하세요.|오늘의 도전|무작위 게임|게임 찾기|모든 연령|놀이 방식|전체|게임이 없습니다.|초기화|전체 게임 목록||가족 계정|이어하기|언어,수학과 논리,과학과 기술,사회,예술,사고력,생활,시험,통합|퀴즈,대결,역할극,모험,시뮬레이션,창작,수집,퍼즐,운동,AR/VR,협동',
  ru: 'Игры|Мои игры|Поиск игр и тем|Учись |играя!|Бесплатные обучающие игры. Выбери тему и начинай играть.|Задача дня|Случайная игра|Найти игру|Возраст|Тип игры|Все|Игры не найдены.|Сбросить|Все игры|Возраст |Семья|Продолжить|Чтение,Математика,Наука,Общество,Искусство,Мышление,Жизнь,Экзамен,Инклюзия|Викторина,Дуэль,Роли,Приключение,Симуляция,Творчество,Коллекция,Головоломка,Движение,AR/VR,Команда',
  ar: 'الألعاب|ألعابي|ابحث عن لعبة أو مهارة|تعلّم |باللعب|ألعاب تعليمية مجانية. اختر مهارة وابدأ اللعب.|تحدي اليوم|لعبة عشوائية|استكشف الألعاب|كل الأعمار|نوع اللعبة|الكل|لا توجد نتائج.|إعادة الضبط|مكتبة الألعاب|العمر |حساب العائلة|متابعة اللعب|القراءة,الرياضيات,العلوم,المجتمع,الفنون,التفكير,الحياة,الامتحانات,الدمج|أسئلة,منافسة,تمثيل,مغامرة,محاكاة,إبداع,جمع,ألغاز,حركة,AR/VR,تعاون',
  hi: 'खेल|मेरे खेल|खेल या कौशल खोजें|खेलकर |सीखें|मुफ़्त शैक्षिक खेल। एक कौशल चुनें और खेलना शुरू करें।|आज की चुनौती|कोई भी खेल|खेल खोजें|सभी उम्र|खेल का प्रकार|सभी|कोई खेल नहीं मिला।|फ़िल्टर हटाएँ|सभी खेल|आयु |परिवार|जारी रखें|पठन,गणित,विज्ञान,समाज,कला,चिंतन,जीवन,परीक्षा,समावेशन|प्रश्न,प्रतियोगिता,भूमिका,रोमांच,सिमुलेशन,रचना,संग्रह,पहेली,गति,AR/VR,टीम',
  he: 'משחקים|המשחקים שלי|חיפוש משחק או מיומנות|לומדים |במשחק|משחקים חינוכיים בחינם. בחרו מיומנות והתחילו לשחק.|אתגר יומי|משחק אקראי|מציאת משחקים|כל הגילים|סוג משחק|הכול|לא נמצאו משחקים.|איפוס|כל המשחקים|גיל |חשבון משפחתי|להמשיך לשחק|קריאה,מתמטיקה,מדע,חברה,אמנות,חשיבה,חיים,מבחנים,הכלה|חידון,תחרות,תפקידים,הרפתקה,הדמיה,יצירה,איסוף,פאזל,תנועה,AR/VR,צוות',
};
export function learning(lang: Locale) {
  const [
    gamesLabel,
    mine,
    search,
    headline,
    highlight,
    description,
    daily,
    surprise,
    explore,
    ages,
    styles,
    all,
    empty,
    reset,
    full,
    age,
    account,
    resume,
    subjects,
    modes,
  ] = strings[lang].split('|');
  const filterUI = finder(lang);
  const groups = lang === 'zh' ? groupNames : subjects!.split(','),
    play = lang === 'zh' ? taxonomy.modes : modes!.split(',');
  if (groups.length !== 9 || play.length !== taxonomy.modes.length)
    throw Error('Incomplete learning labels for ' + lang);
  const home = lang === 'en' ? '/' : '/' + lang.toLowerCase() + '/';
  const utility = {
    en: ['Privacy', 'Help'],
    zh: ['隐私政策', '帮助'],
    ja: ['プライバシー', 'ヘルプ'],
    es: ['Privacidad', 'Ayuda'],
    'pt-BR': ['Privacidade', 'Ajuda'],
    fr: ['Confidentialité', 'Aide'],
    de: ['Datenschutz', 'Hilfe'],
    ko: ['개인정보', '도움말'],
    ru: ['Конфиденциальность', 'Помощь'],
    hi: ['गोपनीयता', 'मदद'],
    ar: ['الخصوصية', 'مساعدة'],
    he: ['פרטיות', 'עזרה'],
  }[lang];
  const family = copyFor(lang.toLowerCase());
  const ageLabel = (n: string) =>
    age + n + (({ zh: ' 岁', ja: '歳', ko: '세', fr: ' ans' } as Record<string, string>)[lang] || '');
  const cards = library.map(({ game, topic, group, mode, stages, image, small }) => {
    const entry = (game.localized as any)?.[lang];
    const label = (
      {
        zh: {
          'island-hops': '棋路规划',
          'valley-mail-bridge': '搭桥与承重',
          'star-shell-abacus': '凑十法',
          'squirrel-winter-stash': '位置记忆',
          'color-garden': '混色与绘画',
          'lost-and-found-desk': '线索推理',
          'cloud-jam': '资源分配',
          'mirror-harbor': '光线反射',
          'seed-voyage': '种子风传播',
        },
        en: {
          'island-hops': 'Planning moves',
          'valley-mail-bridge': 'Bridge building',
          'star-shell-abacus': 'Making ten',
          'color-garden': 'Color mixing',
          'lost-and-found-desk': 'Deduction',
          'cloud-jam': 'Resource planning',
          'mirror-harbor': 'Light reflection',
        },
      } as Record<string, Record<string, string>>
    )[lang]?.[game.slug];
    const skill = label || entry?.topic?.split('·').pop().trim() || groups[group];
    const topicName = filterUI.topics.find((item) => item.id === topic.id)!.label;
    const title = entry?.title || game.title;
    const fallback = !game.uiLanguages?.includes(lang);
    const url = home + 'games/' + game.slug + '/';
    return {
      topic: topic.id,
      topicName,
      slug: game.slug,
      destination: game.iframeUrl + (game.slug === 'cloud-jam' ? 'r7.html' : game.slug === 'cargo-check-crew' ? 'r15.html' : game.slug === 'mirror-harbor' ? 'r5.html' : '') + '?lang=' + (fallback ? 'en' : lang),
      title,
      image: game.slug === 'cloud-jam' || game.slug === 'birdwatching-binoculars' || game.slug === 'firefly-drum-crew' || game.slug === 'command-garden' || game.slug === 'cargo-check-crew' || game.slug === 'town-radio' || game.slug === 'hanzi-sign-workshop' || game.slug === 'island-mail-routes' || game.slug === 'mirror-harbor' ? entry.coverPath : image,
      small: game.slug === 'cloud-jam' || game.slug === 'cargo-check-crew' || game.slug === 'mirror-harbor' ? undefined : small,
      url,
      min: game.minAge,
      max: game.maxAge,
      group,
      mode,
      skill,
      fallback,
      stages,
      ages: ageLabel(game.ageRange!),
      keywords: [
        title,
        game.title,
        skill,
        entry?.topic,
        topicName,
        groups[group],
        play[mode],
        game.ageRange,
        lang === 'zh' ? topic.name + ' ' + topic.group : '',
        entry?.description,
      ].join(' '),
    };
  });
  return {
    filterUI,
    ageLabel,
    utility,
    gamesLabel,
    mine,
    search,
    headline,
    highlight,
    description,
    daily,
    surprise,
    explore,
    ages,
    styles,
    all,
    empty,
    reset,
    full,
    account,
    resume,
    groups,
    play,
    home,
    family,
    cards,
    exactAges: Array.from({ length: 16 }, (_, i) => ageLabel(String(3 + i))),
    bands: taxonomy.stages.map((label) => ageLabel(label.match(/[0-9–]+/)![0])),
  };
}
