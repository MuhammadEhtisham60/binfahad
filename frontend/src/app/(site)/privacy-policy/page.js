import { PolicyPage, policyMeta } from "@/lib/policies";
export const generateMetadata = () => policyMeta("privacy-policy");
export default function Page() { return <PolicyPage slug="privacy-policy" />; }

