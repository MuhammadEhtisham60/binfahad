import { PolicyPage, policyMeta } from "@/lib/policies";
export const generateMetadata = () => policyMeta("terms-and-conditions");
export default function Page() { return <PolicyPage slug="terms-and-conditions" />; }

