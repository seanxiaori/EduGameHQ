import type { Locale } from './tideport';

const actions: Record<Locale, string> = {
  zh: '收藏|已收藏|分享|复制链接|链接已复制|刷新|刷新游戏？未保存的进度可能会丢失。|退出全屏|关闭|独立玩 · 可存档|站内试玩|继续玩',
  en: 'Save|Saved|Share|Copy link|Link copied|Reload|Reload the game? Unsaved progress may be lost.|Exit fullscreen|Close|Open with saves|Try here|Resume',
  ja: 'お気に入り|追加済み|共有|リンクをコピー|コピーしました|再読み込み|ゲームを再読み込みしますか？未保存の進行状況が失われる場合があります。|全画面を終了|閉じる|別画面で保存して遊ぶ|ここで試す|再開',
  es: 'Guardar|Guardado|Compartir|Copiar enlace|Enlace copiado|Recargar|¿Recargar el juego? Podrías perder el progreso sin guardar.|Salir de pantalla completa|Cerrar|Abrir con guardado|Probar aquí|Continuar',
  'pt-BR':
    'Salvar|Salvo|Compartilhar|Copiar link|Link copiado|Recarregar|Recarregar o jogo? O progresso não salvo pode ser perdido.|Sair da tela cheia|Fechar|Abrir com salvamento|Testar aqui|Continuar',
  fr: 'Favori|Enregistré|Partager|Copier le lien|Lien copié|Recharger|Recharger le jeu ? La progression non enregistrée risque d’être perdue.|Quitter le plein écran|Fermer|Ouvrir avec sauvegarde|Essayer ici|Reprendre',
  de: 'Merken|Gemerkt|Teilen|Link kopieren|Link kopiert|Neu laden|Spiel neu laden? Ungespeicherte Fortschritte können verloren gehen.|Vollbild beenden|Schließen|Mit Speicherfunktion öffnen|Hier testen|Fortsetzen',
  ko: '즐겨찾기|저장됨|공유|링크 복사|복사 완료|새로고침|게임을 새로고침할까요? 저장하지 않은 진행 상황은 사라질 수 있습니다.|전체 화면 종료|닫기|저장 가능한 창에서 열기|여기서 체험|계속하기',
  ru: 'В избранное|В избранном|Поделиться|Копировать ссылку|Ссылка скопирована|Обновить|Обновить игру? Несохранённый прогресс может быть потерян.|Выйти из полноэкранного режима|Закрыть|Открыть с сохранением|Попробовать здесь|Продолжить',
  ar: 'حفظ|محفوظة|مشاركة|نسخ الرابط|تم نسخ الرابط|إعادة التحميل|هل تريد إعادة تحميل اللعبة؟ قد تفقد التقدم غير المحفوظ.|إنهاء ملء الشاشة|إغلاق|افتح مع الحفظ|جرّب هنا|متابعة',
  hi: 'सहेजें|सहेजा गया|साझा करें|लिंक कॉपी करें|लिंक कॉपी हुआ|फिर लोड करें|खेल फिर लोड करें? बिना सहेजी प्रगति खो सकती है।|फ़ुल स्क्रीन से बाहर आएँ|बंद करें|सहेजने के लिए अलग खोलें|यहाँ आज़माएँ|जारी रखें',
  he: 'שמירה|נשמר|שיתוף|העתקת קישור|הקישור הועתק|רענון|לטעון את המשחק מחדש? התקדמות שלא נשמרה עלולה ללכת לאיבוד.|יציאה ממסך מלא|סגירה|פתיחה עם שמירה|ניסיון כאן|המשך',
};
export function playerUI(lang: Locale) {
  const [
    favorite,
    saved,
    share,
    copyLink,
    linkCopied,
    reload,
    confirmReload,
    exit,
    close,
    standalone,
    trial,
    resume,
  ] = actions[lang].split('|') as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  return {
    favorite,
    saved,
    share,
    copyLink,
    linkCopied,
    reload,
    confirmReload,
    exit,
    close,
    standalone,
    trial,
    resume,
  };
}
