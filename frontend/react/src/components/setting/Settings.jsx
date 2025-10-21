import { useEffect, useState } from 'react';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';

export default function Setting() {
  const [collapsed, setCollapsed] = useState(false);

  const [appearance, setAppearance] = useState('Light');
  const [language, setLanguage] = useState('English');
  const [twoFA, setTwoFA] = useState(true);
  const [mobilePush, setMobilePush] = useState(true);
  const [desktopPush, setDesktopPush] = useState(true);
  const [emailNotif, setEmailNotif] = useState(true);

  useEffect(() => {
    // load from localStorage
    try {
      const saved = JSON.parse(localStorage.getItem('app_settings') || '{}');
      if (saved.appearance) setAppearance(saved.appearance);
      if (saved.language) setLanguage(saved.language);
      if (typeof saved.twoFA === 'boolean') setTwoFA(saved.twoFA);
      if (typeof saved.mobilePush === 'boolean') setMobilePush(saved.mobilePush);
      if (typeof saved.desktopPush === 'boolean') setDesktopPush(saved.desktopPush);
      if (typeof saved.emailNotif === 'boolean') setEmailNotif(saved.emailNotif);
    } catch {}
  }, []);

  useEffect(() => {
    const payload = { appearance, language, twoFA, mobilePush, desktopPush, emailNotif };
    localStorage.setItem('app_settings', JSON.stringify(payload));
  }, [appearance, language, twoFA, mobilePush, desktopPush, emailNotif]);

  const Row = ({ title, desc, right }) => (
    <div className="flex items-center justify-between p-5 border-b last:border-b-0 transition-all tranquat hover:bg-gray-50">
      <div>
        <div className="text-[15px] font-semibold text-gray-900">{title}</div>
        <div className="text-sm text-gray-500">{desc}</div>
      </div>
      <div className="ml-4">{right}</div>
    </div>
  );

  const Toggle = ({ checked, onChange }) => (
    <button
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all tranquat ${checked ? 'bg-emerald-500' : 'bg-gray-300'}`}
      aria-pressed={checked}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white transition-all tranquat ${checked ? 'translate-x-5' : 'translate-x-1'}`}
      />
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar onMenuToggle={() => setCollapsed((v) => !v)} collapsed={collapsed} />
        <div className="p-6">
          <div className="max-w-3xl mx-auto bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
            <Row
              title="Appearance"
              desc="Customize how your theme looks on your device"
              right={(
                <div className="flex items-center gap-2">
                  <select
                    value={appearance}
                    onChange={(e) => setAppearance(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-gray-300 bg-white transition-all tranquat focus:ring-2 focus:ring-blue-500"
                  >
                    <option>Light</option>
                    <option>Dark</option>
                    <option>System</option>
                  </select>
                </div>
              )}
            />

            <Row
              title="Language"
              desc="Select your language"
              right={(
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-gray-300 bg-white transition-all tranquat focus:ring-2 focus:ring-blue-500"
                >
                  <option>English</option>
                  <option>Urdu</option>
                  <option>Arabic</option>
                </select>
              )}
            />

            <Row
              title="Two-factor Authentication"
              desc="Keep your account secure by enabling 2FA via mail"
              right={<Toggle checked={twoFA} onChange={setTwoFA} />}
            />
            <Row
              title="Mobile Push Notifications"
              desc="Receive push notification"
              right={<Toggle checked={mobilePush} onChange={setMobilePush} />}
            />
            <Row
              title="Desktop Notification"
              desc="Receive push notification in desktop"
              right={<Toggle checked={desktopPush} onChange={setDesktopPush} />}
            />
            <Row
              title="Email Notifications"
              desc="Receive email notification"
              right={<Toggle checked={emailNotif} onChange={setEmailNotif} />}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
