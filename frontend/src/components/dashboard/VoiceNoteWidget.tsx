'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Mic, Square, Loader2, UploadCloud } from 'lucide-react';
import { uploadVoiceClip, getOnboardingJobStatus, JobStatusResponse } from '@/lib/api';

interface VoiceNoteWidgetProps {
  orgId: number;
  onSuccess: (results: JobStatusResponse['results']) => void;
  compact?: boolean;
}

type Stage = 'idle' | 'recording' | 'uploading' | 'processing' | 'error';

const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 30000;

/**
 * VoiceNoteWidget
 * ────────────────
 * Records a short voice note describing a transaction (or accepts an
 * uploaded audio file as a fallback when the mic is unavailable),
 * uploads it to the onboarding voice endpoint, then polls job status
 * until the Document Intelligence pipeline finishes extracting the
 * transaction — at which point `onSuccess` is called with the results.
 */
export default function VoiceNoteWidget({ orgId, onSuccess, compact = false }: VoiceNoteWidgetProps) {
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pollJob = useCallback(async (jobId: string) => {
    const start = Date.now();
    const tick = async (): Promise<void> => {
      if (Date.now() - start > POLL_TIMEOUT_MS) {
        setStage('error');
        setError('Timed out waiting for the voice note to process.');
        return;
      }
      try {
        const job = await getOnboardingJobStatus(jobId);
        if (job.status === 'completed') {
          setStage('idle');
          onSuccess(job.results ?? null);
        } else if (job.status === 'failed') {
          setStage('error');
          setError(job.errors || 'Voice note processing failed.');
        } else {
          setTimeout(tick, POLL_INTERVAL_MS);
        }
      } catch {
        setStage('error');
        setError('Could not reach the server while checking job status.');
      }
    };
    tick();
  }, [onSuccess]);

  const uploadClip = useCallback(async (file: File) => {
    setStage('uploading');
    setError(null);
    try {
      const { job_id } = await uploadVoiceClip(file, orgId);
      setStage('processing');
      pollJob(job_id);
    } catch (err) {
      setStage('error');
      setError(err instanceof Error ? err.message : 'Failed to upload voice note.');
    }
  }, [orgId, pollJob]);

  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `voice-note-${Date.now()}.webm`, { type: 'audio/webm' });
        uploadClip(file);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setStage('recording');
    } catch {
      setError('Microphone access denied — you can upload an audio file instead.');
      setStage('error');
    }
  }, [uploadClip]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
  }, []);

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadClip(file);
    e.target.value = '';
  };

  const busy = stage === 'uploading' || stage === 'processing';

  return (
    <div className={compact ? 'flex items-center gap-2' : 'flex flex-col items-center gap-2 p-3'}>
      <button
        type="button"
        onClick={stage === 'recording' ? stopRecording : startRecording}
        disabled={busy}
        className={`flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors disabled:opacity-50 ${
          compact ? 'text-[10px] px-2.5 py-1.5' : 'text-xs px-4 py-2'
        } ${
          stage === 'recording'
            ? 'bg-rose-500 text-white hover:bg-rose-600'
            : 'bg-blue-500 text-white hover:bg-blue-600'
        }`}
      >
        {busy ? (
          <Loader2 className={compact ? 'w-3 h-3 animate-spin' : 'w-4 h-4 animate-spin'} />
        ) : stage === 'recording' ? (
          <Square className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
        ) : (
          <Mic className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
        )}
        {stage === 'recording'
          ? 'Stop'
          : stage === 'uploading'
          ? 'Uploading…'
          : stage === 'processing'
          ? 'Processing…'
          : 'Record voice note'}
      </button>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={busy}
        className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-700 disabled:opacity-50"
      >
        <UploadCloud className="w-3 h-3" />
        or upload audio
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleFilePicked}
        className="hidden"
      />

      {error && (
        <p className="text-[10px] text-rose-600 bg-rose-50 border border-rose-200 rounded px-2 py-1">
          {error}
        </p>
      )}
    </div>
  );
}
