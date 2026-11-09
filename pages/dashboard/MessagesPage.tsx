import type { User } from '../../types';
import { useUiText } from '../../hooks/useUiText';
import { Mailbox } from '../../components/messages/Mailbox';
import { AsyncState } from '../../components/ui/AsyncState';
export { isRevealRequestMessage } from '../../lib/messageUtils';

export interface MessagesSectionProps {
  user: User | null;
  initialThreadId?: string | null;
  onResetInitialThread?: () => void;
  onUnreadChange?: (count: number) => void;
}

export const MessagesPage = ({ user, initialThreadId, onResetInitialThread, onUnreadChange }: MessagesSectionProps) => {
  const text = useUiText();
  return user
    ? <Mailbox key={user.id} user={user} initialThreadId={initialThreadId} onResetInitialThread={onResetInitialThread} onUnreadChange={onUnreadChange} />
    : <AsyncState title={text('Sign in to open Messages')} />;
};
