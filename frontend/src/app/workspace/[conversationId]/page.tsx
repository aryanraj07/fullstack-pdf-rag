import ConversationPanel from "@/components/conversation/ConversationPanel";

interface ConversationPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default async function ConversationPage({
  params,
}: ConversationPageProps) {
  const { conversationId } = await params;

  return (
    <ConversationPanel key={conversationId} conversationId={conversationId} />
  );
}
