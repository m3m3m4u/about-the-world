'use client';

import React, { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ModuleItem } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import TeacherExerciseAssigner from './TeacherExerciseAssigner';
import { 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle,
  Award
} from 'lucide-react';

interface H5PPlayerProps {
  module: ModuleItem;
  showTitle?: boolean;
  onComplete?: () => void;
}

interface SavedResult {
  raw: number;
  max: number;
  scaled?: number;
  completed: boolean;
  success?: boolean;
  timestamp: string;
}

interface XapiEvent {
  getVerb?: () => string;
  data?: {
    statement?: {
      verb?: { id?: string };
      result?: { score?: Partial<Pick<SavedResult, 'raw' | 'max' | 'scaled'>>; completion?: boolean; success?: boolean };
    };
  };
}

interface H5PFrameWindow extends Window {
  H5P?: {
    instances?: { getCurrentState?: () => unknown }[];
    externalDispatcher?: {
      on(type: 'xAPI', listener: (event: XapiEvent) => void): void;
      off(type: 'xAPI', listener?: (event: XapiEvent) => void): void;
    };
  };
}

export function H5PPlayer({ module, showTitle = false, onComplete }: H5PPlayerProps) {
  const { t, language } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [showResetModal, setShowResetModal] = useState(false);
  const [h5pStatus, setH5pStatus] = useState<'loading' | 'ready' | 'waiting_package'>('loading');
  const [hasRestoredNotice, setHasRestoredNotice] = useState(false);
  const [savedResult, setSavedResult] = useState<SavedResult | null>(null);

  const packageId = module.slug || module.id;
  const courseTitle = module.title.de || module.title.en || packageId;
  const storageKey = `atw_h5p_state_${packageId}`;
  const resultStorageKey = `atw_h5p_result_${packageId}`;
  const notifyComplete = useEffectEvent(() => onComplete?.());

  // Load any previously saved result on mount (localStorage + server)
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/student/progress?h5pId=${encodeURIComponent(packageId)}`, { signal: controller.signal })
      .then((r) => r.json())
      .catch(() => null)
      .then((data) => {
        if (controller.signal.aborted) return;
        try {
          const storedRes = localStorage.getItem(resultStorageKey);
          if (storedRes) {
            setSavedResult(JSON.parse(storedRes));
            return;
          }
        } catch {
          // A missing or unreadable local result can still be available on the server.
        }
        const entry = data?.entry;
        setSavedResult(typeof entry?.score === 'number' ? {
          raw: entry.score,
          max: 100,
          completed: true,
          timestamp: entry.updatedAt || new Date().toISOString(),
        } : null);
      });
    return () => controller.abort();
  }, [packageId, resultStorageKey]);

  // Initialize H5P Standalone Player with PDF manual specifications
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let isMounted = true;
    let saveInterval: NodeJS.Timeout | null = null;
    let attachRetry: NodeJS.Timeout | undefined;
    let stopAttaching: NodeJS.Timeout | undefined;
    let noticeTimeout: NodeJS.Timeout | undefined;
    let detachListener: (() => void) | undefined;
    const controller = new AbortController();

    async function initH5P() {
      try {
        const { H5P } = await import('h5p-standalone');
        if (!isMounted) return;
        setH5pStatus('loading');
        setHasRestoredNotice(false);
        const h5pPath = `/h5p-content/${encodeURIComponent(packageId)}`;
        
        // Verify that h5p.json exists
        const checkRes = await fetch(`${h5pPath}/h5p.json`, { signal: controller.signal });
        if (checkRes.ok && isMounted && container) {
          
          let savedProgress: unknown = null;
          try {
            const stored = localStorage.getItem(storageKey);
            if (stored) {
              savedProgress = JSON.parse(stored);
            }
          } catch {
            // Continue without a local attempt if storage is unavailable or invalid.
          }

          // Fallback to server-saved state for logged-in students if no local storage
          if (!savedProgress) {
            try {
              const apiRes = await fetch(`/api/student/progress?h5pId=${encodeURIComponent(packageId)}`, { signal: controller.signal });
              if (apiRes.ok) {
                const apiData = await apiRes.json();
                if (isMounted && apiData.entry?.state) {
                  savedProgress = typeof apiData.entry.state === 'string'
                    ? JSON.parse(apiData.entry.state)
                    : apiData.entry.state;
                  localStorage.setItem(storageKey, JSON.stringify(savedProgress));
                }
              }
            } catch {
              // The exercise also works without server-saved progress.
            }
          }

          if (!isMounted) return;

          // Options according to PDF Entwickler-Handbuch (Kapitel 5 & 7)
          const options = {
            h5pJsonPath: h5pPath,
            librariesPath: '/h5p-libraries',
            frameJs: '/h5p-core/frame.bundle.js',
            frameCss: '/h5p-core/styles/h5p.css',
            saveFreq: 1, // Wichtig: Aktiviert Zustandsverwaltung im H5P-Kern!
            contentUserData: savedProgress ? [{ state: JSON.stringify(savedProgress) }] : undefined,
          };
          
          const mount = document.createElement('div');
          container.replaceChildren(mount);
          await new H5P(mount, options);
          
          if (!isMounted) return;
          setH5pStatus('ready');

          if (savedProgress) {
            setHasRestoredNotice(true);
            noticeTimeout = setTimeout(() => setHasRestoredNotice(false), 3500);
          }

          const getH5P = () => (mount.querySelector('iframe')?.contentWindow as H5PFrameWindow | null)?.H5P;
          const saveState = () => {
            let serialized: string | undefined;
            try {
              const state = getH5P()?.instances?.[0]?.getCurrentState?.();
              if (state === undefined || state === null) return;
              serialized = JSON.stringify(state);
              if (serialized !== undefined) localStorage.setItem(storageKey, serialized);
            } catch {
              // Save to the server if the state was readable but browser storage failed.
            }
            return serialized;
          };

          const handleXapi = (event: XapiEvent) => {
            if (!isMounted) return;
            const state = saveState();
            const statement = event.data?.statement;
            const result = statement?.result;
            if (!result?.score) return;

            const { raw = 0, max = 0, scaled } = result.score;
            const verb = event.getVerb?.() || statement?.verb?.id;
            const resultData: SavedResult = {
              raw,
              max,
              scaled,
              completed: !!verb?.includes('completed') || result.completion === true,
              success: result.success,
              timestamp: new Date().toISOString(),
            };
            try {
              localStorage.setItem(resultStorageKey, JSON.stringify(resultData));
            } catch {
              // Results remain visible and can still be sent to the server.
            }
            setSavedResult(resultData);

            fetch('/api/student/progress', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                courseId: packageId,
                courseTitle,
                totalExercises: 1,
                exerciseId: packageId,
                h5pId: packageId,
                h5pTitle: courseTitle,
                score: scaled ?? (max ? raw / max : undefined),
                state,
              }),
            }).catch(() => {});

            if (resultData.completed || resultData.success) notifyComplete();
          };

          const attachListeners = () => {
            const dispatcher = getH5P()?.externalDispatcher;
            if (!dispatcher) return;
            clearInterval(attachRetry);
            clearTimeout(stopAttaching);
            dispatcher.on('xAPI', handleXapi);
            detachListener = () => {
              try {
                // Omit the parent-realm listener argument because H5P's iframe EventDispatcher.off
                // uses `instanceof Function` from the iframe realm, which throws for cross-realm functions.
                // This iframe is immediately torn down by container.replaceChildren() on cleanup.
                dispatcher.off('xAPI');
              } catch {
                // Ignore if the iframe has already been detached or navigated away.
              }
            };
          };

          attachRetry = setInterval(attachListeners, 100);
          stopAttaching = setTimeout(() => clearInterval(attachRetry), 10000);
          attachListeners();

          // Save interactions that do not emit xAPI events, such as changing slides.
          saveInterval = setInterval(saveState, 2000);

        } else {
          if (isMounted) setH5pStatus('waiting_package');
        }
      } catch (err) {
        if (isMounted) {
          console.error('H5P initialization error:', err);
          setH5pStatus('waiting_package');
        }
      }
    }

    initH5P();

    return () => {
      isMounted = false;
      controller.abort();
      clearInterval(attachRetry);
      clearTimeout(stopAttaching);
      clearTimeout(noticeTimeout);
      if (saveInterval) clearInterval(saveInterval);
      detachListener?.();
      container.replaceChildren();
    };
  }, [packageId, courseTitle, storageKey, resultStorageKey]);

  // Reset Progress according to PDF Checklist item 5
  const handleReset = () => {
    try {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(resultStorageKey);
    } catch {
      // Reload even if browser storage is unavailable.
    }
    setSavedResult(null);
    setShowResetModal(false);
    
    // Reload player instance
    if (containerRef.current) {
      containerRef.current.innerHTML = '';
      window.location.reload();
    }
  };

  const currentTitle = module.title[language] || module.title.de || 'Lerneinheit';

  return (
    <div 
      className="h5p-player-card"
      style={{
        background: 'var(--bg-white)',
        border: '1px solid var(--border-light)',
        borderRadius: '6px',
        padding: '20px',
        margin: '16px 0',
        position: 'relative'
      }}
    >
      {/* Teacher Exercise Assigner bar (only shown if logged in as teacher) */}
      <TeacherExerciseAssigner
        exerciseId={module.slug || module.id}
        exerciseTitle={currentTitle}
      />
      
      {/* State Restored Toast Notification */}
      {hasRestoredNotice && (
        <div style={{
          marginBottom: 14,
          padding: '10px 14px',
          background: 'var(--green-light)',
          border: '1px solid var(--green-border)',
          borderRadius: 4,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: '13px',
          color: 'var(--green-dark)',
          fontWeight: 600
        }}>
          <CheckCircle2 style={{ width: 16, height: 16, flexShrink: 0 }} />
          <span>{t.stateSavedNotice || 'Ihr bisheriger Bearbeitungsstand wurde geladen.'}</span>
        </div>
      )}

      {/* Header Controls */}
      {showTitle ? (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 14,
          paddingBottom: 10,
          borderBottom: '1px solid var(--border-light)'
        }}>
          <h3 style={{
            fontSize: '17px',
            color: 'var(--green-dark)',
            margin: 0,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}>
            <span>{currentTitle}</span>
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Ergebnisverfolgung Badge */}
            {savedResult && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: 'var(--green-light)',
                color: 'var(--green-dark)',
                border: '1px solid var(--green-border)',
                borderRadius: 4,
                padding: '4px 8px',
                fontSize: '12px',
                fontWeight: 600
              }}>
                <Award style={{ width: 14, height: 14 }} />
                <span>
                  {t.scoreLabel || 'Ergebnis:'} {savedResult.raw} / {savedResult.max} {t.scorePoints || 'Punkte'}
                  {savedResult.completed && ` (${t.scoreCompleted || 'Abgeschlossen'})`}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--bg-white)',
                color: 'var(--text-color)',
                border: '1px solid var(--border-light)',
                borderRadius: 4,
                padding: '6px 12px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              title={t.resetModalTitle}
            >
              <RotateCcw style={{ width: 14, height: 14, color: 'var(--green-dark)', flexShrink: 0 }} />
              <span>{t.btnRestart || 'Neu starten'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10
        }}>
          {/* Ergebnisverfolgung Badge */}
          {savedResult ? (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              background: 'var(--green-light)',
              color: 'var(--green-dark)',
              border: '1px solid var(--green-border)',
              borderRadius: 4,
              padding: '3px 8px',
              fontSize: '12px',
              fontWeight: 600
            }}>
              <Award style={{ width: 13, height: 13 }} />
              <span>
                {t.scoreLabel || 'Ergebnis:'} {savedResult.raw} / {savedResult.max} {t.scorePoints || 'Punkte'}
              </span>
            </div>
          ) : <div />}

          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'var(--bg-white)',
              color: 'var(--text-color)',
              border: '1px solid var(--border-light)',
              borderRadius: 4,
              padding: '4px 10px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            title={t.resetModalTitle}
          >
            <RotateCcw style={{ width: 13, height: 13, color: 'var(--green-dark)', flexShrink: 0 }} />
            <span>{t.btnRestart || 'Neu starten'}</span>
          </button>
        </div>
      )}

      {/* Loading State Skeleton */}
      {h5pStatus === 'loading' && (
        <div style={{
          padding: '40px 20px',
          textAlign: 'center',
          color: 'var(--text-muted)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12
        }}>
          <div style={{
            width: 36,
            height: 36,
            border: '3px solid var(--border-light)',
            borderTopColor: 'var(--green-dark)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <span style={{ fontSize: '14px', fontWeight: 500 }}>
            {t.loading || 'Interaktive H5P-Lerneinheit wird vorbereitet...'}
          </span>
        </div>
      )}

      {/* Package Waiting State */}
      {h5pStatus === 'waiting_package' && (
        <div role="status" style={{
          padding: '30px 20px',
          textAlign: 'center',
          background: 'var(--bg-body)',
          borderRadius: 6,
          border: '1px dashed var(--border-light)',
          color: 'var(--text-muted)'
        }}>
          <AlertCircle style={{ width: 32, height: 32, margin: '0 auto 10px auto', color: 'var(--green-dark)' }} />
          <h4 style={{ fontSize: '15px', color: 'var(--text-color)', margin: '0 0 6px 0', fontWeight: 600 }}>
            {t.h5pLoadError}
          </h4>
          <p style={{ fontSize: '13px', margin: 0, color: 'var(--text-muted)' }}>
            {currentTitle}
          </p>
        </div>
      )}

      {/* H5P Container Frame */}
      <div 
        ref={containerRef} 
        className="h5p-standalone-container"
        style={{
          width: '100%',
          minHeight: h5pStatus === 'ready' ? '400px' : '0px',
          display: h5pStatus === 'ready' ? 'block' : 'none'
        }}
      />

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px'
          }}
          role="dialog"
          aria-modal="true"
        >
          <div style={{
            background: 'var(--bg-white)',
            borderRadius: 8,
            padding: '24px',
            maxWidth: '420px',
            width: '100%',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ fontSize: '17px', color: 'var(--text-color)', margin: '0 0 10px 0', fontWeight: 700 }}>
              {t.resetModalTitle || 'Bearbeitungsstand zurücksetzen?'}
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', lineHeight: 1.5, margin: '0 0 20px 0' }}>
              {t.resetModalDesc || 'Möchten Sie Ihren bisherigen Lernfortschritt für dieses Modul wirklich löschen und von vorne beginnen?'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="nav-btn"
                style={{ cursor: 'pointer', padding: '8px 14px', borderRadius: 4 }}
              >
                {t.btnCancel || 'Abbrechen'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                style={{
                  background: 'var(--green-dark)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  padding: '8px 16px',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                {t.btnConfirmReset || 'Ja, zurücksetzen'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
