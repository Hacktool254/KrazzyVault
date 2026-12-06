import { Redirect } from "expo-router";

// Entry point — redirect to unlock screen on launch.
export default function Index() {
  return <Redirect href="/unlock" />;
}
