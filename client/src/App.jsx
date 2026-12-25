import { useCallback, useEffect, useState } from 'react';
import { AchievementToast } from './components/AchievementToast.jsx';
import { EmoteBar } from './components/EmoteBar.jsx';
import { HallCanvas } from './components/HallCanvas.jsx';
import { HallDialogs } from './components/HallDialogs.jsx';
import { Toast } from './components/Toast.jsx';
import { Toolbar } from './components/Toolbar.jsx';
import { useDialogAddress } from './hooks/useDialogAddress.js';
import { useHallData } from './hooks/useHallData.js';
import { useLiveVisitors } from './hooks/useLiveVisitors.js';
import { useLook } from './hooks/useLook.js';
import { findFreeSlot } from './projects.js';

export function App({ store, initialMessage, initialDialog }) {
  const [message, setMessage] = useState(initialMessage);
  const [dialog, setDialog] = useState(initialDialog); // { type, ...details } or null
  const [game, setGame] = useState(null);
  const { hall, session } = useHallData(store, setMessage);
  const { user } = session;
  const [look, setLook] = useLook(store, user, setMessage);
  const { visitorCount, sendEmote } = useLiveVisitors(game, session);
  useDialogAddress(dialog);

  /** Opens a pedestal: its project, or the form to claim it. */
  const visitSlot = useCallback(
    (slot) => {
      const { hall: latest, session: latestSession } = store.getState();
      const isSignedIn = latestSession.user !== null;
      const project = latest.projects.find((candidate) => candidate.slot === slot);
      if (!project) {
        setDialog(isSignedIn ? { type: 'add', slot } : { type: 'sign-in' });
        return;
      }
      setDialog({ type: 'project', id: project.id });
      // Only counts toward an achievement, so a failure is not worth interrupting for.
      if (isSignedIn) store.visitProject(project.id).catch(() => {});
    },
    [store],
  );
  const visitPerson = useCallback((login) => setDialog({ type: 'profile', login }), []);
  const markAchievementSeen = useCallback(
    (id) => store.markAchievementSeen(id).catch(() => {}),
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

  function signOut() {
    setDialog(null);
    store.signOut().catch((error) => setMessage(error.message));
  }

  // Dialogs cover the announcement, so it waits until they are closed.
  const newAchievement = user && !dialog ? hall.newAchievements[0] : undefined;

  return (
    <>
      <HallCanvas onReady={setGame} onVisitSlot={visitSlot} onVisitPerson={visitPerson} />
      <p className="visitor-count">
        {visitorCount === 1 ? 'Only you here' : `${visitorCount} here`}
      </p>
      <EmoteBar onEmote={sendEmote} isDisabled={dialog !== null} />
      <Toolbar
        session={session}
        reportedProjectCount={hall.reportedProjectCount}
        onOpen={setDialog}
        onAdd={openAddDialog}
      />
      <Toast message={message} onDone={() => setMessage(null)} />
      {newAchievement && (
        <AchievementToast
          id={newAchievement}
          onSeen={markAchievementSeen}
          onOpen={() => {
            markAchievementSeen(newAchievement);
            visitPerson(user.login);
          }}
        />
      )}
      <HallDialogs
        dialog={dialog}
        store={store}
        look={look}
        onChangeLook={setLook}
        onOpen={setDialog}
        onSignOut={signOut}
        onClose={() => setDialog(null)}
        onWalkToSlot={(slot) => game.walkToSlot(slot)}
      />
    </>
  );
}
