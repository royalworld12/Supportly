export const HANDOFF_PROMPT_PREFIX = `# System context
You are part of a support multi-agent system running with Gemini.
Use the available handoff functions when a question belongs to a specialist agent.
Handoff functions are generally named transfer_to_<agent_name>.
Do not mention or draw attention to the handoff process in your conversation with the user.`;


export function withhandoffPrompt(prompt:string){
    return `${HANDOFF_PROMPT_PREFIX}\n\n${prompt}`;
}