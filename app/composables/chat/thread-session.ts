import type { EveMessageData, UseEveAgentOptions } from "eve/vue";
import type { ThreadRecord } from "#shared/types/thread";
import { refreshThreadList } from "~/composables/chat/navigation";

type ResumeOptions = Pick<UseEveAgentOptions<EveMessageData>, "initialSession" | "resume">;

export function resumeOptionsFromThread(thread: ThreadRecord): ResumeOptions {
  if (!thread.sessionId) return {};
  return { initialSession: { sessionId: thread.sessionId, streamIndex: 0 }, resume: true };
}

export async function persistThreadSession(threadId: string, sessionId: string) {
  const api = useIdeApi();
  await api(`/api/threads/${threadId}`, { method: "PATCH", body: { sessionId } });
  void refreshThreadList();
}
