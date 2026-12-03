import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  RotateCcw,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { auth } from '../services/firebase';
import type { CallParticipant, CallSession, UserProfile } from '../types/social';
import {
  collectPendingRemoteTrackSubscriptions,
  extractCallsErrorMessage,
  formatCallDuration,
  formatRenegotiatePayload,
  formatSubscribeTracksPayload,
  formatTracksClosePayload,
  resolveCallStageLayout,
  resolveCallStatusPresentation,
  validateIceServersConfig,
} from '../utils/callsLogic';
import { Avatar } from './Avatar';
import { VerifiedBadge } from './VerifiedBadge';

interface CallRoomModalProps {
  session: CallSession | null;
  profile: UserProfile;
  verifiedUserIds?: string[];
  isLocalAutostart?: boolean;
  onEndCall: () => void;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
  onPublishPeerSession?: (
    callId: string,
    payload: {
      cfSessionId: string;
      audioTrackName?: string;
      videoTrackName?: string;
      isMuted: boolean;
      isVideoOff: boolean;
      isScreenSharing: boolean;
      state: 'joined' | 'declined' | 'left';
    }
  ) => Promise<void>;
  onSubscribeCallPeers?: (
    callId: string,
    onPeers: (peers: CallParticipant[]) => void
  ) => () => void;
}

type SfuConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'error';

function createFallbackMediaStream(
  displayName: string,
  isAudioOnly: boolean
): MediaStream {
  const tracks: MediaStreamTrack[] = [];

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const dst = ctx.createMediaStreamDestination();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      osc.connect(gain);
      gain.connect(dst);
      osc.start();
      const audioTrack = dst.stream.getAudioTracks()[0];
      if (audioTrack) tracks.push(audioTrack);
    }
  } catch {
    // Ignore audio context restriction errors
  }

  if (!isAudioOnly && typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 32px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayName || 'Looma', canvas.width / 2, canvas.height / 2);
      }
      const canvasStream = canvas.captureStream ? canvas.captureStream(15) : null;
      const videoTrack = canvasStream?.getVideoTracks()[0];
      if (videoTrack) tracks.push(videoTrack);
    } catch {
      // Ignore canvas stream errors
    }
  }

  return new MediaStream(tracks);
}

function RemoteVideoPlayer({
  stream,
  muted,
}: {
  stream: MediaStream;
  muted?: boolean;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={Boolean(muted)}
      className="w-full h-full object-cover"
    />
  );
}

function RemoteAudioPlayer({
  stream,
  muted,
}: {
  stream: MediaStream;
  muted?: boolean;
}) {
  const ref = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.srcObject = stream;
    }
  }, [stream]);

  return <audio ref={ref} autoPlay playsInline muted={Boolean(muted)} className="hidden" />;
}

interface RingingToneController {
  setMuted: (muted: boolean) => void;
  stop: () => void;
}

function playRingingTone(initialMuted: boolean): RingingToneController {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return { setMuted: () => {}, stop: () => {} };
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    let muted = initialMuted;
    let toneOn = true;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    gain.gain.setValueAtTime(muted ? 0 : 0.04, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    const interval = window.setInterval(() => {
      toneOn = !toneOn;
      try {
        gain.gain.setValueAtTime(muted || !toneOn ? 0 : 0.04, ctx.currentTime);
      } catch {}
    }, 1200);

    return {
      setMuted: (nextMuted: boolean) => {
        muted = nextMuted;
        try {
          gain.gain.setValueAtTime(muted || !toneOn ? 0 : 0.04, ctx.currentTime);
        } catch {}
      },
      stop: () => {
        window.clearInterval(interval);
        try {
          osc.stop();
          ctx.close();
        } catch {}
      },
    };
  } catch {
    return { setMuted: () => {}, stop: () => {} };
  }
}

