import { generateGeminiContent } from './providers/gemini';
import { agentToolDeclarations, executeAgentTool } from './toolRegistry';
import { assertAdmin } from './permissions';

const MAX_TOOL_ROUNDS = 4;
const MAX_TOOL_CALLS = 6;

export async function runCentralAgent({ message, history = [], user }) {
  assertAdmin(user);

  const contents = [
    ...history.map(item => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  let executedCalls = 0;
  for (let round = 0; round <= MAX_TOOL_ROUNDS; round += 1) {
    const response = await generateGeminiContent(contents, agentToolDeclarations);
    const modelContent = response?.candidates?.[0]?.content;
    if (!modelContent?.parts?.length) throw new Error('The AI service returned an empty response.');

    const calls = modelContent.parts.map(part => part.functionCall).filter(call => call?.name);
    if (calls.length === 0) {
      const reply = modelContent.parts.map(part => part.text).filter(Boolean).join('\n').trim();
      return reply || 'দুঃখিত, এই প্রশ্নের উত্তর তৈরি করা যায়নি।';
    }

    contents.push(modelContent);
    const functionResponseParts = [];
    for (const call of calls) {
      executedCalls += 1;
      if (executedCalls > MAX_TOOL_CALLS) throw new Error('The Agent reached its tool-call limit.');
      const result = await executeAgentTool(call.name, call.args || {}, user);
      functionResponseParts.push({
        functionResponse: { name: call.name, response: { result } }
      });
    }
    contents.push({ role: 'user', parts: functionResponseParts });
  }
  throw new Error('The Agent could not complete the request within the allowed tool rounds.');
}
