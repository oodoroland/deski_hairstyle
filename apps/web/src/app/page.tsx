import { redirect } from "next/navigation";

// The storefront will live here. Until it exists, send visitors to the admin sign-in.
export default function HomePage() {
    redirect("/login");
}
