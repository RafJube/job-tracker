import { redirect } from "next/navigation";

// The app starts on the applications list (logged-out visitors are sent to the login page).
export default function Home() {
  redirect("/applications");
}
