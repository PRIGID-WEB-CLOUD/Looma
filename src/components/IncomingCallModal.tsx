import { useEffect, useState } from 'react';
import { PhoneIncoming, PhoneOff, Video } from 'lucide-react';
import type { IncomingCallInvite } from '../types/social';
import { Avatar } from './Avatar';
import { VerifiedBadge } from './VerifiedBadge';

function playRingingTone(): () => void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return () => {};
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    const interval = window.setInterval(() => {
      try {
        gain.gain.setValueAtTime(gain.gain.value === 0.05 ? 0 : 0.05, ctx.currentTime);
      } catch {}
    }, 1000);

    return () => {
      window.clearInterval(interval);
      try {
        osc.stop();
        ctx.close();
      } catch {}
    };
  } catch {
    return () => {};
  }
}

interface IncomingCallModalProps {
  invite: IncomingCallInvite | null;
  callerVerified?: boolean;
  onAccept: (invite: IncomingCallInvite) => Promise<void> | void;
  onDecline: (invite: IncomingCallInvite) => Promise<void> | void;
}

export function IncomingCallModal({
  invite,
  callerVerified = false,
  onAccept,
  onDecline,
}: IncomingCallModalProps) {
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null);

  useEffect(() => {
    if (!invite) return;
    const stopTone = playRingingTone();
    return () => {
      stopTone();
    };
  }, [invite]);

  if (!invite) return null;

  const handleAccept = async () => {
    if (busy) return;
    setBusy('accept');
    try {
      await onAccept(invite);
    } finally {
      setBusy(null);
    }
  };

  const handleDecline = async () => {
    if (busy) return;
    setBusy('decline');
    try {
      await onDecline(invite);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Incoming ${invite.isAudioOnly ? 'audio' : 'video'} call from ${invite.callerName}`}
      data-testid="incoming-call-modal"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-2xl bg-[#0D121E]/95 border border-white/[0.12] text-white p-5 shadow-2xl backdrop-blur-2xl space-y-5 looma-stage-enter"
    >
      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <div
            className={`p-1 rounded-full border ${
              invite.isAudioOnly
                ? 'border-emerald-400/45 bg-emerald-500/10'
                : 'border-blue-400/45 bg-blue-500/10'
            }`}
          >
            <Avatar
              src={invite.callerAvatar}
              name={invite.callerName}
              size="lg"
            />
          </div>
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full text-white flex items-center justify-center border-2 border-[#0D121E] ${
              invite.isAudioOnly ? 'bg-emerald-600' : 'bg-blue-600'
            }`}
          >
            {invite.isAudioOnly ? (
              <PhoneIncoming className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Video className="w-3 h-3" aria-hidden="true" />
            )}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-xs font-medium text-slate-400">
            {invite.isAudioOnly ? 'Incoming voice call' : 'Incoming video call'}
          </p>
          <h2 className="font-display text-base font-semibold text-white inline-flex items-center gap-1.5 max-w-full min-w-0">
            <span className="truncate">{invite.callerName}</span>
            {callerVerified && <VerifiedBadge size={14} />}
          </h2>
          <p className="text-xs text-slate-400 truncate">
            {invite.title}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={busy !== null}
          onClick={handleDecline}
          className="min-h-[46px] px-4 rounded-xl bg-white/[0.08] hover:bg-rose-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
        >
          <PhoneOff className="w-4 h-4" aria-hidden="true" />
          <span>{busy === 'decline' ? 'Declining...' : 'Decline'}</span>
        </button>

        <button
          type="button"
          disabled={busy !== null}
          onClick={handleAccept}
          className="min-h-[46px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
        >
          {invite.isAudioOnly ? (
            <PhoneIncoming className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Video className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{busy === 'accept' ? 'Joining...' : 'Accept'}</span>
        </button>
      </div>
    </div>
  );
}
