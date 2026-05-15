import { Redirect } from 'expo-router';

// Redirects legacy "Projects" links to the new dedicated Jobs tab
export default function ProjectsRedirect() {
  return <Redirect href="/(app)/(tabs)/jobs" />;
}
