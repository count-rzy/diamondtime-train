import { t, useLanguage } from './i18n'
import {
  BrowserRouter,
  Navigate,
  Link,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { Menu, TrainFront, X } from 'lucide-react'
import { useState, useEffect } from 'react'
import { AuthPage, AuthProvider, Protected, useAuth } from './Auth'
import { CreateJourney, HistoryPage } from './JourneyPages'
import Dashboard from './Dashboard'
import Atlas from './Atlas'
import { DiaryPage, StatisticsPage, SettingsPage } from './OtherPages'
import MusicPlayer from './MusicPlayer'
import { CompartmentOverlayContext } from './CompartmentOverlays'
import RailIllustration from './RailIllustration'
import { TrainAudioProvider, TrainSoundStatus } from './TrainAudio'

// Small enamel pictograms on the carriage directory, on a 16px grid.
const signs = {
  cabin:
    'M3 1h10v1h1v10h-2v1h2v2h-3v-2H5v2H2v-2h2v-1H2V2h1zM4 4v4h3V4zm5 0v4h3V4zm-5 6v1h2v-1zm6 0v1h2v-1z',
  ticket: 'M1 3h14v4h-2v2h2v4H1V9h2V7H1zm8 1v2h1V4zm0 3v2h1V7zm0 3v2h1v-2z',
  book: 'M3 1h11v14H3v-2H1v-2h2V9H1V7h2V5H1V3h2zm3 2v10h1V3zm3 2v2h3V5z',
  map: 'M1 3h2V2h3v1h4V2h3V1h2v12h-2v1h-3v1H6v-1H3v1H1zm4 1v8h1V4zm5 1v8h1V5z',
  stats: 'M1 9h3v5H1zm5-4h3v9H6zm5-4h3v13h-3z',
  clock: 'M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2zm2 2v6h5V7H9V3z',
  settings: 'M1 3h3V1h3v2h8v2H7v2H4V5H1zm0 7h8V8h3v2h3v2h-3v2H9v-2H1z',
}

const links = () => [
  { to: '/dashboard', icon: signs.cabin, text: t('ui.overview') },
  { to: '/journeys/new', icon: signs.ticket, text: t('ui.new_journey') },
  { to: '/diary', icon: signs.book, text: t('ui.travel_diary') },
  { to: '/atlas', icon: signs.map, text: t('rail.atlas') },
  { to: '/statistics', icon: signs.stats, text: t('ui.statistics') },
  { to: '/history', icon: signs.clock, text: t('ui.journey_history') },
  { to: '/settings', icon: signs.settings, text: t('ui.settings') },
]

function Shell() {
  useLanguage()

  const { user } = useAuth()
  const location = useLocation()
  const immersive = location.pathname === '/dashboard'
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeOverlay, setActiveOverlay] = useState(null)
  const [radioPlaying, setRadioPlaying] = useState(false)
  useEffect(() => setActiveOverlay(null), [location.pathname])
  return (
    <CompartmentOverlayContext.Provider value={{ activeOverlay, setActiveOverlay, radioPlaying }}>
      <div className={`app-shell ${immersive ? 'immersive-shell' : ''}`}>
        <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
          <div className="sidebar-top">
            <Link to="/dashboard" className="brand" onClick={() => setMenuOpen(false)}>
              ✦ LAST TRAIN
            </Link>
            <button
              className="icon-button close-menu"
              aria-label={t('ui.close_menu')}
              onClick={() => setMenuOpen(false)}
            >
              <X size={20} />
            </button>
          </div>
          <div className="sidebar-scroll" tabIndex={0}>
            <div className="sidebar-caption">{t('ui.the_journey')}</div>
            <nav aria-label={t('ui.main_navigation')}>
              {links().map(({ to, icon, text }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/dashboard'}
                  onClick={(event) => {
                    setMenuOpen(false)
                    if (to === '/journeys/new' && immersive) {
                      event.preventDefault()
                      setActiveOverlay('journey')
                    }
                  }}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <svg
                    aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 16 16"
                    shapeRendering="crispEdges"
                  >
                    <path fill="currentColor" fillRule="evenodd" d={icon} />
                  </svg>
                  {text}
                </NavLink>
              ))}
            </nav>
            <div className="sidebar-bottom">
              <TrainSoundStatus />
              <div className="rail-note">
                <TrainFront size={22} />
                <span>
                  {t('ui.one_quiet_mile')} <br />
                  {t('ui.at_a_time')}{' '}
                </span>
              </div>
              <div className="user-chip">
                <div className="avatar">{user?.username?.[0]?.toUpperCase()}</div>
                <div>
                  <strong>{user?.first_name || user?.username}</strong>
                  <small>{t('ui.traveler')}</small>
                </div>
              </div>
            </div>
          </div>
        </aside>
        <div className="shell-main">
          <header className="mobile-header">
            <button
              className="icon-button"
              aria-label={t('ui.open_menu')}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={22} />
            </button>
            <Link to="/dashboard" className="brand">
              ✦ LAST TRAIN
            </Link>
          </header>
          <main
            data-room={location.pathname.slice(1)}
            className={`content ${immersive ? 'immersive-content' : ''}`}
          >
            <Outlet />
          </main>
          <MusicPlayer
            open={activeOverlay === 'radio'}
            onClose={() => setActiveOverlay(null)}
            onPlaybackChange={setRadioPlaying}
          />
        </div>
        {menuOpen && (
          <button
            aria-label={t('ui.close_menu')}
            className="menu-scrim"
            onClick={() => setMenuOpen(false)}
          />
        )}
      </div>
    </CompartmentOverlayContext.Provider>
  )
}

function NotFound() {
  useLanguage()

  return (
    <main className="not-found">
      <div>
        <RailIllustration kind="train" />
        <span className="eyebrow">{t('ui.404_wrong_platform')}</span>
        <h1>{t('ui.this_train_doesn_t_stop_here')}</h1>
        <p>{t('ui.let_s_get_you_back_on_track')}</p>
        <Link to="/" className="button primary">
          {t('ui.return_home')}{' '}
        </Link>
      </div>
    </main>
  )
}

function AppRoutes() {
  useLanguage()

  const routes = [
    ['/dashboard', Dashboard],
    ['/journeys/new', CreateJourney],
    ['/diary', DiaryPage],
    ['/atlas', Atlas],
    ['/statistics', StatisticsPage],
    ['/history', HistoryPage],
    ['/settings', SettingsPage],
  ]
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route
        element={
          <Protected>
            <Shell />
          </Protected>
        }
      >
        {routes.map(([path, Page]) => (
          <Route key={path} path={path} element={<Page />} />
        ))}
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default function App() {
  useLanguage()
  useEffect(() => {
    const visibility = () => {
      document.documentElement.dataset.hidden = String(document.hidden)
    }
    document.addEventListener('visibilitychange', visibility)
    visibility()
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [])

  return (
    <BrowserRouter>
      <AuthProvider>
        <TrainAudioProvider>
          <AppRoutes />
        </TrainAudioProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
