import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { SettingsProvider } from './lib/settings.jsx';
import { P } from './lib/paths.js';
import { motionAllowed, loaderState } from './motion/motion.js';
import Home from './pages/Home.jsx';
import NotFound from './pages/NotFound.jsx';

const About = lazy(() => import('./pages/About.jsx'));
const VisionMission = lazy(() => import('./pages/VisionMission.jsx'));
const Leadership = lazy(() => import('./pages/Leadership.jsx'));
const Ministries = lazy(() => import('./pages/Ministries.jsx'));
const WorshipPraise = lazy(() => import('./pages/WorshipPraise.jsx'));
const Ministry = lazy(() => import('./pages/Ministry.jsx'));
const LiberiaBranch = lazy(() => import('./pages/LiberiaBranch.jsx'));
const Vem = lazy(() => import('./pages/Vem.jsx'));
const Events = lazy(() => import('./pages/Events.jsx'));
const EventDetail = lazy(() => import('./pages/EventDetail.jsx'));
const Gallery = lazy(() => import('./pages/Gallery.jsx'));
const Live = lazy(() => import('./pages/Live.jsx'));
const PrayerRequests = lazy(() => import('./pages/PrayerRequests.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const Donate = lazy(() => import('./pages/Donate.jsx'));
const DonateSuccess = lazy(() => import('./pages/DonateSuccess.jsx'));
const PhotoCredits = lazy(() => import('./pages/PhotoCredits.jsx'));
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

// Paths in sitePaths.js end with "/"; React Router matches with or without it.
const r = (p) => p.replace(/\/$/, '') || '/';

// The opening loader plays when a visit starts on the homepage (as in the design).
// Decided once at startup so re-renders (and StrictMode) cannot change it.
const SHOW_LOADER = typeof window !== 'undefined' && window.location.pathname === '/' && motionAllowed();
if (SHOW_LOADER) loaderState.start();

export default function App() {
  const showLoader = SHOW_LOADER;
  return (
    <Routes>
      <Route path="/admin/*" element={<AdminApp />} />
      <Route element={<SettingsProvider><Layout showLoader={showLoader} /></SettingsProvider>}>
        <Route index element={<Home />} />
        <Route path={r(P.about)} element={<About />} />
        <Route path={r(P.visionMission)} element={<VisionMission />} />
        <Route path={r(P.leadership)} element={<Leadership />} />
        <Route path={r(P.ministries)} element={<Ministries />} />
        <Route path={r(P.worshipAndPraise)} element={<WorshipPraise />} />
        <Route path={r(P.liberiaBranch)} element={<LiberiaBranch />} />
        <Route path={r(P.visionEducationMission)} element={<Vem />} />
        <Route path={r(P.events)} element={<Events />} />
        <Route path={`${r(P.events)}/:slug`} element={<EventDetail />} />
        <Route path={r(P.media)} element={<Gallery />} />
        <Route path={r(P.live)} element={<Live />} />
        <Route path={r(P.prayerRequests)} element={<PrayerRequests />} />
        <Route path={r(P.contact)} element={<Contact />} />
        <Route path={r(P.donate)} element={<Donate />} />
        <Route path={r(P.donateSuccess)} element={<DonateSuccess />} />
        <Route path={r(P.photoCredits)} element={<PhotoCredits />} />
        {/* Ministry pages live at the root (/evangelism/, /men-ministry/ …) per the SEO document. */}
        <Route path="/:slug" element={<Ministry />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
