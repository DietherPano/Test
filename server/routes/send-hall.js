/**
 * Answers with the whole hall. Routes that change it all end with this, so the page always has
 * one fresh state to draw.
 */
export function createHallSender({ projectService, moderationService, notificationService }) {
  return (req, res) => {
    res.set('Cache-Control', 'no-store').json({
      ...projectService.getHall(req.user),
      reportedItemCount: moderationService.countOpen(req.user),
      unreadNotificationCount: notificationService.countUnread(req.user),
    });
  };
}
