import { z } from "zod";

/** Only internal links are rendered in the chat: Radar never sends the user elsewhere. */
export const agentLinkSchema = z.object({
  href: z.string().regex(/^\/(?!\/)[\w\-/?=&%.+]*$/),
  label: z.string().max(80),
});
export type AgentLink = z.infer<typeof agentLinkSchema>;

export const simulationSchema = z.object({
  applicationId: z.uuid().nullable(),
  step: z.number().int().min(0).max(10),
});
export type Simulation = z.infer<typeof simulationSchema>;

/** What is stored in `messages.content` for both sides of the conversation. */
export const messageContentSchema = z.object({
  text: z.string().max(6000),
  links: z.array(agentLinkSchema).max(6).optional(),
  suggestions: z.array(z.string().max(60)).max(4).optional(),
  /** Set while Radar plays the recruiter in an interview practice. */
  simulation: simulationSchema.optional(),
});
export type MessageContent = z.infer<typeof messageContentSchema>;

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: MessageContent;
  /** When it was sent (ISO), shown in the bubble. */
  at?: string;
};

/** Where the chat was opened from: "Relancer avec Radar", "S’entraîner à l’entretien"… */
export const chatContextSchema = z.object({
  sujet: z.enum(["relance", "entretien", "lettre"]).optional(),
  candidature: z.uuid().optional(),
});
export type ChatContext = z.infer<typeof chatContextSchema>;

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  context: chatContextSchema.optional(),
});

/** Stream events sent to the browser, one JSON object per line. */
export type AgentEvent =
  | { t: "delta"; v: string }
  | { t: "done"; message: ChatMessage }
  | { t: "error"; message: string };
