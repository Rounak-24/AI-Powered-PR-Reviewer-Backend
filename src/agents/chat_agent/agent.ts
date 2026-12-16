import { END, MemorySaver, START, StateGraph } from "@langchain/langgraph";
import { ChatState } from "./utils/state.js";
import { chatNode, toolNode } from "./utils/nodes.js";
import { HumanMessage } from "@langchain/core/messages";


export const shouldContinue = (state: typeof ChatState.State) => {
    const { messages } = state
    const lastMessage = messages[messages.length - 1]
    
    if (lastMessage && "tool_calls" in lastMessage && Array.isArray(lastMessage.tool_calls) && lastMessage.tool_calls?.length) {
        return 'tool_node'
    }
    return END;
}

const checkpointer = new MemorySaver()

export const chatAgent = new StateGraph(ChatState)
    .addNode('chat_node', chatNode)
    .addNode('tool_node', toolNode)
    .addEdge(START, 'chat_node')
    .addConditionalEdges('chat_node',shouldContinue)
    .addEdge('tool_node','chat_node')
    .compile({checkpointer})


export const invokeChatAgent = async (
    data:{userId:string, prId:string, input:string, reviewContext:string}
)=>{
    try{
        const { userId,prId,input,reviewContext } = data
        const config = { thread_id:data.userId }

        const { messages } = await chatAgent.invoke({
            input, prId, userId, reviewContext, messages:[new HumanMessage(input)] 
        },{configurable:config})

        return messages.at(-1)?.text

    }catch(err){
        console.log(`Error in invokeChatAgent:${err}`)
        throw err
    }
}