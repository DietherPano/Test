import { useCallback, useEffect, useState } from 'react';
import { EmoteBar } from './components/EmoteBar.jsx';
import { HallCanvas } from './components/HallCanvas.jsx';
import { HallDialogs } from './components/HallDialogs.jsx';
import { Toast } from './components/Toast.jsx';
import { Toolbar } from './components/Toolbar.jsx';
import { useHallData } from './hooks/useHallData.js';
import { useLiveVisitors } from './hooks/useLiveVisitors.js';
import { useLook } from './hooks/useLook.js';
import { findFreeSlot } from './projects.js';

export function App({ store, initialMessage }) {
  const [message, setMessage] = useState(initialMessage);
  const [dialog, setDialog] = useState(null); // { type, ...details } or null
  const [game, setGame] = useState(null);
  const [look, setLook] = useLook();
  const { hall, session } = useHallData(store, setMessage);
  const { visitorCount, sendEmote } = useLiveVisitors(game, session);

  /** Opens a pedestal: its project, or the form to claim it. */
  const visitSlot = useCallback(
    (slot) => {
      const {
        hall: latest,
        session: { user },
      } = store.getState();
      const project = latest.projects.find((candidate) => candidate.slot === slot);
      if (project) setDialog({ type: 'project', id: project.id });
      else setDialog(user ? { type: 'add', slot } : { type: 'sign-in' });
    },
    [store],
  );

  useEffect(() => game?.setHall(hall), [game, hall]);
  useEffect(() => game?.setLook(look), [game, look]);
  useEffect(() => game?.setPaused(dialog !== null), [game, dialog]);

  function openAddDialog() {
    const slot = findFreeSlot(hall, game.findNearbySlot());
    if (slot === null) setMessage('The hall is still loading. Try again in a moment.');
    else visitSlot(slot);
  }

  return (
    <>
      <HallCanvas onReady={setGame} onVisitSlot={visitSlot} />
      <p className="visitor-count">
        {visitorCount === 1 ? 'Only you here' : `${visitorCount} here`}
      </p>
      <EmoteBar onEmote={sendEmote} isDisabled={dialog !== null} />
      <Toolbar
        session={session}
        onOpen={(type) => setDialog({ type })}
        onAdd={openAddDialog}
        onSignOut={() => store.signOut().catch((error) => setMessage(error.message))}
      />
      <Toast message={message} onDone={() => setMessage(null)} />
      <HallDialogs
        dialog={dialog}
        store={store}
        look={look}
        onChangeLook={setLook}
        onOpen={setDialog}
        onClose={() => setDialog(null)}
        onWalkToSlot={(slot) => game.walkToSlot(slot)}
      />
    </>
  );
}
