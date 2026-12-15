import { MessagesValue, StateSchema } from "@langchain/langgraph";
import { z } from "zod";

export const ChatState = new StateSchema({
    input: z.string().nonempty(),
    prId: z.string().nonempty(),
    userId: z.string().nonempty(),
    reviewDataStr: z.string().nonempty(),
    prDataStr: z.string().nonempty(),
    messages: MessagesValue
})