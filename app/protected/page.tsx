import { redirect } from "next/navigation";

// After login the starter sends users to /protected; send them to the tracker.
export default function ProtectedPage() {
  redirect("/applications");
}
