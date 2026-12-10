import { billingAgent } from "./billing-agent";
import { shippingAgent } from "./shipping-agent";
import { technicalAgent } from "./technical-agent";

export { billingAgent } from "./billing-agent";
export { shippingAgent } from "./shipping-agent";
export { technicalAgent } from "./technical-agent";
export { triageAgent, triageAgentTools } from "./triage-agent";

export const specialistAgents = [billingAgent, shippingAgent, technicalAgent] as const;
