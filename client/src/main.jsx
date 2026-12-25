import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import { readDialogFromAddress } from './hooks/useProfileAddress.js';
import { createStore } from './store.js';
import './styles.css';

/** The server sends people back with this mark in the address when sign-in fails. */
function takeSignInProblem() {
  if (new URLSearchParams(location.search).get('sign-in') !== 'failed') return null;
  history.replaceState(null, '', '/');
  return 'GitHub sign-in did not finish. Try again.';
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
