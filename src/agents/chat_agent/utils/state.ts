import { MessagesValue, StateSchema } from "@langchain/langgraph";
import { z } from "zod";

export const ChatState = new StateSchema({
    input: z.string().nonempty(),
    prId: z.string().nonempty(),
    userId: z.string().nonempty(),
    reviewContext: z.string().nonempty(),
    messages: MessagesValue
})