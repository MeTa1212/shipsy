export function getHomeRouteForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'rider') return '/rider';
  return '/login';
}
