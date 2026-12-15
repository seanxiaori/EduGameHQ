import taxonomy from './education-categories.json';
import type { Locale } from './tideport';

const labels = {
  zh: '年龄与学段|具体年龄|一级分类|二级分类|玩法|原创游戏|更多游戏|返回顶部|学前|小学低年级|小学高年级|初中|高中',
  en: 'Age & school stage|Exact age|Subject|Topic|Play style|Originals|More games|Back to top|Preschool|Early primary|Upper primary|Middle school|High school',
  ja: '年齢・学年|年齢を指定|分野|学習テーマ|遊び方|オリジナル|もっと遊ぶ|トップへ|幼児|小学校低学年|小学校高学年|中学校|高校',
  es: 'Edad y etapa|Edad exacta|Área|Tema|Modo de juego|Originales|Más juegos|Volver arriba|Preescolar|Primaria inicial|Primaria alta|Secundaria|Bachillerato',
  fr: 'Âge et niveau|Âge précis|Matière|Thème|Type de jeu|Créations originales|Plus de jeux|Haut de page|Maternelle|Début primaire|Fin primaire|Collège|Lycée',
  de: 'Alter und Schulstufe|Genaues Alter|Fach|Thema|Spielart|Originale|Weitere Spiele|Nach oben|Vorschule|Grundstufe|Mittelstufe|Sekundarstufe I|Oberstufe',
  'pt-BR':
    'Idade e etapa|Idade exata|Área|Tema|Modo de jogo|Originais|Mais jogos|Voltar ao topo|Pré-escola|Anos iniciais|Anos finais|Fundamental II|Ensino médio',
  ko: '나이와 학년|나이 선택|과목|학습 주제|놀이 방식|오리지널|더 많은 게임|맨 위로|유아|초등 저학년|초등 고학년|중학교|고등학교',
  ru: 'Возраст и класс|Точный возраст|Предмет|Тема|Жанр|Наши игры|Другие игры|Наверх|Дошкольники|Начальная|Средние классы|Подростки|Старшие классы',
  ar: 'العمر والمرحلة|العمر بالسنوات|المجال|الموضوع|أسلوب اللعب|ألعاب أصلية|ألعاب أخرى|أعلى الصفحة|الروضة|ابتدائي أول|ابتدائي متقدم|إعدادي|ثانوي',
  hi: 'उम्र और कक्षा|सटीक उम्र|विषय|उपविषय|खेल का तरीका|हमारे खेल|और खेल|ऊपर जाएँ|प्रीस्कूल|प्राथमिक|उच्च प्राथमिक|माध्यमिक|उच्च माध्यमिक',
  he: 'גיל ושלב|גיל מדויק|תחום|נושא|סוג משחק|מקוריים|עוד משחקים|למעלה|גן|יסודי צעיר|יסודי בוגר|חטיבה|תיכון',
};
// Same order as the workbook codes E01–E47.
const names = {
  zh: taxonomy.topics.map((t) => t.name).join('|'),
  en: 'Chinese & Pinyin|English|Other languages|Reading comprehension|Writing|Chinese classics|Number sense & arithmetic|Geometry & space|Word problems|Logical reasoning|Math enrichment|Natural science|Physics & chemistry|Coding|Robotics|Engineering|AI literacy|History|Geography|Traditions|Civics|Money & economics|Careers|Music & rhythm|Drawing & painting|Dance & drama|Design|Film & storytelling|Memory & focus|Board games|Puzzles|Strategy & planning|Observation & reflexes|Safety|Self-care|Sports|Emotions|Social skills|Primary assessment|Middle school exams|College entrance exams|English exams|Academic contests|Special education|Rehabilitation|Accessible learning|Family learning',
  ja: '漢字とピンイン|英語|その他の言語|読解|作文|中国古典|数と計算|図形と空間|文章題|論理的推理|発展算数|自然科学|物理と化学|プログラミング|ロボット|工学と建設|AIリテラシー|歴史|地理|伝統文化|公民|経済とお金|職業|音楽とリズム|絵画|ダンスと演劇|デザイン|映像と物語|記憶と集中|ボードゲーム|謎解き|戦略と計画|観察と反応|安全|身の回りのこと|スポーツ|感情|社会性|小学校のテスト|高校入試|大学入試|英語試験|学力競技|特別支援教育|リハビリ|アクセシブル学習|親子学習',
  es: 'Chino y pinyin|Inglés|Otros idiomas|Comprensión lectora|Escritura|Clásicos chinos|Números y cálculo|Geometría y espacio|Problemas verbales|Razonamiento lógico|Matemáticas avanzadas|Ciencias naturales|Física y química|Programación|Robótica|Ingeniería|Uso de IA|Historia|Geografía|Tradiciones|Ciudadanía|Economía y dinero|Profesiones|Música y ritmo|Dibujo y pintura|Baile y teatro|Diseño|Vídeo y narrativa|Memoria y atención|Juegos de mesa|Acertijos|Estrategia y planificación|Observación y reflejos|Seguridad|Autocuidado|Deportes|Emociones|Habilidades sociales|Pruebas de primaria|Exámenes de secundaria|Acceso a la universidad|Exámenes de inglés|Concursos académicos|Educación especial|Rehabilitación|Aprendizaje accesible|Aprender en familia',
  fr: 'Chinois et pinyin|Anglais|Autres langues|Compréhension écrite|Écriture|Classiques chinois|Nombres et calcul|Géométrie et espace|Problèmes|Logique|Maths avancées|Sciences naturelles|Physique et chimie|Programmation|Robotique|Ingénierie|Culture IA|Histoire|Géographie|Traditions|Citoyenneté|Économie et argent|Métiers|Musique et rythme|Dessin et peinture|Danse et théâtre|Design|Vidéo et récits|Mémoire et attention|Jeux de société|Énigmes|Stratégie et planification|Observation et réflexes|Sécurité|Autonomie|Sports|Émotions|Vie sociale|Évaluations du primaire|Brevet|Entrée à l’université|Tests d’anglais|Concours scolaires|Besoins particuliers|Rééducation|Apprentissage accessible|En famille',
  de: 'Chinesisch und Pinyin|Englisch|Weitere Sprachen|Leseverständnis|Schreiben|Chinesische Klassiker|Zahlen und Rechnen|Geometrie und Raum|Textaufgaben|Logisches Denken|Mathe für Fortgeschrittene|Naturwissenschaften|Physik und Chemie|Programmieren|Robotik|Technik und Bau|KI-Kompetenz|Geschichte|Geografie|Traditionen|Politik|Wirtschaft und Geld|Berufe|Musik und Rhythmus|Malen und Zeichnen|Tanz und Theater|Design|Film und Geschichten|Gedächtnis und Konzentration|Brettspiele|Rätsel|Strategie und Planung|Beobachtung und Reaktion|Sicherheit|Selbstständigkeit|Sport|Gefühle|Soziale Fähigkeiten|Grundschultests|Mittlerer Abschluss|Hochschulreife|Englischprüfungen|Schulwettbewerbe|Förderpädagogik|Rehabilitation|Barrierefreies Lernen|Lernen in der Familie',
  'pt-BR':
    'Chinês e pinyin|Inglês|Outros idiomas|Leitura e compreensão|Escrita|Clássicos chineses|Números e cálculo|Geometria e espaço|Problemas|Raciocínio lógico|Matemática avançada|Ciências naturais|Física e química|Programação|Robótica|Engenharia|Uso de IA|História|Geografia|Tradições|Cidadania|Economia e dinheiro|Profissões|Música e ritmo|Desenho e pintura|Dança e teatro|Design|Vídeo e histórias|Memória e atenção|Jogos de tabuleiro|Enigmas|Estratégia e planejamento|Observação e reflexos|Segurança|Autocuidado|Esportes|Emoções|Habilidades sociais|Avaliação básica|Provas escolares|Vestibular|Provas de inglês|Olimpíadas escolares|Educação especial|Reabilitação|Aprendizagem acessível|Aprender em família',
  ko: '중국어와 병음|영어|기타 언어|독해|글쓰기|중국 고전|수와 계산|도형과 공간|문장제|논리 추론|심화 수학|자연과학|물리와 화학|코딩|로봇|공학과 건설|AI 활용|역사|지리|전통문화|시민 교육|경제와 돈|직업|음악과 리듬|그림 그리기|춤과 연극|디자인|영상과 이야기|기억과 집중|보드게임|퍼즐|전략과 계획|관찰과 반응|안전|자기 관리|스포츠|감정|사회성|초등 평가|중등 시험|대학 입시|영어 시험|경시대회|특수교육|재활|접근성 학습|가족 학습',
  ru: 'Китайский и пиньинь|Английский|Другие языки|Понимание текста|Письмо|Китайская классика|Числа и счёт|Геометрия|Текстовые задачи|Логика|Углублённая математика|Естествознание|Физика и химия|Программирование|Робототехника|Инженерия|Грамотность в ИИ|История|География|Традиции|Граждановедение|Экономика и деньги|Профессии|Музыка и ритм|Рисование|Танец и театр|Дизайн|Видео и рассказы|Память и внимание|Настольные игры|Головоломки|Стратегия и планирование|Наблюдение и реакция|Безопасность|Самообслуживание|Спорт|Эмоции|Общение|Начальная школа|Выпускные экзамены|Поступление в вуз|Английские экзамены|Олимпиады|Особые потребности|Реабилитация|Доступное обучение|Семейные занятия',
  ar: 'الصينية وبينيين|الإنجليزية|لغات أخرى|فهم القراءة|الكتابة|الأدب الصيني|الأعداد والحساب|الهندسة والفضاء|مسائل لفظية|المنطق|رياضيات متقدمة|العلوم الطبيعية|الفيزياء والكيمياء|البرمجة|الروبوتات|الهندسة والبناء|ثقافة الذكاء الاصطناعي|التاريخ|الجغرافيا|التراث|المواطنة|الاقتصاد والمال|المهن|الموسيقى والإيقاع|الرسم والتلوين|الرقص والمسرح|التصميم|الفيديو والقصص|الذاكرة والتركيز|ألعاب الطاولة|الألغاز|التخطيط والاستراتيجية|الملاحظة والاستجابة|السلامة|العناية بالنفس|الرياضة|المشاعر|المهارات الاجتماعية|اختبارات الابتدائي|اختبارات الإعدادي|القبول الجامعي|اختبارات الإنجليزية|المسابقات|التربية الخاصة|التأهيل|التعلم الميسر|التعلم العائلي',
  hi: 'चीनी और पिनयिन|अंग्रेज़ी|अन्य भाषाएँ|पठन बोध|लेखन|चीनी साहित्य|संख्या और गणना|ज्यामिति|शब्द समस्याएँ|तर्क|उन्नत गणित|प्राकृतिक विज्ञान|भौतिकी और रसायन|कोडिंग|रोबोटिक्स|इंजीनियरिंग|एआई साक्षरता|इतिहास|भूगोल|परंपराएँ|नागरिक शिक्षा|अर्थशास्त्र और धन|पेशे|संगीत और ताल|चित्रकारी|नृत्य और नाटक|डिज़ाइन|वीडियो और कहानी|स्मृति और ध्यान|बोर्ड गेम|पहेलियाँ|रणनीति और योजना|अवलोकन और प्रतिक्रिया|सुरक्षा|स्वयं की देखभाल|खेलकूद|भावनाएँ|सामाजिक कौशल|प्राथमिक परीक्षा|माध्यमिक परीक्षा|प्रवेश परीक्षा|अंग्रेज़ी परीक्षा|प्रतियोगिताएँ|विशेष शिक्षा|पुनर्वास|सुलभ शिक्षा|परिवार के साथ',
  he: 'סינית ופיניין|אנגלית|שפות אחרות|הבנת הנקרא|כתיבה|ספרות סינית|מספרים וחשבון|גאומטריה ומרחב|בעיות מילוליות|חשיבה לוגית|מתמטיקה מתקדמת|מדעי הטבע|פיזיקה וכימיה|תכנות|רובוטיקה|הנדסה ובנייה|אוריינות בינה מלאכותית|היסטוריה|גאוגרפיה|מסורת|אזרחות|כלכלה וכסף|מקצועות|מוזיקה וקצב|ציור וצביעה|מחול ותיאטרון|עיצוב|סרטים וסיפורים|זיכרון וריכוז|משחקי לוח|חידות|אסטרטגיה ותכנון|התבוננות ותגובה|בטיחות|טיפול עצמי|ספורט|רגשות|כישורים חברתיים|מבחני יסודי|בחינות חטיבה|קבלה לאוניברסיטה|מבחני אנגלית|תחרויות לימודיות|חינוך מיוחד|שיקום|למידה נגישה|למידה משפחתית',
};
export const groupNames = [...new Set(taxonomy.topics.map((t) => t.group))];
export const topics = taxonomy.topics.map((t, i) => ({
  ...t,
  groupId: groupNames.indexOf(t.group),
  index: i,
}));
export function finder(lang: Locale) {
  const [age, exact, subject, topic, mode, originals, more, top, ...stages] = labels[lang].split('|');
  const topicNames = names[lang].split('|');
  if (!exact || !subject || !topic || !mode) throw Error('Missing filter label for ' + lang);
  if (topicNames.length !== topics.length || stages.length !== taxonomy.stages.length)
    throw Error('Missing topics for ' + lang);
  return {
    age,
    exact,
    subject,
    topic,
    mode,
    originals,
    more,
    top,
    stages,
    topics: topics.map((t) => ({ ...t, label: topicNames[t.index]! })),
  };
}

