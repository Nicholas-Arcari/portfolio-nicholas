// src/App.jsx
import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeProvider';
import { LanguageProvider } from './contexts/LanguageProvider';
import Home from './pages/Home';
import MobileNav from './components/MobileNav';
import SettingsBar from './components/SettingsBar';
import SkipLink from './components/SkipLink';
import PageTransition from './components/PageTransition';
import PageError from './components/PageError';
import './HackerTheme.css';

// Ogni pagina tranne la home si scarica solo quando serve: chi apre il sito
// non paga il codice delle pagine che non visita (gli homework, con calcoli,
// testi e grafici, pesano qualche centinaio di kB).
const Ricette = lazy(() => import('./pages/Ricette'));
const Cocktail = lazy(() => import('./pages/Cocktail'));
const Cocktail_classici = lazy(() => import('./pages/Cocktail_classici'));
const Stampe3d = lazy(() => import('./pages/Stampe3d'));
const Galleria = lazy(() => import('./pages/Galleria'));
const Pizze = lazy(() => import('./pages/Pizze'));
const FreelanceDetails = lazy(() => import('./pages/FreelanceDetails'));
const UniversityDetails = lazy(() => import('./pages/UniversityDetails'));
const MasterDetails = lazy(() => import('./pages/MasterDetails'));
const About = lazy(() => import('./pages/About'));
const NotFound = lazy(() => import('./pages/NotFound'));
const CyberServices = lazy(() => import('./pages/CyberServices'));
const CitizenShield = lazy(() => import('./pages/CitizenShield'));
const FinanzMe = lazy(() => import('./pages/FinanzMe'));
const ByteBulk = lazy(() => import('./pages/ByteBulk'));
const SeedCast = lazy(() => import('./pages/SeedCast'));
const StatisticsHomework = lazy(() => import('./pages/statistics/StatisticsHomework'));
const Homework1 = lazy(() => import('./pages/statistics/Homework1'));
const Homework2 = lazy(() => import('./pages/statistics/Homework2'));
const Homework2a = lazy(() => import('./pages/statistics/Homework2a'));
const Homework3 = lazy(() => import('./pages/statistics/Homework3'));
const Homework4 = lazy(() => import('./pages/statistics/Homework4'));
const Homework5 = lazy(() => import('./pages/statistics/Homework5'));
const Homework6 = lazy(() => import('./pages/statistics/Homework6'));
const Homework7 = lazy(() => import('./pages/statistics/Homework7'));
const Homework8 = lazy(() => import('./pages/statistics/Homework8'));
const Homework9 = lazy(() => import('./pages/statistics/Homework9'));
const Homework10 = lazy(() => import('./pages/statistics/Homework10'));
const Project1 = lazy(() => import('./pages/statistics/Project1'));
const Thesis = lazy(() => import('./pages/statistics/Thesis'));
const RetiList = lazy(() => import('./pages/reti/RetiList'));
const RetiExercise = lazy(() => import('./pages/reti/RetiExercise'));
const DistributedList = lazy(() => import('./pages/distributed/DistributedList'));
const DistributedLecture = lazy(() => import('./pages/distributed/DistributedLecture'));
const SsaList = lazy(() => import('./pages/ssa/SsaList'));
const SsaLecture = lazy(() => import('./pages/ssa/SsaLecture'));
const Theory1 = lazy(() => import('./pages/statistics/theory/Theory1'));
const Theory2 = lazy(() => import('./pages/statistics/theory/Theory2'));
const Theory2a = lazy(() => import('./pages/statistics/theory/Theory2a'));
const Theory3 = lazy(() => import('./pages/statistics/theory/Theory3'));
const Theory4 = lazy(() => import('./pages/statistics/theory/Theory4'));
const Theory5 = lazy(() => import('./pages/statistics/theory/Theory5'));
const Theory6 = lazy(() => import('./pages/statistics/theory/Theory6'));
const Theory7 = lazy(() => import('./pages/statistics/theory/Theory7'));
const Theory8 = lazy(() => import('./pages/statistics/theory/Theory8'));
const Theory9 = lazy(() => import('./pages/statistics/theory/Theory9'));
const Theory10 = lazy(() => import('./pages/statistics/theory/Theory10'));

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <MobileNav />
        <SkipLink />
        <SettingsBar />
        {/* annuncia ai lettori di schermo il titolo della pagina nuova (src/utils/usePageTitle.js) */}
        <div id="route-announcer" className="visually-hidden" aria-live="polite" aria-atomic="true" />

        <PageTransition>
          <PageError>
            <Suspense fallback={<div className="page-loading" aria-busy="true" />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/ricette" element={<Ricette />} />
                <Route path="/pizze" element={<Pizze />} />
                <Route path="/cocktail" element={<Cocktail />} />
                <Route path="/cocktail-classici" element={<Cocktail_classici />} />
                <Route path="/stampe3d" element={<Stampe3d />} />
                <Route path="/galleria" element={<Galleria />} />
                <Route path="/freelance-details" element={<FreelanceDetails />} />
                <Route path="/university-details" element={<UniversityDetails />} />
                <Route path="/master-details" element={<MasterDetails />} />
                <Route path="/about" element={<About />} />
                <Route path="/cyber-services" element={<CyberServices />} />
                <Route path="/citizen-shield" element={<CitizenShield />} />
                <Route path="/finanzme" element={<FinanzMe />} />
                <Route path="/bytebulk" element={<ByteBulk />} />
                <Route path="/seedcast" element={<SeedCast />} />
                <Route path="/statistics" element={<StatisticsHomework />} />
                <Route path="/statistics/homework-1" element={<Homework1 />} />
                <Route path="/statistics/homework-2" element={<Homework2 />} />
                <Route path="/statistics/homework-2a" element={<Homework2a />} />
                <Route path="/statistics/homework-3" element={<Homework3 />} />
                <Route path="/statistics/homework-4" element={<Homework4 />} />
                <Route path="/statistics/homework-5" element={<Homework5 />} />
                <Route path="/statistics/homework-6" element={<Homework6 />} />
                <Route path="/statistics/homework-7" element={<Homework7 />} />
                <Route path="/statistics/homework-8" element={<Homework8 />} />
                <Route path="/statistics/homework-9" element={<Homework9 />} />
                <Route path="/statistics/homework-10" element={<Homework10 />} />
                <Route path="/statistics/project-1" element={<Project1 />} />
                <Route path="/statistics/thesis" element={<Thesis />} />
                <Route path="/reti-di-calcolatori" element={<RetiList />} />
                <Route path="/reti-di-calcolatori/:slug" element={<RetiExercise />} />
                <Route path="/distributed-systems" element={<DistributedList />} />
                <Route path="/distributed-systems/:slug" element={<DistributedLecture />} />
                <Route path="/security-in-software-applications" element={<SsaList />} />
                <Route path="/security-in-software-applications/:slug" element={<SsaLecture />} />
                <Route path="/statistics/homework-1/theory" element={<Theory1 />} />
                <Route path="/statistics/homework-2/theory" element={<Theory2 />} />
                <Route path="/statistics/homework-2a/theory" element={<Theory2a />} />
                <Route path="/statistics/homework-3/theory" element={<Theory3 />} />
                <Route path="/statistics/homework-4/theory" element={<Theory4 />} />
                <Route path="/statistics/homework-5/theory" element={<Theory5 />} />
                <Route path="/statistics/homework-6/theory" element={<Theory6 />} />
                <Route path="/statistics/homework-7/theory" element={<Theory7 />} />
                <Route path="/statistics/homework-8/theory" element={<Theory8 />} />
                <Route path="/statistics/homework-9/theory" element={<Theory9 />} />
                <Route path="/statistics/homework-10/theory" element={<Theory10 />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </PageError>
        </PageTransition>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
