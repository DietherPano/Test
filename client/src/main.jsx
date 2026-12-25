import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import { takeFirstVisit } from './first-visit.js';
import { readDialogFromAddress } from './hooks/useDialogAddress.js';
import { createSound } from './sound/sound.js';
import { createStore } from './store.js';
import './styles.css';

const SIGN_IN_PROBLEMS = {
  failed: 'GitHub sign-in did not finish. Try again.',
  busy: 'Too many sign-ins from your network. Try again in a few minutes.',
  blocked: 'This account is banned from the hall.',
};

/** The server sends people back with this mark in the address when sign-in fails. */
function takeSignInProblem() {
  const problem = SIGN_IN_PROBLEMS[new URLSearchParams(location.search).get('sign-in')];
  if (problem) history.replaceState(null, '', location.pathname);
  return problem ?? null;
}

const problem = takeSignInProblem();
/** A link to something, or a problem to explain, comes before the introduction. */
const firstDialog =
  readDialogFromAddress() ?? (!problem && takeFirstVisit() ? { type: 'welcome' } : null);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App
      store={createStore()}
      sound={createSound()}
      initialMessage={problem}
      initialDialog={firstDialog}
    />
  </StrictMode>,
);