export const subjectArt =
  'books abacus microscope globe_showing_asia-australia artist_palette brain red_heart graduation_cap rainbow'.split(
    ' ',
  );
export const modeArt =
  'bullseye trophy performing_arts compass test_tube building_construction potted_plant puzzle_piece soccer_ball goggles handshake'.split(
    ' ',
  );
export const topicArt =
  'scroll input_latin_letters speech_balloon open_book writing_hand_3d_default fountain_pen abacus triangular_ruler memo magnifying_glass_tilted_left light_bulb seedling alembic laptop robot bridge_at_night satellite classical_building world_map red_paper_lantern balance_scale money_bag briefcase musical_notes paintbrush ballet_shoes straight_ruler clapper_board brain chess_pawn puzzle_piece game_die eyes shield toothbrush basketball smiling_face_with_smiling_eyes people_hugging pencil school graduation_cap headphone sports_medal heart_hands_3d_default adhesive_bandage wheelchair_symbol house_with_garden'.split(
    ' ',
  );

export const comingSoon = {
  zh: '即将推出',
  en: 'Coming soon',
  ja: '近日公開',
  es: 'Próximamente',
  fr: 'À venir',
  de: 'Demnächst',
  'pt-BR': 'Em breve',
  ko: '출시 예정',
  ru: 'Скоро',
  ar: 'قريبًا',
  hi: 'जल्द आ रहा है',
  he: 'בקרוב',
};
if (
  subjectArt.length !== groupNames.length ||
  topicArt.length !== topics.length ||
  modeArt.length !== taxonomy.modes.length
) {
  throw Error('Add an icon for each new subject, topic and play style.');
}
export const bandHint = {
  zh: '学段按年龄范围匹配。选「具体年龄」，只看适合这个年龄的游戏。',
  en: 'Games may suit part of this age range. Pick an exact age to narrow the list.',
  ja: 'この年齢層の一部に適したゲームも含みます。年齢を指定して絞り込めます。',
  es: 'Los juegos pueden cubrir solo parte de la etapa. Elige una edad exacta para afinar.',
  fr: 'Les jeux peuvent convenir à une partie de cette tranche. Précisez l’âge pour affiner.',
  de: 'Spiele können für einen Teil der Altersgruppe passen. Wähle ein genaues Alter.',
  'pt-BR': 'Os jogos podem atender a parte da faixa etária. Escolha a idade exata para refinar.',
  ko: '이 연령대 일부에 해당하는 게임도 포함해요. 나이를 선택하면 더 정확해요.',
  ru: 'Игра может подходить для части диапазона. Выберите точный возраст.',
  ar: 'قد تناسب اللعبة بعض الأعمار ضمن المرحلة. اختر عمرًا محددًا لتضييق النتائج.',
  hi: 'कुछ खेल इस आयु वर्ग के एक हिस्से के लिए हैं। सही उम्र चुनकर सूची छोटी करें।',
  he: 'חלק מהמשחקים מתאימים רק לחלק מטווח הגילים. אפשר לבחור גיל מדויק.',
};
