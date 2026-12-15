// Localized interface copy. Game titles come from the site's existing catalog.
const labels = [
  "title",
  "daily",
  "again",
  "retry",
  "done",
  "recent",
  "favorites",
  "empty",
  "explore",
  "account",
  "about",
  "adult",
  "email",
  "send",
  "verify",
  "google",
  "code",
  "unavailable",
  "error",
  "logout",
  "remove",
  "confirm",
  "save",
  "unpin",
  "pins",
  "separate",
  "local",
  "limit",
] as const;
const translations: Record<string, string> = {
  en: "Family shelf|Daily number puzzle|Play again|Try a different answer|Three stars!|Recently played|Favorites|Your games will appear here.|Find games|Parent sign-in|Save selected games across devices. Play history stays on this device.|I’m 18 or older and using my own account.|Email address|Email a code|Verify & sign in|Continue with Google|6-digit code · 10 min|Sign-in is unavailable. You can still play.|Please check your details and try again.|Sign out|Delete account|Delete this account and its saved games?|Save to family shelf|Remove from shelf|Family picks|Use the same sign-in method each time. Email and Google create separate accounts.|On this device|Please wait before requesting another code.",
  zh: "家庭游戏架|每日数学小挑战|再玩一轮|换个答案试试|三颗星都点亮了！|最近玩过|我的收藏|玩过或收藏的游戏会出现在这里。|去找游戏|家长注册与登录|可以跨设备保存你挑选的游戏。游玩记录只留在本机。|我已满 18 岁，使用我本人的账号。|邮箱地址|发送验证码|验证并登录|使用 Google 登录|6 位验证码 · 10 分钟内有效|登录暂未开放，仍可免登录游玩。|请检查输入，稍后再试。|退出登录|删除账号|确定删除该账号及其全部云端收藏吗？|加入家庭游戏架|移出游戏架|家庭精选|邮箱登录和 Google 登录对应不同的账号。下次请用相同的方式登录。|本机|请求过于频繁，请稍后再试。",
  ja: "家族のゲーム棚|今日の算数チャレンジ|もう一度|別の答えを試そう|星が３つそろった！|最近遊んだゲーム|お気に入り|遊んだゲームやお気に入りがここに表示されます。|ゲームを探す|保護者の登録・ログイン|選んだゲームを他の端末でも開けます。履歴はこの端末だけに残ります。|私は18歳以上で、自分のアカウントを使います。|メールアドレス|コードを送信|確認してログイン|Google でログイン|6桁のコード・10分間有効|現在ログインできません。ログインなしで遊べます。|入力内容を確認し、もう一度お試しください。|ログアウト|アカウント削除|このアカウントと保存したゲームを削除しますか？|家族の棚に追加|棚から外す|家族のセレクト|メールと Google は別アカウントです。毎回同じ方法でログインしてください。|この端末|しばらくしてからお試しください。",
  es: "Estante familiar|Reto diario de cálculo|Otra ronda|Prueba otra respuesta|¡Tres estrellas!|Jugados recientemente|Favoritos|Aquí aparecerán tus juegos.|Buscar juegos|Acceso para padres|Guarda juegos entre dispositivos. El historial queda en este dispositivo.|Tengo al menos 18 años y uso mi propia cuenta.|Correo electrónico|Enviar código|Verificar y entrar|Continuar con Google|6 dígitos · 10 min|Acceso no disponible. Puedes jugar sin cuenta.|Revisa los datos y vuelve a intentarlo.|Salir|Eliminar cuenta|¿Eliminar esta cuenta y sus juegos guardados?|Guardar en familia|Quitar del estante|Selección familiar|Correo y Google crean cuentas distintas. Usa siempre el mismo método.|En este dispositivo|Espera antes de pedir otro código.",
  fr: "Ludothèque familiale|Défi de calcul du jour|Rejouer|Essaie une autre réponse|Trois étoiles !|Jeux récents|Favoris|Tes jeux apparaîtront ici.|Explorer les jeux|Accès parents|Retrouvez vos jeux choisis sur vos appareils. L’historique reste ici.|J’ai 18 ans ou plus et j’utilise mon propre compte.|Adresse e-mail|Envoyer un code|Vérifier et se connecter|Continuer avec Google|6 chiffres · 10 min|Connexion indisponible. Vous pouvez jouer sans compte.|Vérifiez les informations et réessayez.|Déconnexion|Supprimer le compte|Supprimer ce compte et les jeux enregistrés ?|Ajouter à la ludothèque|Retirer|Sélection familiale|E-mail et Google créent des comptes distincts. Utilisez toujours la même méthode.|Sur cet appareil|Patientez avant de demander un autre code.",
  de: "Familiensammlung|Rechenrätsel des Tages|Noch mal|Versuche eine andere Antwort|Drei Sterne!|Zuletzt gespielt|Favoriten|Hier erscheinen deine Spiele.|Spiele finden|Anmeldung für Eltern|Ausgewählte Spiele auf anderen Geräten öffnen. Der Verlauf bleibt hier.|Ich bin mindestens 18 und nutze mein eigenes Konto.|E-Mail-Adresse|Code senden|Prüfen und anmelden|Weiter mit Google|6 Ziffern · 10 Min.|Anmeldung nicht verfügbar. Spielen geht ohne Konto.|Eingabe prüfen und erneut versuchen.|Abmelden|Konto löschen|Konto und gespeicherte Spiele löschen?|Zur Sammlung|Entfernen|Familienauswahl|E-Mail und Google erstellen getrennte Konten. Immer dieselbe Methode verwenden.|Auf diesem Gerät|Bitte vor der nächsten Anfrage warten.",
  "pt-br":
    "Estante da família|Desafio diário de cálculo|Jogar de novo|Tente outra resposta|Três estrelas!|Jogados recentemente|Favoritos|Seus jogos aparecerão aqui.|Encontrar jogos|Acesso dos pais|Salve jogos em vários aparelhos. O histórico fica neste aparelho.|Tenho pelo menos 18 anos e uso minha própria conta.|E-mail|Enviar código|Verificar e entrar|Continuar com Google|6 dígitos · 10 min|Login indisponível. É possível jogar sem conta.|Confira os dados e tente novamente.|Sair|Excluir conta|Excluir esta conta e os jogos salvos?|Adicionar à estante|Remover|Seleção da família|E-mail e Google criam contas diferentes. Use sempre o mesmo método.|Neste aparelho|Aguarde antes de pedir outro código.",
  ko: "가족 게임 서재|오늘의 수학 퀴즈|다시 하기|다른 답을 골라 보세요|별 세 개 완성!|최근 게임|즐겨찾기|게임이 여기에 표시됩니다.|게임 찾기|보호자 가입 및 로그인|선택한 게임을 다른 기기에서도 열 수 있습니다. 기록은 이 기기에만 남습니다.|만 18세 이상이며 본인 계정을 사용합니다.|이메일 주소|코드 보내기|확인 후 로그인|Google로 계속하기|6자리 코드 · 10분 유효|현재 로그인할 수 없습니다. 계정 없이 플레이할 수 있습니다.|입력을 확인하고 다시 시도하세요.|로그아웃|계정 삭제|이 계정과 저장된 게임을 삭제할까요?|서재에 추가|삭제|가족 추천|이메일과 Google 계정은 별개입니다. 같은 방법으로 로그인하세요.|이 기기|잠시 후 다시 요청하세요.",
  ru: "Семейная полка|Задача дня|Ещё раз|Попробуй другой ответ|Три звезды!|Недавние игры|Избранное|Здесь появятся твои игры.|Найти игры|Вход для родителей|Открывайте выбранные игры на разных устройствах. История остаётся здесь.|Мне есть 18 лет, я использую свою учётную запись.|Эл. почта|Выслать код|Проверить и войти|Войти через Google|6 цифр · 10 минут|Вход недоступен. Можно играть без аккаунта.|Проверьте данные и повторите попытку.|Выйти|Удалить аккаунт|Удалить аккаунт и сохранённые игры?|На полку|Убрать|Выбор семьи|Почта и Google создают разные аккаунты. Используйте один способ входа.|На этом устройстве|Подождите перед повторным запросом.",
  hi: "परिवार के खेल|आज का गणित सवाल|फिर खेलें|दूसरा जवाब आज़माएँ|तीन सितारे!|हाल में खेले गए|पसंदीदा|आपके खेल यहाँ दिखेंगे।|खेल खोजें|अभिभावक लॉगिन|चुने हुए खेल अन्य डिवाइस पर खोलें। इतिहास यहीं रहता है।|मेरी उम्र कम से कम 18 साल है और मैं अपना खाता इस्तेमाल कर रहा हूँ।|ईमेल पता|कोड भेजें|पुष्टि और लॉगिन|Google से जारी रखें|6 अंक · 10 मिनट|लॉगिन उपलब्ध नहीं है। बिना खाते के खेलें।|जानकारी जाँचें और दोबारा कोशिश करें।|लॉग आउट|खाता हटाएँ|खाता और सहेजे खेल हटाएँ?|परिवार में जोड़ें|हटाएँ|परिवार की पसंद|ईमेल और Google अलग खाते बनाते हैं। हमेशा एक ही तरीका चुनें।|इस डिवाइस पर|नया कोड माँगने से पहले प्रतीक्षा करें।",
  ar: "رف ألعاب العائلة|تحدي الحساب اليومي|العب مجددًا|جرّب إجابة أخرى|ثلاث نجوم!|ألعاب حديثة|المفضلة|ستظهر ألعابك هنا.|استكشف الألعاب|دخول الوالدين|احفظ الألعاب المختارة عبر الأجهزة. يبقى السجل على هذا الجهاز.|عمري 18 عامًا أو أكثر وأستخدم حسابي الخاص.|البريد الإلكتروني|إرسال الرمز|تأكيد ودخول|المتابعة باستخدام Google|6 أرقام · 10 دقائق|الدخول غير متاح. يمكنك اللعب بدون حساب.|تحقق من البيانات وحاول مجددًا.|خروج|حذف الحساب|حذف الحساب والألعاب المحفوظة؟|إضافة للرف|إزالة|اختيارات العائلة|البريد وGoogle ينشئان حسابين مختلفين. استخدم نفس الطريقة دائمًا.|على هذا الجهاز|انتظر قبل طلب رمز آخر.",
  he: "מדף המשחקים המשפחתי|אתגר חשבון יומי|לשחק שוב|נסו תשובה אחרת|שלושה כוכבים!|משחקים אחרונים|מועדפים|כאן יופיעו המשחקים שלך.|חיפוש משחקים|כניסה להורים|משחקים נבחרים זמינים במכשירים נוספים. ההיסטוריה נשארת כאן.|מלאו לי 18 ואני משתמש בחשבון שלי.|דוא״ל|שליחת קוד|אימות וכניסה|המשך עם Google|6 ספרות · 10 דקות|הכניסה אינה זמינה. אפשר לשחק ללא חשבון.|בדקו את הפרטים ונסו שוב.|יציאה|מחיקת חשבון|למחוק את החשבון והמשחקים שנשמרו?|הוספה למדף|הסרה|בחירת המשפחה|דוא״ל ו-Google יוצרים חשבונות נפרדים. השתמשו באותה שיטה תמיד.|במכשיר הזה|המתינו לפני בקשת קוד נוסף.",
};
export const languages = Object.keys(translations);
// An adult selects each item for one upload. No background sync.
const reportCopy: Record<string, string> = {
  zh: "学习记录|无需注册即可玩。家长可手动同步收藏和今天勾选的练习，保留最近 30 个记录日。同一天合并项目，答对题数取较高值。|答对题数|同步所选记录|删除当天云端记录|已更新|删除账号及全部云端收藏和学习记录？",
  en: "Learning journal|Play without signing up. Parents can save favorites and select today’s practice. We keep the last 30 saved days, combining activities and keeping the higher daily score.|Correct answers|Save selected items|Delete day from cloud|Updated|Delete this account, saved games and learning journal?",
  ja: "学習記録|登録なしで遊べます。保護者はお気に入りと今日選んだ練習を保存できます。直近30日分を保存し、同日は項目をまとめ正解数の多い方を残します。|正解数|選択した記録を保存|この日のクラウド記録を削除|更新しました|アカウントとクラウドのお気に入り、学習記録を削除しますか？",
  es: "Aprendizaje|Juega sin registro. Los adultos pueden guardar favoritos y prácticas seleccionadas de hoy. Se conservan los últimos 30 días guardados, con actividades combinadas y el mejor resultado diario.|Aciertos|Guardar selección|Borrar día de la nube|Actualizado|¿Eliminar cuenta, favoritos y aprendizaje en la nube?",
  fr: "Carnet de progrès|Jeu sans inscription. Les parents peuvent sauvegarder les favoris et les exercices choisis du jour. Les 30 derniers jours enregistrés regroupent les activités et le meilleur score de chaque jour.|Bonnes réponses|Enregistrer la sélection|Effacer ce jour du cloud|Mis à jour|Supprimer le compte, les favoris et le carnet en ligne ?",
  de: "Lerntagebuch|Spielen ohne Anmeldung. Eltern können Favoriten und ausgewählte Übungen von heute speichern. Die letzten 30 gespeicherten Tage enthalten alle gewählten Übungen und das beste Tagesergebnis.|Richtig gelöst|Auswahl speichern|Tag aus Cloud löschen|Aktualisiert|Konto, Favoriten und Lerntagebuch aus der Cloud löschen?",
  "pt-br":
    "Registro de aprendizagem|Jogue sem cadastro. Os responsáveis podem salvar favoritos e práticas de hoje. Mantemos os últimos 30 dias salvos, reunindo as atividades e o melhor resultado de cada dia.|Acertos|Salvar seleção|Excluir dia da nuvem|Atualizado|Excluir conta, favoritos e registros da nuvem?",
  ko: "학습 기록|가입 없이 플레이하세요. 보호자가 즐겨찾기와 오늘 선택한 활동을 저장할 수 있어요. 최근 기록 30일을 보관하고 같은 날은 활동을 합쳐 더 높은 점수를 남겨요.|정답 수|선택한 기록 저장|해당 날짜 클라우드 기록 삭제|저장 완료|계정과 클라우드의 즐겨찾기 및 학습 기록을 삭제할까요?",
  ru: "Дневник занятий|Играйте без регистрации. Родители могут сохранить избранное и выбранные занятия за сегодня. Хранятся последние 30 записанных дней. За день объединяем занятия и берём лучший результат.|Верных ответов|Сохранить выбранное|Удалить день из облака|Обновлено|Удалить аккаунт, избранное и дневник из облака?",
  hi: "सीखने की डायरी|बिना पंजीकरण खेलें। अभिभावक पसंदीदा खेल और आज का चुना अभ्यास सहेज सकते हैं। पिछले 30 दर्ज दिनों के अभ्यास और हर दिन का सबसे अच्छा स्कोर रखा जाता है।|सही उत्तर|चुना अभ्यास सहेजें|क्लाउड से दिन हटाएँ|अपडेट हुआ|खाता, पसंदीदा और क्लाउड डायरी हटाएँ?",
  ar: "سجل التعلّم|العب بلا تسجيل. يمكن للوالدين حفظ المفضلة وتدريبات اليوم المختارة. نحتفظ بآخر 30 يومًا مسجّلًا ونجمع أنشطة اليوم بأفضل نتيجة.|إجابات صحيحة|حفظ المحدد|حذف اليوم من السحابة|تم التحديث|حذف الحساب والمفضلة والسجل من السحابة؟",
  he: "יומן למידה|אפשר לשחק ללא הרשמה. הורים יכולים לשמור מועדפים ותרגולים שנבחרו היום. נשמרים 30 הימים האחרונים שתועדו עם איחוד פעילויות והתוצאה הטובה בכל יום.|תשובות נכונות|שמירת הבחירה|מחיקת היום מהענן|עודכן|למחוק חשבון, מועדפים ויומן מהענן?",
};
export function copyFor(lang: string) {
  const values = (translations[lang] || translations.en!).split("|");
  if (values.length !== labels.length)
    throw Error("Family translations: " + lang);
  const [records, scope, score, upload, clearDay, updated, confirm] = (
    reportCopy[lang] || reportCopy.en!
  ).split("|");
  const base = Object.fromEntries(
    labels.map((key, i) => [key, values[i]]),
  ) as Record<(typeof labels)[number], string>;
  return {
    ...base,
    records,
    scope,
    score,
    upload,
    clearDay,
    updated,
    confirm: confirm!,
    about: scope,
  };
}
