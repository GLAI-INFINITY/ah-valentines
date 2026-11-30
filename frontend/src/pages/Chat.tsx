import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useChat, useSendMessage, useMessages, useTyping, useRevealIdentity, useEndChat } from '../hooks/useChat';
import type { Message } from '../types';
import { useCurrentUser } from '../hooks/useAuth';

type TimeoutId = ReturnType<typeof setTimeout>;

export default function Chat() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const [message, setMessage] = useState('');
  const [showRevealModal, setShowRevealModal] = useState(false);
  const [revealLoading, setRevealLoading] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<TimeoutId | null>(null);

  const { data: chat, isLoading: chatLoading } = useChat(matchId!);
  const { data: messages, isLoading: messagesLoading } = useMessages(matchId!);
  const sendMessageMutation = useSendMessage();
  const { sendTyping } = useTyping(matchId!);
  const revealIdentity = useRevealIdentity();
  const endChat = useEndChat();

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || sendMessageMutation.isPending) return;

    const content = message.trim();
    setMessage('');
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    sendTyping(false);

    try {
      await sendMessageMutation.mutateAsync({ matchId: matchId!, content });
    } catch (err) {
      console.error('Failed to send message:', err);
      setMessage(content); // Restore on error
    }
  }, [message, sendMessageMutation, matchId, sendTyping]);

  const handleTyping = useCallback((value: string) => {
    setMessage(value);
    sendTyping(true);

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(false);
    }, 2000);
  }, [sendTyping]);

  const handleRevealRequest = useCallback(async () => {
    if (!chat) return;
    setRevealLoading(true);
    try {
      await revealIdentity.mutateAsync({ matchId: chat.id, consent: true });
      setShowRevealModal(false);
    } catch (err) {
      console.error('Failed to request reveal:', err);
    } finally {
      setRevealLoading(false);
    }
  }, [chat, revealIdentity]);

  const handleRevealResponse = useCallback(async (consent: boolean) => {
    if (!chat) return;
    setRevealLoading(true);
    try {
      await revealIdentity.mutateAsync({ matchId: chat.id, consent });
      setShowRevealModal(false);
    } catch (err) {
      console.error('Failed to respond to reveal:', err);
    } finally {
      setRevealLoading(false);
    }
  }, [chat, revealIdentity]);

  const handleEndChat = useCallback(async () => {
    if (!chat) return;
    try {
      await endChat.mutateAsync(chat.id);
      navigate('/dashboard');
    } catch (err) {
      console.error('Failed to end chat:', err);
    }
  }, [chat, endChat, navigate]);

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isOwnMessage = (senderId: string) => senderId === user?.id;

  const partner = chat ? (chat.user1Id === user?.id ? chat.user2 : chat.user1) : null;
  const revealConsent = chat?.revealConsents;
  const myConsent = revealConsent?.find((c: { userId: string }) => c.userId === user?.id);
  const partnerConsent = revealConsent?.find((c: { userId: string }) => c.userId !== user?.id);
  const bothConsented = myConsent?.consented && partnerConsent?.consented;
  const revealRequested = myConsent?.consented || partnerConsent?.consented;

  if (chatLoading || messagesLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-pulse-soft text-valentine-600 text-lg">Loading chat...</div>
      </div>
    );
  }

  if (!chat) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center">
          <svg className="w-8 h-8 text-valentine-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-valentine-900 dark:text-valentine-100 mb-2">Chat not found</h2>
        <p className="text-valentine-600 dark:text-valentine-400 mb-4">This conversation may have ended or doesn't exist.</p>
        <button onClick={() => navigate('/dashboard')} className="btn btn-primary">
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto h-[calc(100vh-200px)] flex flex-col">
      {/* Chat Header */}
      <div className="card p-4 flex items-center justify-between sticky top-0 z-10 border-b border-valentine-200 dark:border-valentine-800">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-12 h-12 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-xl font-bold text-valentine-600 dark:text-valentine-400">
              {partner?.username.charAt(0).toUpperCase()}
            </div>
            <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-valentine-900 ${chat.status === 'ACTIVE' ? 'bg-green-500' : 'bg-gray-400'}`} />
          </div>
          <div>
            <h2 className="font-semibold text-valentine-900 dark:text-valentine-100">@{partner?.username}</h2>
            <p className="text-xs text-valentine-500 dark:text-valentine-400 flex items-center gap-1">
              <span className={chat.status === 'ACTIVE' ? 'text-green-500' : 'text-gray-400'}>
                {chat.status === 'ACTIVE' ? '● Online' : '○ Offline'}
              </span>
              {chat.status === 'ENDED' && <span className="text-red-500">• Ended</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Reveal Identity Button */}
          {!bothConsented && chat.status === 'ACTIVE' && (
            <button
              onClick={() => setShowRevealModal(true)}
              className="btn btn-ghost btn-sm text-valentine-600 hover:text-valentine-700"
              disabled={revealLoading}
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Reveal Identity
            </button>
          )}

          {/* End Chat Button */}
          {chat.status === 'ACTIVE' && (
            <button
              onClick={() => setShowEndConfirm(true)}
              className="btn btn-ghost btn-sm text-red-600 hover:text-red-700"
            >
              End Chat
            </button>
          )}

          {/* Reveal Status */}
          {bothConsented && (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-xs font-medium">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Identities Revealed
            </span>
          )}
        </div>
      </div>

      {/* Reveal Identity Banner */}
      {(revealRequested && !bothConsented) && (
        <div className="card p-4 border-valentine-300 dark:border-valentine-700 bg-valentine-50 dark:bg-valentine-900/50 animate-slide-down">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-valentine-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-valentine-900 dark:text-valentine-100">
                  {myConsent?.consented
                    ? 'Waiting for your match to respond...'
                    : 'Your match wants to reveal identities!'}
                </p>
                <p className="text-sm text-valentine-600 dark:text-valentine-400">
                  Both parties must agree to see each other's real names.
                </p>
              </div>
            </div>
            {!myConsent?.consented && (
              <div className="flex gap-2">
                <button
                  onClick={() => handleRevealResponse(true)}
                  className="btn btn-primary btn-sm"
                  disabled={revealLoading}
                >
                  Agree
                </button>
                <button
                  onClick={() => handleRevealResponse(false)}
                  className="btn btn-outline btn-sm"
                  disabled={revealLoading}
                >
                  Decline
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" role="log" aria-live="polite">
        {messages?.length === 0 ? (
          <div className="text-center text-valentine-500 dark:text-valentine-400 py-12">
            <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages?.map((msg: Message) => (
            <div
              key={msg.id}
              className={`flex ${isOwnMessage(msg.senderId) ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[70%] ${isOwnMessage(msg.senderId) ? 'order-2' : 'order-1'}`}
              >
                {!isOwnMessage(msg.senderId) && (
                  <p className="text-xs text-valentine-500 dark:text-valentine-400 mb-1 ml-1">
                    @{msg.sender.username}
                  </p>
                )}
                <div
                  className={`relative rounded-2xl px-4 py-2 ${
                    isOwnMessage(msg.senderId)
                      ? 'bg-valentine-600 text-white rounded-br-md'
                      : 'bg-valentine-100 dark:bg-valentine-800 text-valentine-900 dark:text-valentine-100 rounded-bl-md'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <span className={`absolute bottom-1 right-2 text-xs ${
                    isOwnMessage(msg.senderId) ? 'text-valentine-100/70' : 'text-valentine-500'
                  }`}>
                    {formatTime(msg.createdAt)}
                    {isOwnMessage(msg.senderId) && msg.readAt && (
                      <svg className="inline w-3.5 h-3.5 ml-1 -bottom-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </span>
                </div>
              </div>
              {isOwnMessage(msg.senderId) && (
                <div className="w-8 h-8 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-valentine-600 dark:text-valentine-400 font-bold text-sm order-1 ml-2">
                  {user?.username.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      {chat.status === 'ACTIVE' && (
        <div className="card p-4 border-t border-valentine-200 dark:border-valentine-800">
          <form onSubmit={handleSendMessage} className="flex items-end gap-3">
            <textarea
              value={message}
              onChange={(e) => handleTyping(e.target.value)}
              placeholder="Type a message..."
              className="input flex-1 min-h-[44px] max-h-32 resize-none rounded-xl"
              rows={1}
              disabled={sendMessageMutation.isPending}
            />
            <button
              type="submit"
              disabled={!message.trim() || sendMessageMutation.isPending}
              className="btn btn-primary p-3 rounded-xl disabled:opacity-50"
              aria-label="Send message"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {chat.status === 'ENDED' && (
        <div className="card p-4 border-t border-valentine-200 dark:border-valentine-800 text-center text-valentine-500 dark:text-valentine-400">
          This conversation has ended.
        </div>
      )}

      {/* Reveal Identity Modal */}
      {showRevealModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="card w-full max-w-md p-6 animate-slide-up">
            <h3 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-4">Reveal Identity</h3>
            <p className="text-valentine-600 dark:text-valentine-400 mb-6">
              Request to reveal your real name to @{partner?.username}. They must also agree for the reveal to happen.
              Your real name: <strong className="text-valentine-900 dark:text-valentine-100">{user?.displayName || 'Not set'}</strong>
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleRevealRequest}
                className="btn btn-primary flex-1"
                disabled={revealLoading}
              >
                {revealLoading ? 'Requesting...' : 'Request Reveal'}
              </button>
              <button
                onClick={() => setShowRevealModal(false)}
                className="btn btn-outline flex-1"
                disabled={revealLoading}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End Chat Confirmation Modal */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="card w-full max-w-md p-6 animate-slide-up">
            <h3 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-2">End Conversation</h3>
            <p className="text-valentine-600 dark:text-valentine-400 mb-6">
              This will permanently end your chat with @{partner?.username}. You won't be able to message each other again.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleEndChat}
                className="btn flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                End Chat
              </button>
              <button
                onClick={() => setShowEndConfirm(false)}
                className="btn btn-outline flex-1"
              >
                Keep Chatting
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}