import React from 'react';
import { FaHeadphones, FaInfoCircle, FaGift, FaClock } from 'react-icons/fa';
import styles from './LandingScreen.module.css';

interface LandingScreenProps {
    onStart: () => void;
}

const LandingScreen: React.FC<LandingScreenProps> = ({ onStart }) => {
    return (
        <div className={styles.container}>
            <div className={styles.iconWrapper}>
                <FaHeadphones className={styles.icon} />
            </div>

            <h1 className={styles.title}>Voice Evaluation</h1>

            <p className={styles.description}>
                Welcome! You will listen to 20 random short audio clips.
                Please evaluate their Naturalness (MOS) and Similarity (SMOS) if applicable.
            </p>

            <div className={styles.infoBox}>
                <div className={styles.infoItem}>
                    <FaInfoCircle className={styles.infoIcon} />
                    <span>Note: Please use headphones for the best accuracy.</span>
                </div>
                <div className={styles.infoItem}>
                    <FaGift className={styles.infoIcon} />
                    <span>Reward: Get exclusive resources upon completion.</span>
                </div>
                <div className={styles.infoItem}>
                    <FaClock className={styles.infoIcon} />
                    <span>Time: Approximately 5-7 minutes.</span>
                </div>
            </div>

            <button onClick={onStart} className={styles.startButton}>
                Start Survey
            </button>
        </div>
    );
};

export default LandingScreen;
