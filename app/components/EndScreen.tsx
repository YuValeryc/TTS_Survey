import React from 'react';
import { FaCheck, FaDownload } from 'react-icons/fa';
import confetti from 'canvas-confetti';
import styles from './EndScreen.module.css';

interface EndScreenProps {
    onReset: () => void;
}

const REWARD_LINKS = [
    { name: "Voice Dataset Samples (Google)", url: "https://google.com" },
    { name: "AI Voice 2025 Ebook (Bing)", url: "https://bing.com" }
];

const EndScreen: React.FC<EndScreenProps> = ({ onReset }) => {
    React.useEffect(() => {
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
    }, []);

    return (
        <div className={styles.container}>
            <div className={styles.iconWrapper}>
                <FaCheck className={styles.icon} />
            </div>

            <h2 className={styles.title}>Thank You!</h2>
            <p className={styles.message}>Your contribution has been recorded.</p>

            <div className={styles.section} style={{ border: 'none' }}>
                <span className={styles.rewardTitle}>🎁 Your Rewards:</span>
                {REWARD_LINKS.map((link, i) => (
                    <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className={styles.rewardLink}>
                        <span>{link.name}</span>
                        <FaDownload />
                    </a>
                ))}
            </div>

            <button onClick={onReset} className={styles.resetBtn}>
                Clear History & Restart
            </button>
        </div>
    );
};

export default EndScreen;