export function CallRoomModal({
  session,
  profile,
  verifiedUserIds = [],
  isLocalAutostart = false,
  onEndCall,
  onToggleMute,
  onToggleVideo,
  onToggleScreenShare,
  onPublishPeerSession,
  onSubscribeCallPeers,
}: CallRoomModalProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isUsingFallbackStream, setIsUsingFallbackStream] = useState(false);
  const [cfSessionId, setCfSessionId] = useState<string | null>(null);
  const [cfStatus, setCfStatus] = useState<SfuConnectionStatus>('connecting');
  const [cfError, setCfError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [showParticipantsDrawer, setShowParticipantsDrawer] = useState(false);
  const [swappedLocalToMain, setSwappedLocalToMain] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const peerConnRef = useRef<RTCPeerConnection | null>(null);
  const sessionTokenRef = useRef<string | null>(null);
  const cfSessionIdRef = useRef<string | null>(null);
  const publishedMidsRef = useRef<string[]>([]);
  const subscribedTrackKeysRef = useRef<Set<string>>(new Set());
  const midToPeerUidRef = useRef<Map<string, string>>(new Map());
  const peersRef = useRef<CallParticipant[]>([]);
  const subscribeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const localStreamRef = useRef<MediaStream | null>(null);
  const audioTrackNameRef = useRef<string>('');
  const videoTrackNameRef = useRef<string>('');
  const onPublishPeerRef = useRef(onPublishPeerSession);
  const onSubscribePeersRef = useRef(onSubscribeCallPeers);
  const ringingToneRef = useRef<RingingToneController | null>(null);
  const speakerMutedRef = useRef(isSpeakerMuted);

  useEffect(() => {
    speakerMutedRef.current = isSpeakerMuted;
    ringingToneRef.current?.setMuted(isSpeakerMuted);
  }, [isSpeakerMuted]);

  useEffect(() => {
    onPublishPeerRef.current = onPublishPeerSession;
  }, [onPublishPeerSession]);

  useEffect(() => {
    onSubscribePeersRef.current = onSubscribeCallPeers;
  }, [onSubscribeCallPeers]);

  useEffect(() => {
    peersRef.current = session?.participants || [];
  }, [session?.participants]);

  const joinedParticipantsCount =
    session?.participants.filter((p) => p.connectionState === 'joined').length || 0;

  // Call timer starts only when session.status === 'active' and at least 2 parties have accepted/joined
  useEffect(() => {
    if (
      !session ||
      !session.active ||
      session.status !== 'active' ||
      joinedParticipantsCount < 2
    ) {
      setElapsedSec(0);
      if (!session || !session.active) {
        setIsSpeakerMuted(false);
        setShowParticipantsDrawer(false);
        setSwappedLocalToMain(false);
      }
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session?.active, session?.status, joinedParticipantsCount]);

  // Ringing tone while waiting for call to be answered
  useEffect(() => {
    if (!session || !session.active || session.status !== 'ringing') {
      ringingToneRef.current?.stop();
      ringingToneRef.current = null;
      return;
    }
    const controller = playRingingTone(speakerMutedRef.current);
    ringingToneRef.current = controller;
    return () => {
      controller.stop();
      if (ringingToneRef.current === controller) {
        ringingToneRef.current = null;
      }
    };
  }, [session?.active, session?.status]);

  // Keep local video element synchronized when toggling camera / screen share / stage swap
  useEffect(() => {
    if (!localVideoRef.current) return;
    const displayStream = session?.isScreenSharing && screenStream ? screenStream : localStream;
    localVideoRef.current.srcObject = displayStream || null;
  }, [
    localStream,
    screenStream,
    session?.isScreenSharing,
    session?.isVideoOff,
    session?.isAudioOnly,
    swappedLocalToMain,
  ]);

  // Main hardware capture + authenticated Cloudflare Calls WebRTC negotiation
  useEffect(() => {
    if (!session || !session.active) {
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          track.stop();
        }
        localStreamRef.current = null;
        setLocalStream(null);
      }
      setScreenStream((prev) => {
        if (prev) {
          for (const t of prev.getTracks()) t.stop();
        }
        return null;
      });
      setCameraError(null);
      setCfSessionId(null);
      cfSessionIdRef.current = null;
      sessionTokenRef.current = null;
      publishedMidsRef.current = [];
      subscribedTrackKeysRef.current.clear();
      midToPeerUidRef.current.clear();
      setRemoteStreams({});
      setCfStatus('connecting');
      setCfError(null);
      return;
    }

    let activeStream: MediaStream | null = null;
    let peerConn: RTCPeerConnection | null = null;
    let unsubPeers: (() => void) | null = null;
    let cancelled = false;
    const callId = session.callId || session.chatId;
    const idempotencyKey = `looma-${callId}-${profile.uid}-${retryNonce}`;

    const initMediaAndSignaling = async () => {
      let stream: MediaStream | null = null;
      let hardwareIssue: string | null = null;

      // 1. Request hardware camera / microphone
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: !session.isAudioOnly,
            audio: true,
          });
        } catch (err) {
          if (!session.isAudioOnly) {
            try {
              stream = await navigator.mediaDevices.getUserMedia({
                video: false,
                audio: true,
              });
              hardwareIssue =
                'Camera permission denied or unavailable. Running with audio only.';
            } catch {
              const name = err instanceof Error ? err.name : '';
              hardwareIssue =
                name === 'NotAllowedError'
                  ? 'Camera and microphone permissions were denied by your browser.'
                  : 'No active camera or microphone detected by your browser.';
            }
          } else {
            const name = err instanceof Error ? err.name : '';
            hardwareIssue =
              name === 'NotAllowedError'
                ? 'Microphone permission was denied by your browser.'
                : 'No active microphone detected by your browser.';
          }
        }
      } else {
        hardwareIssue = 'This browser does not support getUserMedia hardware capture.';
      }

      if (!stream) {
        stream = createFallbackMediaStream(profile.displayName, session.isAudioOnly);
        setIsUsingFallbackStream(true);
        setCameraError(
          hardwareIssue
            ? `${hardwareIssue} Using silent fallback stream.`
            : 'Using fallback media stream. Click Retry Hardware to attach mic/cam.'
        );
      } else {
        setIsUsingFallbackStream(false);
        setCameraError(hardwareIssue);
      }

      if (cancelled) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }

      for (const track of stream.getAudioTracks()) {
        track.enabled = !session.isMuted;
      }
      for (const track of stream.getVideoTracks()) {
        track.enabled = !session.isAudioOnly && !session.isVideoOff;
      }

      activeStream = stream;
      localStreamRef.current = stream;
      setLocalStream(stream);

      // 2. Require authenticated Firebase ID token before calling protected Calls endpoints
      setCfStatus('connecting');
      setCfError(null);

      const currentUser = auth.currentUser;
      if (!currentUser) {
        setCfStatus('error');
        setCfError(
          isLocalAutostart
            ? 'Sign in with a verified account to establish a live call connection.'
            : 'Authentication required to connect this call.'
        );
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        if (cancelled) return;

        const { getActiveProfileHeaders } = await import('../services/activeProfileHeaders');
        const res = await fetch('/api/calls/sessions/new', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
            ...getActiveProfileHeaders(),
          },
          body: JSON.stringify({ callId, idempotencyKey }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          sessionId?: string;
          sessionToken?: string;
          iceServers?: RTCIceServer[];
          error?: string;
          errorDescription?: string;
        };

        if (!res.ok || !data.sessionId || !data.sessionToken) {
          throw new Error(extractCallsErrorMessage(data, res.status));
        }
        if (cancelled) return;

        const newSessionId = data.sessionId;
        const newSessionToken = data.sessionToken;
        cfSessionIdRef.current = newSessionId;
        sessionTokenRef.current = newSessionToken;
        setCfSessionId(newSessionId);

        if (typeof RTCPeerConnection === 'undefined') {
          throw new Error('WebRTC RTCPeerConnection is not supported in this browser.');
        }

        const iceValidation = validateIceServersConfig(data.iceServers);
        if (!iceValidation.valid) {
          throw new Error(
            iceValidation.error ||
              'Server returned invalid ICE/TURN server configuration.'
          );
        }

        const pc = new RTCPeerConnection({
          iceServers: iceValidation.iceServers,
        });
        peerConn = pc;
        peerConnRef.current = pc;

        let iceRestartCount = 0;

        const handleConnectionRecovery = (stateLabel: string) => {
          if (cancelled) return;
          if (stateLabel === 'connected' || stateLabel === 'completed') {
            iceRestartCount = 0;
            setCfStatus('connected');
            setCfError(null);
          } else if (stateLabel === 'disconnected') {
            setCfStatus('reconnecting');
            setCfError('Connection interrupted. Attempting ICE reconnection...');
            if (iceRestartCount < 2 && typeof pc.restartIce === 'function') {
              iceRestartCount += 1;
              try {
                pc.restartIce();
              } catch {
                // Ignore restartIce errors on closing connections
              }
            }
          } else if (stateLabel === 'failed') {
            if (iceRestartCount < 1 && typeof pc.restartIce === 'function') {
              iceRestartCount += 1;
              setCfStatus('reconnecting');
              setCfError('Network path failed. Restarting ICE connection...');
              try {
                pc.restartIce();
              } catch {
                setCfStatus('error');
                setCfError(
                  'WebRTC peer connection failed. Check network or TURN credentials.'
                );
              }
            } else {
              setCfStatus('error');
              setCfError(
                'WebRTC peer connection failed. Check network or TURN credentials.'
              );
            }
          }
        };

        pc.onconnectionstatechange = () => {
          handleConnectionRecovery(pc.connectionState);
        };

        pc.oniceconnectionstatechange = () => {
          handleConnectionRecovery(pc.iceConnectionState);
        };

        pc.ontrack = (event) => {
          if (cancelled) return;
          const mid = event.transceiver?.mid || '';
          const matchedUid =
            (mid && midToPeerUidRef.current.get(mid)) ||
            peersRef.current.find(
              (p) => p.uid !== profile.uid && p.connectionState === 'joined'
            )?.uid ||
            `remote-${mid || event.track.id}`;

          setRemoteStreams((prev) => {
            const existing = prev[matchedUid];
            if (existing) {
              if (!existing.getTracks().some((t) => t.id === event.track.id)) {
                existing.addTrack(event.track);
              }
              return { ...prev, [matchedUid]: new MediaStream(existing.getTracks()) };
            }
            const nextStream = event.streams?.[0]
              ? event.streams[0]
              : new MediaStream([event.track]);
            return { ...prev, [matchedUid]: nextStream };
          });
        };

        for (const track of stream.getTracks()) {
          pc.addTrack(track, stream);
        }

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        if (pc.iceGatheringState !== 'complete') {
          await new Promise<void>((resolve) => {
            const onState = () => {
              if (pc.iceGatheringState === 'complete') {
                pc.removeEventListener('icegatheringstatechange', onState);
                resolve();
              }
            };
            pc.addEventListener('icegatheringstatechange', onState);
            window.setTimeout(() => {
              pc.removeEventListener('icegatheringstatechange', onState);
              resolve();
            }, 1400);
          });
        }

        if (cancelled) return;

        const audioName = `audio-${profile.uid}`;
        const videoName = `video-${profile.uid}`;
        let hasAudio = false;
        let hasVideo = false;
        const trackRequests = pc
          .getTransceivers()
          .filter((t) => t.sender.track)
          .map((t, i) => {
            const kind = t.sender.track?.kind === 'video' ? 'video' : 'audio';
            if (kind === 'audio') hasAudio = true;
            if (kind === 'video') hasVideo = true;
            return {
              location: 'local' as const,
              mid: t.mid || String(i),
              trackName: kind === 'audio' ? audioName : videoName,
            };
          });

        audioTrackNameRef.current = hasAudio ? audioName : '';
        videoTrackNameRef.current = hasVideo ? videoName : '';

        const sdpToSend = pc.localDescription?.sdp || offer.sdp || '';
        const pubRes = await fetch(
          `/api/calls/sessions/${encodeURIComponent(newSessionId)}/tracks/new`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${idToken}`,
              'X-Call-Session-Token': newSessionToken,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              sessionDescription: {
                type: 'offer',
                sdp: sdpToSend,
              },
              tracks: trackRequests,
            }),
          }
        );

        const pubData = (await pubRes.json().catch(() => ({}))) as {
          sessionDescription?: { type: string; sdp: string };
          tracks?: Array<{ mid?: string; errorCode?: string; errorDescription?: string }>;
          error?: string;
          errorCode?: string;
          errorDescription?: string;
        };

        const trackFailure = Array.isArray(pubData.tracks)
          ? pubData.tracks.find((t) => Boolean(t.errorCode || t.errorDescription))
          : undefined;

        if (!pubRes.ok || !pubData.sessionDescription || pubData.errorCode || trackFailure) {
          throw new Error(extractCallsErrorMessage(pubData, pubRes.status));
        }

        await pc.setRemoteDescription(
          new RTCSessionDescription(
            pubData.sessionDescription as RTCSessionDescriptionInit
          )
        );

        publishedMidsRef.current = trackRequests.map((t) => t.mid);
        if (cancelled) return;

        // Only transition to connected strictly after SFU session + SDP answer succeed
        setCfStatus('connected');
        setCfError(null);

        if (onPublishPeerRef.current && session.callId) {
          await onPublishPeerRef.current(session.callId, {
            cfSessionId: newSessionId,
            audioTrackName: audioTrackNameRef.current,
            videoTrackName: videoTrackNameRef.current,
            isMuted: session.isMuted,
            isVideoOff: session.isVideoOff,
            isScreenSharing: session.isScreenSharing,
            state: 'joined',
          });
        }

        // Subscribe to remote peers via Firestore room peers subcollection
        if (onSubscribePeersRef.current && session.callId) {
          unsubPeers = onSubscribePeersRef.current(session.callId, (peers) => {
            peersRef.current = peers;
            const pending = collectPendingRemoteTrackSubscriptions(
              peers,
              profile.uid,
              subscribedTrackKeysRef.current
            );
            if (pending.length === 0) return;

            for (const item of pending) {
              subscribedTrackKeysRef.current.add(item.key);
            }

            subscribeQueueRef.current = subscribeQueueRef.current
              .then(async () => {
                if (cancelled || !peerConnRef.current || !cfSessionIdRef.current) return;
                const freshToken = (await auth.currentUser?.getIdToken()) || idToken;
                const subPayload = formatSubscribeTracksPayload(
                  pending.map((p) => ({
                    sessionId: p.sessionId,
                    trackName: p.trackName,
                  }))
                );
                if (subPayload.tracks.length === 0) return;

                const subRes = await fetch(
                  `/api/calls/sessions/${encodeURIComponent(
                    cfSessionIdRef.current
                  )}/tracks/new`,
                  {
                    method: 'POST',
                    headers: {
                      Authorization: `Bearer ${freshToken}`,
                      'X-Call-Session-Token': newSessionToken,
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(subPayload),
                  }
                );

                const subData = (await subRes.json().catch(() => ({}))) as {
                  requiresImmediateRenegotiation?: boolean;
                  sessionDescription?: { type: string; sdp: string };
                  tracks?: Array<{ mid?: string; trackName?: string; sessionId?: string }>;
                };
                if (!subRes.ok) {
                  for (const item of pending) {
                    subscribedTrackKeysRef.current.delete(item.key);
                  }
                  return;
                }

                if (Array.isArray(subData.tracks)) {
                  subData.tracks.forEach((returnedTrack, idx) => {
                    const matched = pending[idx];
                    if (returnedTrack.mid && matched) {
                      midToPeerUidRef.current.set(returnedTrack.mid, matched.uid);
                    }
                  });
                }

                if (subData.requiresImmediateRenegotiation && subData.sessionDescription) {
                  await peerConnRef.current.setRemoteDescription(
                    new RTCSessionDescription(
                      subData.sessionDescription as RTCSessionDescriptionInit
                    )
                  );
                  const answer = await peerConnRef.current.createAnswer();
                  await peerConnRef.current.setLocalDescription(answer);
                  const answerSdp = peerConnRef.current.localDescription?.sdp || answer.sdp || '';

                  await fetch(
                    `/api/calls/sessions/${encodeURIComponent(
                      cfSessionIdRef.current
                    )}/renegotiate`,
                    {
                      method: 'PUT',
                      headers: {
                        Authorization: `Bearer ${freshToken}`,
                        'X-Call-Session-Token': newSessionToken,
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify(formatRenegotiatePayload(answerSdp)),
                    }
                  );
                }
              })
              .catch((subErr) => {
                console.warn('[Cloudflare Calls remote subscription error]', subErr);
              });
          });
        }
      } catch (err) {
        if (cancelled) return;
        setCfStatus('error');
        setCfError(
          err instanceof Error
            ? err.message
            : 'Unable to establish live call connection.'
        );
      }
    };

    void initMediaAndSignaling();

    return () => {
      cancelled = true;
      if (unsubPeers) unsubPeers();
      const closingSessionId = cfSessionIdRef.current;
      const closingToken = sessionTokenRef.current;
      const closingMids = [...publishedMidsRef.current];
      if (closingSessionId && closingToken && closingMids.length > 0 && auth.currentUser) {
        void auth.currentUser
          .getIdToken()
          .then((token) =>
            fetch(
              `/api/calls/sessions/${encodeURIComponent(closingSessionId)}/tracks/close`,
              {
                method: 'PUT',
                headers: {
                  Authorization: `Bearer ${token}`,
                  'X-Call-Session-Token': closingToken,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify(formatTracksClosePayload(closingMids, true)),
              }
            )
          )
          .catch(() => {});
      }

      if (peerConn) {
        peerConn.close();
      }
      peerConnRef.current = null;
      if (activeStream) {
        for (const track of activeStream.getTracks()) {
          track.stop();
        }
      }
    };
  }, [
    session?.active,
    session?.callId,
    session?.chatId,
    session?.isAudioOnly,
    profile.uid,
    profile.displayName,
    isLocalAutostart,
    retryNonce,
  ]);

  // Apply mute & camera enabled toggles + notify peers in Firestore
  useEffect(() => {
    const stream = localStreamRef.current;
    if (stream) {
      for (const track of stream.getAudioTracks()) {
        track.enabled = !session?.isMuted;
      }
      for (const track of stream.getVideoTracks()) {
        track.enabled = !session?.isAudioOnly && !session?.isVideoOff;
      }
    }

    if (
      session?.active &&
      session.callId &&
      cfSessionIdRef.current &&
      cfStatus === 'connected' &&
      onPublishPeerRef.current
    ) {
      void onPublishPeerRef.current(session.callId, {
        cfSessionId: cfSessionIdRef.current,
        audioTrackName: audioTrackNameRef.current,
        videoTrackName: videoTrackNameRef.current,
        isMuted: Boolean(session.isMuted),
        isVideoOff: Boolean(session.isVideoOff),
        isScreenSharing: Boolean(session.isScreenSharing),
        state: 'joined',
      });
    }
  }, [
    session?.active,
    session?.callId,
    session?.isMuted,
    session?.isVideoOff,
    session?.isAudioOnly,
    session?.isScreenSharing,
    cfStatus,
  ]);

  // Screen share acquisition & sender track replacement
  useEffect(() => {
    const findVideoSender = () => {
      const pc = peerConnRef.current;
      if (!pc) return undefined;
      return (
        pc.getSenders().find((s) => s.track?.kind === 'video') ||
        pc
          .getTransceivers()
          .find(
            (t) =>
              t.sender.track?.kind === 'video' || t.receiver.track?.kind === 'video'
          )?.sender
      );
    };

    if (!session?.isScreenSharing) {
      setScreenStream((prev) => {
        if (prev) {
          for (const track of prev.getTracks()) track.stop();
        }
        return null;
      });
      const camTrack = localStreamRef.current?.getVideoTracks()[0];
      const videoSender = findVideoSender();
      if (camTrack && videoSender) {
        void videoSender.replaceTrack(camTrack).catch(() => {});
      }
      return;
    }

    let cancelled = false;
    const startScreen = async () => {
      try {
        if (
          typeof navigator === 'undefined' ||
          !(navigator.mediaDevices as { getDisplayMedia?: unknown } | undefined)
            ?.getDisplayMedia
        ) {
          throw new Error('Screen sharing is not supported in this browser.');
        }
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false,
        });
        if (cancelled) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }
        setScreenStream(stream);
        const screenTrack = stream.getVideoTracks()[0];
        if (screenTrack) {
          const videoSender = findVideoSender();
          if (videoSender) {
            await videoSender.replaceTrack(screenTrack).catch(() => {});
          }
          screenTrack.onended = () => {
            onToggleScreenShare();
          };
        }
      } catch (err) {
        setCameraError(
          err instanceof Error
            ? err.message
            : 'Screen sharing permission was declined or unavailable.'
        );
        onToggleScreenShare();
      }
    };
    void startScreen();
    return () => {
      cancelled = true;
    };
  }, [session?.isScreenSharing]);

  // If user turns Cam On while current stream has no video tracks (e.g. started with audio-only hardware fallback), try acquiring camera
  useEffect(() => {
    if (
      !session?.active ||
      session.isAudioOnly ||
      session.isVideoOff ||
      session.isScreenSharing
    ) {
      return;
    }
    const currentStream = localStreamRef.current;
    if (!currentStream || currentStream.getVideoTracks().length > 0) {
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return;
    }

    let cancelled = false;
    void navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then(async (camStream) => {
        if (cancelled) {
          for (const t of camStream.getTracks()) t.stop();
          return;
        }
        const newVideoTrack = camStream.getVideoTracks()[0];
        if (!newVideoTrack) return;
        const baseStream = localStreamRef.current || new MediaStream();
        baseStream.addTrack(newVideoTrack);
        localStreamRef.current = baseStream;
        const updatedStream = new MediaStream(baseStream.getTracks());
        setLocalStream(updatedStream);
        setIsUsingFallbackStream(false);
        setCameraError(null);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = updatedStream;
        }
        if (peerConnRef.current) {
          const videoSender =
            peerConnRef.current
              .getSenders()
              .find((s) => s.track?.kind === 'video') ||
            peerConnRef.current
              .getTransceivers()
              .find(
                (t) =>
                  t.sender.track?.kind === 'video' ||
                  t.receiver.track?.kind === 'video'
              )?.sender;
          if (videoSender) {
            await videoSender.replaceTrack(newVideoTrack).catch(() => {});
          } else {
            peerConnRef.current.addTrack(newVideoTrack, updatedStream);
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [
    session?.active,
    session?.isAudioOnly,
    session?.isVideoOff,
    session?.isScreenSharing,
  ]);

  if (!session || !session.active) return null;

  const formatDuration = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleRetryHardware = async () => {
    try {
      const hwStream = await navigator.mediaDevices.getUserMedia({
        video: !session.isAudioOnly && !session.isVideoOff,
        audio: true,
      });
      if (peerConnRef.current) {
        const nextAudio = hwStream.getAudioTracks()[0];
        const nextVideo = hwStream.getVideoTracks()[0];
        for (const transceiver of peerConnRef.current.getTransceivers()) {
          const kind =
            transceiver.sender.track?.kind || transceiver.receiver.track?.kind;
          if (kind === 'audio' && nextAudio) {
            await transceiver.sender.replaceTrack(nextAudio);
          } else if (kind === 'video' && nextVideo) {
            await transceiver.sender.replaceTrack(nextVideo);
          }
        }
      }
      if (localStreamRef.current) {
        for (const t of localStreamRef.current.getTracks()) t.stop();
      }
      localStreamRef.current = hwStream;
      setLocalStream(hwStream);
      setIsUsingFallbackStream(false);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = hwStream;
      }
      setCameraError(null);
    } catch {
      setCameraError('Microphone/camera access still blocked by browser permissions.');
    }
  };

  const remoteParticipants = session.participants.filter(
    (p) => p.uid !== profile.uid
  );

  const stageLayout = resolveCallStageLayout(remoteParticipants.length);
  const statusMeta = resolveCallStatusPresentation({
    sessionStatus: session.status || 'active',
    cfStatus,
  });

  const getPeerStatusText = (peer: CallParticipant) =>
    peer.connectionState === 'declined'
      ? 'Declined call'
      : peer.connectionState === 'left'
        ? 'Left call'
        : peer.connectionState === 'invited'
          ? 'Ringing...'
          : peer.isScreenSharing
            ? 'Sharing screen'
            : peer.isMuted
              ? 'Muted'
              : 'Audio active';

  const verifiedSet = useMemo(() => {
    const ids = new Set(verifiedUserIds);
    if (profile.isVerified) ids.add(profile.uid);
    return ids;
  }, [verifiedUserIds, profile.isVerified, profile.uid]);

  const renderLocalVideoTile = (className: string, isCompact = false) => {
    const showAvatarPlaceholder =
      (session.isVideoOff || isUsingFallbackStream) && !session.isScreenSharing;
    return (
      <div
        className={`relative rounded-2xl bg-[#0D121D] border border-white/[0.08] overflow-hidden flex flex-col items-center justify-center ${className}`}
      >
        {showAvatarPlaceholder ? (
          <div
            className={`flex flex-col items-center justify-center text-center ${
              isCompact ? 'pb-4' : 'gap-3 p-6'
            }`}
          >
            <Avatar
              src={profile.avatarUrl}
              name={profile.displayName}
              size={isCompact ? 'sm' : 'xl'}
            />
            {!isCompact && (
              <div className="flex flex-col items-center gap-1 max-w-xs">
                <p className="font-display text-base font-semibold text-white inline-flex items-center justify-center gap-1.5 max-w-full">
                  <span className="truncate">{profile.displayName} (You)</span>
                  {verifiedSet.has(profile.uid) && <VerifiedBadge size={14} />}
                </p>
                <p className="text-xs text-slate-400 inline-flex items-center justify-center gap-1.5 flex-wrap">
                  {session.isMuted ? (
                    <MicOff className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  )}
                  <span>
                    {isUsingFallbackStream
                      ? 'Camera unavailable'
                      : 'Camera off'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{session.isMuted ? 'Muted' : 'Mic active'}</span>
                </p>
              </div>
            )}
          </div>
        ) : (
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${
              session.isScreenSharing ? '' : 'scale-x-[-1]'
            }`}
          />
        )}

        {(!showAvatarPlaceholder || isCompact) && (
          <div
            className={`absolute ${
              isCompact
                ? 'bottom-1.5 left-1.5 px-2 py-0.5 rounded-md text-[10px]'
                : 'bottom-3.5 left-3.5 px-3 py-1.5 rounded-xl text-xs'
            } max-w-[calc(100%-1rem)] inline-flex items-center gap-1.5 bg-black/65 backdrop-blur-md text-white`}
          >
            <span className="font-medium inline-flex items-center gap-1 min-w-0">
              <span className="truncate">
                {isCompact ? 'You' : `${profile.displayName} (You)`}
                {session.isScreenSharing ? ' · Screen' : ''}
              </span>
              {verifiedSet.has(profile.uid) && <VerifiedBadge size={11} />}
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              {session.isMuted ? (
                <MicOff className="w-3 h-3 text-rose-400" aria-hidden="true" />
              ) : (
                <Mic className="w-3 h-3 text-emerald-400" aria-hidden="true" />
              )}
              {!isCompact && session.isVideoOff && (
                <VideoOff className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              )}
            </span>
          </div>
        )}
      </div>
    );
  };

  const renderRemoteVideoTile = (
    peer: CallParticipant,
    className: string,
    isCompact = false
  ) => {
    const remoteStream = remoteStreams[peer.uid];
    const hasRemoteVideo =
      Boolean(remoteStream?.getVideoTracks().length) && !peer.isVideoOff;

    return (
      <div
        key={peer.uid}
        className={`relative rounded-2xl bg-[#0D121D] border border-white/[0.08] overflow-hidden flex flex-col items-center justify-center ${className}`}
      >
        {remoteStream && hasRemoteVideo ? (
          <RemoteVideoPlayer stream={remoteStream} muted={isSpeakerMuted} />
        ) : (
          <div
            className={`flex flex-col items-center justify-center text-center ${
              isCompact ? 'pb-4' : 'gap-3 p-6'
            }`}
          >
            <Avatar
              src={peer.avatar}
              name={peer.name}
              size={isCompact ? 'sm' : 'xl'}
            />
            {!isCompact && (
              <div className="flex flex-col items-center gap-1 max-w-xs">
                <p className="font-display text-base font-semibold text-white inline-flex items-center justify-center gap-1.5 max-w-full">
                  <span className="truncate">{peer.name}</span>
                  {verifiedSet.has(peer.uid) && <VerifiedBadge size={14} />}
                </p>
                <p className="text-xs text-slate-400 inline-flex items-center justify-center gap-1.5">
                  {peer.isMuted ? (
                    <MicOff className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  )}
                  <span>{getPeerStatusText(peer)}</span>
                </p>
              </div>
            )}
          </div>
        )}

        {remoteStream &&
          !hasRemoteVideo &&
          remoteStream.getAudioTracks().length > 0 && (
            <RemoteAudioPlayer stream={remoteStream} muted={isSpeakerMuted} />
          )}

        {(hasRemoteVideo || isCompact) && (
          <div
            className={`absolute ${
              isCompact
                ? 'bottom-1.5 left-1.5 px-2 py-0.5 rounded-md text-[10px]'
                : 'bottom-3.5 left-3.5 px-3 py-1.5 rounded-xl text-xs'
            } max-w-[calc(100%-1rem)] inline-flex items-center gap-1.5 bg-black/65 backdrop-blur-md text-white`}
          >
            <span className="font-medium inline-flex items-center gap-1 min-w-0">
              <span className="truncate">{peer.name}</span>
              {verifiedSet.has(peer.uid) && <VerifiedBadge size={11} />}
            </span>
            <span className="inline-flex items-center shrink-0">
              {peer.isMuted ? (
                <MicOff className="w-3 h-3 text-rose-400" aria-hidden="true" />
              ) : (
                <Mic className="w-3 h-3 text-emerald-400" aria-hidden="true" />
              )}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        session.isAudioOnly
          ? 'Looma Voice Call Room'
          : 'Looma Video Call Room'
      }
      data-testid="call-room-modal"
      data-call-mode={session.isAudioOnly ? 'audio' : 'video'}
      className="fixed inset-0 z-50 h-[100dvh] w-screen bg-[#07090F] text-white flex flex-col overflow-hidden select-none looma-stage-enter"
    >
      {/* Subtle Ambient Studio Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          session.isAudioOnly
            ? 'bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.08),transparent_60%)]'
            : 'bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.08),transparent_60%)]'
        }`}
      />

      {/* Minimal Studio Top Bar */}
      <header className="relative z-20 h-16 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0 flex flex-col justify-center">
          <h2 className="font-display text-sm sm:text-base font-semibold tracking-tight text-white truncate">
            {session.title}
          </h2>
          <div className="flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap">
            <span>{session.isAudioOnly ? 'Voice Call' : 'Video Call'}</span>
            <span aria-hidden="true">·</span>
            <span
              data-testid="calls-connection-status"
              className={`inline-flex items-center gap-1.5 font-medium ${statusMeta.textColor}`}
            >
              {(statusMeta.tone === 'live' ||
                statusMeta.tone === 'reconnecting' ||
                statusMeta.tone === 'error') && (
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor}`} />
              )}
              <span>{statusMeta.label}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-mono text-slate-200">
              {formatCallDuration(elapsedSec)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowParticipantsDrawer((v) => !v)}
          aria-expanded={showParticipantsDrawer}
          aria-label="Toggle call participants list"
          className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
            showParticipantsDrawer
              ? 'bg-blue-600/20 border-blue-500/40 text-blue-200'
              : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.08] text-slate-200'
          }`}
        >
          <Users className="w-4 h-4 text-slate-300" aria-hidden="true" />
          <span className="tabular-nums">
            {session.participants.length} {session.participants.length === 1 ? 'person' : 'people'}
          </span>
        </button>
      </header>

      <div className="relative z-10 flex-1 min-h-0 flex overflow-hidden">
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {/* Connection & Hardware Notices */}
          {(cfError || cameraError) && (
            <div className="px-3 sm:px-6 pb-2.5 space-y-1.5 max-w-4xl mx-auto w-full shrink-0">
              {cfError && (
                <div
                  role="alert"
                  data-testid="calls-error-banner"
                  className="px-3.5 py-2 rounded-xl bg-rose-950/75 border border-rose-500/30 text-xs text-rose-100 flex items-center justify-between gap-2.5 backdrop-blur-md"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                    <span className="leading-snug">{cfError}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {cfStatus === 'error' && (
                      <button
                        type="button"
                        onClick={() => setRetryNonce((n) => n + 1)}
                        className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCfError(null)}
                      aria-label="Dismiss connection notice"
                      className="min-h-[32px] min-w-[32px] rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-rose-100 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {cameraError && (
                <div className="px-3.5 py-2 rounded-xl bg-amber-950/55 border border-amber-500/25 text-xs text-amber-100 flex items-center justify-between gap-2.5 backdrop-blur-md">
                  <span className="leading-snug min-w-0">{cameraError}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleRetryHardware}
                      className="min-h-[32px] px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 font-semibold cursor-pointer text-xs transition-colors whitespace-nowrap"
                    >
                      Retry Hardware
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraError(null)}
                      aria-label="Dismiss hardware notice"
                      className="min-h-[32px] min-w-[32px] rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-amber-100 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Main Stage */}
          {session.isAudioOnly ? (
            <main
              data-testid="audio-call-stage"
              className="flex-1 min-h-0 flex flex-col items-center justify-center px-6 py-8 overflow-y-auto relative"
            >
              {/* Mount hidden audio tracks for every remote participant */}
              {remoteParticipants.map((peer) => {
                const remoteStream = remoteStreams[peer.uid];
                if (!remoteStream || remoteStream.getAudioTracks().length === 0) {
                  return null;
                }
                return (
                  <RemoteAudioPlayer
                    key={`audio-${peer.uid}`}
                    stream={remoteStream}
                    muted={isSpeakerMuted}
                  />
                );
              })}

              {stageLayout !== 'grid' ? (() => {
                const primaryPartner = remoteParticipants[0];
                const focalName = primaryPartner ? primaryPartner.name : session.title;
                const focalAvatar = primaryPartner
                  ? primaryPartner.avatar
                  : profile.avatarUrl;
                const focalStatus = primaryPartner
                  ? getPeerStatusText(primaryPartner)
                  : isUsingFallbackStream
                    ? 'Microphone unavailable · Waiting for others'
                    : session.isMuted
                      ? 'Your microphone is muted'
                      : 'Calling · Ready for conversation';
                const isLiveVoice = cfStatus === 'connected' && !session.isMuted;

                return (
                  <div className="flex flex-col items-center text-center max-w-md w-full space-y-7">
                    {/* Acoustic Halo Portrait */}
                    <div className="relative flex items-center justify-center">
                      <div
                        className={`w-48 h-48 sm:w-56 sm:h-56 rounded-full border flex items-center justify-center transition-colors duration-200 ${
                          isLiveVoice
                            ? 'border-emerald-400/25 bg-emerald-500/[0.04]'
                            : 'border-white/[0.06] bg-white/[0.02]'
                        }`}
                      >
                        <div
                          className={`w-36 h-36 sm:w-40 sm:h-40 rounded-full border flex items-center justify-center transition-colors duration-200 ${
                            isLiveVoice
                              ? 'border-emerald-400/45 bg-emerald-500/[0.08]'
                              : 'border-white/[0.12] bg-[#0D121D]'
                          }`}
                        >
                          <Avatar
                            src={focalAvatar}
                            name={focalName}
                            size="xl"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 w-full">
                      <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white inline-flex items-center justify-center gap-2 max-w-full">
                        <span className="truncate">{focalName}</span>
                        {primaryPartner && verifiedSet.has(primaryPartner.uid) && (
                          <VerifiedBadge size={18} />
                        )}
                      </h3>
                      <p className="text-sm text-slate-300">{focalStatus}</p>
                    </div>

                    <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                      {session.isMuted ? (
                        <MicOff className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                      ) : (
                        <Mic className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      )}
                      <span>{profile.displayName} (You)</span>
                      {verifiedSet.has(profile.uid) && <VerifiedBadge size={12} />}
                      <span aria-hidden="true">·</span>
                      <span>{session.isMuted ? 'Muted' : 'Mic active'}</span>
                    </div>
                  </div>
                );
              })() : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 max-w-4xl w-full">
                  <div className="rounded-2xl bg-[#0D121D] border border-white/[0.08] p-5 flex flex-col items-center text-center gap-3">
                    <Avatar
                      src={profile.avatarUrl}
                      name={profile.displayName}
                      size="lg"
                    />
                    <div className="min-w-0 w-full space-y-1">
                      <p className="font-display text-sm font-semibold text-white inline-flex items-center justify-center gap-1 max-w-full min-w-0">
                        <span className="truncate">{profile.displayName} (You)</span>
                        {verifiedSet.has(profile.uid) && <VerifiedBadge size={13} />}
                      </p>
                      <p className="text-xs text-slate-400 inline-flex items-center justify-center gap-1">
                        {session.isMuted ? (
                          <>
                            <MicOff className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                            <span>Muted</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                            <span>Mic active</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {remoteParticipants.map((peer) => (
                    <div
                      key={peer.uid}
                      className={`rounded-2xl bg-[#0D121D] border p-5 flex flex-col items-center text-center gap-3 transition-colors ${
                        peer.connectionState === 'joined' && !peer.isMuted
                          ? 'border-emerald-500/35'
                          : 'border-white/[0.08]'
                      }`}
                    >
                      <Avatar src={peer.avatar} name={peer.name} size="lg" />
                      <div className="min-w-0 w-full space-y-1">
                        <p className="font-display text-sm font-semibold text-white inline-flex items-center justify-center gap-1 max-w-full min-w-0">
                          <span className="truncate">{peer.name}</span>
                          {verifiedSet.has(peer.uid) && <VerifiedBadge size={13} />}
                        </p>
                        <p className="text-xs text-slate-400 inline-flex items-center justify-center gap-1">
                          {peer.isMuted ? (
                            <MicOff className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                          ) : (
                            <Mic className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                          )}
                          <span className="truncate">{getPeerStatusText(peer)}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </main>
          ) : (
            <main
              data-testid="video-call-stage"
              className="flex-1 min-h-0 px-3 sm:px-6 pb-2 flex flex-col overflow-hidden relative"
            >
              {stageLayout === 'solo' && (
                <div className="relative flex-1 min-h-0 max-w-6xl mx-auto w-full flex flex-col gap-2">
                  {renderLocalVideoTile('w-full flex-1 min-h-0')}
                  <p className="text-center text-xs text-slate-400 py-1">
                    Room ready · Invited participants appear automatically when they join
                  </p>
                </div>
              )}

              {stageLayout === 'one-on-one' && (() => {
                const partner = remoteParticipants[0];
                return (
                  <div className="relative flex-1 min-h-0 max-w-6xl mx-auto w-full">
                    {swappedLocalToMain
                      ? renderLocalVideoTile('w-full h-full')
                      : renderRemoteVideoTile(partner, 'w-full h-full')}

                    <button
                      type="button"
                      onClick={() => setSwappedLocalToMain((v) => !v)}
                      aria-label="Swap main video and self preview"
                      className="absolute bottom-3.5 right-3.5 sm:bottom-5 sm:right-5 w-32 sm:w-52 aspect-video rounded-xl overflow-hidden shadow-2xl border border-white/20 hover:border-blue-400 transition-colors cursor-pointer z-20 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      {swappedLocalToMain
                        ? renderRemoteVideoTile(partner, 'w-full h-full rounded-none border-0', true)
                        : renderLocalVideoTile('w-full h-full rounded-none border-0', true)}
                      <span className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                        <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  </div>
                );
              })()}

              {stageLayout === 'grid' && (
                <div className="flex-1 min-h-0 max-w-6xl mx-auto w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 auto-rows-fr overflow-y-auto">
                  {renderLocalVideoTile('min-h-[200px] h-full')}
                  {remoteParticipants.map((peer) =>
                    renderRemoteVideoTile(peer, 'min-h-[200px] h-full')
                  )}
                </div>
              )}
            </main>
          )}
        </div>

        {/* Slide-Over / Side-Docked Participants Drawer */}
        {showParticipantsDrawer && (
          <aside
            aria-label="Participants in call"
            data-testid="call-participants-drawer"
            className="absolute inset-0 sm:static sm:inset-auto w-full sm:w-80 shrink-0 bg-[#0B0F19]/95 backdrop-blur-2xl border-l border-white/[0.08] z-40 flex flex-col"
          >
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Participants ({session.participants.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowParticipantsDrawer(false)}
                aria-label="Close participants drawer"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.08] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 divide-y divide-white/[0.06]">
              {session.participants.map((p) => {
                const isSelf = p.uid === profile.uid;
                return (
                  <div
                    key={p.uid}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={p.avatar} name={p.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white inline-flex items-center gap-1 max-w-full min-w-0">
                          <span className="truncate">
                            {p.name} {isSelf ? '(You)' : ''}
                          </span>
                          {(isSelf
                            ? verifiedSet.has(profile.uid)
                            : verifiedSet.has(p.uid)) && (
                            <VerifiedBadge size={12} />
                          )}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {isSelf
                            ? session.isMuted
                              ? 'Muted'
                              : 'Mic active'
                            : getPeerStatusText(p)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(isSelf ? session.isMuted : p.isMuted) ? (
                        <MicOff className="w-4 h-4 text-rose-400" aria-hidden="true" />
                      ) : (
                        <Mic className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                      )}
                      {!session.isAudioOnly &&
                        ((isSelf ? session.isVideoOff : p.isVideoOff) ? (
                          <VideoOff className="w-4 h-4 text-slate-400" aria-hidden="true" />
                        ) : (
                          <Video className="w-4 h-4 text-blue-400" aria-hidden="true" />
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}
      </div>

      {/* Floating Studio Control Dock */}
      <footer className="relative z-30 px-4 pt-2 pb-5 shrink-0 flex justify-center">
        <div className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-2xl bg-[#101522]/90 backdrop-blur-2xl border border-white/[0.1] shadow-2xl max-w-full">
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={session.isMuted}
            aria-label={session.isMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`min-h-[44px] min-w-[44px] px-3 sm:px-4 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              session.isMuted
                ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40 hover:bg-rose-500/30'
                : 'bg-white/[0.07] hover:bg-white/[0.13] text-white'
            }`}
          >
            {session.isMuted ? (
              <MicOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Mic className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {session.isMuted ? 'Unmute' : 'Mute'}
            </span>
          </button>

          {!session.isAudioOnly && (
            <button
              type="button"
              onClick={onToggleVideo}
              aria-pressed={session.isVideoOff}
              aria-label={session.isVideoOff ? 'Turn camera on' : 'Turn camera off'}
              className={`min-h-[44px] min-w-[44px] px-3 sm:px-4 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                session.isVideoOff
                  ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40 hover:bg-rose-500/30'
                  : 'bg-white/[0.07] hover:bg-white/[0.13] text-white'
              }`}
            >
              {session.isVideoOff ? (
                <VideoOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Video className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {session.isVideoOff ? 'Cam On' : 'Cam Off'}
              </span>
            </button>
          )}

          {!session.isAudioOnly && (
            <button
              type="button"
              onClick={onToggleScreenShare}
              aria-pressed={session.isScreenSharing}
              aria-label={session.isScreenSharing ? 'Stop screen share' : 'Share screen'}
              className={`min-h-[44px] min-w-[44px] px-3 sm:px-4 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                session.isScreenSharing
                  ? 'bg-blue-600 hover:bg-blue-500 text-white'
                  : 'bg-white/[0.07] hover:bg-white/[0.13] text-white'
              }`}
            >
              <MonitorUp className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {session.isScreenSharing ? 'Sharing' : 'Share'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsSpeakerMuted((v) => !v)}
            aria-pressed={isSpeakerMuted}
            aria-label={isSpeakerMuted ? 'Unmute call speaker' : 'Mute call speaker'}
            className={`min-h-[44px] min-w-[44px] px-3 sm:px-4 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isSpeakerMuted
                ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-white/[0.07] hover:bg-white/[0.13] text-white'
            }`}
          >
            {isSpeakerMuted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isSpeakerMuted ? 'Audio Off' : 'Speaker'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowParticipantsDrawer((v) => !v)}
            aria-pressed={showParticipantsDrawer}
            aria-label="View call participants"
            className={`min-h-[44px] min-w-[44px] px-3 sm:px-4 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              showParticipantsDrawer
                ? 'bg-blue-600 hover:bg-blue-500 text-white'
                : 'bg-white/[0.07] hover:bg-white/[0.13] text-white'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">People</span>
          </button>

          <div aria-hidden="true" className="w-px h-6 bg-white/10 mx-0.5 sm:mx-1 shrink-0" />

          <button
            type="button"
            onClick={onEndCall}
            aria-label="End call"
            className="min-h-[44px] px-4 sm:px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" aria-hidden="true" />
            <span>End</span>
          </button>
        </div>
      </footer>
    </div>
  );
}

