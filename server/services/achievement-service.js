const MIN_PROJECTS_FOR_TOUR = 5;

/** When each achievement in shared/achievements.js is earned. */
export const ACHIEVEMENT_RULES = {
  'on-display': (stats) => stats.ownProjects >= 1,
  curator: (stats) => stats.ownProjects >= 3,
  'first-fan': (stats) => stats.likesReceived >= 1,
  'crowd-favorite': (stats) => stats.likesReceived >= 10,
  supporter: (stats) => stats.likesGiven >= 5,
  'grand-tour': (stats) =>
    stats.otherProjects >= MIN_PROJECTS_FOR_TOUR &&
    stats.otherProjectsVisited === stats.otherProjects,
};

export function createAchievementService({ achievements }) {
  return {
    /** Awards anything the person now qualifies for. Safe to call as often as you like. */
    review(userId) {
      const stats = achievements.getStats(userId);
      for (const [id, isEarned] of Object.entries(ACHIEVEMENT_RULES)) {
        if (isEarned(stats)) achievements.award(userId, id);
      }
    },
    list: (userId) => achievements.list(userId),
    listUnseenIds: (userId) => achievements.listUnseenIds(userId),
    markSeen: (userId, achievementId) => achievements.markSeen(userId, achievementId),
  };
}
