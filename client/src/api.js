export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** Sends a Blob as it is, and any other body as JSON. */
async function request(method, route, body) {
  const isFile = body instanceof Blob;
  let response;
  try {
    response = await fetch(route, {
      method,
      headers: body && { 'Content-Type': isFile ? body.type : 'application/json' },
      body: isFile ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the hall. Check your connection and try again.', 0);
  }
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new ApiError(data.error, response.status);
  return data;
}

export const api = {
  getSession: () => request('GET', '/api/session'),
  saveLook: (look) => request('PUT', '/api/session/look', look),
  markAchievementSeen: (id) => request('PUT', `/api/session/achievements/${id}/seen`),
  getProfile: (login) => request('GET', `/api/people/${encodeURIComponent(login)}`),
  signOut: () => request('POST', '/auth/sign-out'),
  getHall: () => request('GET', '/api/projects'),
  addProject: (project) => request('POST', '/api/projects', project),
  removeProject: (id) => request('DELETE', `/api/projects/${id}`),
  moveProject: (id, room) => request('PUT', `/api/projects/${id}/room`, { room }),
  saveScreenshot: (id, image) => request('PUT', `/api/projects/${id}/screenshot`, image),
  removeScreenshot: (id) => request('DELETE', `/api/projects/${id}/screenshot`),
  reportProject: (id, report) => request('POST', `/api/projects/${id}/reports`, report),
  getComments: (projectId, limit) =>
    request('GET', `/api/projects/${projectId}/comments?limit=${limit}`),
  addComment: (projectId, body) => request('POST', `/api/projects/${projectId}/comments`, { body }),
  removeComment: (id) => request('DELETE', `/api/comments/${id}`),
  reportComment: (id, report) => request('POST', `/api/comments/${id}/reports`, report),
  getNotifications: () => request('GET', '/api/notifications'),
  markNotificationsRead: (lastId) => request('PUT', '/api/notifications/read', { lastId }),
  getModeration: () => request('GET', '/api/moderation'),
  dismissCommentReports: (id) => request('DELETE', `/api/moderation/comments/${id}/reports`),
  dismissProjectReports: (id) => request('DELETE', `/api/moderation/projects/${id}/reports`),
  ban: (userId) => request('PUT', `/api/moderation/bans/${userId}`),
  unban: (userId) => request('DELETE', `/api/moderation/bans/${userId}`),
  visitProject: (id) => request('PUT', `/api/projects/${id}/visit`),
  like: (id) => request('PUT', `/api/projects/${id}/like`),
  unlike: (id) => request('DELETE', `/api/projects/${id}/like`),
};
