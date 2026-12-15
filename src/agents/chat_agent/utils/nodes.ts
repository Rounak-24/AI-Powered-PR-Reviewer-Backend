import { ToolNode } from "@langchain/langgraph/prebuilt";
import { tools } from "../tools.js";
import type { GraphNode } from "@langchain/langgraph";
import { ChatState } from "./state.js";
import { traceable } from "langsmith/traceable";
import { openai } from "../../llm/openai_llm.js";
import { HumanMessage, RemoveMessage, SystemMessage } from "@langchain/core/messages";
import { buildChatPromot } from "../prompts/chat_prompt.js";


export const toolNode = new ToolNode(tools)

const _chatNode:GraphNode<typeof ChatState> = async (state)=>{
    const systemPrompt = buildChatPromot(state.prDataStr, state.reviewDataStr)
    state.messages.push(new HumanMessage(state.input))

    const response = await openai.bindTools(tools).invoke([
        new SystemMessage(systemPrompt),
        ...state.messages
    ])

    const updatedMessages = [...state.messages, response];

    const messagesToRemove =
        updatedMessages.length > 5
        ? updatedMessages.slice(0, updatedMessages.length - 5)
        : [];

    return {
        messages: [
            ...messagesToRemove.map(
                msg => new RemoveMessage({ id: msg.id! })
            ),
            response
        ]
    }
}

export const chatNode:GraphNode<typeof ChatState> = traceable(_chatNode,{ 
    name:'review_node', 
    run_type:'chain' 
})