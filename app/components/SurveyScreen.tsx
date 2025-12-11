import React, { useState, useRef, useEffect } from 'react';
import { FaPlay, FaStar, FaArrowRight, FaSpinner } from 'react-icons/fa';
import styles from './SurveyScreen.module.css';

interface AudioSample {
    id: number;
    file_url: string;
    type: string;
    reference_url?: string;
}

interface SurveyScreenProps {
    sample: AudioSample;
    currentIndex: number;
    total: number;
    onNext: (mos: number, smos: number | null) => Promise<void>;
}

const SurveyScreen: React.FC<SurveyScreenProps> = ({ sample, currentIndex, total, onNext }) => {
    const [mos, setMos] = useState<number>(0);
    const [smos, setSmos] = useState<number>(5);
    const [loading, setLoading] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);
    const refAudioRef = useRef<HTMLAudioElement>(null);

    // Reset state when sample changes
    useEffect(() => {
        setMos(0);
        setSmos(5);
        setLoading(false);
        if (audioRef.current) {
            audioRef.current.load();
        }
        if (refAudioRef.current) {
            refAudioRef.current.load();
        }
    }, [sample]);

    const handleSubmit = async () => {
        if (mos === 0) {
            alert("Please rate the Naturalness (MOS) first!");
            return;
        }

        setLoading(true);
        // If TTS, pass smos, else pass null
        await onNext(mos, sample.type === 'TTS' ? smos : null);
        // Loading state removal is handled by page transition or reset in useEffect
    };

    const isTTS = sample.type === 'TTS';

    return (
        <div className={styles.container}>
            {/* Progress */}
            <div className={styles.progressBarTrack}>
                <div
                    className={styles.progressBarFill}
                    style={{ width: `${((currentIndex) / total) * 100}%` }}
                />
            </div>

            <div className={styles.header}>
                <div className={styles.badge}>
                    Audio #<span className={styles.badgeHighlight}>{currentIndex + 1}</span> / {total}
                </div>
            </div>

            <div className={styles.card}>
                <label className={styles.label}>🎧 Listen to the audio:</label>
                <audio
                    ref={audioRef}
                    controls
                    className={styles.audioPlayer}
                    src={sample.file_url}
                />

                <label className={styles.label}>1. Naturalness (MOS)</label>
                <p className={styles.scaleDesc}>1 = Very Robotic, 5 = Very Natural</p>

                <div className={styles.starContainer}>
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            className={`${styles.starBtn} ${mos >= star ? styles.starActive : ''}`}
                            onClick={() => setMos(star)}
                        >
                            <FaStar />
                        </button>
                    ))}
                </div>

                {isTTS && (
                    <div className={styles.refSection}>
                        <div className={styles.refBox}>
                            <label className={styles.label} style={{ color: '#c7d2fe' }}>
                                🔍 Compare with Reference:
                            </label>
                            {sample.reference_url ? (
                                <audio
                                    ref={refAudioRef}
                                    controls
                                    className={styles.audioPlayer}
                                    src={sample.reference_url}
                                    style={{ height: '36px', marginBottom: '1.5rem' }}
                                />
                            ) : (
                                <p className="text-xs text-slate-400 mb-4">No reference audio available.</p>
                            )}

                            <label className={styles.label}>2. Similarity (SMOS)</label>
                            <p className={styles.scaleDesc}>1 = Different, 5 = Identical</p>

                            <input
                                type="range"
                                min="1"
                                max="5"
                                step="1"
                                value={smos}
                                onChange={(e) => setSmos(parseInt(e.target.value))}
                                className={styles.sliderInput}
                            />

                            <div className={styles.sliderLabels}>
                                <span>1 (Different)</span>
                                <span className={styles.sliderValue}>{smos}</span>
                                <span>5 (Identical)</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <button
                onClick={handleSubmit}
                disabled={loading}
                className={styles.nextBtn}
            >
                {loading ? (
                    <>
                        <FaSpinner className="animate-spin" /> Saving...
                    </>
                ) : (
                    <>
                        Next <FaArrowRight />
                    </>
                )}
            </button>
        </div>
    );
};

export default SurveyScreen;
