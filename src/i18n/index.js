// Simple i18n implementation for Chinese/English switching
const translations = {
  en: {
    // Home page
    'selectEmotion': 'Select Your Emotion',
    'chooseEmotion': '-- Choose an emotion --',
    'youSelected': 'You selected:',
    'startDialogue': 'Start Dialogue',
    'home': 'Home',
    'admin': 'Admin',
    'switchLanguage': 'Switch Language',
    'chinese': '中文',
    'english': 'English',
    'generateEmotionCard': 'Generate Emotion Card',
    'emotionCard': 'Emotion Card',
    'emotion': 'Emotion',
    'thought': 'Thought',
    'behavior': 'Behavior',
    'tasks': 'Tasks',
    'sessions': 'Sessions',
    'statistics': 'Statistics',
    'noSessions': 'No sessions yet',
    'totalSessions': 'Total Sessions',
    'totalQAPairs': 'Total Q&A Pairs',
    'totalETBSummaries': 'Total ETB Summaries',
    'totalTasks': 'Total Tasks',
    'completedTasks': 'Completed Tasks',
    'recommendedTasks': 'Recommended Micro-Tasks',
    'generatingTasks': 'Generating Micro-Tasks...',
  },
  zh: {
    // Home page
    'selectEmotion': '选择您的情绪',
    'chooseEmotion': '-- 选择一种情绪 --',
    'youSelected': '您选择了：',
    'startDialogue': '开始对话',
    'home': '首页',
    'admin': '管理',
    'switchLanguage': '切换语言',
    'chinese': '中文',
    'english': 'English',
    'generateEmotionCard': '生成情绪卡片',
    'emotionCard': '情绪卡片',
    'emotion': '情绪',
    'thought': '想法',
    'behavior': '行为',
    'tasks': '任务',
    'sessions': '会话',
    'statistics': '统计',
    'noSessions': '还没有会话',
    'totalSessions': '总会话数',
    'totalQAPairs': '总问答对数',
    'totalETBSummaries': '总ETB摘要数',
    'totalTasks': '总任务数',
    'completedTasks': '已完成任务数',
    'recommendedTasks': '推荐微任务',
    'generatingTasks': '正在生成微任务...',
  }
};

let currentLanguage = localStorage.getItem('language') || 'en';

export const setLanguage = (lang) => {
  if (translations[lang]) {
    currentLanguage = lang;
    localStorage.setItem('language', lang);
  }
};

export const getLanguage = () => currentLanguage;

export const t = (key) => {
  return translations[currentLanguage]?.[key] || translations.en[key] || key;
};

export default { setLanguage, getLanguage, t };

