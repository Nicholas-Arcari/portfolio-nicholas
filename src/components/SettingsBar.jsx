import { useTheme } from '../contexts/themeContext';
import { useLanguage } from '../contexts/languageContext';
import '../i18n/settings';

const SettingsBar = () => {
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();
  // the language the button switches to: its code is what the button shows, and the name of a
  // control must contain what it shows (WCAG 2.5.3), so "EN (English)", not just "English"
  const other = language === 'it' ? { code: 'EN', name: t('settings.langEn') } : { code: 'IT', name: t('settings.langIt') };

  return (
    <div className="settings-bar">
      <button
        className="settings-btn settings-pill"
        onClick={toggleTheme}
        aria-label={theme === 'light' ? t('settings.darkMode') : t('settings.lightMode')}
      >
        <i className={`icon solid ${theme === 'light' ? 'fa-moon' : 'fa-sun'}`}></i>
      </button>

      <button
        className="settings-btn settings-pill"
        onClick={toggleLanguage}
        aria-label={`${other.code} (${other.name})`}
      >
        <span className="lang-label">{other.code}</span>
      </button>
    </div>
  );
};

export default SettingsBar;
