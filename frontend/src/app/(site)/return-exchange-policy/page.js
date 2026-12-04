import { PolicyPage, policyMeta } from "@/lib/policies";
export const generateMetadata = () => policyMeta("return-exchange-policy");
export default function Page() { return <PolicyPage slug="return-exchange-policy" />; }

