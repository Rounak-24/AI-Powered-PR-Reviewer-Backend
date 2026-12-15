import { END, START, StateGraph } from "@langchain/langgraph";
import { ChatState } from "./utils/state.js";
import { chatNode, toolNode } from "./utils/nodes.js";


export const shouldContinue = (state: typeof ChatState.State) => {
    const { messages } = state
    const lastMessage = messages[messages.length - 1]
    
    if (lastMessage && "tool_calls" in lastMessage && Array.isArray(lastMessage.tool_calls) && lastMessage.tool_calls?.length) {
        return 'tool_node'
    }
    return END;
}

export const chatAgent = new StateGraph(ChatState)
    .addNode('chat_node', chatNode)
    .addNode('tool_node', toolNode)
    .addEdge(START, 'chat_node')
    .addConditionalEdges('chat_node',shouldContinue)
    .addEdge('tool_node','chat_node')
    .compile()


export const invokeChatAgent = async (data:typeof ChatState.State)=>{
    try{
        
        const { messages } = await chatAgent.invoke(data)
        return messages[messages.length-1]

    }catch(err){
        console.log(`Error in invokeChatAgent:${err}`)
        throw err
    }
}