import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import { readDialogFromAddress } from './hooks/useDialogAddress.js';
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
  if (problem) history.replaceState(null, '', '/');
  return problem ?? null;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App
      store={createStore()}
      initialMessage={takeSignInProblem()}
      initialDialog={readDialogFromAddress()}
    />
  </StrictMode>,
);
